use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use serde::Deserialize;
use serde::Serialize;

use crate::models::account::DefaultPrintingOrder;

/// The account's Default printing order
#[derive(Serialize, JsonSchema)]
pub struct DefaultPrintingOrderResponse {
    /// Which printing a card added by its name alone gets
    pub order: DefaultPrintingOrder,
}

/// Changes the account's Default printing order
#[derive(Deserialize, JsonSchema)]
pub struct SetDefaultPrintingOrderRequest {
    /// Which printing a card added by its name alone gets from now on
    pub order: DefaultPrintingOrder,
}
