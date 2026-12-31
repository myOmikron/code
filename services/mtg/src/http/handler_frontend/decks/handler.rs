use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_error::core::CoreApiError;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::delete;
use galvyn::get;
use galvyn::patch;
use galvyn::post;
use galvyn::put;
use galvyn::rorm::Database;
use galvyn::rorm::db::transaction::Transaction;
use galvyn::rorm::fields::types::MaxStr;
use tracing::warn;

use crate::http::handler_frontend::decks::history::schema::DeckUndoResponse;
use crate::http::handler_frontend::decks::schema::AddDeckCardRequest;
use crate::http::handler_frontend::decks::schema::AdvisorSettingsResponse;
use crate::http::handler_frontend::decks::schema::BracketRulesResponse;
use crate::http::handler_frontend::decks::schema::CreateDeckRequest;
use crate::http::handler_frontend::decks::schema::CreateDeckTagRequest;
use crate::http::handler_frontend::decks::schema::DeckCardResponse;
use crate::http::handler_frontend::decks::schema::DeckDeviationResponse;
use crate::http::handler_frontend::decks::schema::DeckOverviewResponse;
use crate::http::handler_frontend::decks::schema::DeckResponse;
use crate::http::handler_frontend::decks::schema::DeckSourcingResponse;
use crate::http::handler_frontend::decks::schema::DeckTagResponse;
use crate::http::handler_frontend::decks::schema::DeckValuesResponse;
use crate::http::handler_frontend::decks::schema::DiscardDeckCardsRequest;
use crate::http::handler_frontend::decks::schema::FillDeckCollectionRequest;
use crate::http::handler_frontend::decks::schema::FillDeckCollectionResponse;
use crate::http::handler_frontend::decks::schema::FormatRulesResponse;
use crate::http::handler_frontend::decks::schema::ImportDeckCardsRequest;
use crate::http::handler_frontend::decks::schema::ImportDeckCardsResponse;
use crate::http::handler_frontend::decks::schema::ImportMode;
use crate::http::handler_frontend::decks::schema::ListDeckCardsResponse;
use crate::http::handler_frontend::decks::schema::ListFormatsResponse;
use crate::http::handler_frontend::decks::schema::MoveDeckCardRequest;
use crate::http::handler_frontend::decks::schema::PhysicalDeckResponse;
use crate::http::handler_frontend::decks::schema::PutDeckProxiesRequest;
use crate::http::handler_frontend::decks::schema::ReadDeckCardResponse;
use crate::http::handler_frontend::decks::schema::ReadDeckUrlRequest;
use crate::http::handler_frontend::decks::schema::ReadDeckUrlResponse;
use crate::http::handler_frontend::decks::schema::ReplaceDeckProxyRequest;
use crate::http::handler_frontend::decks::schema::ReturnDeckCardsRequest;
use crate::http::handler_frontend::decks::schema::RoleBansResponse;
use crate::http::handler_frontend::decks::schema::RotateDeckShareTokenResponse;
use crate::http::handler_frontend::decks::schema::SetAdvisorSettingsRequest;
use crate::http::handler_frontend::decks::schema::SetDeckBracketRequest;
use crate::http::handler_frontend::decks::schema::SetDeckColorsRequest;
use crate::http::handler_frontend::decks::schema::SetDeckFolderRequest;
use crate::http::handler_frontend::decks::schema::SetDeckRuleZeroRequest;
use crate::http::handler_frontend::decks::schema::SetDeckVisibilityRequest;
use crate::http::handler_frontend::decks::schema::SwapDeckCardRequest;
use crate::http::handler_frontend::decks::schema::TakeApartPhysicalDeckRequest;
use crate::http::handler_frontend::decks::schema::TakeApartPhysicalDeckResponse;
use crate::http::handler_frontend::decks::schema::TakeDeckCardsRequest;
use crate::http::handler_frontend::decks::schema::UpdateDeckCardRequest;
use crate::http::handler_frontend::decks::schema::UpdateDeckRequest;
use crate::http::handler_frontend::decks::schema::UpdateDeckTagRequest;
use crate::models::account::Account;
use crate::models::account::AccountUuid;
use crate::models::card_attributes::CardCondition;
use crate::models::card_attributes::CardFinish;
use crate::models::collection::Collection;
use crate::models::collection::CollectionAccess;
use crate::models::collection::CollectionEntry;
use crate::models::collection::CollectionEntryInsert;
use crate::models::collection::CollectionEntryUuid;
use crate::models::collection::CollectionUuid;
use crate::models::collection::DiscardOutcome;
use crate::models::collection::MoveOutcome;
use crate::models::deck::Deck;
use crate::models::deck::DeckAccess;
use crate::models::deck::DeckCard;
use crate::models::deck::DeckCardInsert;
use crate::models::deck::DeckCardPatch;
use crate::models::deck::DeckCardUuid;
use crate::models::deck::DeckInsert;
use crate::models::deck::DeckUuid;
use crate::models::deck::DeleteDeckOutcome;
use crate::models::deck::TakeApartOutcome;
use crate::models::deck::access::DeckGrant;
use crate::models::deck::access::DeckOperation;
use crate::models::deck::advisor::AdvisorSettings;
use crate::models::deck::deviation::DeckDeviation;
use crate::models::deck::history::DeckChangeKind;
use crate::models::deck::history::DeckDifference;
use crate::models::deck::history::DeckEdit;
use crate::models::deck::history::DeckHistory;
use crate::models::deck::history::UndoState;
use crate::models::deck::listing::DeckSummary;
use crate::models::deck::listing::ListedSlot;
use crate::models::deck::sourcing::DeckSourcing;
use crate::models::deck::sourcing::read_physical_deck;
use crate::models::deck::tag::DeckTag;
use crate::models::deck::tag::DeckTagInsert;
use crate::models::deck::tag::DeckTagUuid;
use crate::models::deck::value::DeckValue;
use crate::models::format::BRACKETS;
use crate::models::format::FORMAT_RULES;
use crate::models::format::has_brackets;
use crate::modules::config::Conf;
use crate::utils::archon;
use crate::utils::deck_source::DeckSourceError;
use crate::utils::deck_source::LocalDeck;
use crate::utils::deck_source::fetch;
use crate::utils::deck_source::parse_deck_url;
use crate::utils::deck_source::parse_local_link;

