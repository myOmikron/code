//! HTTP module

use galvyn::core::GalvynRouter;
use galvyn::core::session;
use galvyn::openapi::OpenapiRouterExt;

pub mod handler_frontend;

/// Frontend API Page
pub struct FrontendApi;

/// Initializes all routes
pub fn initialize_routes() -> GalvynRouter {
    routes()
        .layer(session::layer())
        .layer(service_bootstrap::http::trace_layer())
}

/// Every route, without the layers around them
///
/// The `openapi` subcommand registers these without the session layer, which
/// needs a database.
pub fn routes() -> GalvynRouter {
    GalvynRouter::new()
        .nest(
            "/docs",
            service_bootstrap::openapi_docs_routes!(FrontendApi),
        )
        .nest(
            "/api/frontend/v1",
            handler_frontend::initialize_routes().openapi_page(FrontendApi),
        )
}
