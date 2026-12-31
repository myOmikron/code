//! Reading a collection a page at a time, joined against the catalog
//!
//! The whole point of the catalog is here: sorting by card name, filtering by
//! rarity and paging are all things the database can do in one indexed query,
//! and all things the client used to do by fetching every row and asking
//! Scryfall about each one.
//!
//! Written as raw sql because rorm cannot express this join — `printing` is
//! deliberately not a foreign key of `collection_entry`, so there is no
//! relation for the query builder to walk. The statement is still prepared with
//! bound parameters; every piece of it that is spliced in as text is chosen
//! from a fixed set here, never taken from a request.

use std::collections::HashMap;

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::re_exports::time::Date;
use galvyn::core::re_exports::time::OffsetDateTime;
use galvyn::rorm;
use galvyn::rorm::db::Executor;
use galvyn::rorm::db::sql::value::Value;
use galvyn::rorm::db::transaction::Transaction;
use serde::Deserialize;
use serde::Serialize;
use tracing::instrument;
use uuid::Uuid;

use crate::models::account::AccountUuid;
use crate::models::card_attributes::CardCondition;
use crate::models::card_attributes::CardFinish;
use crate::models::card_attributes::CardRarity;
use crate::models::collection::CollectionEntryUuid;
use crate::models::collection::CollectionUuid;
use crate::models::deck::DeckUuid;
use crate::models::deck::tag::DeckTagUuid;
use crate::models::printing::fold_name;

/// A stack out of this collection that is sleeved up in a deck right now
///
/// Not a row of the collection any more: the cards moved, and the collection is lighter for
/// it. What is left behind is the memory of where they came from, and this is
/// that memory read back the other way round, so a shelf can answer "where is
/// my second Sol Ring" without opening every deck.
#[derive(Debug, Clone)]
pub struct OnLoan {
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies of it are in that deck
    pub quantity: i32,
    /// The deck they are in
    pub deck: DeckUuid,
    /// What that deck is called
    pub deck_name: String,
    /// The card's name, `None` for a printing the catalog has not caught up with
    pub name: Option<String>,
    /// Full set name
    pub set_name: Option<String>,
    /// Set code, upper case
    pub set_code: Option<String>,
    /// Collector number as printed
    pub collector_number: Option<String>,
    /// Artwork for a list row
    pub image_small: Option<String>,
}

impl OnLoan {
    /// Everything that came out of one collection and is in a deck right now
    ///
    /// The caller has to have established that the account may administer the
    /// collection; this only takes its id.
    #[instrument(name = "OnLoan::read_for_collection", skip(tx))]
    pub async fn read_for_collection(
        tx: &mut Transaction,
        collection: CollectionUuid,
    ) -> Result<Vec<OnLoan>, rorm::Error> {
        let statement = "SELECT e.printing, e.quantity, d.uuid AS deck, d.name AS deck_name, \
                    p.name, p.set_name, p.set_code, p.collector_number, p.image_small \
             FROM collection_entry e \
             JOIN collection c ON c.uuid = e.collection \
             JOIN deck d ON d.uuid = c.deck \
             LEFT JOIN printing p ON p.id = e.printing \
             WHERE e.origin = $1 AND NOT e.proxy \
             ORDER BY d.name ASC, p.name ASC"
            .to_string();

        let rows = (&mut *tx)
            .fetch_all(statement, vec![Value::Uuid(collection.into_inner())])
            .await?;

        let mut loans = Vec::with_capacity(rows.len());
        for row in rows {
            let decode =
                |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
            loans.push(OnLoan {
                printing: row.get("printing").map_err(decode)?,
                quantity: row.get("quantity").map_err(decode)?,
                deck: DeckUuid::from_uuid(row.get("deck").map_err(decode)?),
                deck_name: row.get("deck_name").map_err(decode)?,
                name: row.get("name").map_err(decode)?,
                set_name: row.get("set_name").map_err(decode)?,
                set_code: row.get("set_code").map_err(decode)?,
                collector_number: row.get("collector_number").map_err(decode)?,
                image_small: row.get("image_small").map_err(decode)?,
            });
        }
        Ok(loans)
    }
}

/// Copies per rarity in a collection
///
/// The five buckets the bar under a collection is drawn from. `other` holds
/// the timeshifted and bonus-sheet rarities, which are too rare to earn their
/// own segment and too odd to fold into a real one.
#[derive(Debug, Clone, Default)]
pub struct RarityCounts {
    /// Copies of common cards
    pub common: i64,
    /// Copies of uncommon cards
    pub uncommon: i64,
    /// Copies of rare cards
    pub rare: i64,
    /// Copies of mythic rare cards
    pub mythic: i64,
    /// Copies of everything else the catalog files separately
    pub other: i64,
}

/// What a collection looks like from the outside
///
/// Everything the overview shows for a collection without opening it: how much is in
/// it, what that is worth, what it plays, and the artwork of the best cards in
/// it. Stacks whose printing the catalog does not know still count as cards,
/// they just carry no value, which is the same rule the statistics page
/// follows.
#[derive(Debug, Clone, Default)]
pub struct CollectionSummary {
    /// How many copies are filed in the collection
    pub cards: i64,
    /// What those copies are worth in euro cents
    pub price_eur: i64,
    /// Copies per rarity
    pub rarities: RarityCounts,
    /// The colours the collection holds, as the letters `WUBRG`
    pub colors: String,
    /// Artwork of the most valuable stacks, at most [`TILE_ARTS`] of them
    pub arts: Vec<String>,
}

/// Everything an account owns, on the shelf and in its Physical decks
///
/// Real cards in a Physical deck are still the account's cards; Proxies are not
/// cards and never count.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct CollectionTotals {
    /// How many copies the account owns
    pub cards: i64,
    /// What those copies are worth in euro cents, by the same [`UNIT_PRICE`] as a collection
    pub price_eur: i64,
}