/// The decks an account owns
#[get("/")]
pub async fn get_all_decks(account: Account) -> ApiResult<ApiJson<Vec<DeckOverviewResponse>>> {
    let mut tx = Database::global().start_transaction().await?;

    let decks = Deck::get_all_for_account(&mut tx, account.uuid).await?;
    let mut summaries = DeckSummary::read_for_account(&mut tx, account.uuid).await?;

    let overviews = decks
        .into_iter()
        .map(|deck| {
            let summary = summaries.remove(&deck.uuid);
            DeckOverviewResponse::new(deck, summary)
        })
        .collect();

    tx.commit().await?;

    Ok(ApiJson(overviews))
}

/// What the deck asks for, what is in it, and where the rest could come from
#[get("/{deck}/sourcing")]
pub async fn get_deck_sourcing(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<DeckSourcingResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ReadSourcing,
        )
        .await?,
    )?;

    let collection = Deck::collection(&mut tx, deck_uuid).await?;
    let sourcing = DeckSourcing::read(
        &mut tx,
        grant.owner(),
        deck_uuid,
        collection.as_ref().map(|collection| collection.uuid),
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckSourcingResponse::new(
        sourcing,
        collection.map(|collection| collection.uuid),
    )))
}

/// The Deviation between the deck list and the Physical deck
///
/// Read on its own rather than out of the sourcing answer: the header and the
/// card list ask this on every tab of the deck, and they have no use for the
/// whole account's shelf. An Editor reads it too; the sourcing answer, which
/// shows the owner's collections, stays the owner's.
#[get("/{deck}/deviation")]
pub async fn get_deck_deviation(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<DeckDeviationResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ReadDeviation,
        )
        .await?,
    )?;

    let collection = Deck::collection(&mut tx, deck_uuid).await?;
    let deviation = DeckDeviation::read(
        &mut tx,
        deck_uuid,
        collection.as_ref().map(|collection| collection.uuid),
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckDeviationResponse::from(deviation)))
}

/// What the deck's list costs, what its Physical deck is worth and what
/// replacing its Proxies would cost
///
/// An Editor reads it too, as it reads the Deviation; a Viewer sees nothing of
/// the Physical deck.
#[get("/{deck}/values")]
pub async fn get_deck_values(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<DeckValuesResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ReadPhysicalValue,
        )
        .await?,
    )?;

    let collection = Deck::collection(&mut tx, deck_uuid).await?;
    let value = DeckValue::read(
        &mut tx,
        deck_uuid,
        collection.as_ref().map(|collection| collection.uuid),
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckValuesResponse::from(value)))
}

/// Move copies out of a collection and into the Physical deck
///
/// Where they came from is written down with them, which is what makes taking
/// the deck apart again possible. The first card creates the Physical deck.
///
/// The list leads: copies of another printing or finish than a line asks for
/// do not change the line, they are a Deviation.
#[post("/{deck}/sourcing/take")]
pub async fn take_deck_cards(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(TakeDeckCardsRequest { entry, quantity }): ApiJson<TakeDeckCardsRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::TakeCards).await?,
    )?;

    let source = shelf_source(&mut tx, grant.owner(), entry).await?;
    let collection =
        granted(Deck::physical_deck_or_create(&mut tx, grant.owner(), deck_uuid).await?)?;

    moved(
        CollectionEntry::move_copies(
            &mut tx,
            grant.owner(),
            entry,
            quantity,
            collection.uuid,
            Some(source),
        )
        .await?,
    )?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Declare that the deck holds what its list asks for
///
/// Two things at once, because they are the same thing at different sizes: the
/// way in for a deck that arrived from somewhere else, where the list is already
/// right and saying so one card at a time would be an afternoon's work, and the
/// answer to "I bought that one" for a single slot.
///
/// The slots are topped up to what they ask for, in the printing and finish they
/// name, as near mint and without an origin: nothing was taken out of a
/// collection, so there is nowhere to put it back. Sorting them into one later
/// is the same return call with a target. The first card creates the Physical
/// deck. Proxies of a slot's printing and finish count as held, and the list
/// is never changed.
#[post("/{deck}/sourcing/fill")]
pub async fn fill_deck_collection(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(FillDeckCollectionRequest { slot }): ApiJson<FillDeckCollectionRequest>,
) -> ApiResult<ApiJson<FillDeckCollectionResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::FillCollection,
        )
        .await?,
    )?;
    let collection =
        granted(Deck::physical_deck_or_create(&mut tx, grant.owner(), deck_uuid).await?)?;

    let sourcing =
        DeckSourcing::read(&mut tx, grant.owner(), deck_uuid, Some(collection.uuid)).await?;

    let mut filed = 0;
    for slot in sourcing
        .slots
        .into_iter()
        .filter(|listed| slot.is_none_or(|wanted| wanted == listed.uuid))
    {
        let finish = CardFinish::of_deck_entry(slot.foil);

        // Only what the deck is short of: a slot somebody already sourced out of
        // a collection keeps the copies it has, origin and all.
        let held: i32 = sourcing
            .filed
            .iter()
            .filter(|stack| stack.printing == slot.printing && stack.finish == finish)
            .map(|stack| stack.quantity)
            .sum();
        let short = slot.quantity - held;
        if short < 1 {
            continue;
        }

        CollectionEntry::file_into(
            &mut tx,
            collection.uuid,
            CollectionEntryInsert {
                printing: slot.printing,
                quantity: short,
                condition: CardCondition::NearMint,
                finish,
                signed: false,
                purchase_price_cents: None,
                acquired_at: None,
            },
            None,
        )
        .await?;
        filed += u32::try_from(short).unwrap_or(0);
    }

    tx.commit().await?;

    Ok(ApiJson(FillDeckCollectionResponse { filed }))
}

