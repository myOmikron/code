use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::re_exports::axum::extract::Query;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::core::stuff::schema::SchemaDate;
use galvyn::delete;
use galvyn::get;
use galvyn::patch;
use galvyn::post;
use galvyn::put;
use galvyn::rorm::Database;
use galvyn::rorm::db::transaction::Transaction;
use uuid::Uuid;

use crate::http::handler_frontend::collections::schema::AddCollectionEntriesRequest;
use crate::http::handler_frontend::collections::schema::CollectionEntryResponse;
use crate::http::handler_frontend::collections::schema::CollectionOverviewResponse;
use crate::http::handler_frontend::collections::schema::CollectionResponse;
use crate::http::handler_frontend::collections::schema::CollectionStatisticsResponse;
use crate::http::handler_frontend::collections::schema::CollectionTotalsResponse;
use crate::http::handler_frontend::collections::schema::CreateCollectionRequest;
use crate::http::handler_frontend::collections::schema::GroupTotalResponse;
use crate::http::handler_frontend::collections::schema::ListCardsQuery;
use crate::http::handler_frontend::collections::schema::ListCardsResponse;
use crate::http::handler_frontend::collections::schema::ListCollectionEntriesResponse;
use crate::http::handler_frontend::collections::schema::ListOnLoanResponse;
use crate::http::handler_frontend::collections::schema::ListedEntryResponse;
use crate::http::handler_frontend::collections::schema::MergeCollectionEntriesRequest;
use crate::http::handler_frontend::collections::schema::OnLoanResponse;
use crate::http::handler_frontend::collections::schema::RotateShareTokenResponse;
use crate::http::handler_frontend::collections::schema::SetCollectionFolderRequest;
use crate::http::handler_frontend::collections::schema::SetCollectionVisibilityRequest;
use crate::http::handler_frontend::collections::schema::SplitCollectionEntryRequest;
use crate::http::handler_frontend::collections::schema::SplitCollectionEntryResponse;
use crate::http::handler_frontend::collections::schema::UpdateCollectionEntryRequest;
use crate::http::handler_frontend::collections::schema::UpdateCollectionRequest;
use crate::models::account::Account;
use crate::models::account::AccountUuid;
use crate::models::collection::Collection;
use crate::models::collection::CollectionAccess;
use crate::models::collection::CollectionEntry;
use crate::models::collection::CollectionEntryInsert;
use crate::models::collection::CollectionEntryPatch;
use crate::models::collection::CollectionEntrySplit;
use crate::models::collection::CollectionEntryUuid;
use crate::models::collection::CollectionInsert;
use crate::models::collection::CollectionUpdate;
use crate::models::collection::CollectionUuid;
use crate::models::collection::MergeOutcome;
use crate::models::collection::SplitOutcome;
use crate::models::collection::listing::CollectionSummary;
use crate::models::collection::listing::CollectionTotals;
use crate::models::collection::listing::EntryPage;
use crate::models::collection::listing::EntryQuery;
use crate::models::collection::listing::MAX_LIMIT;
use crate::models::collection::listing::OnLoan;
use crate::models::collection::statistics::CollectionStatistics;
use crate::models::deck::DeckAccess;
use crate::models::deck::tag::DeckTag;
use crate::models::deck::tag::DeckTagUuid;

#[get("/")]
pub async fn get_all_collections(
    account: Account,
) -> ApiResult<ApiJson<Vec<CollectionOverviewResponse>>> {
    let mut tx = Database::global().start_transaction().await?;

    let collections = Collection::get_all_for_account(&mut tx, account.uuid).await?;
    let mut summaries = CollectionSummary::read_for_account(&mut tx, account.uuid).await?;

    let res = collections
        .into_iter()
        .map(|collection| {
            let summary = summaries.remove(&collection.uuid);
            CollectionOverviewResponse::new(collection, account.uuid, summary)
        })
        .collect();

    tx.commit().await?;

    Ok(ApiJson(res))
}

/// How many cards the account owns and what they are worth
///
/// Real cards in a Physical deck count as the account's cards, though the
/// Physical deck is listed with no collections; Proxies never count.
#[get("/totals")]
pub async fn get_collection_totals(
    account: Account,
) -> ApiResult<ApiJson<CollectionTotalsResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let totals = CollectionTotals::read_for_account(&mut tx, account.uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(CollectionTotalsResponse {
        cards: totals.cards,
        price_eur_cents: totals.price_eur,
    }))
}

