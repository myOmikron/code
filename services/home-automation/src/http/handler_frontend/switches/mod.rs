//! The Switches of the household, pressed from the app through Node-RED

use galvyn::core::GalvynRouter;
use galvyn_identity::AuthRequiredLayer;

pub mod handler;
pub mod schema;

/// Initializes the switch routes, all behind a login
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        .handler(handler::get_switches)
        .handler(handler::press_all_off)
        .handler(handler::press_switch)
        .wrap(AuthRequiredLayer)
}