/// Put Proxies into the Physical deck for a Deck entry
///
/// They stand for the entry's printing and finish. The first card creates the
/// Physical deck.
#[post("/{deck}/sourcing/proxy")]
pub async fn put_deck_proxies(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(PutDeckProxiesRequest { slot, quantity }): ApiJson<PutDeckProxiesRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ChangeProxies,
        )
        .await?,
    )?;
    if quantity < 1 {
        return Err(ApiError::bad_request("Put in at least one Proxy"));
    }
    let entry = DeckCard::get(&mut tx, deck_uuid, slot)
        .await?
        .ok_or_else(denied)?;
    let collection =
        granted(Deck::physical_deck_or_create(&mut tx, grant.owner(), deck_uuid).await?)?;

    CollectionEntry::file_proxies(
        &mut tx,
        collection.uuid,
        entry.printing,
        CardFinish::of_deck_entry(entry.foil),
        quantity,
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Replace Proxies with real copies out of a collection
///
/// One step: the real copies move in, remembering where they came from, and
/// as many Proxies are thrown away. Either both happen or neither does.
#[post("/{deck}/sourcing/replace-proxy")]
pub async fn replace_deck_proxy(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(ReplaceDeckProxyRequest {
        proxy,
        entry,
        quantity,
    }): ApiJson<ReplaceDeckProxyRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let (grant, collection) = physical_deck(
        &mut tx,
        deck_uuid,
        account.uuid,
        DeckOperation::ChangeProxies,
    )
    .await?;
    let source = shelf_source(&mut tx, grant.owner(), entry).await?;

    discarded(CollectionEntry::discard_proxies(&mut tx, collection.uuid, proxy, quantity).await?)?;
    moved(
        CollectionEntry::move_copies(
            &mut tx,
            grant.owner(),
            entry,
            quantity,
            collection.uuid,
            Some(source),
        )
        .await?,
    )?;
    Deck::remove_physical_deck_if_empty(&mut tx, deck_uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Sort copies out of the Physical deck back into a collection
///
/// Proxies have nowhere to go back to: returning them throws them away, and
/// `target` is not read for them. Whatever leaves the Physical deck empty
/// removes it, as taking it apart does.
#[post("/{deck}/sourcing/return")]
pub async fn return_deck_cards(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(ReturnDeckCardsRequest {
        entry,
        quantity,
        target,
    }): ApiJson<ReturnDeckCardsRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let (grant, collection) =
        physical_deck(&mut tx, deck_uuid, account.uuid, DeckOperation::ReturnCards).await?;

    let stack = CollectionEntry::get(&mut tx, collection.uuid, entry)
        .await?
        .ok_or_else(denied)?;
    if stack.proxy {
        discarded(
            CollectionEntry::discard_proxies(&mut tx, collection.uuid, entry, quantity).await?,
        )?;
        Deck::remove_physical_deck_if_empty(&mut tx, deck_uuid).await?;
        tx.commit().await?;
        return Ok(ApiJson(()));
    }
    let into = target
        .or(stack.origin)
        .ok_or_else(|| ApiError::bad_request("Say which collection they go into"))?;
    if !Collection::is_on_shelf(&mut tx, into, grant.owner()).await? {
        return Err(ApiError::bad_request(
            "Cards go back only into a collection on the shelf",
        ));
    }

    moved(
        CollectionEntry::move_copies(&mut tx, grant.owner(), entry, quantity, into, None).await?,
    )?;
    Deck::remove_physical_deck_if_empty(&mut tx, deck_uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Take the Physical deck apart
///
/// Real cards go back to the collection they came from; those without a usable
/// origin (none recorded, or that collection is gone) go into `target`. Refused
/// if a single real card has nowhere to go, and then nothing moves. Afterwards
/// the deck has no Physical deck.
#[post("/{deck}/sourcing/take-apart")]
pub async fn take_apart_physical_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(TakeApartPhysicalDeckRequest { target }): ApiJson<TakeApartPhysicalDeckRequest>,
) -> ApiResult<ApiJson<TakeApartPhysicalDeckResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::ReturnCards).await?,
    )?;

    let returned = match Deck::take_apart(&mut tx, grant.owner(), deck_uuid, target).await? {
        TakeApartOutcome::TakenApart { returned } => returned,
        TakeApartOutcome::Unplaceable => {
            return Err(ApiError::bad_request(
                "Say which collection the cards without an origin go into",
            ));
        }
        TakeApartOutcome::Denied => return Err(denied().into()),
    };

    tx.commit().await?;

    Ok(ApiJson(TakeApartPhysicalDeckResponse { returned }))
}

/// Throw a stack out of the Physical deck, and so out of the account
///
/// For cards that are gone: sold, traded away, lost. A Proxy stack is simply
/// thrown away. The last stack going removes the Physical deck with it.
#[post("/{deck}/sourcing/discard")]
pub async fn discard_deck_cards(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(DiscardDeckCardsRequest { entry }): ApiJson<DiscardDeckCardsRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let (_, collection) = physical_deck(
        &mut tx,
        deck_uuid,
        account.uuid,
        DeckOperation::DiscardCards,
    )
    .await?;

    match CollectionEntry::delete(&mut tx, collection.uuid, entry).await? {
        CollectionAccess::Granted(()) => {}
        CollectionAccess::Denied => return Err(denied().into()),
    }
    Deck::remove_physical_deck_if_empty(&mut tx, deck_uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// What lies in the Physical deck: real cards and Proxies
///
/// What an Editor reads to see what the owner has built. Where the real cards
/// came from is left out, since the owner's collections stay the owner's; an
/// empty list for a deck without a Physical deck.
#[get("/{deck}/physical-deck")]
pub async fn get_physical_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<PhysicalDeckResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ReadPhysicalDeck,
        )
        .await?,
    )?;

    let collection = Deck::collection(&mut tx, deck_uuid).await?;
    let stacks = read_physical_deck(&mut tx, collection.map(|collection| collection.uuid)).await?;

    tx.commit().await?;

    Ok(ApiJson(PhysicalDeckResponse::from(stacks)))
}