#[post("/")]
pub async fn create_collection(
    account: Account,
    ApiJson(CreateCollectionRequest {
        name,
        description,
        color,
        icon,
        visibility,
        folder,
    }): ApiJson<CreateCollectionRequest>,
) -> ApiResult<ApiJson<CollectionResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let collection = match Collection::create(
        &mut tx,
        account.uuid,
        CollectionInsert {
            name,
            description,
            color,
            icon,
            // Collections are made here; the collection that stands for a deck is
            // made by the deck, over in `Deck::attach_collection`.
            deck: None,
            visibility,
            folder,
        },
    )
    .await?
    {
        CollectionAccess::Granted(collection) => collection,
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    };

    tx.commit().await?;

    Ok(ApiJson(CollectionResponse::seen_by(
        collection,
        account.uuid,
    )))
}

/// Fetch a single collection
///
/// Resolves for the owner and for anything public — a page showing one
/// collection should not have to pull the whole list to learn its name.
#[get("/{collection}")]
pub async fn get_collection(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<CollectionResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let collection = Collection::get_visible(&mut tx, collection_uuid, Some(account.uuid))
        .await?
        .ok_or_else(|| ApiError::bad_request("Request was denied"))?;

    tx.commit().await?;

    Ok(ApiJson(CollectionResponse::seen_by(
        collection,
        account.uuid,
    )))
}

/// Change who may see a collection
#[post("/{collection}")]
pub async fn set_visibility_collection(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    ApiJson(SetCollectionVisibilityRequest { visibility }): ApiJson<SetCollectionVisibilityRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::set_visibility(&mut tx, account.uuid, collection_uuid, visibility).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;
    Ok(ApiJson(()))
}

