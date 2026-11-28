//! The logged-in account and the passkeys that can reach it

use galvyn::core::GalvynRouter;
use galvyn_identity::AuthRequiredLayer;

use crate::http::middleware::account_required::AccountRequiredLayer;
use crate::http::middleware::impersonation_refused::ImpersonationRefusedLayer;

pub mod handler;
pub mod printing_order;
pub mod push;
pub mod schema;

/// Initializes the account routes
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        .merge(
            GalvynRouter::new()
                .handler(handler::me)
                .wrap(AuthRequiredLayer),
        )
        .merge(
            GalvynRouter::new()
                .handler(handler::end_impersonation)
                .merge(push::initialize_routes())
                .handler(printing_order::get_default_printing_order)
                .handler(printing_order::set_default_printing_order)
                .merge(
                    GalvynRouter::new()
                        .handler(handler::rename_account)
                        .handler(handler::delete_account)
                        .handler(handler::list_passkeys)
                        .handler(handler::start_add_passkey)
                        .handler(handler::finish_add_passkey)
                        .handler(handler::rename_passkey)
                        .handler(handler::delete_passkey)
                        .wrap(ImpersonationRefusedLayer),
                )
                .wrap(AccountRequiredLayer),
        )
}
