use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::stuff::schema::SchemaDateTime;
use galvyn::rorm::fields::types::MaxStr;
use serde::Deserialize;
use serde::Serialize;
use uuid::Uuid;

use crate::http::handler_frontend::decks::history::schema::DeckUndoResponse;
use crate::models::card_attributes::CardCondition;
use crate::models::card_attributes::CardFinish;
use crate::models::card_attributes::CardRarity;
use crate::models::collection::CollectionEntryUuid;
use crate::models::collection::CollectionUuid;
use crate::models::deck::Deck;
use crate::models::deck::DeckCardUuid;
use crate::models::deck::DeckUuid;
use crate::models::deck::DeckZone;
use crate::models::deck::access::DeckRole;
use crate::models::deck::advisor::AdvisorSettings;
use crate::models::deck::advisor::DeckTargets;
use crate::models::deck::advisor::Direction;
use crate::models::deck::advisor::MarkedCard;
use crate::models::deck::advisor::ThemePrefs;
use crate::models::deck::deviation::DeckDeviation;
use crate::models::deck::deviation::DeviationCopies;
use crate::models::deck::deviation::LineDeviation;
use crate::models::deck::folder::DeckFolderUuid;
use crate::models::deck::listing::DeckCommander;
use crate::models::deck::listing::DeckSummary;
use crate::models::deck::listing::ListedDeckCard;
use crate::models::deck::listing::ListedSlot;
use crate::models::deck::sourcing::DeckSourcing;
use crate::models::deck::sourcing::SourcedPrinting;
use crate::models::deck::sourcing::SourcedStack;
use crate::models::deck::sourcing::SourcingCandidate;
use crate::models::deck::sourcing::SourcingSlot;
use crate::models::deck::tag::DeckTag;
use crate::models::deck::tag::DeckTagUuid;
use crate::models::deck::value::DeckValue;
use crate::models::format::BracketRules;
use crate::models::format::ComboRule;
use crate::models::format::CommanderRule;
use crate::models::format::DeckSize;
use crate::models::format::ExtraTurnRule;
use crate::models::format::FormatRules;
use crate::models::visibility::Visibility;
use crate::utils::archon::RoleBans;

/// A deck as its owner sees it
///
/// Anybody else gets it without the owner's share link and folder.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckResponse {
    /// Primary key
    pub uuid: DeckUuid,
    /// The caller's role on the deck, `null` when only its Visibility shows it to them
    pub role: Option<DeckRole>,
    /// Name of the deck
    pub name: MaxStr<255>,
    /// Optional description, e.g. the deck's game plan
    pub description: Option<MaxStr<1024>>,
    /// The format the deck is built for
    pub format: MaxStr<32>,
    /// Who may see the deck
    pub visibility: Visibility,
    /// Secret of the share link, `null` once the link is revoked
    pub share_token: Option<MaxStr<64>>,
    /// The colours the deck may play, `null` for whatever the commander allows
    pub allowed_color_identity: Option<MaxStr<8>>,
    /// Which Commander bracket the deck is built to, `null` when unset
    pub bracket: Option<i16>,
    /// Whether the table agreed to more commanders than the format allows
    pub allow_extra_commanders: bool,
    /// Whether the table agreed to more copies of a card than the format allows
    pub allow_duplicates: bool,
    /// Whether the table agreed to cards the format bans
    pub allow_banned: bool,
    /// How many cards the deck is built to, `null` for the format's rule
    ///
    /// The commanders count toward it, the way the format's own size does.
    pub deck_size: Option<i16>,
    /// When the deck was created
    pub created_at: SchemaDateTime,
    /// The folder the deck is filed in, `null` while it is on no shelf
    pub folder: Option<DeckFolderUuid>,
    /// What undo and redo can do for the owner, never anything for anyone else
    #[serde(flatten)]
    pub undo: DeckUndoResponse,
}

/// What the catalog knows about a card the sourcing view shows
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SourcedPrintingResponse {
    /// The printed name
    pub name: String,
    /// Groups every printing of the same card, which is what a wider match uses
    pub oracle_id: Option<Uuid>,
    /// Set code, upper case
    pub set_code: String,
    /// Full set name
    pub set_name: String,
    /// Collector number as printed
    pub collector_number: String,
    /// Language of the printing
    pub lang: String,
    /// Cardmarket's id of the product this printing is sold as
    pub cardmarket_id: Option<i32>,
    /// Artwork for a list row
    pub image_small: Option<String>,
    /// Artwork for a tile, which a row-sized scan is too small for
    pub image_normal: Option<String>,
    /// What a copy costs, in euro cents
    pub price_eur_cents: Option<i64>,
    /// What a foil copy costs, in euro cents
    pub price_eur_foil_cents: Option<i64>,
}

/// One slot of the deck list, as the sourcing view sees it
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SourcingSlotResponse {
    /// Primary key of the slot
    pub uuid: DeckCardUuid,
    /// Scryfall's id of the printing the list asks for
    pub printing: Uuid,
    /// How many copies it asks for
    pub quantity: i32,
    /// Which zone the slot sits in
    pub zone: DeckZone,
    /// Whether the list asks for foils
    pub foil: bool,
    /// What the catalog knows, `None` for a printing it has not caught up with
    pub card: Option<SourcedPrintingResponse>,
}