/// File a deck into one of the account's folders
///
/// `null` takes it off every shelf. Putting a deck away is this call with the
/// archive, which is the folder [`crate::http::handler_frontend::folders`]
/// hands out alongside the account's own.
#[post("/{deck}/folder")]
pub async fn set_deck_folder(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(SetDeckFolderRequest { folder }): ApiJson<SetDeckFolderRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::SetFolder).await?,
    )?;

    match Deck::set_folder(&mut tx, grant.owner(), deck_uuid, folder).await? {
        DeckAccess::Granted(_) => {}
        DeckAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// What the offered formats ask of a deck
///
/// Construction rules only: size, copies, commander, sideboard. Whether a card
/// is legal is answered per card by the catalog — except for the bans that
/// apply to a zone rather than to a deck, which a printing row cannot carry
/// and which ride along here instead.
#[get("/formats")]
pub async fn get_deck_formats() -> ApiResult<ApiJson<ListFormatsResponse>> {
    // A banlist that cannot be fetched costs the zone warnings and nothing
    // else: the deck's own legality is already stored per printing, and a
    // warning that fails silent is the right way for a warning to fail.
    let role_bans = match archon::banlist().await {
        Ok(banlist) => RoleBansResponse::from(&banlist.roles),
        Err(error) => {
            warn!(%error, "Serving the formats without Archon's zone bans");
            RoleBansResponse::default()
        }
    };

    let formats = FORMAT_RULES
        .iter()
        .map(|rules| {
            let mut response = FormatRulesResponse::from(rules);
            if rules.slug == archon::SLUG {
                response.role_bans = role_bans.clone();
            }
            response
        })
        .collect();

    Ok(ApiJson(ListFormatsResponse {
        formats,
        brackets: BRACKETS.iter().map(BracketRulesResponse::from).collect(),
    }))
}

/// Create a deck
#[post("/")]
pub async fn create_deck(
    account: Account,
    ApiJson(CreateDeckRequest {
        name,
        description,
        format,
        visibility,
        colors,
    }): ApiJson<CreateDeckRequest>,
) -> ApiResult<ApiJson<DeckResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let deck = Deck::create(
        &mut tx,
        account.uuid,
        DeckInsert {
            name,
            description,
            format,
            visibility,
            allowed_color_identity: colors,
        },
    )
    .await?;
    DeckHistory::record_created(&mut tx, &deck).await?;

    tx.commit().await?;

    Ok(ApiJson(DeckResponse::from(deck)))
}

/// Fetch a single deck, with the caller's role on it
///
/// Only the owner gets its share link and folder.
#[get("/{deck}")]
pub async fn get_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<DeckResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let deck = Deck::get_visible(&mut tx, deck_uuid, Some(account.uuid))
        .await?
        .ok_or_else(denied)?;
    let role = deck.role_of(&mut tx, account.uuid).await?;
    let reads_history = role.is_some_and(|role| role.permits(DeckOperation::ReadHistory.class()));
    let state = if reads_history {
        DeckHistory::undo_state(&mut tx, deck_uuid).await?
    } else {
        UndoState::default()
    };

    tx.commit().await?;

    Ok(ApiJson(
        DeckResponse {
            undo: DeckUndoResponse::from(state),
            ..DeckResponse::from(deck)
        }
        .seen_as(role),
    ))
}

/// Rename a deck, change its description or the format it is built for
#[put("/{deck}")]
pub async fn update_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(UpdateDeckRequest {
        name,
        description,
        format,
    }): ApiJson<UpdateDeckRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UpdateDeck).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;
    let before = locked_deck(&mut tx, &edit, grant.owner()).await?;
    granted(Deck::update(&mut tx, grant.owner(), deck_uuid, name, description, format).await?)?;
    record_settings(&mut tx, &edit, grant.owner(), &before).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Change who may see a deck
#[post("/{deck}")]
pub async fn set_visibility_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(SetDeckVisibilityRequest { visibility }): ApiJson<SetDeckVisibilityRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::SetVisibility,
        )
        .await?,
    )?;

    granted(Deck::set_visibility(&mut tx, grant.owner(), deck_uuid, visibility).await?)?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Overrule which colours the deck may play
///
/// `null` hands the decision back to the commander zone. This exists because
/// there are commanders that grant the deck a colour outside their own
/// identity, and the service has no business knowing which ones.
#[put("/{deck}/colors")]
pub async fn set_deck_colors(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(SetDeckColorsRequest { colors }): ApiJson<SetDeckColorsRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::SetColors).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;
    let before = locked_deck(&mut tx, &edit, grant.owner()).await?;
    granted(Deck::set_allowed_color_identity(&mut tx, grant.owner(), deck_uuid, colors).await?)?;
    record_settings(&mut tx, &edit, grant.owner(), &before).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Say which Commander bracket the deck is built to
///
/// Nothing is checked: the bracket is a claim its builder makes, and the client
/// says where the claim and the cards disagree.
#[put("/{deck}/bracket")]
pub async fn set_deck_bracket(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(SetDeckBracketRequest { bracket }): ApiJson<SetDeckBracketRequest>,
) -> ApiResult<ApiJson<()>> {
    if bracket.is_some_and(|number| !(1..=5).contains(&number)) {
        return Err(ApiError::bad_request("A bracket is one to five"));
    }

    let mut tx = Database::global().start_transaction().await?;

    // The brackets are Commander's, so nothing else may claim one. Taking a
    // claim back stays allowed whatever the format — that is how a deck that
    // was moved off Commander gets tidied up.
    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::SetBracket).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;
    let before = locked_deck(&mut tx, &edit, grant.owner()).await?;
    if bracket.is_some() && !has_brackets(&before.format) {
        return Err(ApiError::bad_request("This format has no brackets"));
    }

    granted(Deck::set_bracket(&mut tx, grant.owner(), deck_uuid, bracket).await?)?;
    record_settings(&mut tx, &edit, grant.owner(), &before).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Record the house rules the deck is played under, colours included
///
/// Beyond a deck size that would hold no cards, nothing is checked: what a
/// table agreed to is a claim its builder makes, and the client says where the
/// claim and the cards disagree.
#[put("/{deck}/rule-zero")]
pub async fn set_deck_rule_zero(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(request): ApiJson<SetDeckRuleZeroRequest>,
) -> ApiResult<ApiJson<()>> {
    if request.deck_size.is_some_and(|cards| cards < 1) {
        return Err(ApiError::bad_request("A deck holds at least one card"));
    }

    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::SetRuleZero).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;
    let before = locked_deck(&mut tx, &edit, grant.owner()).await?;
    granted(
        Deck::set_allowed_color_identity(&mut tx, grant.owner(), deck_uuid, request.colors).await?,
    )?;
    granted(
        Deck::set_rule_zero(
            &mut tx,
            grant.owner(),
            deck_uuid,
            request.allow_extra_commanders,
            request.allow_duplicates,
            request.allow_banned,
            request.deck_size,
        )
        .await?,
    )?;
    record_settings(&mut tx, &edit, grant.owner(), &before).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Read this deck's advisor settings