impl CollectionTotals {
    /// Read the totals of an account
    ///
    /// Counted from the `collection_stock` rollup, which holds one row per
    /// printing and finish the account owns and never a Proxy.
    #[instrument(name = "CollectionTotals::read_for_account", skip(tx))]
    pub async fn read_for_account(
        tx: &mut Transaction,
        account: AccountUuid,
    ) -> Result<CollectionTotals, rorm::Error> {
        let statement = format!(
            "SELECT COALESCE(SUM(e.free + e.sleeved), 0)::bigint AS cards, \
                    COALESCE(SUM((e.free + e.sleeved) * COALESCE({UNIT_PRICE}, 0)), 0)::bigint AS price \
             FROM collection_stock e \
             LEFT JOIN printing p ON p.id = e.printing \
             WHERE e.owner = $1"
        );

        let row = (&mut *tx)
            .fetch_one(statement, vec![Value::Uuid(account.into_inner())])
            .await?;
        let decode = |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
        Ok(CollectionTotals {
            cards: row.get("cards").map_err(decode)?,
            price_eur: row.get("price").map_err(decode)?,
        })
    }
}

/// How many pieces of artwork a collection hands to the overview
///
/// Two, because that is what a tile can show side by side; the deck list splits
/// its head between two commanders the same way.
const TILE_ARTS: i64 = 2;

/// The letters a colour identity is written with, in the order they are read
const COLOR_LETTERS: [char; 5] = ['W', 'U', 'B', 'R', 'G'];

impl CollectionSummary {
    /// Read the summary of every collection of an account, keyed by collection
    ///
    /// Two grouped statements for the whole list rather than two per collection: the
    /// numbers are one read, and the artwork is a second one because a collection
    /// contributes several rows to it. A copy is valued by [`UNIT_PRICE`], the
    /// same expression the list and the statistics value it with.
    #[instrument(name = "CollectionSummary::read_for_account", skip(tx))]
    pub async fn read_for_account(
        tx: &mut Transaction,
        account: AccountUuid,
    ) -> Result<HashMap<CollectionUuid, CollectionSummary>, rorm::Error> {
        let statement = format!(
            "SELECT e.collection AS collection, \
                    COALESCE(SUM(e.quantity), 0)::bigint AS cards, \
                    COALESCE(SUM(e.quantity * COALESCE({UNIT_PRICE}, 0)), 0)::bigint AS price, \
                    COALESCE(SUM(CASE WHEN p.rarity = 'Common' THEN e.quantity ELSE 0 END), 0)::bigint AS common, \
                    COALESCE(SUM(CASE WHEN p.rarity = 'Uncommon' THEN e.quantity ELSE 0 END), 0)::bigint AS uncommon, \
                    COALESCE(SUM(CASE WHEN p.rarity = 'Rare' THEN e.quantity ELSE 0 END), 0)::bigint AS rare, \
                    COALESCE(SUM(CASE WHEN p.rarity = 'Mythic' THEN e.quantity ELSE 0 END), 0)::bigint AS mythic, \
                    COALESCE(SUM(CASE WHEN p.rarity IN ('Special', 'Bonus') THEN e.quantity ELSE 0 END), 0)::bigint \
                        AS other, \
                    COALESCE(STRING_AGG(DISTINCT p.color_identity, ''), '') AS colors \
             FROM collection_entry e \
             JOIN collection c ON c.uuid = e.collection \
             LEFT JOIN printing p ON p.id = e.printing \
             WHERE c.owner = $1 AND NOT e.proxy \
             GROUP BY e.collection"
        );

        let rows = (&mut *tx)
            .fetch_all(statement, vec![Value::Uuid(account.into_inner())])
            .await?;

        let mut summaries: HashMap<CollectionUuid, CollectionSummary> = HashMap::new();
        for row in rows {
            let decode =
                |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
            let collection = CollectionUuid::from_uuid(row.get("collection").map_err(decode)?);
            let colors: String = row.get("colors").map_err(decode)?;
            summaries.insert(
                collection,
                CollectionSummary {
                    cards: row.get("cards").map_err(decode)?,
                    price_eur: row.get("price").map_err(decode)?,
                    rarities: RarityCounts {
                        common: row.get("common").map_err(decode)?,
                        uncommon: row.get("uncommon").map_err(decode)?,
                        rare: row.get("rare").map_err(decode)?,
                        mythic: row.get("mythic").map_err(decode)?,
                        other: row.get("other").map_err(decode)?,
                    },
                    colors: fold_colors(&colors),
                    arts: Vec::new(),
                },
            );
        }

        // The most valuable stacks of every collection in one pass. Ranking inside the
        // statement rather than reading every row and sorting here: a shelf of
        // full collections is hundreds of thousands of stacks, and only two of each
        // ever reach a tile.
        let artwork = format!(
            "SELECT collection, image FROM ( \
                    SELECT e.collection AS collection, \
                           COALESCE(p.image_normal, p.image_small) AS image, \
                           ROW_NUMBER() OVER ( \
                               PARTITION BY e.collection \
                               ORDER BY e.quantity * COALESCE({UNIT_PRICE}, 0) DESC, \
                                        p.name ASC, e.uuid ASC \
                           ) AS rank \
                    FROM collection_entry e \
                    JOIN collection c ON c.uuid = e.collection \
                    JOIN printing p ON p.id = e.printing \
                    WHERE c.owner = $1 AND NOT e.proxy \
                      AND COALESCE(p.image_normal, p.image_small) IS NOT NULL \
                 ) ranked \
                 WHERE rank <= $2 \
                 ORDER BY collection, rank"
        );

        let rows = (&mut *tx)
            .fetch_all(
                artwork,
                vec![Value::Uuid(account.into_inner()), Value::I64(TILE_ARTS)],
            )
            .await?;

        for row in rows {
            let decode =
                |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
            let collection = CollectionUuid::from_uuid(row.get("collection").map_err(decode)?);
            let image: String = row.get("image").map_err(decode)?;
            summaries.entry(collection).or_default().arts.push(image);
        }

        Ok(summaries)
    }
}

