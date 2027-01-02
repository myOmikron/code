//! Decks, their card slots and the zones those sit in
//!
//! Deck *legality* is deliberately absent from this module. Banlists change
//! monthly and Standard rotates, so a stored verdict is a lie waiting to
//! happen. The database keeps cards and a format slug; whether that adds up to
//! a legal deck is computed against the current card catalog, which lives in
//! the client.

use std::collections::HashMap;
use std::str::FromStr;

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::re_exports::time::OffsetDateTime;
use galvyn::rorm;
use galvyn::rorm::conditions::Condition;
use galvyn::rorm::conditions::DynamicCollection;
use galvyn::rorm::db::transaction::Transaction;
use galvyn::rorm::fields::types::ForeignModelByField;
use galvyn::rorm::fields::types::MaxStr;
use galvyn::rorm::prelude::ForeignModel;
use serde::Deserialize;
use serde::Serialize;
use service_bootstrap::custom_db_enum;
use tracing::instrument;
use uuid::Uuid;

use crate::models::account::AccountUuid;
use crate::models::collection::Collection;
use crate::models::collection::CollectionAccess;
use crate::models::collection::CollectionEntry;
use crate::models::collection::CollectionInsert;
use crate::models::collection::CollectionUuid;
use crate::models::collection::MoveOutcome;
use crate::models::collection::db::CollectionEntryModel;
use crate::models::collection::db::CollectionModel;
use crate::models::deck::collaborator::DeckCollaborator;
use crate::models::deck::db::DeckCardInsertPatch;
use crate::models::deck::db::DeckCardModel;
use crate::models::deck::db::DeckInsertPatch;
use crate::models::deck::db::DeckModel;
use crate::models::deck::db::GlobalCardTagModel;
use crate::models::deck::folder::DeckFolder;
use crate::models::deck::folder::DeckFolderUuid;
use crate::models::deck::history::DeckChangeKind;
use crate::models::deck::history::DeckDifference;
use crate::models::deck::history::DeckHistory;
use crate::models::deck::tag::DeckTag;
use crate::models::format::has_brackets;
use crate::models::share::generate_share_token;
use crate::models::visibility::Visibility;

pub mod access;
pub mod advisor;
pub mod collaborator;
pub(in crate::models) mod db;
pub mod deviation;
pub mod discovery;
pub mod folder;
pub mod history;
pub mod listing;
pub mod proxies;
pub mod sourcing;
pub mod tag;
pub mod value;

/// How many card slots go into one `INSERT`
///
/// A slot binds five parameters and Postgres takes 65535 per statement, so this
/// is far below the limit and still writes any decklist in one round trip.
const BULK_INSERT_CHUNK: usize = 4096;

/// The zone a [`DeckCard`] sits in
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
pub enum DeckZone {
    /// The main deck
    Main,
    /// The sideboard
    Side,
    /// The command zone — one card, or two for Partner decks
    Commander,
    /// The companion slot
    Companion,
    /// Considered but not currently in the deck
    Maybe,
}
custom_db_enum! {
    enum: DeckZone,
    variants: [Main, Side, Commander, Companion, Maybe],
}

/// Outcome of taking a deck's Physical deck apart
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TakeApartOutcome {
    /// The deck has no Physical deck any more
    TakenApart {
        /// How many real cards went back into collections
        returned: u32,
    },
    /// A real card has nowhere to go: no usable origin and no target, or the
    /// target is no collection on the owner's shelf
    Unplaceable,
    /// The deck is gone, or it is not this account's to touch
    Denied,
}

/// Outcome of deleting a deck
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DeleteDeckOutcome {
    /// The deck is gone, Proxies and all
    Deleted,
    /// Its Physical deck still holds real cards; it has to be taken apart first
    HoldsCards,
    /// The deck is gone, or it is not this account's to touch
    Denied,
}

/// The colour stored for a Physical deck, which no list ever shows
const PHYSICAL_DECK_COLOR: &str = "indigo";

/// The pictogram stored for a Physical deck, which no list ever shows
const PHYSICAL_DECK_ICON: &str = "deckbox";

/// A deck built for a specific format
#[derive(Debug, Clone)]
pub struct Deck {
    /// Primary key
    pub uuid: DeckUuid,

    /// Name of the deck
    pub name: MaxStr<255>,

    /// Optional description, e.g. the deck's game plan
    pub description: Option<MaxStr<1024>>,

    /// The owner of the deck
    pub owner: AccountUuid,

    /// The format this deck is built for, matching Scryfall's `legalities` keys
    pub format: MaxStr<32>,

    /// Who may see this deck
    pub visibility: Visibility,

    /// Secret of the share link, `None` once the link is revoked
    pub share_token: Option<MaxStr<64>>,

    /// The colours the deck may play, `None` for whatever the commander allows
    pub allowed_color_identity: Option<MaxStr<8>>,

    /// Which Commander bracket the deck is built to, `None` when unset
    pub bracket: Option<i16>,

    /// Whether the table agreed to more commanders than the format allows
    pub allow_extra_commanders: bool,

    /// Whether the table agreed to more copies of a card than the format allows
    pub allow_duplicates: bool,

    /// Whether the table agreed to cards the format bans
    pub allow_banned: bool,

    /// How many cards the deck is built to, `None` for the format's rule
    ///
    /// The commanders count toward it, the way [`DeckSize`] counts them.
    ///
    /// [`DeckSize`]: crate::models::format::DeckSize
    pub deck_size: Option<i16>,

    /// The folder the deck is filed in, `None` while it is on no shelf
    pub folder: Option<DeckFolderUuid>,

    /// The point in time the deck was created
    pub created_at: OffsetDateTime,
}

/// Wrapper for the primary key of the [`Deck`] model.
/// To have better distinguishable types.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, JsonSchema, Hash, Eq, PartialEq)]
pub struct DeckUuid(Uuid);

impl DeckUuid {
    /// Get the underlying UUID type
    pub fn into_inner(self) -> Uuid {
        self.0
    }