///
/// A deck nobody has advised yet still answers: the document at its
/// defaults, not a 404. The 404 is reserved for a deck this account may not
/// edit.
#[get("/{deck}/advisor-settings")]
pub async fn get_deck_advisor_settings(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<AdvisorSettingsResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::ReadAdvisorSettings,
        )
        .await?,
    )?;

    let settings = granted(Deck::advisor_settings(&mut tx, grant.owner(), deck_uuid).await?)?;

    tx.commit().await?;

    Ok(ApiJson(AdvisorSettingsResponse::from(settings)))
}

/// Replace this deck's advisor settings
///
/// A theme id, a bucket id and an oracle id are the graph service's
/// vocabulary and it already reports what it cannot parse, so nothing here
/// validates them. The only shapes checked are the pool query's length, the
/// curve's and the number of directions.
#[put("/{deck}/advisor-settings")]
pub async fn set_deck_advisor_settings(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(request): ApiJson<SetAdvisorSettingsRequest>,
) -> ApiResult<ApiJson<()>> {
    let pool_query = match request.pool_query.as_deref().map(str::trim) {
        None | Some("") => None,
        Some(trimmed) => Some(
            MaxStr::new(trimmed.to_owned())
                .map_err(|_| ApiError::bad_request("A pool query is at most 512 characters"))?,
        ),
    };

    if let Some(curve) = &request.targets.curve
        && (curve.len() != 7 || curve.iter().any(|share| !share.is_finite() || *share < 0.0))
    {
        return Err(ApiError::bad_request("A curve is seven mana values"));
    }

    if request.directions.len() > 8 {
        return Err(ApiError::bad_request("At most eight directions"));
    }

    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::SetAdvisorSettings,
        )
        .await?,
    )?;

    granted(
        Deck::set_advisor_settings(
            &mut tx,
            grant.owner(),
            deck_uuid,
            AdvisorSettings {
                themes: request.themes,
                targets: request.targets,
                pool_query,
                ignored: request.ignored,
                kept: request.kept,
                setup_done: request.setup_done,
                directions: request.directions,
                debrief_at: request.debrief_at,
            },
        )
        .await?,
    )?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Mint a fresh secret for a deck's share link
#[post("/{deck}/share-token")]
pub async fn rotate_deck_share_token(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<RotateDeckShareTokenResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(
            &mut tx,
            deck_uuid,
            account.uuid,
            DeckOperation::RotateShareToken,
        )
        .await?,
    )?;

    let share_token = match Deck::rotate_share_token(&mut tx, grant.owner(), deck_uuid).await? {
        DeckAccess::Granted(token) => token,
        DeckAccess::Denied => return Err(denied().into()),
    };

    tx.commit().await?;

    Ok(ApiJson(RotateDeckShareTokenResponse { share_token }))
}

/// Delete a deck, its list and its Physical deck
///
/// Refused while the Physical deck holds real cards: deleting a deck never
/// deletes the owner's cards, so it is taken apart first. Proxies go with it.
#[delete("/{deck}")]
pub async fn delete_deck(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::DeleteDeck).await?,
    )?;

    match Deck::delete(&mut tx, grant.owner(), deck_uuid).await? {
        DeleteDeckOutcome::Deleted => {}
        DeleteDeckOutcome::HoldsCards => {
            return Err(ApiError::bad_request(
                "Take the Physical deck apart before deleting the deck",
            ));
        }
        DeleteDeckOutcome::Denied => return Err(denied().into()),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Every card of a deck, with the catalog data and the tags on it
///
/// The whole deck in one answer: a hundred slots are not worth paging, and the
/// client groups and sorts them however the list is being looked at. A
/// Collaborator reads the same list the owner does: a Deck entry says nothing
/// about the owner's shelf (ADR 0007).
#[get("/{deck}/cards")]
pub async fn list_deck_cards(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
) -> ApiResult<ApiJson<ListDeckCardsResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::ListCards).await?,
    )?;

    let cards = ListedSlot::read_deck(&mut tx, deck_uuid)
        .await?
        .into_iter()
        .map(DeckCardResponse::from)
        .collect();
    let tags = DeckTag::get_usable(&mut tx, grant.owner(), deck_uuid)
        .await?
        .into_iter()
        .map(DeckTagResponse::from)
        .collect();

    tx.commit().await?;

    Ok(ApiJson(ListDeckCardsResponse { cards, tags }))
}

/// Put a card into a deck
///
/// Copies joining an alike Deck entry (same printing, zone and finish) raise its count instead of opening a second line beside it. The
/// answer is the entry's bookkeeping fields either way; catalog data and tags
/// come from the list endpoint.
#[post("/{deck}/cards")]
pub async fn add_deck_card(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(AddDeckCardRequest {
        printing,
        quantity,
        zone,
        foil,
    }): ApiJson<AddDeckCardRequest>,
) -> ApiResult<ApiJson<DeckCardResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant =
        granted(Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::AddCard).await?)?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;

    if quantity < 1 {
        return Err(ApiError::bad_request("A slot holds at least one copy"));
    }

    let card = DeckCard::add(
        &mut tx,
        deck_uuid,
        DeckCardInsert {
            printing,
            quantity,
            zone,
            foil: foil.unwrap_or(false),
        },
    )
    .await?;
    let mut difference = DeckDifference::default();
    difference.entry(card.key(), card.quantity - quantity, card.quantity);
    edit.record(&mut tx, DeckChangeKind::Quantity, difference)
        .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckCardResponse {
        uuid: card.uuid,
        printing: card.printing,
        quantity: card.quantity,
        zone: card.zone,
        foil: card.foil,
        card: None,
        tags: Vec::new(),
    }))
}