/// The colours a heap of identities adds up to
///
/// The database hands over every identity in the collection glued together, which is
/// unordered and full of repeats. What a tile shows is the five letters in the
/// order they are read, so that is what comes back.
fn fold_colors(glued: &str) -> String {
    COLOR_LETTERS
        .into_iter()
        .filter(|letter| glued.contains(*letter))
        .collect()
}

/// The largest page that may be asked for
///
/// A page is meant to be looked at; anything beyond this is a client trying to
/// use the endpoint as an export, which is what the whole rewrite was getting
/// away from.
pub const MAX_LIMIT: u32 = 200;

/// The grade of a stack as a number, best first
///
/// A static fragment, not built from anything a request carries. The order
/// mirrors [`CardCondition`]'s variants, which is the Cardmarket scale.
const CONDITION_RANK: &str = "CASE e.condition \
     WHEN 'Mint' THEN 0 WHEN 'NearMint' THEN 1 WHEN 'Excellent' THEN 2 \
     WHEN 'Good' THEN 3 WHEN 'LightPlayed' THEN 4 WHEN 'Played' THEN 5 ELSE 6 END";

/// What one copy of a stack is worth, in euro cents
///
/// Anything that is not plain cardboard is worth the foil price — Scryfall
/// quotes no separate euro price for an etched foil, so that is the closest it
/// has. Falling back to the ordinary price keeps a foil the catalog has not
/// priced from counting as worthless.
///
/// The one place this rule is written down: the summary above, the statistics
/// in [`super::statistics`] and the sorts below all read it from here, because
/// a collection whose tile, list and statistics disagree about a stack is worse
/// than one that values it slightly differently.
macro_rules! unit_price {
    () => {
        "CASE WHEN e.finish = 'Nonfoil' THEN p.price_eur \
         ELSE COALESCE(p.price_eur_foil, p.price_eur) END"
    };
}

const UNIT_PRICE: &str = unit_price!();

/// What a whole stack is worth, in euro cents, zero for an unpriced one
///
/// [`UNIT_PRICE`] times the copies. Spelled out through the same macro so the
/// two can never come to value a stack differently.
const STACK_VALUE: &str = concat!("(e.quantity * COALESCE(", unit_price!(), ", 0))");

/// What a collection can be ordered by
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum EntrySort {
    /// The order the stacks were filed in
    #[default]
    Filed,
    /// Card name
    Name,
    /// Set, then collector number — the order a binder is in
    Set,
    /// Rarity, commonest first
    Rarity,
    /// Mana value
    ManaValue,
    /// What one copy is worth
    UnitPrice,
    /// What the whole stack is worth
    StackValue,
    /// How many copies the stack holds
    Quantity,
    /// Condition, best first
    Condition,
}

impl EntrySort {
    /// The expression to order by
    ///
    /// Every branch returns a literal, so nothing a caller supplies reaches the
    /// statement as text.
    fn expression(self) -> &'static str {
        match self {
            Self::Filed => "e.uuid",
            Self::Name => "p.name_sort",
            Self::Set => "p.set_code",
            Self::Rarity => "p.rarity_rank",
            Self::ManaValue => "p.mana_value",
            Self::UnitPrice => UNIT_PRICE,
            Self::StackValue => STACK_VALUE,
            Self::Quantity => "e.quantity",
            Self::Condition => CONDITION_RANK,
        }
    }

    /// A second key, where the first one leaves ties that matter
    fn tiebreaker(self) -> Option<&'static str> {
        match self {
            // Within a set, the binder order is the collector number.
            Self::Set => Some("p.collector_number_sort"),
            _ => None,
        }
    }
}

/// What a collection's list is broken into groups by
///
/// The type, mana value and colour keys follow the deck's grouping in the
/// frontend (`deck-grouping.ts`) rule for rule, so a card lands under the same
/// heading in both places; a shared fixture holds the two in step.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum EntryGrouping {
    /// One list, no headings
    #[default]
    None,
    /// The front face's primary card type
    Type,
    /// Mana value, everything from 7 up in one group
    ManaValue,
    /// One colour, multicolour or colourless, by colour identity
    Color,
    /// The set, newest release first
    Set,
    /// The owner's card-wide tags, a stack listed once per tag it carries
    Tag,
}

/// The front face's type line, lower case
macro_rules! front_face {
    () => {
        "lower(split_part(COALESCE(p.type_line, ''), '//', 1))"
    };
}

