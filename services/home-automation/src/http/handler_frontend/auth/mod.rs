//! Authentication: OIDC login through the household's OpenID provider

use galvyn::core::GalvynRouter;
use galvyn_identity::AuthRequiredLayer;

pub mod handler;
pub mod schema;

/// The path the OpenID provider sends the browser back to
///
/// Joined to the public origin, it is the redirect uri registered with the
/// provider: changing it breaks login until the registration follows.
pub const CALLBACK_PATH: &str = "/api/frontend/v1/auth/oidc/callback";

/// The frontend page a logged-in account lands on
pub const LOGGED_IN_PAGE: &str = "/";

/// The frontend page a refused login returns to, with `oidc_error` set
pub const LOGIN_PAGE: &str = "/login";

/// Initializes the auth routes
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        .handler(handler::get_openid_provider)
        .handler(handler::start_oidc_login)
        .handler(handler::finish_oidc_login)
        .handler(handler::logout)
        .merge(
            GalvynRouter::new()
                .handler(handler::me)
                .wrap(AuthRequiredLayer),
        )
}