    /// Create a new `DeckUuid` from a `ForeignModel<DeckModel>`
    pub(in crate::models) fn new_from_field(field: ForeignModel<DeckModel>) -> Self {
        Self(field.0)
    }

    /// Wrap a uuid read back from a hand-written query
    ///
    /// Only for [`listing`], which reads rows the query builder never saw and
    /// so cannot hand over the wrapper itself.
    pub(in crate::models) fn from_uuid(uuid: Uuid) -> Self {
        Self(uuid)
    }
}

/// Reads a deck's id out of text, which is what a link to one holds
impl FromStr for DeckUuid {
    type Err = uuid::Error;

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        Ok(Self(Uuid::parse_str(value)?))
    }
}

/// Data for creating a new [`Deck`]
#[derive(Debug)]
pub struct DeckInsert {
    /// Name of the deck
    pub name: MaxStr<255>,
    /// Optional description
    pub description: Option<MaxStr<1024>>,
    /// The format the deck is built for
    pub format: MaxStr<32>,
    /// Who may see the deck
    pub visibility: Visibility,
    /// The colours the deck may play, `None` for whatever the commander allows
    pub allowed_color_identity: Option<MaxStr<8>>,
}

/// Outcome of an operation on a deck that not everybody may perform
///
/// [`Self::Denied`] covers "no such deck" and "not this account's to touch"
/// alike, see [`crate::models::collection::CollectionAccess`] and
/// [`Deck::authorize`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DeckAccess<T = ()> {
    /// The operation was allowed; carries whatever it produced
    Granted(T),
    /// The deck is gone, or it is not this account's to touch
    Denied,
}

impl<T> DeckAccess<T> {
    /// Whether the operation was allowed
    pub fn is_granted(&self) -> bool {
        matches!(self, Self::Granted(_))
    }

    /// The operation's result, or `None` when it was denied
    pub fn granted(self) -> Option<T> {
        match self {
            Self::Granted(value) => Some(value),
            Self::Denied => None,
        }
    }
}

impl Deck {
    /// Fetch every deck an account owns, alphabetically
    ///
    /// The primary key breaks ties, so the order is total and a renamed deck
    /// does not jump somewhere else in the list.
    #[instrument(name = "Deck::get_all_for_account", skip(tx))]
    pub async fn get_all_for_account(
        tx: &mut Transaction,
        account: AccountUuid,
    ) -> Result<Vec<Deck>, rorm::Error> {
        let decks = rorm::query(&mut *tx, DeckModel)
            .condition(DeckModel.owner.equals(account.into_inner()))
            .order_asc(DeckModel.name)
            .order_asc(DeckModel.uuid)
            .all()
            .await?;
        Ok(decks.into_iter().map(Deck::from).collect())
    }

    /// Fetch a deck if `viewer` is allowed to see it
    ///
    /// Everybody sees a public deck; its owner and its Collaborators see it
    /// whatever its Visibility. Returns `None` both for "does not exist" and
    /// "not visible", for the same reason as
    /// [`crate::models::collection::Collection::get_visible`].
    #[instrument(name = "Deck::get_visible", skip(tx))]
    pub async fn get_visible(
        tx: &mut Transaction,
        uuid: DeckUuid,
        viewer: Option<AccountUuid>,
    ) -> Result<Option<Deck>, rorm::Error> {
        let deck = rorm::query(&mut *tx, DeckModel)
            .condition(DeckModel.uuid.equals(uuid.0))
            .optional()
            .await?;
        let Some(deck) = deck.map(Deck::from) else {
            return Ok(None);
        };

        if deck.visibility == Visibility::Public {
            return Ok(Some(deck));
        }
        let Some(viewer) = viewer else {
            return Ok(None);
        };
        let role = deck.role_of(&mut *tx, viewer).await?;
        Ok(role.map(|_| deck))
    }

    /// Fetch a deck by the secret in its share link
    ///
    /// The visibility is part of the condition, so a token left over on a deck
    /// that is private again does not resolve.
    #[instrument(name = "Deck::get_by_share_token", skip(tx, token))]
    pub async fn get_by_share_token(
        tx: &mut Transaction,
        token: &MaxStr<64>,
    ) -> Result<Option<Deck>, rorm::Error> {
        let deck = rorm::query(&mut *tx, DeckModel)
            .condition(rorm::and![
                DeckModel.share_token.equals(Some(token)),
                DeckModel.visibility.equals(Visibility::Unlisted),
            ])
            .optional()
            .await?;
        Ok(deck.map(Deck::from))
    }

    /// Create a new, empty deck
    #[instrument(name = "Deck::create", skip(tx))]
    pub async fn create(
        tx: &mut Transaction,
        owner: AccountUuid,
        insert: DeckInsert,
    ) -> Result<Deck, rorm::Error> {
        let deck = rorm::insert(&mut *tx, DeckModel)
            .single(&DeckInsertPatch {
                uuid: Uuid::now_v7(),
                name: insert.name,
                description: insert.description,
                owner: ForeignModelByField(owner.into_inner()),
                format: insert.format,
                visibility: insert.visibility,
                share_token: match insert.visibility {
                    Visibility::Unlisted => Some(generate_share_token()),
                    Visibility::Private | Visibility::Public => None,
                },
                allowed_color_identity: insert.allowed_color_identity,
                bracket: None,
                // A new deck is played by the format's rules until a table says
                // otherwise.
                allow_extra_commanders: false,
                allow_duplicates: false,
                allow_banned: false,
                deck_size: None,
                // A new deck stands on no shelf. Filing it is a decision about
                // a deck that already exists, and asking for one up front would
                // be a question in front of every new deck.
                folder: None,
            })
            .await?;
        Ok(Deck::from(deck))
    }

    /// Update a deck's metadata
    ///
    /// Changing the format is allowed even when it makes the deck illegal —
    /// the frontend reports violations, it does not prevent the edit.
    #[instrument(name = "Deck::update", skip(tx))]
    pub async fn update(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        name: MaxStr<255>,
        description: Option<MaxStr<1024>>,
        format: MaxStr<32>,
    ) -> Result<DeckAccess, rorm::Error> {
        let brackets = has_brackets(&format);
        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.name, name)
            .set(DeckModel.description, description)
            .set(DeckModel.format, format)
            .condition(owned_by(uuid, owner))
            .await?;