/// The type a card is filed under, see `primaryType` in the frontend's `card-types.ts`
///
/// Land leads, so a Land Creature is a land; the order of the branches is the
/// order of `TYPE_ORDER` there.
macro_rules! type_key {
    () => {
        concat!(
            "CASE",
            " WHEN ",
            front_face!(),
            " LIKE '%land%' THEN 'land'",
            " WHEN ",
            front_face!(),
            " LIKE '%creature%' THEN 'creature'",
            " WHEN ",
            front_face!(),
            " LIKE '%planeswalker%' THEN 'planeswalker'",
            " WHEN ",
            front_face!(),
            " LIKE '%battle%' THEN 'battle'",
            " WHEN ",
            front_face!(),
            " LIKE '%instant%' THEN 'instant'",
            " WHEN ",
            front_face!(),
            " LIKE '%sorcery%' THEN 'sorcery'",
            " WHEN ",
            front_face!(),
            " LIKE '%enchantment%' THEN 'enchantment'",
            " WHEN ",
            front_face!(),
            " LIKE '%artifact%' THEN 'artifact'",
            " WHEN ",
            front_face!(),
            " LIKE '%conspiracy%' THEN 'conspiracy'",
            " WHEN ",
            front_face!(),
            " LIKE '%dungeon%' THEN 'dungeon'",
            " WHEN ",
            front_face!(),
            " LIKE '%phenomenon%' THEN 'phenomenon'",
            " WHEN ",
            front_face!(),
            " LIKE '%plane%' THEN 'plane'",
            " WHEN ",
            front_face!(),
            " LIKE '%scheme%' THEN 'scheme'",
            " WHEN ",
            front_face!(),
            " LIKE '%vanguard%' THEN 'vanguard'",
            " ELSE 'other' END"
        )
    };
}

/// `type_key!` as a constant
const TYPE_KEY: &str = type_key!();

/// The order type groups are drawn in, `TYPE_GROUP_ORDER` in the frontend
const TYPE_RANK: &str = concat!(
    "array_position(ARRAY['creature', 'planeswalker', 'battle', 'sorcery', 'instant', \
     'artifact', 'enchantment', 'conspiracy', 'dungeon', 'phenomenon', 'plane', 'scheme', \
     'vanguard', 'other', 'land'], ",
    type_key!(),
    ")"
);

/// Mana value rounded half up and capped at 7, `Math.min(Math.round(..), 7)` in the frontend
macro_rules! mana_step {
    () => {
        "LEAST(floor(COALESCE(p.mana_value, 0) + 0.5), 7)::int"
    };
}

/// The colour identity, upper case
macro_rules! identity {
    () => {
        "upper(COALESCE(p.color_identity, ''))"
    };
}

/// The colour bucket, `colorKey` in the frontend's `deck-grouping.ts`
const COLOR_KEY: &str = concat!(
    "CASE (strpos(",
    identity!(),
    ", 'W') > 0)::int + (strpos(",
    identity!(),
    ", 'U') > 0)::int + (strpos(",
    identity!(),
    ", 'B') > 0)::int + (strpos(",
    identity!(),
    ", 'R') > 0)::int + (strpos(",
    identity!(),
    ", 'G') > 0)::int \
     WHEN 0 THEN 'colorless' WHEN 1 THEN CASE \
         WHEN strpos(",
    identity!(),
    ", 'W') > 0 THEN 'W' WHEN strpos(",
    identity!(),
    ", 'U') > 0 THEN 'U' WHEN strpos(",
    identity!(),
    ", 'B') > 0 THEN 'B' WHEN strpos(",
    identity!(),
    ", 'R') > 0 THEN 'R' ELSE 'G' END \
     ELSE 'multicolor' END"
);

/// The key a stack whose printing the catalog does not know is filed under by set
const UNKNOWN_SET: &str = "unknown";

/// The key of the group of stacks without a tag
const UNTAGGED: &str = "untagged";

/// Which card a printing is of: by oracle id, by name where the catalog has none, by the
/// printing itself where the catalog does not know it
macro_rules! card_key {
    ($printing:literal, $filed:literal) => {
        concat!(
            "COALESCE(",
            $printing,
            ".oracle_id::text, ",
            $printing,
            ".name_sort, ",
            $filed,
            ".printing::text)"
        )
    };
}

/// The card of a listed stack, as [`CARD_TAGS`] names it
const CARD_KEY: &str = card_key!("p", "e");

/// The cards that carry a Global tag of the owner of the collection `$1`
///
/// Defines `card_tag (card, tag, tag_name)` for the statement behind it. A tag hangs on the
/// printing it was put on and stands for the whole card, so it is matched by [`CARD_KEY`]: one
/// equality between the stacks of the collection and the tags of its owner, which never reads
/// the other printings of a card nor what other Accounts filed.
pub(super) const CARD_TAGS: &str = concat!(
    "WITH card_tag AS ( \
     SELECT DISTINCT ",
    card_key!("anchor", "a"),
    " AS card, t.uuid AS tag, t.name AS tag_name \
     FROM collection col \
     JOIN deck_tag t ON t.owner = col.owner AND t.deck IS NULL \
     JOIN global_card_tag a ON a.tag = t.uuid \
     LEFT JOIN printing anchor ON anchor.id = a.printing \
     WHERE col.uuid = $1 \
     ) "
);

impl EntryGrouping {
    /// The group a listed row is filed under, `NULL` without a grouping
    ///
    /// Every branch returns a literal or a fixed fragment, so nothing a caller
    /// supplies reaches the statement as text.
    pub(super) fn key(self) -> String {
        match self {
            Self::None => "NULL::text".to_string(),
            Self::Type => TYPE_KEY.to_string(),
            Self::ManaValue => concat!("(", mana_step!(), ")::text").to_string(),
            Self::Color => COLOR_KEY.to_string(),
            Self::Set => format!("COALESCE(p.set_code, '{UNKNOWN_SET}')"),
            Self::Tag => format!("COALESCE(et.tag::text, '{UNTAGGED}')"),
        }
    }