/// One stack lying in the deck's own collection
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SourcedStackResponse {
    /// Primary key of the stack
    pub uuid: CollectionEntryUuid,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies the stack holds
    pub quantity: i32,
    /// Condition of the cards
    pub condition: CardCondition,
    /// Finish of the cards
    pub finish: CardFinish,
    /// The collection they were taken out of, `None` if they were bought into
    /// it or are Proxies
    pub origin: Option<CollectionUuid>,
    /// Whether the stack holds Proxies rather than real cards
    pub proxy: bool,
    /// What that collection is called, `None` once it is gone
    pub origin_name: Option<String>,
    /// Its marker colour
    pub origin_color: Option<String>,
    /// Its marker pictogram
    pub origin_icon: Option<String>,
    /// What the catalog knows about the printing
    pub card: Option<SourcedPrintingResponse>,
}

/// What lies in a Physical deck, as an Editor reads it
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PhysicalDeckResponse {
    /// The stacks, oldest first, empty for a deck without a Physical deck
    pub stacks: Vec<PhysicalStackResponse>,
}

/// One stack lying in a Physical deck, without the collection it came from
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PhysicalStackResponse {
    /// Primary key of the stack
    pub uuid: CollectionEntryUuid,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies the stack holds
    pub quantity: i32,
    /// Condition of the cards
    pub condition: CardCondition,
    /// Finish of the cards
    pub finish: CardFinish,
    /// Whether the stack holds Proxies rather than real cards
    pub proxy: bool,
    /// What the catalog knows about the printing
    pub card: Option<SourcedPrintingResponse>,
}

impl From<Vec<SourcedStack>> for PhysicalDeckResponse {
    fn from(stacks: Vec<SourcedStack>) -> Self {
        Self {
            stacks: stacks
                .into_iter()
                .map(|stack| PhysicalStackResponse {
                    uuid: stack.uuid,
                    printing: stack.printing,
                    quantity: stack.quantity,
                    condition: stack.condition,
                    finish: stack.finish,
                    proxy: stack.proxy,
                    card: stack.card.map(SourcedPrintingResponse::from),
                })
                .collect(),
        }
    }
}

/// One stack elsewhere in the account that could fill a slot
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SourcingCandidateResponse {
    /// Primary key of the stack
    pub uuid: CollectionEntryUuid,
    /// The collection it lies in
    pub collection: CollectionUuid,
    /// What that collection is called
    pub collection_name: String,
    /// Its marker colour
    pub collection_color: String,
    /// Its marker pictogram
    pub collection_icon: String,
    /// The deck it stands for, so taking from another deck is visibly that
    pub collection_deck: Option<DeckUuid>,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies the stack holds
    pub quantity: i32,
    /// Condition of the cards
    pub condition: CardCondition,
    /// Finish of the cards
    pub finish: CardFinish,
    /// What the catalog knows about the printing
    pub card: SourcedPrintingResponse,
}

/// Everything the sourcing view is drawn from
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckSourcingResponse {
    /// The collection the deck's Physical deck is stored as, `None` while the
    /// deck has none
    pub physical_deck: Option<CollectionUuid>,
    /// What the list asks for
    pub slots: Vec<SourcingSlotResponse>,
    /// What is in the Physical deck
    pub filed: Vec<SourcedStackResponse>,
    /// What could still be taken from elsewhere
    pub candidates: Vec<SourcingCandidateResponse>,
}

/// Request to move copies out of a collection and into the Physical deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TakeDeckCardsRequest {
    /// The stack to take them from
    pub entry: CollectionEntryUuid,
    /// How many copies to take
    pub quantity: i32,
}

/// Request to sort copies out of the Physical deck back into a collection on the shelf
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReturnDeckCardsRequest {
    /// The stack in the Physical deck to take them from
    pub entry: CollectionEntryUuid,
    /// How many copies to sort back
    pub quantity: i32,
    /// Where to put them, `None` to use where they came from
    pub target: Option<CollectionUuid>,
}

/// Request to throw a stack out of the Physical deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DiscardDeckCardsRequest {
    /// The stack in the Physical deck
    pub entry: CollectionEntryUuid,
}

/// Request to put Proxies into the Physical deck for a Deck entry
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PutDeckProxiesRequest {
    /// The Deck entry whose printing and finish the Proxies stand for
    pub slot: DeckCardUuid,
    /// How many Proxies to put in
    pub quantity: i32,
}

/// Request to replace Proxies in the Physical deck with real copies out of a
/// collection
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReplaceDeckProxyRequest {
    /// The Proxy stack in the Physical deck
    pub proxy: CollectionEntryUuid,
    /// The stack in a collection the real copies come from
    pub entry: CollectionEntryUuid,
    /// How many Proxies to replace
    pub quantity: i32,
}

/// Request to take the Physical deck apart
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TakeApartPhysicalDeckRequest {
    /// Where real cards without a usable origin go; needed only when there are
    /// such cards
    pub target: Option<CollectionUuid>,
}

