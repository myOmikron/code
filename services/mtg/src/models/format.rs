//! What a format asks of a deck
//!
//! The construction rules only: how many cards, how many copies of one, whether
//! a commander is required. Whether a *card* is legal is a different question,
//! answered against the catalog — see [`crate::models::printing::TRACKED_FORMATS`].
//!
//! Adding a format takes three steps, and the first two are easy to forget:
//! put its slug into `TRACKED_FORMATS`, run `sync-catalog` so every printing
//! gets its `legal_formats` rewritten, and only then add a row here. A format
//! listed here but missing from the catalog reads as "no card is legal".
//!
//! One format's legality is not Scryfall's to report — see
//! [`archon`](crate::utils::archon), which the sync derives it from and which
//! also carries the bans this table has no room for: the ones that apply to a
//! zone rather than to a deck.

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use serde::Deserialize;
use serde::Serialize;

/// How many cards a deck holds
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum DeckSize {
    /// Exactly this many, commander included
    Exactly {
        /// The count
        cards: u16,
    },
    /// At least this many, no upper bound
    AtLeast {
        /// The count
        cards: u16,
    },
}

/// Whether the format is played with a commander
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum CommanderRule {
    /// No commander zone
    None,
    /// A commander is required
    Required {
        /// Fewest cards in the commander zone
        min: u8,
        /// Most cards in the commander zone, two for partners
        max: u8,
    },
}

/// What a format asks of a deck built for it
#[derive(Clone, Debug, Serialize, Deserialize, JsonSchema)]
pub struct FormatRules {
    /// The slug, matching Scryfall's `legalities` keys
    pub slug: &'static str,
    /// How many cards the deck holds
    pub deck_size: DeckSize,
    /// How many copies of one card may be played, ignoring basic lands
    pub max_copies: u8,
    /// Whether a commander is required, and how many
    pub commander: CommanderRule,
    /// How many cards the sideboard may hold, zero when the format has none
    pub sideboard: u8,
    /// Whether the deck's colours are bound to its commander's identity
    ///
    /// A default, not a verdict: there are commanders that grant the deck a
    /// colour outside their own identity, so a deck may overrule this with
    /// [`Deck::allowed_color_identity`](crate::models::deck::Deck::allowed_color_identity).
    pub color_identity_locked: bool,
    /// Whether a deck in this format claims one of the [`BRACKETS`]
    ///
    /// The brackets are Wizards' own, written for Commander and for nothing
    /// else: they talk about Game Changers, mass land denial and how early a
    /// two card combo goes off at a four player table. A Modern deck has no
    /// answer to give here, so it is not asked.
    pub has_brackets: bool,
}

