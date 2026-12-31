//! Building decks: their cards, zones and tags

use galvyn::core::GalvynRouter;

use crate::http::middleware::account_required::AccountRequiredLayer;

pub mod collaborators;
pub mod handler;
pub mod history;
pub mod schema;

/// Initialize the routes for decks
pub fn initialize_routes() -> GalvynRouter {
    GalvynRouter::new()
        // What the offered formats ask of a deck is the same answer for
        // everybody and says nothing about any account, and the public deck
        // search needs it to name the formats it filters by.
        .handler(handler::get_deck_formats)
        .merge(
            GalvynRouter::new()
                .handler(handler::get_all_decks)
                .handler(handler::create_deck)
                .handler(handler::get_deck)
                .handler(handler::update_deck)
                .handler(handler::set_visibility_deck)
                .handler(handler::set_deck_colors)
                .handler(handler::set_deck_bracket)
                .handler(handler::set_deck_rule_zero)
                .handler(handler::get_deck_advisor_settings)
                .handler(handler::set_deck_advisor_settings)
                .handler(handler::rotate_deck_share_token)
                .handler(handler::delete_deck)
                .handler(handler::set_deck_folder)
                .handler(handler::get_deck_sourcing)
                .handler(handler::get_deck_deviation)
                .handler(handler::get_deck_values)
                .handler(handler::take_deck_cards)
                .handler(handler::fill_deck_collection)
                .handler(handler::put_deck_proxies)
                .handler(handler::replace_deck_proxy)
                .handler(handler::return_deck_cards)
                .handler(handler::take_apart_physical_deck)
                .handler(handler::discard_deck_cards)
                .handler(handler::get_physical_deck)
                .handler(handler::list_deck_cards)
                .handler(handler::add_deck_card)
                .handler(handler::import_deck_cards)
                .handler(handler::read_deck_url)
                .handler(handler::update_deck_card)
                .handler(handler::delete_deck_card)
                .handler(handler::swap_deck_card)
                .handler(handler::move_deck_card)
                .handler(handler::create_deck_tag)
                .handler(handler::update_deck_tag)
                .handler(handler::delete_deck_tag)
                .handler(handler::assign_deck_card_tag)
                .handler(handler::unassign_deck_card_tag)
                .merge(history::initialize_routes())
                .merge(collaborators::initialize_routes())
                .wrap(AccountRequiredLayer),
        )
}
