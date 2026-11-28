//! The ranking that picks a card's Default printing (see the glossary)
//!
//! A name or an oracle id alone says nothing about which printing was meant.
//! Every query that picks one anyway ranks the printing rows, aliased `p`, by
//! [`ranking`], so the resolve endpoint and the dating stack agree on which
//! printing a card gets for the same Account.

use crate::models::account::DefaultPrintingOrder;

/// `p` is released already, so it can be picked for a card named without a set
///
/// A printing without a release date is kept; [`ranking`] puts it behind the
/// dated ones of the same price.
pub const RELEASED: &str = "(p.released_at IS NULL OR p.released_at <= CURRENT_DATE)";

/// `p` exists without foil
const EXISTS_WITHOUT_FOIL: &str = "('nonfoil' = ANY(string_to_array(p.finishes, ',')))";

/// `p` exists in a finish with a sheen, foil or etched
const EXISTS_IN_FOIL: &str = "(string_to_array(p.finishes, ',') && ARRAY['foil', 'etched'])";

/// Which copies of a card the Default printing is chosen for
#[derive(Copy, Clone, Debug, Default, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub enum RankedFinish {
    /// Copies nothing marks as foil: ranked by the non-foil price, a printing
    /// that exists only in foil by its foil price
    #[default]
    Plain,
    /// Copies marked foil: only printings that exist in foil, ranked by the foil price
    Foil,
}

impl RankedFinish {
    /// The condition on `p` a printing has to meet to be ranked at all
    pub fn condition(self) -> &'static str {
        match self {
            RankedFinish::Plain => "TRUE",
            RankedFinish::Foil => EXISTS_IN_FOIL,
        }
    }

    /// The price of `p` in euro cents the ranking compares, `NULL` for an unpriced one
    fn price(self) -> &'static str {
        match self {
            RankedFinish::Plain => {
                "(CASE WHEN 'nonfoil' = ANY(string_to_array(p.finishes, ',')) \
                 THEN p.price_eur ELSE p.price_eur_foil END)"
            }
            RankedFinish::Foil => "p.price_eur_foil",
        }
    }
}

/// The `ORDER BY` keys that put the Default printing of a card first
///
/// `lang` is an SQL expression for the language asked for, a placeholder or a
/// quoted literal. Callers prepend the keys their `DISTINCT ON` needs. In order:
///
/// 1. The language asked for, then English.
/// 2. A legal printing that exists without foil, then a legal one, then one
///    that exists without foil. Legality tells a card from a token of the same
///    name (a token is legal nowhere) and is a preference rather than a filter,
///    so a name that only a token or an un-set card carries still resolves.
/// 3. Cheapest first: priced before unpriced, the lowest price, then the newest.
///    Newest first: the newest, then the lowest price, priced before unpriced.
///    The price is the one [`RankedFinish`] names.
/// 4. The lowest collector number, then the id, so the choice is stable.
pub fn ranking(lang: &str, order: DefaultPrintingOrder, finish: RankedFinish) -> String {
    let price = finish.price();
    let age_and_price = match order {
        DefaultPrintingOrder::CheapestFirst => {
            format!("{price} ASC NULLS LAST, p.released_at DESC NULLS LAST")
        }
        DefaultPrintingOrder::NewestFirst => {
            format!("p.released_at DESC NULLS LAST, {price} ASC NULLS LAST")
        }
    };

    format!(
        "(p.lang = {lang}) DESC, (p.lang = 'en') DESC, \
         (p.legal_formats <> '' AND {EXISTS_WITHOUT_FOIL}) DESC, \
         (p.legal_formats <> '') DESC, \
         {EXISTS_WITHOUT_FOIL} DESC, \
         {age_and_price}, \
         p.collector_number_sort ASC, p.id ASC"
    )
}
