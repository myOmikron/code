//! Handlers for the card catalog

use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::get;
use galvyn::post;
use galvyn::rorm::Database;
use uuid::Uuid;

use crate::http::handler_frontend::printings::schema::BracketFlagsEntryResponse;
use crate::http::handler_frontend::printings::schema::BracketFlagsRequest;
use crate::http::handler_frontend::printings::schema::BracketFlagsResponse;
use crate::http::handler_frontend::printings::schema::OracleTagResponse;
use crate::http::handler_frontend::printings::schema::OracleTagsResponse;
use crate::http::handler_frontend::printings::schema::PriceDayResponse;
use crate::http::handler_frontend::printings::schema::PriceHistoryResponse;
use crate::http::handler_frontend::printings::schema::PrintingLanguageResponse;
use crate::http::handler_frontend::printings::schema::PrintingLanguagesResponse;
use crate::http::handler_frontend::printings::schema::ResolvePrintingsRequest;
use crate::http::handler_frontend::printings::schema::ResolvePrintingsResponse;
use crate::http::handler_frontend::printings::schema::ResolvedPrintingResponse;
use crate::models::account::Account;
use crate::models::oracle_tag::OracleTag;
use crate::models::price::CardmarketPrice;
use crate::models::printing::Printing;
use crate::models::printing::resolve::PrintingLookup;
use crate::models::printing::resolve::ResolvedPrinting;

/// How many cards one request may ask about
///
/// An import of a five-figure collection has to be split, and splitting it is
/// what lets the client show how far it has got. Large enough that the whole
/// thing is a handful of requests rather than the hundreds the browser used to
/// send to Scryfall.
const MAX_LOOKUPS: usize = 2_000;

/// Place cards in the catalog
///
/// Takes the rows of an imported collection as the exporter wrote them (an id,
/// a set and a collector number, or a bare name) and answers with the printing
/// each names. A bare name gets the card's Default printing under the logged-in
/// Account's Default printing order. Every answer carries the position of the
/// lookup it belongs to; a lookup nothing names is one the catalog holds no
/// card for.
///
/// This is the catalog the collection listing and the statistics are already
/// answered from, so nothing can be filed here that those cannot read back.
#[post("/resolve")]
pub async fn resolve_printings(
    account: Account,
    ApiJson(ResolvePrintingsRequest { lookups }): ApiJson<ResolvePrintingsRequest>,
) -> ApiResult<ApiJson<ResolvePrintingsResponse>> {
    if lookups.len() > MAX_LOOKUPS {
        return Err(ApiError::bad_request("Too many cards in one request"));
    }

    let lookups: Vec<PrintingLookup> = lookups.into_iter().map(PrintingLookup::from).collect();

    let mut tx = Database::global().start_transaction().await?;
    let order = Account::default_printing_order(&mut tx, account.uuid).await?;
    let printings = ResolvedPrinting::resolve(&mut tx, &lookups, order).await?;
    tx.commit().await?;

    Ok(ApiJson(ResolvePrintingsResponse {
        printings: printings
            .into_iter()
            .enumerate()
            .filter_map(|(lookup, printing)| {
                // The cast cannot lose anything: the request was rejected above
                // if it held more lookups than `MAX_LOOKUPS`.
                printing.map(|printing| ResolvedPrintingResponse::from((lookup as u32, printing)))
            })
            .collect(),
    }))
}

/// How many printings one bracket flag request may ask about
///
/// A page of search hits or a fill, not a collection.
const MAX_FLAG_LOOKUPS: usize = 500;

/// Which Commander bracket rules the given printings count towards
///
/// What a card would do to a deck's Bracket claim, asked before it is added.
#[post("/bracket-flags")]
pub async fn get_bracket_flags(
    ApiJson(BracketFlagsRequest { printings }): ApiJson<BracketFlagsRequest>,
) -> ApiResult<ApiJson<BracketFlagsResponse>> {
    if printings.len() > MAX_FLAG_LOOKUPS {
        return Err(ApiError::bad_request("Too many cards in one request"));
    }

    let mut tx = Database::global().start_transaction().await?;
    let flags = Printing::bracket_flags(&mut tx, &printings).await?;
    tx.commit().await?;

    Ok(ApiJson(BracketFlagsResponse {
        printings: flags
            .into_iter()
            .map(BracketFlagsEntryResponse::from)
            .collect(),
    }))
}

/// What a card has cost over time
///
/// Read from Cardmarket's daily price guide, keyed by the product the printing
/// is sold as. Daily for the last quarter, weekly before that — see
/// `models::price`.
///
/// An empty list is the honest answer for a card the guide does not carry and
/// for one whose first day has not been read yet. Nothing here is per language:
/// Cardmarket sells every language of a card as the one product.
#[get("/{printing}/price-history")]
pub async fn get_price_history(
    Path(printing): Path<Uuid>,
) -> ApiResult<ApiJson<PriceHistoryResponse>> {
    let mut tx = Database::global().start_transaction().await?;
    let days = CardmarketPrice::history(&mut tx, printing).await?;
    tx.commit().await?;

    Ok(ApiJson(PriceHistoryResponse {
        days: days.into_iter().map(PriceDayResponse::from).collect(),
    }))
}

/// Every language the same card exists in
///
/// A printing is one language, so this is what a card's language is changed
/// through: pick the sibling and point the stack at it. Nothing is fetched from
/// Scryfall for this — the catalog already holds every language of every
/// printing, prices included (see `Printing::inherit_from_english`).
///
/// An empty list is the honest answer for a printing the catalog does not know.
#[get("/{printing}/languages")]
pub async fn get_printing_languages(
    Path(printing): Path<Uuid>,
) -> ApiResult<ApiJson<PrintingLanguagesResponse>> {
    let mut tx = Database::global().start_transaction().await?;
    let languages = Printing::languages(&mut tx, printing).await?;
    tx.commit().await?;

    Ok(ApiJson(PrintingLanguagesResponse {
        languages: languages
            .into_iter()
            .map(PrintingLanguageResponse::from)
            .collect(),
    }))
}

/// What the card on a printing does, as the Scryfall Tagger project tags it
///
/// The rarest tag comes first. Open to anybody, since shared decks and
/// collections show card details without a login. An empty list is the answer
/// for a printing the catalog does not know and for a card without tags.
#[get("/{printing}/oracle-tags")]
pub async fn get_oracle_tags(Path(printing): Path<Uuid>) -> ApiResult<ApiJson<OracleTagsResponse>> {
    let mut tx = Database::global().start_transaction().await?;
    let tags = OracleTag::of_printing(&mut tx, printing).await?;
    tx.commit().await?;

    Ok(ApiJson(OracleTagsResponse {
        tags: tags.into_iter().map(OracleTagResponse::from).collect(),
    }))
}