/// Read a decklist off a link to another builder, or off one of our own links
///
/// Only the sites this knows are fetched, and only through a url composed here
/// from the deck's id — the link is read, never followed. A link to this
/// instance is not fetched at all: it is resolved against the database, which
/// is what lets a deck come back with the print of every card.
#[post("/import/url")]
pub async fn read_deck_url(
    account: Account,
    ApiJson(ReadDeckUrlRequest { url }): ApiJson<ReadDeckUrlRequest>,
) -> ApiResult<ApiJson<ReadDeckUrlResponse>> {
    let host = Conf::global()
        .config
        .public_origin
        .host_str()
        .unwrap_or_default()
        .to_owned();
    match parse_local_link(&url, &host) {
        Some(LocalDeck::Shared(token)) => return read_shared_deck(&token).await,
        Some(LocalDeck::Public(uuid)) => return read_public_deck(&uuid, account.uuid).await,
        None => {}
    }

    let source =
        parse_deck_url(&url).ok_or_else(|| ApiError::bad_request("Unsupported deck link"))?;

    let deck = fetch(&source).await.map_err(|error| match error {
        DeckSourceError::Unsupported => ApiError::bad_request("Unsupported deck link"),
        DeckSourceError::Refused { .. } => {
            ApiError::bad_request("The site refused to hand the deck over")
        }
        DeckSourceError::Unreadable { .. } => {
            ApiError::bad_request("The site's answer could not be read")
        }
        DeckSourceError::Unreachable { .. } => {
            ApiError::bad_request("The site could not be reached")
        }
    })?;

    Ok(ApiJson(ReadDeckUrlResponse {
        name: deck.name,
        format: deck.format,
        cards: deck
            .cards
            .into_iter()
            .map(|card| ReadDeckCardResponse {
                quantity: card.quantity,
                name: card.name,
                set_code: card.set_code,
                collector_number: card.collector_number,
                foil: card.foil,
                zone: card.zone,
            })
            .collect(),
    }))
}

/// Read a decklist off a share link pointing at this instance
///
/// The token is the authorization, exactly as it is when the deck is read
/// through the shared routes.
async fn read_shared_deck(token: &str) -> ApiResult<ApiJson<ReadDeckUrlResponse>> {
    let token = MaxStr::new(token.to_owned())
        .map_err(|_| ApiError::bad_request("Unsupported deck link"))?;

    let mut tx = Database::global().start_transaction().await?;

    let deck = Deck::get_by_share_token(&mut tx, &token)
        .await?
        .ok_or_else(|| ApiError::bad_request("Unsupported deck link"))?;
    let slots = ListedSlot::read_deck(&mut tx, deck.uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(local_deck_response(deck, slots)))
}

/// Read a decklist off a link to a deck on show on this instance
///
/// The same rule the public routes read by: a deck that is not on show is not
/// readable, its own owner aside — the link is the same one the deck's page
/// carries, so what may be seen there may be imported here.
async fn read_public_deck(
    uuid: &str,
    viewer: AccountUuid,
) -> ApiResult<ApiJson<ReadDeckUrlResponse>> {
    let uuid = uuid
        .parse::<DeckUuid>()
        .map_err(|_| ApiError::bad_request("Unsupported deck link"))?;

    let mut tx = Database::global().start_transaction().await?;

    let deck = Deck::get_visible(&mut tx, uuid, Some(viewer))
        .await?
        .ok_or_else(|| ApiError::bad_request("Unsupported deck link"))?;
    let slots = ListedSlot::read_deck(&mut tx, deck.uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(local_deck_response(deck, slots)))
}

/// A deck of this instance, as the import reads it
///
/// Slots the catalog does not know are dropped: what comes back is looked up
/// by name and print on the way in, and a card without either cannot be.
fn local_deck_response(deck: Deck, slots: Vec<ListedSlot>) -> ReadDeckUrlResponse {
    ReadDeckUrlResponse {
        name: deck.name.into_inner(),
        format: Some(deck.format.into_inner()),
        cards: slots
            .into_iter()
            .filter_map(|slot| {
                let card = slot.card?;
                Some(ReadDeckCardResponse {
                    quantity: slot.quantity,
                    name: card.name,
                    set_code: Some(card.set_code),
                    collector_number: Some(card.collector_number),
                    foil: slot.foil,
                    zone: slot.zone,
                })
            })
            .collect(),
    }
}

/// Write a whole decklist into a deck
///
/// One transaction for the lot: a pasted list either lands or it does not.
#[post("/{deck}/cards/import")]
pub async fn import_deck_cards(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(ImportDeckCardsRequest { cards, mode }): ApiJson<ImportDeckCardsRequest>,
) -> ApiResult<ApiJson<ImportDeckCardsResponse>> {
    let kind = match mode {
        ImportMode::Add => DeckChangeKind::Import,
        ImportMode::Replace => DeckChangeKind::Replace,
        ImportMode::Fill => DeckChangeKind::Fill,
    };

    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::ImportCards).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;

    if cards.iter().any(|card| card.quantity < 1) {
        return Err(ApiError::bad_request("A slot holds at least one copy"));
    }

    let inserts: Vec<_> = cards
        .into_iter()
        .map(|card| DeckCardInsert {
            printing: card.printing,
            quantity: card.quantity,
            zone: card.zone,
            foil: card.foil.unwrap_or(false),
        })
        .collect();
    let added = inserts.len() as u32;

    let before = DeckCard::get_all_in_deck(&mut tx, deck_uuid).await?;
    if mode == ImportMode::Replace {
        if !DeckCard::replace_all(&mut tx, deck_uuid, inserts).await? {
            return Err(denied().into());
        }
    } else {
        DeckCard::add_many(&mut tx, deck_uuid, inserts).await?;
    }
    let after = DeckCard::get_all_in_deck(&mut tx, deck_uuid).await?;
    edit.record(&mut tx, kind, DeckDifference::between(&before, &after))
        .await?;

    tx.commit().await?;

    Ok(ApiJson(ImportDeckCardsResponse { added }))
}

