use galvyn::core::Module;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::get;
use galvyn::put;
use galvyn::rorm::Database;

use crate::http::handler_frontend::accounts::printing_order::schema::DefaultPrintingOrderResponse;
use crate::http::handler_frontend::accounts::printing_order::schema::SetDefaultPrintingOrderRequest;
use crate::models::account::Account;

/// The logged-in account's Default printing order
#[get("/me/default-printing-order")]
pub async fn get_default_printing_order(
    account: Account,
) -> ApiResult<ApiJson<DefaultPrintingOrderResponse>> {
    let mut tx = Database::global().start_transaction().await?;
    let order = Account::default_printing_order(&mut tx, account.uuid).await?;
    tx.commit().await?;
    Ok(ApiJson(DefaultPrintingOrderResponse { order }))
}

/// Change the logged-in account's Default printing order
///
/// Deck entries and collection entries added before keep their printing.
#[put("/me/default-printing-order")]
pub async fn set_default_printing_order(
    account: Account,
    ApiJson(request): ApiJson<SetDefaultPrintingOrderRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;
    Account::set_default_printing_order(&mut tx, account.uuid, request.order).await?;
    tx.commit().await?;
    Ok(ApiJson(()))
}