        // A deck moved to a format without brackets drops the claim it made in
        // the one it came from: the picker is gone from that page, so a claim
        // left behind is one nobody can take back off — and it would still be
        // read out on the deck's public tile.
        if affected > 0 && !brackets {
            rorm::update(&mut *tx, DeckModel)
                .set(DeckModel.bracket, None)
                .condition(owned_by(uuid, owner))
                .await?;
        }

        Ok(access(affected, ()))
    }

    /// Overrule which colours the deck may play, or go back to the commander's
    ///
    /// `None` hands the decision back to the commander zone.
    #[instrument(name = "Deck::set_allowed_color_identity", skip(tx))]
    pub async fn set_allowed_color_identity(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        colors: Option<MaxStr<8>>,
    ) -> Result<DeckAccess, rorm::Error> {
        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.allowed_color_identity, colors)
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, ()))
    }

    /// Set which Commander bracket the deck is built to
    ///
    /// `None` clears it. Nothing is checked here: which bracket a deck belongs
    /// in is its builder's claim, and the client says where the claim and the
    /// cards disagree.
    #[instrument(name = "Deck::set_bracket", skip(tx))]
    pub async fn set_bracket(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        bracket: Option<i16>,
    ) -> Result<DeckAccess, rorm::Error> {
        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.bracket, bracket)
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, ()))
    }

    /// Record the house rules the deck is played under
    ///
    /// All four at once: they are one agreement, edited as one. `deck_size` of
    /// `None` hands the count back to the format. Nothing is checked here
    /// either — what a table agreed to is not the service's to second-guess.
    #[instrument(name = "Deck::set_rule_zero", skip(tx))]
    pub async fn set_rule_zero(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        allow_extra_commanders: bool,
        allow_duplicates: bool,
        allow_banned: bool,
        deck_size: Option<i16>,
    ) -> Result<DeckAccess, rorm::Error> {
        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.allow_extra_commanders, allow_extra_commanders)
            .set(DeckModel.allow_duplicates, allow_duplicates)
            .set(DeckModel.allow_banned, allow_banned)
            .set(DeckModel.deck_size, deck_size)
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, ()))
    }

    /// The collection the deck's Physical deck is stored as, `None` while it
    /// has none
    ///
    /// ADR 0007 keeps the Physical deck stored as a collection of the deck's
    /// own; to everybody outside this module it is part of the deck.
    #[instrument(name = "Deck::collection", skip(tx))]
    pub async fn collection(
        tx: &mut Transaction,
        uuid: DeckUuid,
    ) -> Result<Option<Collection>, rorm::Error> {
        let collection = rorm::query(&mut *tx, CollectionModel)
            .condition(CollectionModel.deck.equals(Some(uuid.into_inner())))
            .optional()
            .await?;
        Ok(collection.map(Collection::from))
    }

    /// The deck's Physical deck, created if the deck has none yet
    ///
    /// What putting a card into a deck goes through: the Physical deck comes
    /// into being with the first card, nobody switches it on.
    #[instrument(name = "Deck::physical_deck_or_create", skip(tx))]
    pub async fn physical_deck_or_create(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
    ) -> Result<DeckAccess<Collection>, rorm::Error> {
        let deck = rorm::query(&mut *tx, DeckModel)
            .condition(owned_by(uuid, owner))
            .optional()
            .await?;
        let Some(deck) = deck else {
            return Ok(DeckAccess::Denied);
        };

        if let Some(existing) = Self::collection(&mut *tx, uuid).await? {
            return Ok(DeckAccess::Granted(existing));
        }

        let collection = Collection::create(
            &mut *tx,
            owner,
            CollectionInsert {
                name: deck.name,
                description: MaxStr::new(String::new())
                    .unwrap_or_else(|_| unreachable!("the empty string fits everywhere")),
                color: MaxStr::new(PHYSICAL_DECK_COLOR.to_owned())
                    .unwrap_or_else(|_| unreachable!("{PHYSICAL_DECK_COLOR} is below 16")),
                icon: MaxStr::new(PHYSICAL_DECK_ICON.to_owned())
                    .unwrap_or_else(|_| unreachable!("{PHYSICAL_DECK_ICON} is below 32")),
                deck: Some(uuid),
                // Never shared: what is shared about a deck is its list, and
                // that has a link of its own.
                visibility: Visibility::Private,
                folder: None,
            },
        )
        .await?;

        Ok(match collection {
            CollectionAccess::Granted(collection) => DeckAccess::Granted(collection),
            CollectionAccess::Denied => DeckAccess::Denied,
        })
    }

    /// Take the deck's Physical deck apart
    ///
    /// Every real card goes back to the collection it came from, or into
    /// `target` when it remembers none (it was bought into the deck, or its
    /// collection was deleted since). Proxies are thrown away. Afterwards the
    /// deck has no Physical deck. All or nothing: when a single card cannot be placed, the answer
    /// says so and the caller must not commit what was moved so far.
    #[instrument(name = "Deck::take_apart", skip(tx))]
    pub async fn take_apart(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        target: Option<CollectionUuid>,
    ) -> Result<TakeApartOutcome, rorm::Error> {
        let owned = rorm::query(&mut *tx, DeckModel.uuid)
            .condition(owned_by(uuid, owner))
            .optional()
            .await?;
        if owned.is_none() {
            return Ok(TakeApartOutcome::Denied);
        }
        let Some(collection) = Self::collection(&mut *tx, uuid).await? else {
            return Ok(TakeApartOutcome::TakenApart { returned: 0 });
        };
        if let Some(target) = target
            && !Collection::is_on_shelf(&mut *tx, target, owner).await?
        {
            return Ok(TakeApartOutcome::Unplaceable);
        }

        let stacks =
            CollectionEntry::get_all_in_collection(&mut *tx, owner, collection.uuid).await?;
        let mut returned = 0;
        for stack in stacks.into_iter().filter(|stack| !stack.proxy) {
            let Some(into) = stack.origin.or(target) else {
                return Ok(TakeApartOutcome::Unplaceable);
            };
            match CollectionEntry::move_copies(
                &mut *tx,
                owner,
                stack.uuid,
                stack.quantity,
                into,
                None,
            )
            .await?
            {
                MoveOutcome::Moved { .. } => {}
                MoveOutcome::Denied | MoveOutcome::TooFewCopies => {
                    return Ok(TakeApartOutcome::Unplaceable);
                }
            }
            returned += u32::try_from(stack.quantity).unwrap_or(0);
        }

        rorm::delete(&mut *tx, CollectionModel)
            .condition(CollectionModel.uuid.equals(collection.uuid.into_inner()))
            .await?;
        Ok(TakeApartOutcome::TakenApart { returned })
    }

    /// Remove the deck's Physical deck once its last card or Proxy has left it
    ///
    /// What every call that takes something out of the Physical deck ends
    /// with, in the same transaction: a Physical deck without cards is gone, just
    /// as before the first card went in. A card the list does not name still
    /// counts as content.
    #[instrument(name = "Deck::remove_physical_deck_if_empty", skip(tx))]
    pub async fn remove_physical_deck_if_empty(
        tx: &mut Transaction,
        uuid: DeckUuid,
    ) -> Result<(), rorm::Error> {
        let Some(collection) = Self::collection(&mut *tx, uuid).await? else {
            return Ok(());
        };
        let content = rorm::query(&mut *tx, CollectionEntryModel.uuid)
            .condition(
                CollectionEntryModel
                    .collection
                    .equals(collection.uuid.into_inner()),
            )
            .optional()
            .await?;
        if content.is_none() {
            rorm::delete(&mut *tx, CollectionModel)
                .condition(CollectionModel.uuid.equals(collection.uuid.into_inner()))
                .await?;
        }
        Ok(())
    }

    /// File a deck into one of the account's folders, or onto no shelf at all
    ///
    /// Filing is about the list of decks staying readable, the archive
    /// included. Everything the deck holds stays where it is, its collection
    /// included: a deck put away is still a deck with cards in it.
    ///
    /// The folder is checked against the same account, so a deck cannot be
    /// filed onto somebody else's shelf.
    #[instrument(name = "Deck::set_folder", skip(tx))]
    pub async fn set_folder(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        folder: Option<DeckFolderUuid>,
    ) -> Result<DeckAccess, rorm::Error> {
        if let Some(folder) = folder
            && !DeckFolder::belongs_to(&mut *tx, owner, folder).await?
        {
            return Ok(DeckAccess::Denied);
        }

        let affected = rorm::update(&mut *tx, DeckModel)
            .set(
                DeckModel.folder,
                folder.map(|folder| ForeignModelByField(folder.into_inner())),
            )
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, ()))
    }

    /// Set a deck's visibility
    ///
    /// Switching to [`Visibility::Unlisted`] mints a share token; switching away
    /// revokes it, so every link handed out so far stops working.
    #[instrument(name = "Deck::set_visibility", skip(tx))]
    pub async fn set_visibility(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
        visibility: Visibility,
    ) -> Result<DeckAccess, rorm::Error> {
        let share_token = match visibility {
            Visibility::Unlisted => Some(generate_share_token()),
            Visibility::Private | Visibility::Public => None,
        };

        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.visibility, visibility)
            .set(DeckModel.share_token, share_token)
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, ()))
    }

    /// Mint a fresh share token, invalidating every link handed out so far
    #[instrument(name = "Deck::rotate_share_token", skip(tx))]
    pub async fn rotate_share_token(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
    ) -> Result<DeckAccess<MaxStr<64>>, rorm::Error> {
        let token = generate_share_token();
        let affected = rorm::update(&mut *tx, DeckModel)
            .set(DeckModel.share_token, Some(token.clone()))
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(access(affected, token))
    }

    /// Hand an account's public decks over to another owner
    ///
    /// What keeps a decklist readable after the account that built it is gone.
    /// Only the decks at [`Visibility::Public`] move: an unlisted or private
    /// deck was never anybody else's to read, so it leaves with its owner.
    ///
    /// They land unfiled, since a folder belongs to the account going away and
    /// the cascade is about to take it, and without Collaborators, so nobody
    /// edits a deck its builder left. Their Deck histories do not come along,
    /// see [`DeckHistory::introduce`]. Returns how many decks moved.
    #[instrument(name = "Deck::hand_over_public", skip(tx))]
    pub async fn hand_over_public(
        tx: &mut Transaction,
        owner: AccountUuid,
        new_owner: AccountUuid,
    ) -> Result<u64, rorm::Error> {
        let decks: Vec<DeckUuid> = rorm::query(&mut *tx, (DeckModel.uuid,))
            .condition(rorm::and![
                DeckModel.owner.equals(owner.into_inner()),
                DeckModel.visibility.equals(Visibility::Public),
            ])
            .all()
            .await?
            .into_iter()
            .map(|(uuid,)| DeckUuid(uuid))
            .collect();

        for chunk in decks.chunks(BULK_INSERT_CHUNK) {
            rorm::update(&mut *tx, DeckModel)
                .set(DeckModel.owner, ForeignModelByField(new_owner.into_inner()))
                .set(DeckModel.folder, None)
                .condition(DynamicCollection::or_unchecked(
                    chunk
                        .iter()
                        .map(|deck| DeckModel.uuid.equals(deck.0).boxed())
                        .collect(),
                ))
                .await?;
            DeckCollaborator::remove_all(&mut *tx, chunk).await?;
            DeckHistory::introduce(&mut *tx, chunk).await?;
        }
        Ok(decks.len() as u64)
    }

    /// Delete a deck, its list and its Physical deck
    ///
    /// Deleting a deck never deletes the owner's cards: while its Physical deck
    /// holds a real card, the deck stays and has to be taken apart first.
    /// Proxies are no cards and go with the deck.
    #[instrument(name = "Deck::delete", skip(tx))]
    pub async fn delete(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: DeckUuid,
    ) -> Result<DeleteDeckOutcome, rorm::Error> {
        if let Some(collection) = Self::collection(&mut *tx, uuid).await?
            && collection.owner == owner
        {
            let real = rorm::query(&mut *tx, CollectionEntryModel.uuid)
                .condition(rorm::and![
                    CollectionEntryModel
                        .collection
                        .equals(collection.uuid.into_inner()),
                    CollectionEntryModel.proxy.equals(false),
                ])
                .optional()
                .await?;
            if real.is_some() {
                return Ok(DeleteDeckOutcome::HoldsCards);
            }
        }

        let affected = rorm::delete(&mut *tx, DeckModel)
            .condition(owned_by(uuid, owner))
            .await?;
        Ok(if affected > 0 {
            DeleteDeckOutcome::Deleted
        } else {
            DeleteDeckOutcome::Denied
        })
    }
}

