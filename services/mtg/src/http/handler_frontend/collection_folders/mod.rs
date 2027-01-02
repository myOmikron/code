//! The shelves an account files its collections on
//!
//! Which folder a collection lies in is set on the collection, over in
//! [`super::collections`].

use galvyn::core::GalvynRouter;

use crate::http::middleware::account_required::AccountRequiredLayer;

pub mod handler;
pub mod schema;

/// Initialize the routes for collection folders
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        .handler(handler::get_all_collection_folders)
        .handler(handler::create_collection_folder)
        .handler(handler::update_collection_folder)
        .handler(handler::set_collection_folder_parent)
        .handler(handler::delete_collection_folder)
        .wrap(AccountRequiredLayer)
}