/// Change a Deck entry: its count, its zone or the print it sleeves
///
/// An entry made alike to another one merges into it, and a count of zero
/// removes it.
#[patch("/{deck}/cards/{card}")]
pub async fn update_deck_card(
    account: Account,
    Path((deck_uuid, card_uuid)): Path<(DeckUuid, DeckCardUuid)>,
    ApiJson(request): ApiJson<UpdateDeckCardRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UpdateCard).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;

    if request.quantity.is_some_and(|quantity| quantity < 0) {
        return Err(ApiError::bad_request("A quantity is never negative"));
    }

    let entry = DeckCard::get(&mut tx, deck_uuid, card_uuid)
        .await?
        .ok_or_else(denied)?;
    let quantity = request.quantity.unwrap_or(entry.quantity);
    let updated = granted(
        DeckCard::update(
            &mut tx,
            deck_uuid,
            card_uuid,
            DeckCardPatch {
                printing: request.printing,
                quantity: request.quantity,
                zone: request.zone,
                foil: request.foil,
            },
        )
        .await?,
    )?;

    let kind = match &updated {
        Some(updated) if updated.zone != entry.zone => DeckChangeKind::Move,
        Some(updated) if updated.key() != entry.key() => DeckChangeKind::Switch,
        _ => DeckChangeKind::Quantity,
    };
    let mut difference = DeckDifference::default();
    difference.updated(&entry, quantity, updated.as_ref());
    edit.record(&mut tx, kind, difference).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Give up copies of a Deck entry for another card in the same zone
///
/// Both halves happen in one transaction: the entry loses the copies, which
/// removes it when none are left, and the incoming card joins an alike Deck
/// entry or opens its own. A swap that cannot happen as a whole changes
/// nothing. The answer is the Deck entry the incoming card sits in.
#[post("/{deck}/cards/{card}/swap")]
pub async fn swap_deck_card(
    account: Account,
    Path((deck_uuid, card_uuid)): Path<(DeckUuid, DeckCardUuid)>,
    ApiJson(SwapDeckCardRequest {
        quantity,
        printing,
        foil,
    }): ApiJson<SwapDeckCardRequest>,
) -> ApiResult<ApiJson<DeckCardResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UpdateCard).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;

    let going = DeckCard::get(&mut tx, deck_uuid, card_uuid)
        .await?
        .ok_or_else(denied)?;
    if quantity < 1 {
        return Err(ApiError::bad_request("A swap moves at least one copy"));
    }
    if quantity > going.quantity {
        return Err(ApiError::bad_request(
            "The Deck entry holds fewer copies than the swap gives up",
        ));
    }
    let coming = DeckCardInsert {
        printing,
        quantity,
        zone: going.zone,
        foil: foil.unwrap_or(false),
    };
    if coming.key() == going.key() {
        return Err(ApiError::bad_request("A card is not swapped for itself"));
    }

    let mut difference = DeckDifference::default();
    difference.entry(going.key(), going.quantity, going.quantity - quantity);
    let card = DeckCard::swap(&mut tx, going, coming).await?;
    difference.entry(card.key(), card.quantity - quantity, card.quantity);
    edit.record(&mut tx, DeckChangeKind::Swap, difference)
        .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckCardResponse {
        uuid: card.uuid,
        printing: card.printing,
        quantity: card.quantity,
        zone: card.zone,
        foil: card.foil,
        card: None,
        tags: Vec::new(),
    }))
}

/// Move copies of a Deck entry to another zone
///
/// One Deck change, also where only some of the copies move: they leave the
/// entry and join an alike one in the zone or open their own. Either gets the
/// entry's tags. The answer is the Deck entry the copies sit in.
#[post("/{deck}/cards/{card}/move")]
pub async fn move_deck_card(
    account: Account,
    Path((deck_uuid, card_uuid)): Path<(DeckUuid, DeckCardUuid)>,
    ApiJson(MoveDeckCardRequest { quantity, zone }): ApiJson<MoveDeckCardRequest>,
) -> ApiResult<ApiJson<DeckCardResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UpdateCard).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;

    let going = DeckCard::get(&mut tx, deck_uuid, card_uuid)
        .await?
        .ok_or_else(denied)?;
    if quantity < 1 {
        return Err(ApiError::bad_request("A move takes at least one copy"));
    }
    if quantity > going.quantity {
        return Err(ApiError::bad_request(
            "The Deck entry holds fewer copies than the move takes",
        ));
    }
    if zone == going.zone {
        return Err(ApiError::bad_request("The Deck entry is in that zone"));
    }

    let mut difference = DeckDifference::default();
    difference.entry(going.key(), going.quantity, going.quantity - quantity);
    let card = DeckCard::move_copies(&mut tx, going, zone, quantity).await?;
    difference.entry(card.key(), card.quantity - quantity, card.quantity);
    edit.record(&mut tx, DeckChangeKind::Move, difference)
        .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckCardResponse {
        uuid: card.uuid,
        printing: card.printing,
        quantity: card.quantity,
        zone: card.zone,
        foil: card.foil,
        card: None,
        tags: Vec::new(),
    }))
}

/// Take a card out of a deck
#[delete("/{deck}/cards/{card}")]
pub async fn delete_deck_card(
    account: Account,
    Path((deck_uuid, card_uuid)): Path<(DeckUuid, DeckCardUuid)>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::DeleteCard).await?,
    )?;
    let edit = granted(DeckHistory::lock(&mut tx, &grant).await?)?;
    let entry = DeckCard::get(&mut tx, deck_uuid, card_uuid)
        .await?
        .ok_or_else(denied)?;
    granted(DeckCard::delete(&mut tx, deck_uuid, card_uuid).await?)?;

    let mut difference = DeckDifference::default();
    difference.entry(entry.key(), entry.quantity, 0);
    edit.record(&mut tx, DeckChangeKind::Quantity, difference)
        .await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Create a tag on a deck
///
/// The tag is the owner's, whoever creates it. An Editor only creates tags
/// local to this deck: a global one reaches every deck of the owner.
#[post("/{deck}/tags")]
pub async fn create_deck_tag(
    account: Account,
    Path(deck_uuid): Path<DeckUuid>,
    ApiJson(CreateDeckTagRequest {
        name,
        color,
        icon,
        global,
    }): ApiJson<CreateDeckTagRequest>,
) -> ApiResult<ApiJson<DeckTagResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::CreateTag).await?,
    )?;
    if global && !grant.may_change_global_tags() {
        return Err(denied().into());
    }

    let tag = DeckTag::create(
        &mut tx,
        grant.owner(),
        DeckTagInsert {
            deck: (!global).then_some(deck_uuid),
            name,
            color,
            icon,
        },
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(DeckTagResponse::from(tag)))
}

