//! The card catalog, as far as a client has to ask about it

use galvyn::core::GalvynRouter;

use crate::http::middleware::account_required::AccountRequiredLayer;

pub mod handler;
pub mod schema;

/// Initializes the catalog routes
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new().handler(handler::get_oracle_tags).merge(
        GalvynRouter::new()
            .handler(handler::resolve_printings)
            .handler(handler::get_bracket_flags)
            .handler(handler::get_price_history)
            .handler(handler::get_printing_languages)
            .wrap(AccountRequiredLayer),
    )
}