/// Turn a statement's affected-row count into a [`DeckAccess`]
fn access<T>(affected: u64, value: T) -> DeckAccess<T> {
    if affected > 0 {
        DeckAccess::Granted(value)
    } else {
        DeckAccess::Denied
    }
}

/// Condition matching a deck only when `account` owns it
fn owned_by(uuid: DeckUuid, account: AccountUuid) -> impl Condition<'static> {
    rorm::and![
        DeckModel.uuid.equals(uuid.0),
        DeckModel.owner.equals(account.into_inner()),
    ]
}

impl From<DeckModel> for Deck {
    fn from(value: DeckModel) -> Self {
        Self {
            uuid: DeckUuid(value.uuid),
            name: value.name,
            description: value.description,
            owner: AccountUuid::new_from_field(value.owner),
            format: value.format,
            visibility: value.visibility,
            share_token: value.share_token,
            allowed_color_identity: value.allowed_color_identity,
            bracket: value.bracket,
            allow_extra_commanders: value.allow_extra_commanders,
            allow_duplicates: value.allow_duplicates,
            allow_banned: value.allow_banned,
            deck_size: value.deck_size,
            folder: value.folder.map(DeckFolderUuid::new_from_field),
            created_at: value.created_at,
        }
    }
}

/// One card slot of a [`Deck`]
#[derive(Debug, Clone)]
pub struct DeckCard {
    /// Primary key
    pub uuid: DeckCardUuid,
    /// The deck this card belongs to
    pub deck: DeckUuid,
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies of this card the zone holds
    pub quantity: i32,
    /// Which zone the card sits in
    pub zone: DeckZone,
    /// Whether the copies in this slot are the foil ones
    pub foil: bool,
}

