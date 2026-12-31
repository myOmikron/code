//! Schemas for [`super::handler`]

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::stuff::schema::SchemaDate;
use galvyn::rorm::fields::types::MaxStr;
use serde::Deserialize;
use serde::Serialize;
use uuid::Uuid;

use crate::models::oracle_tag::OracleTag;
use crate::models::price::PriceDay;
use crate::models::printing::BracketFlags;
use crate::models::printing::PrintingLanguage;
use crate::models::printing::resolve::PrintingLookup;
use crate::models::printing::resolve::ResolvedPrinting;

/// How one row of an import names the card it wants
///
/// Everything is optional because every exporter writes a different subset.
/// What is present decides how precisely the card is named: an id names exactly
/// one printing, a set code with a collector number names one card in every
/// language, a name alone names a card but not which printing of it.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PrintingLookupRequest {
    /// Scryfall's id of the printing, when the export carried one
    #[serde(default)]
    pub id: Option<Uuid>,
    /// Set code, in any case
    #[serde(default)]
    pub set_code: Option<MaxStr<16>>,
    /// Collector number as printed
    #[serde(default)]
    pub collector_number: Option<MaxStr<32>>,
    /// The printed name
    #[serde(default)]
    pub name: Option<MaxStr<512>>,
    /// The language the row is in, as Scryfall's code, English when absent
    #[serde(default)]
    pub lang: Option<MaxStr<16>>,
    /// Whether the row is marked foil
    ///
    /// A row naming the card by its name alone then gets the Default printing
    /// among the printings that exist in foil, by their foil price. A card
    /// never printed in foil still gets its Default printing, not filed as foil.
    #[serde(default)]
    pub foil: bool,
}

/// A list of cards to place in the catalog
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ResolvePrintingsRequest {
    /// The rows to look up, in any order
    pub lookups: Vec<PrintingLookupRequest>,
}

/// What the catalog knows about a card an import asked for
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ResolvedPrintingResponse {
    /// Which lookup this answers, as its position in the request
    ///
    /// Answers carry their question rather than the list carrying a hole per
    /// unmatched row: a five-figure import is mostly cards the catalog knows,
    /// and the few it does not are what the client reports as unmatched.
    pub lookup: u32,
    /// Scryfall's id of the printing — what a collection entry stores
    pub id: Uuid,
    /// The printed name
    pub name: String,
    /// Set code, upper case
    pub set_code: String,
    /// Full set name
    pub set_name: String,
    /// Collector number as printed
    pub collector_number: String,
    /// Language of this printing, as Scryfall's code
    pub lang: String,
    /// The finishes this printing exists in, as Scryfall spells them
    pub finishes: Vec<String>,
    /// Whether the row's copies are filed as foil
    ///
    /// For a row marked foil whose printing exists in foil or etched, and for a
    /// printing that exists only in foil or etched.
    pub foil: bool,
}

/// What the catalog could place
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ResolvePrintingsResponse {
    /// The printings, each naming the lookup it answers
    ///
    /// A lookup no printing names is one the catalog holds no card for. That is
    /// an answer, not a failure — the row has to be reported as unmatched
    /// rather than dropped, and a card the catalog does not know cannot be
    /// filed anyway.
    pub printings: Vec<ResolvedPrintingResponse>,
}

impl From<PrintingLookupRequest> for PrintingLookup {
    fn from(lookup: PrintingLookupRequest) -> Self {
        Self {
            id: lookup.id,
            set_code: lookup.set_code.map(|value| value.to_string()),
            collector_number: lookup.collector_number.map(|value| value.to_string()),
            name: lookup.name.map(|value| value.to_string()),
            lang: lookup.lang.map(|value| value.to_string()),
            foil: lookup.foil,
        }
    }
}

impl From<(u32, ResolvedPrinting)> for ResolvedPrintingResponse {
    fn from((lookup, printing): (u32, ResolvedPrinting)) -> Self {
        Self {
            lookup,
            id: printing.id,
            name: printing.name,
            set_code: printing.set_code,
            set_name: printing.set_name,
            collector_number: printing.collector_number,
            lang: printing.lang,
            // Stored joined by commas, see `ListedCardResponse`.
            finishes: printing
                .finishes
                .split(',')
                .filter(|finish| !finish.is_empty())
                .map(str::to_owned)
                .collect(),
            foil: printing.foil,
        }
    }
}