/// What taking the Physical deck apart moved
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TakeApartPhysicalDeckResponse {
    /// How many real cards went back into collections
    pub returned: u32,
}

/// Request to record copies bought straight into the Physical deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FillDeckCollectionRequest {
    /// The one slot to fill, `None` for every slot of the deck
    pub slot: Option<DeckCardUuid>,
}

/// What recording bought copies came to
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FillDeckCollectionResponse {
    /// How many copies were filed as being in the deck
    pub filed: u32,
}

/// Request to file a deck into a folder, or onto no shelf at all
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetDeckFolderRequest {
    /// The folder to file it in, `null` to take it off every shelf
    pub folder: Option<DeckFolderUuid>,
}

impl From<SourcedPrinting> for SourcedPrintingResponse {
    fn from(card: SourcedPrinting) -> Self {
        Self {
            name: card.name,
            oracle_id: card.oracle_id,
            set_code: card.set_code,
            set_name: card.set_name,
            collector_number: card.collector_number,
            lang: card.lang,
            cardmarket_id: card.cardmarket_id,
            image_small: card.image_small,
            image_normal: card.image_normal,
            price_eur_cents: card.price_eur,
            price_eur_foil_cents: card.price_eur_foil,
        }
    }
}

impl From<SourcingSlot> for SourcingSlotResponse {
    fn from(slot: SourcingSlot) -> Self {
        Self {
            uuid: slot.uuid,
            printing: slot.printing,
            quantity: slot.quantity,
            zone: slot.zone,
            foil: slot.foil,
            card: slot.card.map(SourcedPrintingResponse::from),
        }
    }
}

impl From<SourcedStack> for SourcedStackResponse {
    fn from(stack: SourcedStack) -> Self {
        Self {
            uuid: stack.uuid,
            printing: stack.printing,
            quantity: stack.quantity,
            condition: stack.condition,
            finish: stack.finish,
            origin: stack.origin,
            proxy: stack.proxy,
            origin_name: stack.origin_name,
            origin_color: stack.origin_color,
            origin_icon: stack.origin_icon,
            card: stack.card.map(SourcedPrintingResponse::from),
        }
    }
}

impl From<SourcingCandidate> for SourcingCandidateResponse {
    fn from(candidate: SourcingCandidate) -> Self {
        Self {
            uuid: candidate.uuid,
            collection: candidate.collection,
            collection_name: candidate.collection_name,
            collection_color: candidate.collection_color,
            collection_icon: candidate.collection_icon,
            collection_deck: candidate.collection_deck,
            printing: candidate.printing,
            quantity: candidate.quantity,
            condition: candidate.condition,
            finish: candidate.finish,
            card: SourcedPrintingResponse::from(candidate.card),
        }
    }
}

impl DeckSourcingResponse {
    /// Puts the three lists and the Physical deck into one answer
    pub fn new(sourcing: DeckSourcing, physical_deck: Option<CollectionUuid>) -> Self {
        Self {
            physical_deck,
            slots: sourcing
                .slots
                .into_iter()
                .map(SourcingSlotResponse::from)
                .collect(),
            filed: sourcing
                .filed
                .into_iter()
                .map(SourcedStackResponse::from)
                .collect(),
            candidates: sourcing
                .candidates
                .into_iter()
                .map(SourcingCandidateResponse::from)
                .collect(),
        }
    }
}

/// What a deck is worth, in euro cents
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckValuesResponse {
    /// The List value: every copy the main deck, command zone, companion and
    /// sideboard ask for at its printing's price, Proxies or not
    pub list_value_cents: i64,
    /// What the Physical deck holds, `null` for a deck without one
    pub physical: Option<PhysicalDeckValueResponse>,
}

/// What the Physical deck of a deck holds
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PhysicalDeckValueResponse {
    /// The Physical value: the real cards at their own printing's price, in euro cents
    pub physical_value_cents: i64,
    /// What buying the printings the Proxies stand for would cost, in euro cents
    pub proxy_replacement_cents: i64,
    /// How many Proxies lie in it
    pub proxies: i64,
}

impl From<DeckValue> for DeckValuesResponse {
    fn from(value: DeckValue) -> Self {
        Self {
            list_value_cents: value.list,
            physical: value.physical.map(|physical| PhysicalDeckValueResponse {
                physical_value_cents: physical.real,
                proxy_replacement_cents: physical.proxy_replacement,
                proxies: physical.proxies,
            }),
        }
    }
}

/// Copies of one printing and finish lying in the Physical deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeviationCopiesResponse {
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies
    pub quantity: i32,
    /// Their finish
    pub finish: CardFinish,
    /// Whether they are Proxies
    pub proxy: bool,
    /// What the catalog knows about the printing
    pub card: Option<SourcedPrintingResponse>,
}