/// The formats a deck can be built for
///
/// Every format Scryfall reports legality for, so a deck can be built for
/// anything the catalog can be asked about — see
/// [`TRACKED_FORMATS`](crate::models::printing::TRACKED_FORMATS), which this
/// list has to stay a subset of.
///
/// The singleton formats lead, because their shapes differ from one another;
/// everything after them is the ordinary sixty card deck with a fifteen card
/// sideboard, which is what the rest of constructed Magic is.
pub const FORMAT_RULES: [FormatRules; 24] = [
    FormatRules {
        slug: "commander",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 2 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: true,
    },
    FormatRules {
        slug: "duel",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 2 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "archon",
        // A hundred *at least*, unlike every other commander format: Archon
        // drops rule 903.5a and sets no ceiling at all.
        deck_size: DeckSize::AtLeast { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 2 },
        // Archon does have a sideboard, of exactly one card, and that card has
        // to be the companion. The companion has a zone of its own here and is
        // counted there, which leaves nothing this number could permit.
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "predh",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 2 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "paupercommander",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 2 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "oathbreaker",
        deck_size: DeckSize::Exactly { cards: 60 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 2, max: 2 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "brawl",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 1 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "competitivebrawl",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 1 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "standardbrawl",
        deck_size: DeckSize::Exactly { cards: 60 },
        max_copies: 1,
        commander: CommanderRule::Required { min: 1, max: 1 },
        sideboard: 0,
        color_identity_locked: true,
        has_brackets: false,
    },
    FormatRules {
        slug: "gladiator",
        deck_size: DeckSize::Exactly { cards: 100 },
        max_copies: 1,
        commander: CommanderRule::None,
        sideboard: 0,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "standard",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "future",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "pioneer",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "modern",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "legacy",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "vintage",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "pauper",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "penny",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "premodern",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "oldschool",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "historic",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "timeless",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "alchemy",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
    FormatRules {
        slug: "tlr",
        deck_size: DeckSize::AtLeast { cards: 60 },
        max_copies: 4,
        commander: CommanderRule::None,
        sideboard: 15,
        color_identity_locked: false,
        has_brackets: false,
    },
];

/// The rules of one format, or `None` for a slug that is not offered
pub fn rules_for(slug: &str) -> Option<&'static FormatRules> {
    FORMAT_RULES.iter().find(|rules| rules.slug == slug)
}

/// Whether a deck built for this format may claim a bracket
///
/// A slug the service does not offer claims none either: there is nothing to
/// hold the claim against.
pub fn has_brackets(slug: &str) -> bool {
    rules_for(slug).is_some_and(|rules| rules.has_brackets)
}

/// Whether a format is played with a commander, so its games count commander damage
///
/// A slug the service does not offer has none.
pub fn has_commander(slug: &str) -> bool {
    rules_for(slug).is_some_and(|rules| matches!(rules.commander, CommanderRule::Required { .. }))
}

/// How much extra-turn play a bracket tolerates
///
/// Brackets 1 to 3 ask that a deck does not intend to take more than one
/// extra turn, which is read as "not two extra-turn cards"; the top two ask
/// nothing. A single Time Warp is a legal Battlecruiser card, so a yes/no
/// about the card itself would be wrong.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum ExtraTurnRule {
    /// Extra turns, as long as the deck cannot take them back to back
    NoChaining,
    /// No limit
    Any,
}

/// How much combo play a bracket tolerates
///
/// Brackets 1 to 3 play no two-card combo; a longer line is the table's
/// judgement, not the deck's. The top two ask nothing.
#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum ComboRule {
    /// Combos, as long as none of them is two cards
    NoTwoCard,
    /// No limit
    Any,
}

/// What a Commander bracket asks of a deck
///
/// Wizards' five brackets as of the beta update of 2026-12-14, from a themed
/// pile to anything goes. Five of their conditions are read against the deck:
/// Game Changers and the fast mana among them from Scryfall's curated flags,
/// mass land denial and extra turns from the catalog flags derived in
/// [`crate::utils::bracket_flags`], and two-card combos from the graph
/// advisor. How many turns a deck sets up for remains a judgement about how
/// it *plays*, so it stays with the builder.
#[derive(Clone, Debug, Serialize, Deserialize, JsonSchema)]
pub struct BracketRules {
    /// Which bracket, one to five
    pub number: u8,
    /// The slug the client turns into a name
    pub slug: &'static str,
    /// How many Game Changers may be played, `None` for no limit
    pub max_game_changers: Option<u8>,
    /// How many of those Game Changers may be Permanent Fast Mana, `None` for no limit
    pub max_fast_mana: Option<u8>,
    /// Whether the bracket permits mass land denial
    ///
    /// Read as "is it allowed", which is what the values below say: brackets 1
    /// to 4 hold `false` because they play none. The wording matters: the
    /// legality band warns on `false`, so a reader who inverted this would
    /// silently invert every warning.
    pub mass_land_denial: bool,
    /// How much extra-turn play the bracket tolerates
    pub extra_turns: ExtraTurnRule,
    /// How much combo play the bracket tolerates
    pub combos: ComboRule,
}