    /// The order the groups are drawn in, ahead of the sort, `None` without a grouping
    ///
    /// A set's release is its earliest printing among the stacks listed: the
    /// catalog keeps no table of sets, and a promo dated apart from its set
    /// must not split the set's group in two.
    fn order(self) -> Option<String> {
        match self {
            Self::None => None,
            Self::Type => Some(format!("{TYPE_RANK} ASC")),
            Self::ManaValue => Some(concat!(mana_step!(), " ASC").to_string()),
            Self::Color => Some(format!(
                "array_position(ARRAY['W', 'U', 'B', 'R', 'G', 'multicolor', 'colorless'], {COLOR_KEY}) ASC"
            )),
            Self::Set => Some(
                "MIN(p.released_at) OVER (PARTITION BY p.set_code) DESC NULLS LAST, \
                 p.set_code ASC NULLS LAST"
                    .to_string(),
            ),
            Self::Tag => Some(
                "et.tag IS NULL ASC, lower(et.tag_name) ASC, et.tag_name ASC, et.tag ASC"
                    .to_string(),
            ),
        }
    }

    /// What the listing reads from besides the stack and its printing
    pub(super) fn joins(self) -> String {
        match self {
            Self::Tag => format!(" LEFT JOIN card_tag et ON et.card = {CARD_KEY}"),
            _ => String::new(),
        }
    }
}

/// Which cards a listing shows by their Global tags, every one while nothing is chosen
#[derive(Debug, Clone, Default)]
pub struct TagFilter {
    /// Cards that carry at least one of these; a tag of another Account is on none
    pub tags: Vec<DeckTagUuid>,
    /// Cards without any, next to those of [`Self::tags`]
    pub untagged: bool,
}

impl TagFilter {
    /// Reads the tags from their uuids separated by commas
    pub fn parse(tags: &str, untagged: bool) -> Result<Self, uuid::Error> {
        let tags = tags
            .split(',')
            .filter(|tag| !tag.is_empty())
            .map(|tag| Uuid::parse_str(tag).map(DeckTagUuid::from_uuid))
            .collect::<Result<_, _>>()?;
        Ok(Self { tags, untagged })
    }

    /// Whether anything is chosen
    pub fn is_active(&self) -> bool {
        self.untagged || !self.tags.is_empty()
    }
}

/// Which page of which collection, in what order
#[derive(Debug, Clone)]
pub struct EntryQuery {
    /// What to break the list into groups by, the first key of the order
    pub group: EntryGrouping,
    /// What to order by, within a group
    pub sort: EntrySort,
    /// Whether to reverse that order
    pub descending: bool,
    /// How many stacks to return
    pub limit: u32,
    /// How many to skip
    ///
    /// Only consulted when there is no [`Self::after`] to start from.
    pub offset: u32,
    /// Continue after this stack rather than counting rows off the front
    ///
    /// Only honoured for [`EntrySort::Filed`], whose key is the primary key
    /// itself. The other orders would need the sort value carried alongside the
    /// key to resume unambiguously, which is a bigger cursor than this.
    pub after: Option<CollectionEntryUuid>,
    /// Free text matched against the card name
    pub search: Option<String>,
    /// Only stacks in this condition
    pub condition: Option<CardCondition>,
    /// Only stacks with this finish
    pub finish: Option<CardFinish>,
    /// Only cards of this rarity
    pub rarity: Option<CardRarity>,
    /// Only stacks of this printing
    ///
    /// What "is this card already filed here" is asked with, so that filing a
    /// card the reader cannot currently see still tops up its stack instead of
    /// starting a second one.
    pub printing: Option<Uuid>,
    /// Only the cards of these Global tags
    pub tags: TagFilter,
}

impl EntryQuery {
    /// What has to be defined ahead of every statement
    fn with(&self) -> &'static str {
        if self.group == EntryGrouping::Tag || self.tags.is_active() {
            CARD_TAGS
        } else {
            ""
        }
    }

    /// Whether this page can be resumed by primary key
    ///
    /// Only the filed order can: it *is* the key order. Sorting by anything
    /// else leaves ties the key alone cannot resume from.
    fn uses_cursor(&self) -> bool {
        self.group == EntryGrouping::None && self.sort == EntrySort::Filed && self.after.is_some()
    }
}

/// What the catalog knows about a listed stack's card
#[derive(Debug, Clone)]
pub struct ListedCard {
    /// The printed name
    pub name: String,
    /// Set code, upper case
    pub set_code: String,
    /// Full set name
    pub set_name: String,
    /// Collector number as printed
    pub collector_number: String,
    /// Language of the printing, as Scryfall's code
    pub lang: String,
    /// Cardmarket's product id, `None` when Cardmarket does not stock it
    pub cardmarket_id: Option<i32>,
    /// How rare the printing is
    pub rarity: CardRarity,
    /// Mana value
    pub mana_value: f64,
    /// Colour identity letters
    pub color_identity: String,
    /// Type line as printed
    pub type_line: String,
    /// Artwork for a list row
    pub image_small: Option<String>,
    /// Artwork for a closer look, which a thumbnail cannot give
    pub image_normal: Option<String>,
    /// The back face's artwork for a list row, `None` for a one-faced card
    pub image_back_small: Option<String>,
    /// The back face's artwork for a closer look
    pub image_back_normal: Option<String>,
    /// Market price in euro cents
    pub price_eur: Option<i64>,
    /// Foil market price in euro cents
    pub price_eur_foil: Option<i64>,
    /// Comma separated finishes this printing exists in
    pub finishes: String,
    /// Whether the card is on the reserved list
    pub reserved: bool,
}

/// One stack, with its card
#[derive(Debug, Clone)]
pub struct ListedEntry {
    /// Primary key
    pub uuid: CollectionEntryUuid,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies this stack holds
    pub quantity: i32,
    /// Condition of the cards
    pub condition: CardCondition,
    /// Finish of the cards
    pub finish: CardFinish,
    /// Whether the cards carry an artist's signature
    pub signed: bool,
    /// What was paid per copy, in euro cents
    pub purchase_price_cents: Option<i64>,
    /// The day the cards were acquired
    pub acquired_at: Option<Date>,
    /// When the stack was filed
    pub created_at: OffsetDateTime,
    /// The card, `None` while the catalog has not caught up with the printing
    pub card: Option<ListedCard>,
    /// The owner's card-wide tags on the card this stack holds
    pub tags: Vec<DeckTagUuid>,
    /// The group this row is listed under, `None` without a grouping
    pub group: Option<String>,
}