/// Wrapper for the primary key of the [`DeckCard`] model.
/// To have better distinguishable types.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, JsonSchema, Hash, Eq, PartialEq)]
pub struct DeckCardUuid(Uuid);

impl DeckCardUuid {
    /// Get the underlying UUID type
    pub fn into_inner(self) -> Uuid {
        self.0
    }

    /// Wrap a uuid read back from a hand-written query
    ///
    /// Only for [`super::deck::listing`], which reads rows the query builder
    /// never saw and so cannot hand over the wrapper itself.
    pub(in crate::models) fn from_uuid(uuid: Uuid) -> Self {
        Self(uuid)
    }
}

/// The fields of a [`DeckCard`] a partial update may change
///
/// `None` leaves a field alone.
#[derive(Debug, Clone, Default)]
pub struct DeckCardPatch {
    /// Scryfall's id of the printing — set to sleeve a different print
    pub printing: Option<Uuid>,
    /// How many copies the slot holds
    pub quantity: Option<i32>,
    /// Which zone the card sits in
    pub zone: Option<DeckZone>,
    /// Whether the copies in this slot are the foil ones
    pub foil: Option<bool>,
}

/// What tells the Deck entries of one deck apart
///
/// A deck holds at most one Deck entry per key, which the database enforces.
/// Every edit that would make two entries alike merges them instead, so a key
/// names exactly one entry, which is what a Deck change identifies it by.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct DeckEntryKey {
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// Which zone the entry sits in
    pub zone: DeckZone,
    /// Whether the copies are the foil ones
    pub foil: bool,
}

/// One card slot to write into a [`Deck`]
#[derive(Debug, Clone)]
pub struct DeckCardInsert {
    /// Scryfall's id of the printing
    pub printing: Uuid,
    /// How many copies of this card the zone holds
    pub quantity: i32,
    /// Which zone the card sits in
    pub zone: DeckZone,
    /// Whether the copies in this slot are the foil ones
    pub foil: bool,
}

impl DeckCardInsert {
    /// The key the inserted Deck entry is told apart by
    pub fn key(&self) -> DeckEntryKey {
        DeckEntryKey {
            printing: self.printing,
            zone: self.zone,
            foil: self.foil,
        }
    }
}

impl DeckCard {
    /// The key this Deck entry is told apart by
    pub fn key(&self) -> DeckEntryKey {
        DeckEntryKey {
            printing: self.printing,
            zone: self.zone,
            foil: self.foil,
        }
    }

    /// Fetch every card of a deck, in the order the slots were added
    ///
    /// Ordered by the primary key alone, which is v7 and therefore insertion
    /// order. Grouping by zone is left to the client on purpose: sorting by the
    /// `zone` column would order the groups alphabetically (Commander,
    /// Companion, Main, Maybe, Side), which is not how a decklist reads, and
    /// SQL cannot be given the gameplay order without a second definition of it
    /// living next to the enum.
    #[instrument(name = "DeckCard::get_all_in_deck", skip(tx))]
    pub async fn get_all_in_deck(
        tx: &mut Transaction,
        deck: DeckUuid,
    ) -> Result<Vec<DeckCard>, rorm::Error> {
        let cards = rorm::query(&mut *tx, DeckCardModel)
            .condition(DeckCardModel.deck.equals(deck.0))
            .order_asc(DeckCardModel.uuid)
            .all()
            .await?;
        Ok(cards.into_iter().map(DeckCard::from).collect())
    }