/// The five Commander brackets
pub const BRACKETS: [BracketRules; 5] = [
    BracketRules {
        number: 1,
        slug: "exhibition",
        max_game_changers: Some(0),
        max_fast_mana: Some(0),
        mass_land_denial: false,
        extra_turns: ExtraTurnRule::NoChaining,
        combos: ComboRule::NoTwoCard,
    },
    BracketRules {
        number: 2,
        slug: "battlecruiser",
        max_game_changers: Some(0),
        max_fast_mana: Some(0),
        mass_land_denial: false,
        extra_turns: ExtraTurnRule::NoChaining,
        combos: ComboRule::NoTwoCard,
    },
    BracketRules {
        number: 3,
        slug: "clash",
        max_game_changers: Some(3),
        max_fast_mana: Some(0),
        mass_land_denial: false,
        extra_turns: ExtraTurnRule::NoChaining,
        combos: ComboRule::NoTwoCard,
    },
    BracketRules {
        number: 4,
        slug: "high-power",
        max_game_changers: Some(6),
        max_fast_mana: Some(3),
        mass_land_denial: false,
        extra_turns: ExtraTurnRule::Any,
        combos: ComboRule::Any,
    },
    BracketRules {
        number: 5,
        slug: "unlimited",
        max_game_changers: None,
        max_fast_mana: None,
        mass_land_denial: true,
        extra_turns: ExtraTurnRule::Any,
        combos: ComboRule::Any,
    },
];

/// The rules of one bracket, or `None` for a number outside one to five
pub fn bracket(number: u8) -> Option<&'static BracketRules> {
    BRACKETS.iter().find(|rules| rules.number == number)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::printing::TRACKED_FORMATS;

    #[test]
    fn every_format_has_catalog_legality() {
        for rules in &FORMAT_RULES {
            assert!(
                TRACKED_FORMATS.contains(&rules.slug),
                "{} has rules but the catalog does not track its legality",
                rules.slug,
            );
        }
    }

    #[test]
    fn commander_is_singleton_and_hundred() {
        let commander = rules_for("commander").expect("commander is offered");
        assert_eq!(commander.max_copies, 1);
        assert_eq!(commander.deck_size, DeckSize::Exactly { cards: 100 });
        assert!(commander.color_identity_locked);
    }

    #[test]
    fn brackets_climb_from_none_to_no_limit() {
        assert_eq!(bracket(1).expect("one").max_game_changers, Some(0));
        assert_eq!(bracket(3).expect("three").max_game_changers, Some(3));
        assert_eq!(bracket(4).expect("four").max_game_changers, Some(6));
        assert_eq!(bracket(5).expect("five").max_game_changers, None);
        assert!(bracket(0).is_none());
        assert!(bracket(6).is_none());
    }

    #[test]
    fn fast_mana_opens_at_high_power() {
        assert_eq!(bracket(3).expect("three").max_fast_mana, Some(0));
        assert_eq!(bracket(4).expect("four").max_fast_mana, Some(3));
        assert_eq!(bracket(5).expect("five").max_fast_mana, None);
    }

    #[test]
    fn only_unlimited_plays_mass_land_denial() {
        assert!(!bracket(4).expect("four").mass_land_denial);
        assert!(bracket(5).expect("five").mass_land_denial);
    }

    #[test]
    fn clash_keeps_two_card_combos_out() {
        assert_eq!(bracket(3).expect("three").combos, ComboRule::NoTwoCard);
        assert_eq!(
            bracket(3).expect("three").extra_turns,
            ExtraTurnRule::NoChaining
        );
        assert_eq!(bracket(4).expect("four").combos, ComboRule::Any);
        assert_eq!(bracket(4).expect("four").extra_turns, ExtraTurnRule::Any);
    }

    #[test]
    fn only_commander_claims_a_bracket() {
        assert!(has_brackets("commander"));
        assert!(!has_brackets("duel"));
        assert!(!has_brackets("modern"));
        assert!(!has_brackets("archon"));
    }

    #[test]
    fn commander_damage_counts_where_a_commander_is_played() {
        assert!(has_commander("commander"));
        assert!(has_commander("oathbreaker"));
        assert!(!has_commander("modern"));
        assert!(!has_commander("nonsense"));
    }

    #[test]
    fn unknown_slug_has_no_rules() {
        assert!(rules_for("canadian-highlander").is_none());
        assert!(rules_for("").is_none());
    }

    #[test]
    fn every_scryfall_format_can_be_built_for() {
        for format in TRACKED_FORMATS {
            assert!(
                rules_for(format).is_some(),
                "{format} is tracked but cannot be built for",
            );
        }
    }
}