/// How much of a collection one group holds, across every page
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GroupTotal {
    /// The group's key, as [`ListedEntry::group`] carries it
    pub key: String,
    /// How many rows are listed under it
    pub stacks: i64,
    /// How many copies those rows hold
    pub copies: i64,
}

/// A page of a collection, and how much there is to page through
#[derive(Debug, Clone)]
pub struct EntryPage {
    /// The stacks on this page
    pub entries: Vec<ListedEntry>,
    /// How many stacks match the filters in total
    ///
    /// Stacks, not cards — this is what the pager counts pages off.
    pub total: i64,
    /// How many copies those stacks hold
    ///
    /// What is actually in the collection: a stack of four counts four. The two
    /// numbers answer different questions, and only this one answers "how many
    /// cards do I have".
    pub total_copies: i64,
    /// How many rows there are to page through
    ///
    /// [`Self::total`], except when grouping by tag lists a stack once per tag.
    pub listed: i64,
    /// The size of every group on this page, in the order they first appear
    pub groups: Vec<GroupTotal>,
    /// What to pass as `after` to continue, `None` at the end or when the sort
    /// order cannot be resumed by key
    pub next_cursor: Option<CollectionEntryUuid>,
}

/// Builds the `WHERE` fragments and the values they bind
///
/// Kept together so the two can never drift apart — a condition added without
/// its value would shift every later placeholder.
struct Filters<'query> {
    /// Sql fragments, joined with `AND`
    clauses: Vec<String>,
    /// The values, in placeholder order
    values: Vec<Value<'query>>,
}

impl<'query> Filters<'query> {
    /// Assembles the filters a query asks for
    ///
    /// `pattern` is passed in rather than built here so that it outlives the
    /// borrow the value list takes of it.
    fn build(
        collection: CollectionUuid,
        query: &'query EntryQuery,
        pattern: &'query Option<String>,
    ) -> Self {
        let mut filters = Self {
            clauses: Vec::new(),
            values: Vec::new(),
        };

        filters.push("e.collection = ", Value::Uuid(collection.into_inner()));
        filters.clauses.push("NOT e.proxy".to_string());

        if let Some(pattern) = pattern {
            filters.push("p.name_sort LIKE ", Value::String(pattern));
        }
        if let Some(condition) = &query.condition {
            filters.push("e.condition = ", Value::String(condition.as_str()));
        }
        if let Some(finish) = &query.finish {
            filters.push("e.finish = ", Value::String(finish.as_str()));
        }
        if let Some(rarity) = &query.rarity {
            filters.push("p.rarity = ", Value::String(rarity.as_str()));
        }
        if let Some(printing) = query.printing {
            filters.push("e.printing = ", Value::Uuid(printing));
        }
        if query.tags.is_active() {
            let clause = filters.tag_clause(&query.tags);
            filters.clauses.push(clause);
        }

        // Resuming by key rather than by counting rows off the front. The
        // uuids are v7, so their order is the order the stacks were filed in,
        // and `(collection, uuid)` is indexed in exactly that order — the page
        // becomes a range scan whose cost does not grow with how deep it sits.
        if let Some(after) = query.after.filter(|_| query.uses_cursor()) {
            let comparison = if query.descending {
                "e.uuid < "
            } else {
                "e.uuid > "
            };
            filters.push(comparison, Value::Uuid(after.into_inner()));
        }

        filters
    }

    /// Adds one comparison and the value it binds
    fn push(&mut self, column: &str, value: Value<'query>) {
        self.values.push(value);
        self.clauses.push(format!("{column}${}", self.values.len()));
    }

    /// The clause for the chosen tags, over the `card_tag` of [`CARD_TAGS`]
    ///
    /// Where the cards without a tag are chosen as well, it leaves out the cards that only have
    /// other tags, which keeps it one join instead of two alternatives checked stack by stack.
    fn tag_clause(&mut self, filter: &TagFilter) -> String {
        let chosen = self.bind(filter.tags.iter().map(|tag| tag.into_inner()));
        if !filter.untagged {
            return format!("{CARD_KEY} IN (SELECT card FROM card_tag WHERE tag IN ({chosen}))");
        }
        let others = if filter.tags.is_empty() {
            String::new()
        } else {
            format!(" GROUP BY card HAVING NOT bool_or(tag IN ({chosen}))")
        };
        format!(
            "NOT EXISTS (SELECT 1 FROM (SELECT card FROM card_tag{others}) other \
             WHERE other.card = {CARD_KEY})"
        )
    }

    /// Binds uuids, answering their placeholders as the body of an `IN` list
    fn bind(&mut self, uuids: impl Iterator<Item = Uuid>) -> String {
        let placeholders: Vec<String> = uuids
            .map(|uuid| {
                self.values.push(Value::Uuid(uuid));
                format!("${}", self.values.len())
            })
            .collect();
        placeholders.join(", ")
    }

    /// The clauses as one `WHERE` body
    fn where_clause(&self) -> String {
        self.clauses.join(" AND ")
    }
}