    /// Fetch a single card slot of a deck
    #[instrument(name = "DeckCard::get", skip(tx))]
    pub async fn get(
        tx: &mut Transaction,
        deck: DeckUuid,
        uuid: DeckCardUuid,
    ) -> Result<Option<DeckCard>, rorm::Error> {
        let card = rorm::query(&mut *tx, DeckCardModel)
            .condition(rorm::and![
                DeckCardModel.uuid.equals(uuid.0),
                DeckCardModel.deck.equals(deck.0),
            ])
            .optional()
            .await?;
        Ok(card.map(DeckCard::from))
    }

    /// The Deck entry of a deck with this key, `None` while it holds none
    async fn find_alike(
        tx: &mut Transaction,
        deck: DeckUuid,
        key: DeckEntryKey,
    ) -> Result<Option<DeckCard>, rorm::Error> {
        let card = rorm::query(&mut *tx, DeckCardModel)
            .condition(rorm::and![
                DeckCardModel.deck.equals(deck.0),
                DeckCardModel.printing.equals(key.printing),
                DeckCardModel.zone.equals(key.zone),
                DeckCardModel.foil.equals(key.foil),
            ])
            .optional()
            .await?;
        Ok(card.map(DeckCard::from))
    }

    /// Set how many copies a Deck entry holds
    async fn set_quantity(
        tx: &mut Transaction,
        uuid: DeckCardUuid,
        quantity: i32,
    ) -> Result<(), rorm::Error> {
        rorm::update(&mut *tx, DeckCardModel)
            .set(DeckCardModel.quantity, quantity)
            .condition(DeckCardModel.uuid.equals(uuid.0))
            .await?;
        Ok(())
    }

    /// Fold a Deck entry into the alike one, which takes its copies and its tags
    ///
    /// `quantity` is how many copies `from` brings along. `from` is gone
    /// afterwards; the returned entry is `onto` with both counts summed.
    async fn merge_into(
        tx: &mut Transaction,
        from: DeckCardUuid,
        quantity: i32,
        onto: DeckCard,
    ) -> Result<DeckCard, rorm::Error> {
        let quantity = onto.quantity + quantity;
        Self::set_quantity(&mut *tx, onto.uuid, quantity).await?;
        DeckTag::copy_assignments(&mut *tx, from, onto.uuid).await?;
        rorm::delete(&mut *tx, DeckCardModel)
            .condition(DeckCardModel.uuid.equals(from.0))
            .await?;
        Ok(DeckCard { quantity, ..onto })
    }

    /// Make a Deck entry `quantity` copies of `key`
    ///
    /// The entry keeps its uuid, unless the change makes it alike to another
    /// one: that one then takes it in, see [`DeckCard::merge_into`].
    async fn rekey(
        tx: &mut Transaction,
        entry: DeckCard,
        quantity: i32,
        key: DeckEntryKey,
    ) -> Result<DeckCard, rorm::Error> {
        if key != entry.key()
            && let Some(alike) = Self::find_alike(&mut *tx, entry.deck, key).await?
        {
            return Self::merge_into(&mut *tx, entry.uuid, quantity, alike).await;
        }

        rorm::update(&mut *tx, DeckCardModel)
            .set(DeckCardModel.printing, key.printing)
            .set(DeckCardModel.quantity, quantity)
            .set(DeckCardModel.zone, key.zone)
            .set(DeckCardModel.foil, key.foil)
            .condition(DeckCardModel.uuid.equals(entry.uuid.0))
            .await?;
        Ok(DeckCard {
            uuid: entry.uuid,
            deck: entry.deck,
            printing: key.printing,
            quantity,
            zone: key.zone,
            foil: key.foil,
        })
    }

    /// Split copies off a Deck entry, which keeps the others
    ///
    /// The copies are added as `onto` the way [`DeckCard::add`] adds them, and
    /// the entry they end up in gets the tags of `from`, since they say what the
    /// card is for in this deck. The caller checks that `from` holds more copies
    /// than it gives. Returns the entry the copies sit in.
    async fn split(
        tx: &mut Transaction,
        from: DeckCard,
        quantity: i32,
        onto: DeckEntryKey,
    ) -> Result<DeckCard, rorm::Error> {
        Self::set_quantity(&mut *tx, from.uuid, from.quantity - quantity).await?;
        let added = Self::add(
            &mut *tx,
            from.deck,
            DeckCardInsert {
                printing: onto.printing,
                quantity,
                zone: onto.zone,
                foil: onto.foil,
            },
        )
        .await?;
        DeckTag::copy_assignments(&mut *tx, from.uuid, added.uuid).await?;
        Ok(added)
    }

    /// Put copies of a card into a deck
    ///
    /// When the deck already holds an alike Deck entry, the copies raise its
    /// count instead of opening another one beside it. Only an exact match
    /// folds: a different printing, zone or finish is a Deck entry of its own.
    #[instrument(name = "DeckCard::add", skip(tx))]
    pub async fn add(
        tx: &mut Transaction,
        deck: DeckUuid,
        insert: DeckCardInsert,
    ) -> Result<DeckCard, rorm::Error> {
        if let Some(alike) = Self::find_alike(&mut *tx, deck, insert.key()).await? {
            let quantity = alike.quantity + insert.quantity;
            Self::set_quantity(&mut *tx, alike.uuid, quantity).await?;
            return Ok(DeckCard { quantity, ..alike });
        }

        let card = rorm::insert(&mut *tx, DeckCardModel)
            .single(&DeckCardInsertPatch {
                uuid: Uuid::now_v7(),
                deck: ForeignModelByField(deck.0),
                printing: insert.printing,
                quantity: insert.quantity,
                zone: insert.zone,
                foil: insert.foil,
            })
            .await?;
        Ok(DeckCard::from(card))
    }