/// What the Physical deck holds for one Deck entry
///
/// The entry lacks `missing` copies, holds `in_deck` of its own printing and
/// finish (`proxies` of them Proxies) and stands in for the rest with
/// `other_printing`; `surplus` copies of its card are one too many.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct LineDeviationResponse {
    /// The Deck entry
    pub entry: DeckCardUuid,
    /// Copies of the listed printing and finish in the deck, up to the count
    /// the entry asks for, Proxies included
    pub in_deck: i32,
    /// How many of `in_deck` are Proxies
    pub proxies: i32,
    /// Copies of the same card in another printing or finish, standing in for
    /// copies the entry still lacks
    pub other_printing: Vec<DeviationCopiesResponse>,
    /// Copies the entry asks for that nothing in the deck stands in for
    pub missing: i32,
    /// Copies of the entry's card beyond what the list asks for
    pub surplus: i32,
}

/// The Deviation between the deck list and its Physical deck
///
/// One line per Deck entry of the main deck, Commander, Companion and
/// sideboard; the maybe board never counts. A deck without a Physical deck has
/// no Deviation: no lines and nothing off the list.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckDeviationResponse {
    /// Whether the deck has a Physical deck
    pub has_physical_deck: bool,
    /// What the Physical deck holds for each counted Deck entry
    pub entries: Vec<LineDeviationResponse>,
    /// Copies in the deck whose card no counted Deck entry names
    pub not_on_list: Vec<DeviationCopiesResponse>,
}

impl From<DeviationCopies> for DeviationCopiesResponse {
    fn from(copies: DeviationCopies) -> Self {
        Self {
            printing: copies.printing,
            quantity: copies.quantity,
            finish: copies.finish,
            proxy: copies.proxy,
            card: copies.card.map(SourcedPrintingResponse::from),
        }
    }
}

impl From<LineDeviation> for LineDeviationResponse {
    fn from(line: LineDeviation) -> Self {
        Self {
            entry: line.entry,
            in_deck: line.in_deck,
            proxies: line.proxies,
            other_printing: line
                .other_printing
                .into_iter()
                .map(DeviationCopiesResponse::from)
                .collect(),
            missing: line.missing,
            surplus: line.surplus,
        }
    }
}

impl From<Option<DeckDeviation>> for DeckDeviationResponse {
    fn from(deviation: Option<DeckDeviation>) -> Self {
        let has_physical_deck = deviation.is_some();
        let deviation = deviation.unwrap_or_default();
        Self {
            has_physical_deck,
            entries: deviation
                .lines
                .into_iter()
                .map(LineDeviationResponse::from)
                .collect(),
            not_on_list: deviation
                .not_on_list
                .into_iter()
                .map(DeviationCopiesResponse::from)
                .collect(),
        }
    }
}

/// Request to create a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct CreateDeckRequest {
    /// Name of the deck
    pub name: MaxStr<255>,
    /// Optional description
    pub description: Option<MaxStr<1024>>,
    /// The format to build for
    pub format: MaxStr<32>,
    /// Who may see the deck
    pub visibility: Visibility,
    /// The colours as the letters `WUBRG`, `null` or left out to follow the
    /// commander
    ///
    /// Lets a clone take over its original's colours in its created Deck
    /// change instead of a Deck change of its own.
    #[serde(default)]
    pub colors: Option<MaxStr<8>>,
}

/// Request to rename a deck, change its description or its format
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct UpdateDeckRequest {
    /// Name of the deck
    pub name: MaxStr<255>,
    /// Optional description
    pub description: Option<MaxStr<1024>>,
    /// The format to build for
    pub format: MaxStr<32>,
}

/// Request to change who may see a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetDeckVisibilityRequest {
    /// The visibility to switch to
    pub visibility: Visibility,
}

/// Request to overrule which colours a deck may play
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetDeckColorsRequest {
    /// The colours as the letters `WUBRG`, or `null` to follow the commander
    pub colors: Option<MaxStr<8>>,
}

/// Request to say which Commander bracket a deck is built to
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetDeckBracketRequest {
    /// The bracket, one to five, or `null` to leave it unsaid
    pub bracket: Option<i16>,
}

/// Request to record the house rules a deck is played under
///
/// The whole Rule 0 form, colours included, so saving it is one Deck change.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetDeckRuleZeroRequest {
    /// The colours as the letters `WUBRG`, `null` or left out to follow the
    /// commander
    #[serde(default)]
    pub colors: Option<MaxStr<8>>,
    /// Whether the table agreed to more than the format's commanders
    pub allow_extra_commanders: bool,
    /// Whether the table agreed to multiple copies of a card
    pub allow_duplicates: bool,
    /// Whether the table agreed to cards the format bans
    pub allow_banned: bool,
    /// How many cards the deck is built to, `null` for the format's rule
    pub deck_size: Option<i16>,
}