impl EntryPage {
    /// Reads one page of a collection
    ///
    /// The caller has to have established that the account may see the
    /// collection; this only takes the collection's id.
    #[instrument(name = "EntryPage::read", skip(tx))]
    pub async fn read(
        tx: &mut Transaction,
        collection: CollectionUuid,
        query: &EntryQuery,
    ) -> Result<EntryPage, rorm::Error> {
        // `LIKE` over the folded column, so a search for "aether" finds
        // "Æther Vial". The wildcards are added here rather than by the caller,
        // which also keeps a `%` typed into the search collection from meaning
        // anything.
        let pattern = query
            .search
            .as_deref()
            .map(|search| format!("%{}%", like_literal(&fold_name(search))));

        let filters = Filters::build(collection, query, &pattern);
        let where_clause = filters.where_clause();
        let with = query.with();

        // Stacks and copies in one pass: the pager needs the first, and "how
        // many cards is this" is only ever answered by the second. `sum` is
        // null over no rows, which is zero cards by any reading.
        let (total, total_copies): (i64, i64) = {
            let count = format!(
                "{with}SELECT count(*), coalesce(sum(e.quantity), 0) FROM collection_entry e \
                 LEFT JOIN printing p ON p.id = e.printing WHERE {where_clause}"
            );
            let row = (&mut *tx).fetch_one(count, filters.values.clone()).await?;
            let decode =
                |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());

            (row.get(0).map_err(decode)?, row.get(1).map_err(decode)?)
        };

        let joins = query.group.joins();
        let group_key = query.group.key();

        let mut totals = Vec::new();
        if query.group != EntryGrouping::None {
            let statement = format!(
                "{with}SELECT {group_key} AS group_key, count(*) AS stacks, \
                        coalesce(sum(e.quantity), 0)::bigint AS copies \
                 FROM collection_entry e LEFT JOIN printing p ON p.id = e.printing{joins} \
                 WHERE {where_clause} GROUP BY 1"
            );
            let rows = (&mut *tx)
                .fetch_all(statement, filters.values.clone())
                .await?;
            for row in rows {
                let decode =
                    |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
                totals.push(GroupTotal {
                    key: row.get("group_key").map_err(decode)?,
                    stacks: row.get("stacks").map_err(decode)?,
                    copies: row.get("copies").map_err(decode)?,
                });
            }
        }
        let listed = if query.group == EntryGrouping::None {
            total
        } else {
            totals.iter().map(|group| group.stacks).sum()
        };

        let direction = if query.descending { "DESC" } else { "ASC" };
        let mut order = query
            .group
            .order()
            .map(|order| format!("{order}, "))
            .unwrap_or_default();
        order.push_str(&format!(
            "{} {direction} NULLS LAST",
            query.sort.expression()
        ));
        if let Some(tiebreaker) = query.sort.tiebreaker() {
            order.push_str(&format!(", {tiebreaker} {direction} NULLS LAST"));
        }
        // The primary key closes every order: without it two stacks that tie on
        // the sort key can swap places between two requests, and a reader
        // paging through would see one of them twice and the other never.
        order.push_str(", e.uuid ASC");

        let mut values = filters.values.clone();
        values.push(Value::I64(i64::from(query.limit.min(MAX_LIMIT))));
        // A cursor has already skipped what an offset would count off, and
        // applying both would skip a page twice.
        let offset = if query.uses_cursor() { 0 } else { query.offset };
        values.push(Value::I64(i64::from(offset)));
        let limit_placeholder = values.len() - 1;
        let offset_placeholder = values.len();

        let statement = format!(
            "{with}SELECT e.uuid, e.printing, e.quantity, e.condition, e.finish, e.signed, \
                    e.purchase_price_cents, e.acquired_at, e.created_at, \
                    {group_key} AS group_key, \
                    p.name, p.set_code, p.set_name, p.collector_number, p.rarity, \
                    p.lang, p.cardmarket_id, \
                    p.mana_value, p.color_identity, p.type_line, p.image_small, p.image_normal, \
                    p.image_back_small, p.image_back_normal, \
                    p.price_eur, p.price_eur_foil, p.finishes, p.reserved \
             FROM collection_entry e \
             LEFT JOIN printing p ON p.id = e.printing{joins} \
             WHERE {where_clause} ORDER BY {order} LIMIT ${limit_placeholder} OFFSET ${offset_placeholder}"
        );

        let rows = (&mut *tx).fetch_all(statement, values).await?;

        let on_page: Vec<CollectionEntryUuid> = rows
            .iter()
            .map(|row| {
                row.get("uuid")
                    .map(CollectionEntryUuid::from_uuid)
                    .map_err(|error| rorm::Error::RowError(error.into_owned()))
            })
            .collect::<Result<_, rorm::Error>>()?;
        let tags = read_tags(&mut *tx, collection, &on_page).await?;

        let mut entries = Vec::with_capacity(rows.len());
        for row in rows {
            let decode =
                |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());

            let name: Option<String> = row.get("name").map_err(decode)?;
            let card = match name {
                Some(name) => Some(ListedCard {
                    name,
                    set_code: row.get("set_code").map_err(decode)?,
                    set_name: row.get("set_name").map_err(decode)?,
                    collector_number: row.get("collector_number").map_err(decode)?,
                    lang: row.get("lang").map_err(decode)?,
                    cardmarket_id: row.get("cardmarket_id").map_err(decode)?,
                    rarity: rarity_of(row.get::<String>("rarity").map_err(decode)?.as_str()),
                    mana_value: row.get("mana_value").map_err(decode)?,
                    color_identity: row.get("color_identity").map_err(decode)?,
                    type_line: row.get("type_line").map_err(decode)?,
                    image_small: row.get("image_small").map_err(decode)?,
                    image_normal: row.get("image_normal").map_err(decode)?,
                    image_back_small: row.get("image_back_small").map_err(decode)?,
                    image_back_normal: row.get("image_back_normal").map_err(decode)?,
                    price_eur: row.get("price_eur").map_err(decode)?,
                    price_eur_foil: row.get("price_eur_foil").map_err(decode)?,
                    finishes: row.get("finishes").map_err(decode)?,
                    reserved: row.get("reserved").map_err(decode)?,
                }),
                None => None,
            };

