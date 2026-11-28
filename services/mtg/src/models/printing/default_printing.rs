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
    fn price(self) -> String {
        match self {
            RankedFinish::Plain => format!(
                "(CASE WHEN {EXISTS_WITHOUT_FOIL} THEN p.price_eur ELSE p.price_eur_foil END)"
            ),
            RankedFinish::Foil => String::from("p.price_eur_foil"),
        }
    }
}

/// The language a [`ranking`] puts first
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum RankedLang {
    /// The language bound to the statement's parameter of this number, then English
    Asked(usize),
    /// English alone
    English,
}

impl RankedLang {
    /// The `ORDER BY` keys that put this language first
    fn keys(self) -> String {
        match self {
            RankedLang::Asked(parameter) => {
                format!("(p.lang = ${parameter}) DESC, (p.lang = 'en') DESC")
            }
            RankedLang::English => String::from("(p.lang = 'en') DESC"),
        }
    }
}

/// The `ORDER BY` keys that put the Default printing of a card first
///
/// The keys follow the glossary's Default printing under `order`, with the
/// price [`RankedFinish`] names. Callers prepend the keys their `DISTINCT ON`
/// needs.
pub fn ranking(lang: RankedLang, order: DefaultPrintingOrder, finish: RankedFinish) -> String {
    let lang = lang.keys();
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
        "{lang}, \
         (p.legal_formats <> '' AND {EXISTS_WITHOUT_FOIL}) DESC, \
         (p.legal_formats <> '') DESC, \
         {EXISTS_WITHOUT_FOIL} DESC, \
         {age_and_price}, \
         p.collector_number_sort ASC, p.id ASC"
    )
}