/// One reader's advisor settings for one deck
///
/// The same fields as [`SetAdvisorSettingsRequest`]: a settings document is
/// the same document going in and coming out. Two named types rather than one
/// reused so the generated client names request and response separately.
#[derive(Debug, Clone, Default, Serialize, Deserialize, JsonSchema)]
pub struct AdvisorSettingsResponse {
    /// Which themes to argue for and which to avoid
    pub themes: ThemePrefs,
    /// The shape the deck is graded against, where it was moved
    pub targets: DeckTargets,
    /// The restriction on what may be suggested at all, `null` for the whole pool
    pub pool_query: Option<MaxStr<512>>,
    /// Cards the advisor must never offer
    pub ignored: Vec<MarkedCard>,
    /// Cards the advisor must never propose cutting
    pub kept: Vec<MarkedCard>,
    /// Whether the reader has been through the advisor's questions
    pub setup_done: bool,
    /// Goals the reader chose after playing the deck
    pub directions: Vec<Direction>,
    /// When to next ask how the deck played, `null` when nothing is pending
    pub debrief_at: Option<SchemaDateTime>,
}

impl From<AdvisorSettings> for AdvisorSettingsResponse {
    fn from(settings: AdvisorSettings) -> Self {
        Self {
            themes: settings.themes,
            targets: settings.targets,
            pool_query: settings.pool_query,
            ignored: settings.ignored,
            kept: settings.kept,
            setup_done: settings.setup_done,
            directions: settings.directions,
            debrief_at: settings.debrief_at,
        }
    }
}

/// Request to replace a deck's advisor settings
///
/// Whole-document, not per-field: every writer today (ignoring a card,
/// dragging a corridor, pinning a theme) already rewrites its own slice of
/// this, so a `PATCH` per field would buy nothing.
///
/// `pool_query` is a plain string here rather than [`MaxStr`] like everywhere
/// else in this document: the handler trims it and turns an empty result into
/// `None` before it becomes the bounded type, so the length that is actually
/// checked is the trimmed one.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetAdvisorSettingsRequest {
    /// Which themes to argue for and which to avoid
    pub themes: ThemePrefs,
    /// The shape the deck is graded against, where it was moved
    pub targets: DeckTargets,
    /// The restriction on what may be suggested at all, blank for the whole pool
    pub pool_query: Option<String>,
    /// Cards the advisor must never offer
    pub ignored: Vec<MarkedCard>,
    /// Cards the advisor must never propose cutting
    pub kept: Vec<MarkedCard>,
    /// Whether the reader has been through the advisor's questions
    pub setup_done: bool,
    /// Goals the reader chose after playing the deck, at most eight
    #[serde(default)]
    pub directions: Vec<Direction>,
    /// When to next ask how the deck played, `null` when nothing is pending
    #[serde(default)]
    pub debrief_at: Option<SchemaDateTime>,
}

/// What a Commander bracket asks of a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BracketRulesResponse {
    /// Which bracket, one to five
    pub number: u8,
    /// The slug the client turns into a name
    pub slug: String,
    /// How many Game Changers may be played, `null` for no limit
    pub max_game_changers: Option<u8>,
    /// How many of those may be Permanent Fast Mana, `null` for no limit
    pub max_fast_mana: Option<u8>,
    /// Whether mass land denial is expected to stay out
    pub mass_land_denial: bool,
    /// How much extra-turn play the bracket tolerates
    pub extra_turns: ExtraTurnRule,
    /// How much combo play the bracket tolerates
    pub combos: ComboRule,
}

/// The freshly minted secret of a deck's share link
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct RotateDeckShareTokenResponse {
    /// The new secret — every link handed out before this call stopped working
    pub share_token: MaxStr<64>,
}

/// What a format asks of a deck built for it
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FormatRulesResponse {
    /// The slug, matching Scryfall's `legalities` keys
    pub slug: String,
    /// How many cards the deck holds
    pub deck_size: DeckSize,
    /// How many copies of one card may be played, ignoring basic lands
    pub max_copies: u8,
    /// Whether a commander is required, and how many
    pub commander: CommanderRule,
    /// How many cards the sideboard may hold, zero when the format has none
    pub sideboard: u8,
    /// Whether the deck's colours follow its commander unless overruled
    pub color_identity_locked: bool,
    /// Whether a deck in this format claims one of the brackets
    pub has_brackets: bool,
    /// The cards this format bans from a zone rather than from the deck
    pub role_bans: RoleBansResponse,
}

/// The cards a format bans from a zone rather than from the deck
///
/// A card banned outright is simply not in `legal_formats`, which the catalog
/// answers per printing. These cannot be answered there: the same card is
/// legal in the ninety-nine and illegal in the command zone, so the question
/// is about where it sits and only the deck knows that. Every list is empty
/// for a format that bans nothing this way, which today is every format but
/// Archon.
#[derive(Debug, Clone, Default, Serialize, Deserialize, JsonSchema)]
pub struct RoleBansResponse {
    /// Cards that may not be a commander, by name
    pub commander: Vec<String>,
    /// Cards that may not be one of a pair of partnered commanders, by name
    ///
    /// Alone they are legal commanders — only the second seat is the problem.
    pub partner: Vec<String>,
    /// Cards that may not be the companion, by name
    pub companion: Vec<String>,
    /// Commander pairs that may not sit in the command zone together
    ///
    /// Each entry is the two names, both of them legal commanders apart.
    pub pairings: Vec<Vec<String>>,
}

/// The formats a deck can be built for, and the Commander brackets
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ListFormatsResponse {
    /// One entry per format
    pub formats: Vec<FormatRulesResponse>,
    /// The five Commander brackets, in order
    pub brackets: Vec<BracketRulesResponse>,
}