            let uuid = CollectionEntryUuid::from_uuid(row.get("uuid").map_err(decode)?);
            entries.push(ListedEntry {
                tags: tags.get(&uuid).cloned().unwrap_or_default(),
                group: row.get("group_key").map_err(decode)?,
                uuid,
                printing: row.get("printing").map_err(decode)?,
                quantity: row.get("quantity").map_err(decode)?,
                condition: condition_of(row.get::<String>("condition").map_err(decode)?.as_str()),
                finish: finish_of(row.get::<String>("finish").map_err(decode)?.as_str()),
                signed: row.get("signed").map_err(decode)?,
                purchase_price_cents: row.get("purchase_price_cents").map_err(decode)?,
                acquired_at: row.get("acquired_at").map_err(decode)?,
                created_at: row.get("created_at").map_err(decode)?,
                card,
            });
        }

        // Only offered when the page came back full: a short page is the last
        // one, and a cursor pointing past it would only cost a round trip to
        // learn that.
        let next_cursor = (query.group == EntryGrouping::None
            && query.sort == EntrySort::Filed
            && entries.len() as u32 >= query.limit.min(MAX_LIMIT))
        .then(|| entries.last().map(|entry| entry.uuid))
        .flatten();

        let mut groups: Vec<GroupTotal> = Vec::new();
        for entry in &entries {
            let Some(key) = &entry.group else { continue };
            if groups.iter().any(|group| &group.key == key) {
                continue;
            }
            if let Some(group) = totals.iter().find(|group| &group.key == key) {
                groups.push(group.clone());
            }
        }

        Ok(EntryPage {
            entries,
            total,
            total_copies,
            listed,
            groups,
            next_cursor,
        })
    }
}

/// Every Global tag on the cards of a page, grouped by stack
///
/// One statement for the whole page rather than one per stack, and only for the stacks on it.
/// Only the account's Global tags: a collection is not a deck, so nothing local to one can sit
/// on a stack.
async fn read_tags(
    tx: &mut Transaction,
    collection: CollectionUuid,
    entries: &[CollectionEntryUuid],
) -> Result<HashMap<CollectionEntryUuid, Vec<DeckTagUuid>>, rorm::Error> {
    if entries.is_empty() {
        return Ok(HashMap::new());
    }

    let placeholders: Vec<String> = (0..entries.len())
        .map(|at| format!("${}", at + 2))
        .collect();
    let statement = format!(
        "{CARD_TAGS}SELECT e.uuid AS entry, et.tag \
         FROM collection_entry e \
         LEFT JOIN printing p ON p.id = e.printing \
         JOIN card_tag et ON et.card = {CARD_KEY} \
         WHERE e.collection = $1 AND e.uuid IN ({})",
        placeholders.join(", ")
    );

    let mut values = vec![Value::Uuid(collection.into_inner())];
    values.extend(entries.iter().map(|entry| Value::Uuid(entry.into_inner())));

    let rows = (&mut *tx).fetch_all(statement, values).await?;

    let mut grouped: HashMap<CollectionEntryUuid, Vec<DeckTagUuid>> = HashMap::new();
    for row in rows {
        let decode = |error: rorm::db::row::RowError<'_>| rorm::Error::RowError(error.into_owned());
        let entry = CollectionEntryUuid::from_uuid(row.get("entry").map_err(decode)?);
        let tag = DeckTagUuid::from_uuid(row.get("tag").map_err(decode)?);
        grouped.entry(entry).or_default().push(tag);
    }
    Ok(grouped)
}

/// Escapes what `LIKE` would otherwise read as a pattern
///
/// Both wildcards and the escape character itself. A search is a piece of text
/// somebody typed, not a pattern language: `_` has to find an underscore, and
/// backslashes have to be doubled first or escaping the wildcards would be
/// undone by them.
pub(in crate::models) fn like_literal(search: &str) -> String {
    search
        .replace('\\', "\\\\")
        .replace('%', "\\%")
        .replace('_', "\\_")
}

/// Reads a stored condition, defaulting to the commonest grade
pub(in crate::models) fn condition_of(stored: &str) -> CardCondition {
    match stored {
        "Mint" => CardCondition::Mint,
        "Excellent" => CardCondition::Excellent,
        "Good" => CardCondition::Good,
        "LightPlayed" => CardCondition::LightPlayed,
        "Played" => CardCondition::Played,
        "Poor" => CardCondition::Poor,
        _ => CardCondition::NearMint,
    }
}

/// Reads a stored finish, defaulting to the plain one
pub(in crate::models) fn finish_of(stored: &str) -> CardFinish {
    match stored {
        "Foil" => CardFinish::Foil,
        "Etched" => CardFinish::Etched,
        _ => CardFinish::Nonfoil,
    }
}

/// Reads a stored rarity, see [`CardRarity::from_scryfall`]
fn rarity_of(stored: &str) -> CardRarity {
    match stored {
        "Uncommon" => CardRarity::Uncommon,
        "Rare" => CardRarity::Rare,
        "Mythic" => CardRarity::Mythic,
        "Special" => CardRarity::Special,
        "Bonus" => CardRarity::Bonus,
        _ => CardRarity::Common,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_search_carries_no_wildcards_into_the_pattern() {
        assert_eq!(like_literal("bo_lt"), "bo\\_lt");
        assert_eq!(like_literal("100%"), "100\\%");
        assert_eq!(like_literal("back\\slash"), "back\\\\slash");
        assert_eq!(like_literal("\\_"), "\\\\\\_");
        assert_eq!(like_literal("lightning bolt"), "lightning bolt");
    }
}