    /// Change some of a Deck entry's fields, leaving the rest alone
    ///
    /// The entry keeps its identity, which is the whole point of editing a deck
    /// card by card rather than rewriting the list: a later link back to the
    /// collection entry a card came from hangs off this uuid.
    ///
    /// Two exceptions. A change that makes the entry alike to another one folds
    /// it into that one, which keeps its uuid, takes the copies and gains the
    /// tags. A quantity below one removes the entry; the result is `None` then.
    #[instrument(name = "DeckCard::update", skip(tx))]
    pub async fn update(
        tx: &mut Transaction,
        deck: DeckUuid,
        uuid: DeckCardUuid,
        patch: DeckCardPatch,
    ) -> Result<DeckAccess<Option<DeckCard>>, rorm::Error> {
        let Some(entry) = Self::get(&mut *tx, deck, uuid).await? else {
            return Ok(DeckAccess::Denied);
        };

        let quantity = patch.quantity.unwrap_or(entry.quantity);
        if quantity < 1 {
            Self::delete(&mut *tx, deck, uuid).await?;
            return Ok(DeckAccess::Granted(None));
        }

        let key = DeckEntryKey {
            printing: patch.printing.unwrap_or(entry.printing),
            zone: patch.zone.unwrap_or(entry.zone),
            foil: patch.foil.unwrap_or(entry.foil),
        };
        let updated = Self::rekey(&mut *tx, entry, quantity, key).await?;
        Ok(DeckAccess::Granted(Some(updated)))
    }

    /// Point a Deck entry at the printing that is really sleeved up in it
    ///
    /// Sourcing a card in another edition than the list names makes the list
    /// wrong, so the list follows: the entry takes the printing that arrived.
    /// When only part of the entry was covered, it is split, because two editions
    /// of a card are two piles of cardboard and one entry cannot honestly stand
    /// for both. The split-off copies inherit the old entry's tags, since they
    /// say what the card is for in this deck, which a different artwork does
    /// not change. Either way, copies that end up alike to another Deck entry
    /// merge into it.
    ///
    /// Does nothing when the entry already says what arrived.
    /// Answers what it did to the Deck entries, for the Deck history.
    #[instrument(name = "DeckCard::point_at", skip(tx))]
    pub async fn point_at(
        tx: &mut Transaction,
        deck: DeckUuid,
        uuid: DeckCardUuid,
        printing: Uuid,
        foil: bool,
        quantity: i32,
    ) -> Result<DeckAccess<DeckDifference>, rorm::Error> {
        let Some(slot) = Self::get(&mut *tx, deck, uuid).await? else {
            return Ok(DeckAccess::Denied);
        };
        let mut difference = DeckDifference::default();
        if slot.printing == printing && slot.foil == foil {
            return Ok(DeckAccess::Granted(difference));
        }

        if quantity >= slot.quantity {
            let updated = Self::update(
                &mut *tx,
                deck,
                uuid,
                DeckCardPatch {
                    printing: Some(printing),
                    foil: Some(foil),
                    ..Default::default()
                },
            )
            .await?;
            if let DeckAccess::Granted(updated) = updated {
                difference.updated(&slot, slot.quantity, updated.as_ref());
            }
            return Ok(DeckAccess::Granted(difference));
        }

        difference.entry(slot.key(), slot.quantity, slot.quantity - quantity);
        let onto = DeckEntryKey {
            printing,
            foil,
            ..slot.key()
        };
        let created = Self::split(&mut *tx, slot, quantity, onto).await?;
        difference.entry(created.key(), created.quantity - quantity, created.quantity);

        Ok(DeckAccess::Granted(difference))
    }

    /// Take a card out of a deck
    #[instrument(name = "DeckCard::delete", skip(tx))]
    pub async fn delete(
        tx: &mut Transaction,
        deck: DeckUuid,
        uuid: DeckCardUuid,
    ) -> Result<DeckAccess, rorm::Error> {
        let affected = rorm::delete(&mut *tx, DeckCardModel)
            .condition(rorm::and![
                DeckCardModel.uuid.equals(uuid.0),
                DeckCardModel.deck.equals(deck.0),
            ])
            .await?;
        Ok(access(affected, ()))
    }

    /// Give up copies of a Deck entry for another card
    ///
    /// `coming.quantity` copies leave `going`, which is removed when none are
    /// left, and as many copies of `coming` are added the way
    /// [`DeckCard::add`] adds them. The caller checks that `going` holds
    /// enough copies; run both halves in one transaction to keep the swap whole.
    /// Returns the Deck entry `coming` sits in.
    #[instrument(name = "DeckCard::swap", skip(tx))]
    pub async fn swap(
        tx: &mut Transaction,
        going: DeckCard,
        coming: DeckCardInsert,
    ) -> Result<DeckCard, rorm::Error> {
        let left = going.quantity - coming.quantity;
        if left < 1 {
            Self::delete(&mut *tx, going.deck, going.uuid).await?;
        } else {
            Self::set_quantity(&mut *tx, going.uuid, left).await?;
        }
        Self::add(&mut *tx, going.deck, coming).await
    }

    /// Move copies of a Deck entry to another zone
    ///
    /// All of them move the way [`DeckCard::update`] moves an entry. Some of
    /// them are split off the way [`DeckCard::point_at`] splits an entry. Either
    /// way they join an alike entry in `zone` where there is one, which gains
    /// the tags of `going`. The caller checks that `going` holds enough copies
    /// and lies in another zone; run it in one transaction to keep the move whole.
    /// Returns the Deck entry the copies sit in.
    #[instrument(name = "DeckCard::move_copies", skip(tx))]
    pub async fn move_copies(
        tx: &mut Transaction,
        going: DeckCard,
        zone: DeckZone,
        quantity: i32,
    ) -> Result<DeckCard, rorm::Error> {
        let onto = DeckEntryKey {
            zone,
            ..going.key()
        };
        if quantity >= going.quantity {
            let quantity = going.quantity;
            return Self::rekey(&mut *tx, going, quantity, onto).await;
        }
        Self::split(&mut *tx, going, quantity, onto).await
    }