/// What the catalog knows about a deck card's printing
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckCardCatalogResponse {
    /// The printed name
    pub name: String,
    /// Groups every printing of the same card, which is what a copy limit counts
    pub oracle_id: Option<Uuid>,
    /// Set code, upper case
    pub set_code: String,
    /// Full set name
    pub set_name: String,
    /// Collector number as printed
    pub collector_number: String,
    /// Language of the printing, as Scryfall's code
    pub lang: String,
    /// Cardmarket's id of the product this printing is sold as
    pub cardmarket_id: Option<i32>,
    /// How rare the printing is
    pub rarity: CardRarity,
    /// Mana value
    pub mana_value: f64,
    /// Mana cost as printed, faces joined by ` // `
    pub mana_cost: String,
    /// Colour identity as the letters `WUBRG`
    pub color_identity: String,
    /// Type line as printed
    pub type_line: String,
    /// The formats this printing is legal in, of the ones the catalog tracks
    ///
    /// Only a "legal" set: a format missing here may be banned, restricted or
    /// simply not offered, which the client tells apart via Scryfall when it
    /// needs the reason.
    pub legal_formats: Vec<String>,
    /// Artwork for a list row
    pub image_small: Option<String>,
    /// Artwork for a closer look
    pub image_normal: Option<String>,
    /// The back face's artwork for a list row
    ///
    /// `None` unless the card is photographed twice: a transform card, a modal
    /// double-faced card, a battle. A split card or an adventure prints both
    /// halves on one side, so there is nothing to turn over.
    pub image_back_small: Option<String>,
    /// The back face's artwork for a closer look
    pub image_back_normal: Option<String>,
    /// Market price in euro cents
    pub price_eur_cents: Option<i64>,
    /// Foil market price in euro cents
    pub price_eur_foil_cents: Option<i64>,
    /// The finishes this printing exists in, as Scryfall spells them
    pub finishes: Vec<String>,
    /// The colours the card can produce, as the letters `WUBRGC`
    ///
    /// What a mana base is counted with: sources of each colour against the
    /// pips the deck asks for.
    pub produced_mana: Vec<String>,
    /// Whether Wizards lists the card as a Game Changer
    ///
    /// The curated list behind the Commander brackets, refreshed with the
    /// catalog. A deck's bracket is checked against how many of these it plays.
    pub game_changer: bool,
    /// Whether the card is a Game Changer of the Permanent Fast Mana category
    ///
    /// Brackets 3 and 4 cap these apart from the other Game Changers.
    pub fast_mana: bool,
    /// Whether the card denies lands en masse
    ///
    /// Derived from the rules text when the catalog is synced, not stored as
    /// the text itself. Brackets 1 to 4 play none of these, so the legality
    /// band checks a claimed bracket against it. Detection errs toward
    /// silence: a card the patterns miss raises no warning, which is the
    /// right way for a warning to fail.
    pub mass_land_denial: bool,
    /// Whether the card takes extra turns, which brackets 1 to 3 play only one of
    ///
    /// Derived like [`Self::mass_land_denial`], with the same caveat.
    pub extra_turns: bool,
    /// Whether the card is on the reserved list
    pub reserved: bool,
}

/// One slot of a deck, with the card it holds
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckCardResponse {
    /// Primary key
    pub uuid: DeckCardUuid,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies this slot holds
    pub quantity: i32,
    /// Which zone the slot sits in
    pub zone: DeckZone,
    /// Whether the copies in this slot are the foil ones
    pub foil: bool,
    /// The card, as far as the catalog knows it
    pub card: Option<DeckCardCatalogResponse>,
    /// The tags put on this slot
    pub tags: Vec<DeckTagUuid>,
}

/// An etiquette put on a deck's cards
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckTagResponse {
    /// Primary key
    pub uuid: DeckTagUuid,
    /// The deck it is local to, `null` for one offered on every deck
    pub deck: Option<DeckUuid>,
    /// What the tag is called
    pub name: MaxStr<64>,
    /// The colour it is drawn in
    pub color: MaxStr<16>,
    /// The icon drawn inside its colour marker
    pub icon: MaxStr<32>,
}

/// Everything a deck's card list draws
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ListDeckCardsResponse {
    /// The slots, in the order they were added
    pub cards: Vec<DeckCardResponse>,
    /// The tags that can be put on them
    pub tags: Vec<DeckTagResponse>,
}

/// A card to put into a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct AddDeckCardRequest {
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies to put in
    pub quantity: i32,
    /// Which zone it goes into
    pub zone: DeckZone,
    /// Whether the copies are the foil ones, `null` for the ordinary ones
    #[serde(default)]
    pub foil: Option<bool>,
}

/// Request to change some of a slot's fields, leaving the rest alone
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct UpdateDeckCardRequest {
    /// Scryfall's id of the printing — send this to sleeve a different print
    #[serde(default)]
    pub printing: Option<Uuid>,
    /// The new count, zero removes the Deck entry
    #[serde(default)]
    pub quantity: Option<i32>,
    /// The zone to move it to
    #[serde(default)]
    pub zone: Option<DeckZone>,
    /// Whether the copies in this slot are the foil ones
    #[serde(default)]
    pub foil: Option<bool>,
}