/// What one card cost on one day
///
/// All four are euro cents and all four may be absent: Cardmarket quotes no
/// foil price for a card that was never printed in foil, and no price at all
/// for a product nobody is offering that day.
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PriceDayResponse {
    /// The day the guide quoted these prices for
    pub day: SchemaDate,
    /// The cheapest offer
    pub low_cents: Option<i32>,
    /// Cardmarket's trend price
    pub trend_cents: Option<i32>,
    /// The cheapest foil offer
    pub low_foil_cents: Option<i32>,
    /// The foil trend price
    pub trend_foil_cents: Option<i32>,
}

impl From<PriceDay> for PriceDayResponse {
    fn from(day: PriceDay) -> Self {
        Self {
            day: SchemaDate(day.day),
            low_cents: day.low,
            trend_cents: day.trend,
            low_foil_cents: day.low_foil,
            trend_foil_cents: day.trend_foil,
        }
    }
}

/// What a card has cost over time
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PriceHistoryResponse {
    /// The days, oldest first
    ///
    /// Daily for the last quarter and weekly before that — the history is
    /// thinned as it ages, so a chart should plot against the dates rather
    /// than against the position in this list.
    pub days: Vec<PriceDayResponse>,
}

/// One language the same card exists in
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PrintingLanguageResponse {
    /// Scryfall's id of that language's printing — what a stack stores
    pub id: Uuid,
    /// The language, as Scryfall's code
    pub lang: String,
    /// Artwork for a list row
    pub image_small: Option<String>,
}

/// The languages a card was printed in
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct PrintingLanguagesResponse {
    /// One per language, English first, the printing asked about included
    pub languages: Vec<PrintingLanguageResponse>,
}

impl From<PrintingLanguage> for PrintingLanguageResponse {
    fn from(language: PrintingLanguage) -> Self {
        Self {
            id: language.id,
            lang: language.lang,
            image_small: language.image_small,
        }
    }
}

/// Printings to read the bracket flags of
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BracketFlagsRequest {
    /// Scryfall's ids of the printings
    pub printings: Vec<Uuid>,
}

/// Which Commander bracket rules one printing counts towards
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BracketFlagsEntryResponse {
    /// Scryfall's id of the printing
    pub id: Uuid,
    /// Whether Wizards lists the card as a Game Changer
    pub game_changer: bool,
    /// Whether the card is a Permanent Fast Mana Game Changer
    pub fast_mana: bool,
    /// Whether the card denies lands en masse
    pub mass_land_denial: bool,
    /// Whether the card takes extra turns
    pub extra_turns: bool,
}

/// The printings asked about that count towards a bracket rule
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BracketFlagsResponse {
    /// One per flagged printing; a printing that is missing counts towards none
    pub printings: Vec<BracketFlagsEntryResponse>,
}

impl From<BracketFlags> for BracketFlagsEntryResponse {
    fn from(flags: BracketFlags) -> Self {
        Self {
            id: flags.id,
            game_changer: flags.game_changer,
            fast_mana: flags.fast_mana,
            mass_land_denial: flags.mass_land_denial,
            extra_turns: flags.extra_turns,
        }
    }
}

/// One Oracle tag of a card
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct OracleTagResponse {
    /// What `otag:` in a Scryfall search takes
    pub slug: String,
    /// The tag's name, in English
    pub label: String,
    /// What the tag means, in English, where Tagger says
    pub description: Option<String>,
}

/// The Oracle tags of a card
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct OracleTagsResponse {
    /// The tags, the one on the fewest cards first
    pub tags: Vec<OracleTagResponse>,
}

impl From<OracleTag> for OracleTagResponse {
    fn from(tag: OracleTag) -> Self {
        Self {
            slug: tag.slug,
            label: tag.label,
            description: tag.description,
        }
    }
}