/// Rename a tag, change its marker or move its scope
///
/// An Editor only changes a tag local to this deck and keeps it there.
#[put("/{deck}/tags/{tag}")]
pub async fn update_deck_tag(
    account: Account,
    Path((deck_uuid, tag_uuid)): Path<(DeckUuid, DeckTagUuid)>,
    ApiJson(UpdateDeckTagRequest {
        name,
        color,
        icon,
        global,
    }): ApiJson<UpdateDeckTagRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UpdateTag).await?,
    )?;
    if global && !grant.may_change_global_tags() {
        return Err(denied().into());
    }
    require_local_tag(&mut tx, &grant, tag_uuid).await?;
    granted(
        DeckTag::update(
            &mut tx,
            grant.owner(),
            tag_uuid,
            (!global).then_some(deck_uuid),
            name,
            color,
            icon,
        )
        .await?,
    )?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Delete a tag, taking it off every card it sat on
///
/// An Editor only deletes a tag local to this deck.
#[delete("/{deck}/tags/{tag}")]
pub async fn delete_deck_tag(
    account: Account,
    Path((deck_uuid, tag_uuid)): Path<(DeckUuid, DeckTagUuid)>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::DeleteTag).await?,
    )?;
    require_local_tag(&mut tx, &grant, tag_uuid).await?;
    granted(DeckTag::delete(&mut tx, grant.owner(), tag_uuid).await?)?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Put a tag on a card
///
/// An Editor only puts on tags local to this deck: a global one would tag the
/// card on every deck of the owner.
#[post("/{deck}/cards/{card}/tags/{tag}")]
pub async fn assign_deck_card_tag(
    account: Account,
    Path((deck_uuid, card_uuid, tag_uuid)): Path<(DeckUuid, DeckCardUuid, DeckTagUuid)>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::AssignTag).await?,
    )?;
    require_local_tag(&mut tx, &grant, tag_uuid).await?;
    granted(DeckTag::assign(&mut tx, grant.owner(), deck_uuid, card_uuid, tag_uuid).await?)?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Take a tag off a card
///
/// An Editor only takes off tags local to this deck, as with putting one on.
#[delete("/{deck}/cards/{card}/tags/{tag}")]
pub async fn unassign_deck_card_tag(
    account: Account,
    Path((deck_uuid, card_uuid, tag_uuid)): Path<(DeckUuid, DeckCardUuid, DeckTagUuid)>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let grant = granted(
        Deck::authorize(&mut tx, deck_uuid, account.uuid, DeckOperation::UnassignTag).await?,
    )?;
    require_local_tag(&mut tx, &grant, tag_uuid).await?;
    granted(DeckTag::unassign(&mut tx, grant.owner(), deck_uuid, card_uuid, tag_uuid).await?)?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Refuse a Collaborator every tag that is not local to the deck of `grant`
///
/// The owner passes with any tag of theirs, see
/// [`DeckGrant::may_change_global_tags`].
async fn require_local_tag(
    tx: &mut Transaction,
    grant: &DeckGrant,
    tag: DeckTagUuid,
) -> ApiResult<()> {
    if grant.may_change_global_tags()
        || DeckTag::is_local_to(tx, grant.owner(), tag, grant.deck()).await?
    {
        Ok(())
    } else {
        Err(denied().into())
    }
}

/// The deck an edit holds the lock on, as it is now
async fn locked_deck(tx: &mut Transaction, edit: &DeckEdit, owner: AccountUuid) -> ApiResult<Deck> {
    Deck::get_visible(tx, edit.deck(), Some(owner))
        .await?
        .ok_or_else(|| denied().into())
}

/// Record what an edit of the deck's settings changed, against the deck before it
async fn record_settings(
    tx: &mut Transaction,
    edit: &DeckEdit,
    owner: AccountUuid,
    before: &Deck,
) -> ApiResult<()> {
    let after = locked_deck(&mut *tx, edit, owner).await?;
    edit.record(
        tx,
        DeckChangeKind::Settings,
        DeckDifference::settings(before, &after),
    )
    .await?;
    Ok(())
}

/// The deck's Physical deck, once `account` is granted `operation` on the deck
async fn physical_deck(
    tx: &mut Transaction,
    deck: DeckUuid,
    account: AccountUuid,
    operation: DeckOperation,
) -> ApiResult<(DeckGrant, Collection)> {
    let grant = granted(Deck::authorize(&mut *tx, deck, account, operation).await?)?;
    let Some(collection) = Deck::collection(&mut *tx, deck).await? else {
        return Err(ApiError::bad_request("This deck has no Physical deck"));
    };
    Ok((grant, collection))
}

/// The collection on `owner`'s shelf a stack lies in
///
/// A stack in a Physical deck, of this deck or another, is no source: cards
/// move between decks only by going back onto the shelf.
async fn shelf_source(
    tx: &mut Transaction,
    owner: AccountUuid,
    entry: CollectionEntryUuid,
) -> ApiResult<CollectionUuid> {
    let source = CollectionEntry::collection_of(&mut *tx, owner, entry)
        .await?
        .ok_or_else(denied)?;
    if !Collection::is_on_shelf(&mut *tx, source, owner).await? {
        return Err(ApiError::bad_request(
            "Cards come only out of a collection on the shelf",
        ));
    }
    Ok(source)
}

/// The answer to moving copies between collections
fn moved(outcome: MoveOutcome) -> ApiResult<()> {
    match outcome {
        MoveOutcome::Moved { .. } => Ok(()),
        MoveOutcome::TooFewCopies => {
            Err(ApiError::bad_request("The stack does not hold that many"))
        }
        MoveOutcome::Denied => Err(denied().into()),
    }
}

/// The answer to throwing Proxies away
fn discarded(outcome: DiscardOutcome) -> ApiResult<()> {
    match outcome {
        DiscardOutcome::Discarded => Ok(()),
        DiscardOutcome::TooFewCopies => {
            Err(ApiError::bad_request("There are not that many Proxies"))
        }
        DiscardOutcome::Denied => Err(denied().into()),
    }
}

/// Turn a denied access into the one answer every refused request gets
pub(in crate::http::handler_frontend::decks) fn granted<T>(
    access: DeckAccess<T>,
) -> Result<T, CoreApiError> {
    access.granted().ok_or_else(denied)
}

/// The answer a request that may not happen gets
pub(in crate::http::handler_frontend::decks) fn denied() -> CoreApiError {
    CoreApiError::bad_request("Request was denied")
}