/// Copies of a Deck entry to give up for another card in the same zone
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SwapDeckCardRequest {
    /// How many copies leave the entry and how many of the other card come in
    pub quantity: i32,
    /// Scryfall's id of the printing coming in
    pub printing: Uuid,
    /// Whether the incoming copies are the foil ones, `null` for the ordinary ones
    #[serde(default)]
    pub foil: Option<bool>,
}

/// Copies of a Deck entry to move to another zone
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct MoveDeckCardRequest {
    /// How many copies move
    pub quantity: i32,
    /// The zone they move to
    pub zone: DeckZone,
}

/// A decklist to write into a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ImportDeckCardsRequest {
    /// The cards to put in
    pub cards: Vec<AddDeckCardRequest>,
    /// Whether the cards add to the deck, replace it or fill it up for the advisor
    pub mode: ImportMode,
}

/// How an import writes its cards into a deck
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub enum ImportMode {
    /// A decklist the owner pasted, linked or copied from another deck, added
    /// to what is there
    Add,
    /// A decklist that throws away what is in the deck first
    ///
    /// Gives every slot a new id, so anything hanging off those ids is lost.
    /// That is right for "this decklist is the deck now" and wrong for
    /// everything else, which is why it is the caller's decision.
    Replace,
    /// The cards the advisor suggested to fill the deck up with, added to
    /// what is there
    Fill,
}

/// What an import wrote
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ImportDeckCardsResponse {
    /// How many slots were added
    pub added: u32,
}

/// A link to a deck on another site
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReadDeckUrlRequest {
    /// The link, as it was copied out of the address bar
    pub url: MaxStr<512>,
}

/// One card of a decklist read off another site
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReadDeckCardResponse {
    /// How many copies
    pub quantity: i32,
    /// The card's name, to be placed in the catalog by the client
    pub name: String,
    /// The set it was printed in, when the site says
    pub set_code: Option<String>,
    /// The collector number, when the site says
    pub collector_number: Option<String>,
    /// Whether the list asks for the foil copies
    pub foil: bool,
    /// Which zone it sits in
    pub zone: DeckZone,
}

/// A decklist read off another site
///
/// Deliberately not written to any deck: the cards are placed in the catalog by
/// the client, exactly as a pasted list is, so both ways of importing end in
/// the same place.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReadDeckUrlResponse {
    /// What the deck is called there
    pub name: String,
    /// The format it is built for, as the site spells it
    pub format: Option<String>,
    /// The cards
    pub cards: Vec<ReadDeckCardResponse>,
}

/// One commander at the head of a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckCommanderResponse {
    /// The printed name
    pub name: String,
    /// Artwork for a tile
    pub image_small: Option<String>,
    /// Artwork for a wider tile
    pub image_normal: Option<String>,
    /// The illustration alone, in landscape, for a tile wider than a card is
    pub image_art_crop: Option<String>,
    /// Colour identity as the letters `WUBRG`
    pub color_identity: String,
}

/// A deck as the list of decks shows it
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DeckOverviewResponse {
    /// The deck itself
    pub deck: DeckResponse,
    /// How many cards sit in the deck proper, the sideboard aside
    pub cards: i64,
    /// The List value in euro cents: the main deck, command zone, companion
    /// and sideboard at the price of each printing and finish, Proxies or not
    pub price_eur_cents: i64,
    /// How many Proxies lie in the deck's Physical deck, `null` for a Viewer
    pub proxies: Option<i64>,
    /// The commanders, in the order they were put in
    pub commanders: Vec<DeckCommanderResponse>,
}

/// Request to create a tag on a deck
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct CreateDeckTagRequest {
    /// What the tag is called
    pub name: MaxStr<64>,
    /// The colour it is drawn in
    pub color: MaxStr<16>,
    /// The icon drawn inside its colour marker
    pub icon: MaxStr<32>,
    /// Whether assignments follow the card through every deck and printing
    pub global: bool,
}

/// Request to rename a tag, change its marker or change which decks it is offered on
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct UpdateDeckTagRequest {
    /// What the tag is called
    pub name: MaxStr<64>,
    /// The colour it is drawn in
    pub color: MaxStr<16>,
    /// The icon drawn inside its colour marker
    pub icon: MaxStr<32>,
    /// Whether assignments follow the card through every deck and printing
    pub global: bool,
}

/// The deck as its owner sees it
impl From<Deck> for DeckResponse {
    fn from(deck: Deck) -> Self {
        Self {
            uuid: deck.uuid,
            role: Some(DeckRole::Owner),
            name: deck.name,
            description: deck.description,
            format: deck.format,
            visibility: deck.visibility,
            share_token: deck.share_token,
            allowed_color_identity: deck.allowed_color_identity,
            bracket: deck.bracket,
            allow_extra_commanders: deck.allow_extra_commanders,
            allow_duplicates: deck.allow_duplicates,
            allow_banned: deck.allow_banned,
            deck_size: deck.deck_size,
            folder: deck.folder,
            created_at: SchemaDateTime(deck.created_at),
            undo: DeckUndoResponse::default(),
        }
    }
}

