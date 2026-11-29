//! Default HTTP routes and shared middleware for microservices

use galvyn::core::GalvynRouter;

pub mod client;
mod handler;
pub mod rate_limit;
mod trace;

pub use trace::RecordStatus;
pub use trace::RequestTraceLayer;
pub use trace::trace_layer;

/// Returns the default routes every microservice exposes
pub fn default_routes() -> GalvynRouter {
    GalvynRouter::new()
        .handler(handler::metrics)
        .handler(handler::livez)
}
