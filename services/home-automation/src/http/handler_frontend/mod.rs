//! All handlers for the frontend are defined in this module

use galvyn::core::GalvynRouter;

pub mod auth;
pub mod switches;

/// Initializes all routes for the frontend
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        .nest("/auth", auth::initialize_routes())
        .nest("/switches", switches::initialize_routes())
}