impl DeckResponse {
    /// The deck as an Account with `role` sees it
    ///
    /// Only the owner sees the share link and the folder it filed the deck in.
    pub fn seen_as(self, role: Option<DeckRole>) -> Self {
        match role {
            Some(DeckRole::Owner) => Self { role, ..self },
            Some(DeckRole::Editor | DeckRole::Viewer) | None => Self {
                role,
                share_token: None,
                folder: None,
                ..self
            },
        }
    }
}

impl From<&'static FormatRules> for FormatRulesResponse {
    fn from(rules: &'static FormatRules) -> Self {
        Self {
            slug: rules.slug.to_owned(),
            deck_size: rules.deck_size,
            max_copies: rules.max_copies,
            commander: rules.commander,
            sideboard: rules.sideboard,
            color_identity_locked: rules.color_identity_locked,
            has_brackets: rules.has_brackets,
            // Filled in by the handler for the one format that has any: they
            // are fetched rather than declared, so they are not the static
            // table's to carry.
            role_bans: RoleBansResponse::default(),
        }
    }
}

impl From<&RoleBans> for RoleBansResponse {
    fn from(bans: &RoleBans) -> Self {
        Self {
            commander: bans.commander.clone(),
            partner: bans.partner.clone(),
            companion: bans.companion.clone(),
            pairings: bans.pairings.iter().map(|pair| pair.to_vec()).collect(),
        }
    }
}

impl From<&'static BracketRules> for BracketRulesResponse {
    fn from(rules: &'static BracketRules) -> Self {
        Self {
            number: rules.number,
            slug: rules.slug.to_owned(),
            max_game_changers: rules.max_game_changers,
            max_fast_mana: rules.max_fast_mana,
            mass_land_denial: rules.mass_land_denial,
            extra_turns: rules.extra_turns,
            combos: rules.combos,
        }
    }
}

impl From<ListedDeckCard> for DeckCardCatalogResponse {
    fn from(card: ListedDeckCard) -> Self {
        Self {
            name: card.name,
            oracle_id: card.oracle_id,
            set_code: card.set_code,
            set_name: card.set_name,
            collector_number: card.collector_number,
            lang: card.lang,
            cardmarket_id: card.cardmarket_id,
            rarity: card.rarity,
            mana_value: card.mana_value,
            mana_cost: card.mana_cost,
            color_identity: card.color_identity,
            type_line: card.type_line,
            legal_formats: split_list(&card.legal_formats),
            image_small: card.image_small,
            image_normal: card.image_normal,
            image_back_small: card.image_back_small,
            image_back_normal: card.image_back_normal,
            price_eur_cents: card.price_eur,
            price_eur_foil_cents: card.price_eur_foil,
            finishes: split_list(&card.finishes),
            produced_mana: card.produced_mana.chars().map(String::from).collect(),
            game_changer: card.game_changer,
            fast_mana: card.fast_mana,
            mass_land_denial: card.mass_land_denial,
            extra_turns: card.extra_turns,
            reserved: card.reserved,
        }
    }
}

impl From<ListedSlot> for DeckCardResponse {
    fn from(slot: ListedSlot) -> Self {
        Self {
            uuid: slot.uuid,
            printing: slot.printing,
            quantity: slot.quantity,
            zone: slot.zone,
            foil: slot.foil,
            card: slot.card.map(DeckCardCatalogResponse::from),
            tags: slot.tags,
        }
    }
}

impl From<DeckTag> for DeckTagResponse {
    fn from(tag: DeckTag) -> Self {
        Self {
            uuid: tag.uuid,
            deck: tag.deck,
            name: tag.name,
            color: tag.color,
            icon: tag.icon,
        }
    }
}

/// Split a comma-joined catalog column into its parts
fn split_list(joined: &str) -> Vec<String> {
    joined
        .split(',')
        .filter(|part| !part.is_empty())
        .map(str::to_owned)
        .collect()
}

impl DeckOverviewResponse {
    /// Put a deck and what was read about it together
    ///
    /// A deck the summary has no row for is one without cards, which is what a
    /// deck looks like right after it was created.
    pub fn new(deck: Deck, summary: Option<DeckSummary>) -> Self {
        let summary = summary.unwrap_or_default();
        Self {
            deck: DeckResponse::from(deck),
            cards: summary.cards,
            price_eur_cents: summary.price_eur,
            proxies: Some(summary.proxies),
            commanders: summary
                .commanders
                .into_iter()
                .map(DeckCommanderResponse::from)
                .collect(),
        }
    }
}

impl From<DeckCommander> for DeckCommanderResponse {
    fn from(commander: DeckCommander) -> Self {
        Self {
            name: commander.name,
            image_small: commander.image_small,
            image_normal: commander.image_normal,
            image_art_crop: commander.image_art_crop,
            color_identity: commander.color_identity,
        }
    }
}