    /// Replace a deck's card list wholesale
    ///
    /// For importing a decklist, not for editing: every Deck entry is deleted
    /// and written again, so the uuids change and anything hanging off them is
    /// lost. Editing goes through [`DeckCard::add`], [`DeckCard::update`] and
    /// [`DeckCard::delete`].
    ///
    /// Returns `false` if the deck does not exist.
    #[instrument(name = "DeckCard::replace_all", skip(tx, cards))]
    pub async fn replace_all(
        tx: &mut Transaction,
        deck: DeckUuid,
        cards: Vec<DeckCardInsert>,
    ) -> Result<bool, rorm::Error> {
        let exists = rorm::query(&mut *tx, DeckModel.uuid)
            .condition(DeckModel.uuid.equals(deck.0))
            .optional()
            .await?
            .is_some();
        if !exists {
            return Ok(false);
        }

        rorm::delete(&mut *tx, DeckCardModel)
            .condition(DeckCardModel.deck.equals(deck.0))
            .await?;

        Self::add_many(&mut *tx, deck, cards).await?;
        Ok(true)
    }

    /// Put a whole decklist into a deck at once
    ///
    /// What an import writes. Cards the list names twice are summed, and cards
    /// the deck already holds an alike Deck entry of raise its count, the same
    /// way [`DeckCard::add`] folds them. The new entries go in one statement per
    /// chunk rather than one per card: a pasted decklist is a hundred rows, and
    /// a round trip each turns pasting into waiting.
    #[instrument(name = "DeckCard::add_many", skip(tx, cards))]
    pub async fn add_many(
        tx: &mut Transaction,
        deck: DeckUuid,
        cards: Vec<DeckCardInsert>,
    ) -> Result<(), rorm::Error> {
        let mut wanted: Vec<DeckCardInsert> = Vec::with_capacity(cards.len());
        let mut positions: HashMap<DeckEntryKey, usize> = HashMap::new();
        for card in cards {
            match positions.get(&card.key()) {
                Some(&position) => wanted[position].quantity += card.quantity,
                None => {
                    positions.insert(card.key(), wanted.len());
                    wanted.push(card);
                }
            }
        }

        let held: HashMap<DeckEntryKey, DeckCard> = Self::get_all_in_deck(&mut *tx, deck)
            .await?
            .into_iter()
            .map(|entry| (entry.key(), entry))
            .collect();

        let mut patches = Vec::new();
        for card in wanted {
            match held.get(&card.key()) {
                Some(entry) => {
                    Self::set_quantity(&mut *tx, entry.uuid, entry.quantity + card.quantity)
                        .await?;
                }
                None => patches.push(DeckCardInsertPatch {
                    uuid: Uuid::now_v7(),
                    deck: ForeignModelByField(deck.0),
                    printing: card.printing,
                    quantity: card.quantity,
                    zone: card.zone,
                    foil: card.foil,
                }),
            }
        }

        for chunk in patches.chunks(BULK_INSERT_CHUNK) {
            rorm::insert(&mut *tx, DeckCardModel).bulk(chunk).await?;
        }

        Ok(())
    }

    /// Repoint every deck card of a merged Scryfall printing at its replacement
    ///
    /// A Deck entry that becomes alike to one already holding the replacement
    /// merges into it. Each deck touched records one
    /// [`DeckChangeKind::Switch`] under its lock. See
    /// [`crate::models::collection::CollectionEntry::apply_printing_merge`].
    #[instrument(name = "DeckCard::apply_printing_merge", skip(tx))]
    pub async fn apply_printing_merge(
        tx: &mut Transaction,
        old_printing: Uuid,
        new_printing: Uuid,
    ) -> Result<u64, rorm::Error> {
        let mut decks: Vec<DeckUuid> = rorm::query(&mut *tx, DeckCardModel.deck)
            .condition(DeckCardModel.printing.equals(old_printing))
            .all()
            .await?
            .into_iter()
            .map(DeckUuid::new_from_field)
            .collect();
        decks.sort_unstable_by_key(|deck| deck.0);
        decks.dedup();

        let mut affected = 0;
        for deck in decks {
            let Some(edit) = DeckHistory::lock_for_service(&mut *tx, deck).await? else {
                continue;
            };
            let entries = rorm::query(&mut *tx, DeckCardModel)
                .condition(rorm::and![
                    DeckCardModel.deck.equals(deck.0),
                    DeckCardModel.printing.equals(old_printing),
                ])
                .all()
                .await?;
            let mut difference = DeckDifference::default();
            for entry in entries.into_iter().map(DeckCard::from) {
                affected += 1;
                let key = DeckEntryKey {
                    printing: new_printing,
                    ..entry.key()
                };
                difference.entry(entry.key(), entry.quantity, 0);
                match Self::find_alike(&mut *tx, deck, key).await? {
                    Some(alike) => {
                        let before = alike.quantity;
                        let merged =
                            Self::merge_into(&mut *tx, entry.uuid, entry.quantity, alike).await?;
                        difference.entry(key, before, merged.quantity);
                    }
                    None => {
                        rorm::update(&mut *tx, DeckCardModel)
                            .set(DeckCardModel.printing, new_printing)
                            .condition(DeckCardModel.uuid.equals(entry.uuid.0))
                            .await?;
                        difference.entry(key, 0, entry.quantity);
                    }
                }
            }
            edit.record(&mut *tx, DeckChangeKind::Switch, difference)
                .await?;
        }

        rorm::update(&mut *tx, GlobalCardTagModel)
            .set(GlobalCardTagModel.printing, new_printing)
            .condition(GlobalCardTagModel.printing.equals(old_printing))
            .await?;
        Ok(affected)
    }
}

impl From<DeckCardModel> for DeckCard {
    fn from(value: DeckCardModel) -> Self {
        Self {
            uuid: DeckCardUuid(value.uuid),
            deck: DeckUuid::new_from_field(value.deck),
            printing: value.printing,
            quantity: value.quantity,
            zone: value.zone,
            foil: value.foil,
        }
    }
}