#[put("/{collection}")]
pub async fn update_collection(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    ApiJson(UpdateCollectionRequest {
        name,
        description,
        color,
        icon,
        folder,
    }): ApiJson<UpdateCollectionRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let update = CollectionUpdate {
        name,
        description,
        color,
        icon,
        folder,
    };

    match Collection::update(&mut tx, account.uuid, collection_uuid, update).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// File a collection into one of the account's folders
///
/// `null` takes it out of its folder.
#[post("/{collection}/folder")]
pub async fn set_collection_folder(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    ApiJson(SetCollectionFolderRequest { folder }): ApiJson<SetCollectionFolderRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::set_folder(&mut tx, account.uuid, collection_uuid, folder).await? {
        CollectionAccess::Granted(()) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

#[delete("/{collection}")]
pub async fn delete_collection(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::delete(&mut tx, account.uuid, collection_uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Mint a fresh secret for a collection's share link
///
/// Invalidates every link handed out so far. Does not change the visibility —
/// a token only resolves while the collection is `Unlisted`.
#[post("/{collection}/share-token")]
pub async fn rotate_share_token(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<RotateShareTokenResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let share_token =
        match Collection::rotate_share_token(&mut tx, account.uuid, collection_uuid).await? {
            CollectionAccess::Granted(token) => token,
            CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
        };

    tx.commit().await?;

    Ok(ApiJson(RotateShareTokenResponse { share_token }))
}

/// List a page of a collection's cards, sorted and filtered
///
/// The endpoint the card list is meant to be read through. Everything comes out
/// of one query joined against the catalog, so a page costs one request and the
/// client resolves nothing against Scryfall.
#[get("/{collection}/cards")]
pub async fn list_collection_cards(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    Query(query): Query<ListCardsQuery>,
) -> ApiResult<ApiJson<ListCardsResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    // Checked here rather than folded into the listing query: that one is
    // hand-written sql, and an ownership condition spelled out inside it is a
    // thing to forget the next time it is edited.
    match Collection::may_administer(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let tags = query.tag_filter()?;
    let limit = query.limit.clamp(1, MAX_LIMIT);
    let page = EntryPage::read(
        &mut tx,
        collection_uuid,
        &EntryQuery {
            group: query.group,
            sort: query.sort,
            descending: query.descending,
            limit,
            offset: query.offset,
            after: query.after,
            search: query.search,
            condition: query.condition,
            finish: query.finish,
            rarity: query.rarity,
            printing: query.printing,
            tags,
        },
    )
    .await?;

    tx.commit().await?;

    Ok(ApiJson(ListCardsResponse {
        entries: page
            .entries
            .into_iter()
            .map(ListedEntryResponse::from)
            .collect(),
        total: page.total,
        total_copies: page.total_copies,
        listed: page.listed,
        groups: page
            .groups
            .into_iter()
            .map(GroupTotalResponse::from)
            .collect(),
        limit,
        offset: query.offset,
        next_cursor: page.next_cursor,
    }))
}

/// Count a collection's statistics
///
/// Everything the statistics tab draws, from one query joined against the
/// catalog — the client fetches this single object instead of every entry and
/// every card behind it. All money is euro cents, all counts are copies.
/// What this collection has lent out to decks
///
/// Cards that moved into a deck are no longer rows of the collection, so a list of it
/// would quietly be missing them. This is the other half of the shelf: what is
/// out, and which deck it is in.
#[get("/{collection}/on-loan")]
pub async fn list_collection_on_loan(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<ListOnLoanResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::may_administer(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let loans = OnLoan::read_for_collection(&mut tx, collection_uuid)
        .await?
        .into_iter()
        .map(OnLoanResponse::from)
        .collect();

    tx.commit().await?;

    Ok(ApiJson(ListOnLoanResponse { loans }))
}

#[get("/{collection}/statistics")]
pub async fn get_collection_statistics(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<CollectionStatisticsResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    // Checked here rather than folded into the statistics query: that one is
    // hand-written sql, and an ownership condition spelled out inside it is a
    // thing to forget the next time it is edited.
    match Collection::may_administer(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let statistics = CollectionStatistics::compute(&mut tx, collection_uuid).await?;

    tx.commit().await?;

    Ok(ApiJson(CollectionStatisticsResponse::from(statistics)))
}

/// List every stack filed in a collection
///
/// Superseded by [`list_collection_cards`], which pages and carries the card
/// data with it. Kept while the import dialog still reads the whole collection
/// to work out what it would be topping up.
#[get("/{collection}/entries")]
pub async fn list_collection_entries(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
) -> ApiResult<ApiJson<ListCollectionEntriesResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let entries = CollectionEntry::get_all_in_collection(&mut tx, account.uuid, collection_uuid)
        .await?
        .into_iter()
        .map(CollectionEntryResponse::from)
        .collect();

    tx.commit().await?;

    Ok(ApiJson(ListCollectionEntriesResponse { entries }))
}

/// File stacks of cards into a collection
#[post("/{collection}/entries")]
pub async fn add_collection_entries(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    ApiJson(AddCollectionEntriesRequest { entries }): ApiJson<AddCollectionEntriesRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    // The insert cannot carry the ownership condition itself, so it is checked
    // first — inside the same transaction, so nothing can change in between.
    match Collection::may_change_entries(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let inserts = entries
        .into_iter()
        .map(|entry| CollectionEntryInsert {
            printing: entry.printing,
            quantity: entry.quantity,
            condition: entry.condition,
            finish: entry.finish,
            signed: entry.signed,
            purchase_price_cents: entry.purchase_price_cents,
            acquired_at: entry.acquired_at.map(|date| date.0),
        })
        .collect();
    CollectionEntry::create_many(&mut tx, collection_uuid, inserts).await?;

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Change a stack: its count, condition, finish, signature, price, date or printing
///
/// Every field is optional; whatever is left out stays as it is.
#[patch("/{collection}/entries/{entry}")]
pub async fn update_collection_entry(
    account: Account,
    Path((collection_uuid, entry_uuid)): Path<(CollectionUuid, CollectionEntryUuid)>,
    ApiJson(request): ApiJson<UpdateCollectionEntryRequest>,
) -> ApiResult<ApiJson<CollectionEntryResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::may_change_entries(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    if request.quantity.is_some_and(|quantity| quantity < 1) {
        return Err(ApiError::bad_request("A stack holds at least one copy"));
    }

    let patch = CollectionEntryPatch {
        printing: request.printing,
        quantity: request.quantity,
        condition: request.condition,
        finish: request.finish,
        signed: request.signed,
        purchase_price_cents: request.purchase_price_cents,
        acquired_at: request
            .acquired_at
            .map(|date| date.map(|SchemaDate(date)| date)),
    };

    let entry = match CollectionEntry::update(&mut tx, collection_uuid, entry_uuid, patch).await? {
        CollectionAccess::Granted(entry) => entry,
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    };

    tx.commit().await?;

    Ok(ApiJson(CollectionEntryResponse::from(entry)))
}

/// Move copies out of a stack into a new one
///
/// For the case where part of a stack is no longer interchangeable with the
/// rest — one of four copies got played, or was sleeved as a foil by mistake.
#[post("/{collection}/entries/{entry}/split")]
pub async fn split_collection_entry(
    account: Account,
    Path((collection_uuid, entry_uuid)): Path<(CollectionUuid, CollectionEntryUuid)>,
    ApiJson(request): ApiJson<SplitCollectionEntryRequest>,
) -> ApiResult<ApiJson<SplitCollectionEntryResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::may_change_entries(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let split = CollectionEntrySplit {
        condition: request.condition,
        finish: request.finish,
        signed: request.signed,
        purchase_price_cents: request.purchase_price_cents,
        acquired_at: request
            .acquired_at
            .map(|date| date.map(|SchemaDate(date)| date)),
    };

    let (source, created) = match CollectionEntry::split(
        &mut tx,
        collection_uuid,
        entry_uuid,
        request.quantity,
        split,
    )
    .await?
    {
        SplitOutcome::Split { source, created } => (source, created),
        SplitOutcome::Denied => return Err(ApiError::bad_request("Request was denied")),
        SplitOutcome::TooFewCopies => {
            return Err(ApiError::bad_request(
                "Fewer copies than the stack holds have to move out",
            ));
        }
    };

    tx.commit().await?;

    Ok(ApiJson(SplitCollectionEntryResponse {
        source: CollectionEntryResponse::from(source),
        created: CollectionEntryResponse::from(created),
    }))
}

/// Combine stacks of the same cards into one
///
/// The oldest of them survives and takes over the copies, the averaged purchase
/// price and the earliest acquisition date.
#[post("/{collection}/entries/merge")]
pub async fn merge_collection_entries(
    account: Account,
    Path(collection_uuid): Path<CollectionUuid>,
    ApiJson(MergeCollectionEntriesRequest { entries }): ApiJson<MergeCollectionEntriesRequest>,
) -> ApiResult<ApiJson<CollectionEntryResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::may_change_entries(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let merged = match CollectionEntry::merge(&mut tx, collection_uuid, &entries).await? {
        MergeOutcome::Merged(entry) => entry,
        MergeOutcome::Denied => return Err(ApiError::bad_request("Request was denied")),
        MergeOutcome::Incompatible => {
            return Err(ApiError::bad_request(
                "Only two or more stacks of the same printing, condition, finish and signature can be merged",
            ));
        }
    };

    tx.commit().await?;

    Ok(ApiJson(CollectionEntryResponse::from(merged)))
}

/// Remove a stack from a collection
#[delete("/{collection}/entries/{entry}")]
pub async fn delete_collection_entry(
    account: Account,
    Path((collection_uuid, entry_uuid)): Path<(CollectionUuid, CollectionEntryUuid)>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match Collection::may_change_entries(&mut tx, collection_uuid, account.uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    match CollectionEntry::delete(&mut tx, collection_uuid, entry_uuid).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Put a card-wide tag on a stack
///
/// The tag lands on the card the stack holds, not on the row: another copy of
/// the same card, in another printing, language or collection, carries it from
/// then on, and so does every slot of it in a deck. That is what makes a tag
/// worth keeping across a whole account, and why only the tags that are not
/// local to a deck can be put on here.
#[post("/{collection}/entries/{entry}/tags/{tag}")]
pub async fn assign_collection_entry_tag(
    account: Account,
    Path((collection_uuid, entry_uuid, tag_uuid)): Path<(
        CollectionUuid,
        CollectionEntryUuid,
        DeckTagUuid,
    )>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let printing = tagged_printing(&mut tx, account.uuid, collection_uuid, entry_uuid).await?;
    match DeckTag::assign_to_card(&mut tx, account.uuid, tag_uuid, printing).await? {
        DeckAccess::Granted(()) => {}
        DeckAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Take a card-wide tag off a stack, see [`assign_collection_entry_tag`]
#[delete("/{collection}/entries/{entry}/tags/{tag}")]
pub async fn unassign_collection_entry_tag(
    account: Account,
    Path((collection_uuid, entry_uuid, tag_uuid)): Path<(
        CollectionUuid,
        CollectionEntryUuid,
        DeckTagUuid,
    )>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    let printing = tagged_printing(&mut tx, account.uuid, collection_uuid, entry_uuid).await?;
    match DeckTag::unassign_from_card(&mut tx, account.uuid, tag_uuid, printing).await? {
        DeckAccess::Granted(()) => {}
        DeckAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// The printing a tag is being put on, once the stack is known to be the account's
async fn tagged_printing(
    tx: &mut Transaction,
    account: AccountUuid,
    collection: CollectionUuid,
    entry: CollectionEntryUuid,
) -> ApiResult<Uuid> {
    match Collection::may_administer(&mut *tx, collection, account).await? {
        CollectionAccess::Granted(_) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    let entry = CollectionEntry::get(&mut *tx, collection, entry)
        .await?
        .ok_or_else(|| ApiError::bad_request("Request was denied"))?;
    Ok(entry.printing)
}
