"""Power-appropriate scoring. Pure functions — no database.

The bracket system's rules, not taste: brackets 1-2 play without intentional
two-card infinite combos and without game changers, so combo value ramps with
the power level and game changers are withheld below bracket 3. The bands are
fifths of [0, 1], mirrored by the frontend's `bracketSpeed`.
The Phase 8 eval cannot arbitrate this — its target is popularity and combo
pieces are popular — which is exactly why these are tested as rules.
"""

from __future__ import annotations

import dataclasses

import pytest

from deck_lab.power import weight_within_group
from deck_lab.suggestions import (
    BASIC_FLOOR_BRACKET_FIVE,
    BASIC_LAND_CAP,
    BASIC_LAND_RAMP,
    COMBO_CEILING_BRACKET_FIVE,
    COMBO_FLOOR_BRACKET_THREE,
    COMBO_SUGGESTION_LIMIT,
    DETECTED_THEME_FLOOR,
    DETECTED_THEME_LIMIT,
    EDHREC_CORROBORATION_SPAN,
    FAST_MANA_CAP,
    FAST_MANA_TARGET_BRACKET_FIVE,
    FIXING_CAP,
    FREE_SPELL_CAP,
    FREE_SPELL_CASTABLE_RATIO,
    MULTI_CHANNEL_BONUS,
    OFF_THEME_SHARE,
    ON_PROFILE_BOOST,
    PAGE_OVERLAP_FLOOR,
    PAGE_OVERLAP_MIN_DECK,
    SEAT_THEME_SLOTS,
    SPEED_BRACKET_FIVE,
    SPEED_BRACKET_FOUR,
    SPEED_BRACKET_THREE,
    SUPPLY_IDF_FLOOR,
    SUPPLY_SURPLUS_FLOOR,
    TUTOR_CAP,
    TUTOR_COMBO_TARGET_CAP,
    TUTOR_JOKER_MIN_LINES,
    TUTOR_TARGET_BASE,
    TUTOR_TARGET_BRACKET_FIVE,
    TYPE_SATURATION_RAMP,
    WEIGHT_BASIC_LAND,
    WEIGHT_COMBO,
    WEIGHT_FAST_MANA,
    WEIGHT_FIXING_LAND,
    WEIGHT_FREE_SPELL,
    WEIGHT_TUTOR_ACCESS,
    WEIGHT_TYPE_SATURATION,
    Provenance,
    Suggestion,
    _apply_theme_exclusions,
    _apply_type_saturation,
    _basic_land_provenance,
    _basic_names,
    _basic_scale,
    _Candidate,
    _combo_payoff_resource,
    _combo_provenance,
    _deck_surplus,
    _deck_theme_ids,
    _detected_theme_provenance,
    _detected_theme_targets,
    _drop_off_tribe_bridge_rows,
    _drop_off_tribe_rows,
    _fast_mana_provenance,
    _fast_mana_target,
    _fixing_provenance,
    _free_spell_provenance,
    _free_spell_target,
    _gate_combos_for_bracket,
    _gate_combos_for_payoff,
    _off_theme_lean,
    _page_aligned,
    _power_scale,
    _primary_group,
    _reserve_pinned_slots,
    _reserve_seat_slots,
    _resolve_theme_prefs,
    _role_provenance,
    _row_is_off_tribe,
    _row_is_on_tribe,
    _suggested_land_names,
    _supply_hits,
    _supply_match_targets,
    _theme_gate_sides,
    _theme_hits,
    _theme_provenance,
    _theme_vocabulary,
    _tutor_joker_provenance,
    _tutor_provenance,
    _tutor_scale,
    _tutor_target,
    _typal_hits,
    _typal_provenance,
    _withhold_bracket_breakers,
)
from deck_lab.vocabulary import Resource


class _Combo:
    """The two fields of a spellbook record the provenance builder reads."""

    def __init__(self, produces=None, card_names=()):
        self.produces = produces if produces is not None else ["infinite mana"]
        self.card_names = list(card_names)


def _candidate(name: str, *, game_changer: bool = False) -> _Candidate:
    return _Candidate(oracle_id=name, name=name, game_changer=game_changer)


# --- the ramp -------------------------------------------------------------


def test_power_scale_is_silent_through_brackets_one_and_two():
    assert _power_scale(0.0) == 0.0
    assert _power_scale(0.2) == 0.0
    assert _power_scale(SPEED_BRACKET_THREE - 0.01) == 0.0


def test_power_scale_reaches_full_value_at_bracket_four():
    """Everything is allowed from bracket 4 — full value starts there, not
    at the top of the meter."""
    assert _power_scale(SPEED_BRACKET_FOUR) == 1.0


def test_power_scale_climbs_across_bracket_four_to_a_cedh_ceiling():
    """At bracket 4-5 combos go from "legal" to "the point": a bare
    completion at flat value ranked a cEDH deck's win condition like a mid
    staple. Flat across 5 rather than climbing on — cEDH is a format, not a
    louder bracket 4."""
    midpoint = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2

    assert _power_scale(midpoint) == pytest.approx((1.0 + COMBO_CEILING_BRACKET_FIVE) / 2)
    assert _power_scale(SPEED_BRACKET_FIVE) == COMBO_CEILING_BRACKET_FIVE
    assert _power_scale(1.0) == COMBO_CEILING_BRACKET_FIVE


def test_bracket_three_has_a_floor_not_a_zero_edge():
    """The meter says "Low 3" at the band's first value; a zero combo score
    there would contradict it. Late-game tolerance is worth the floor from
    the moment a deck is bracket 3 at all."""
    assert _power_scale(SPEED_BRACKET_THREE) == COMBO_FLOOR_BRACKET_THREE


def test_power_scale_is_monotonic_across_the_meter():
    steps = [_power_scale(s / 100) for s in range(101)]
    assert steps == sorted(steps)


# --- combo provenance -----------------------------------------------------


def test_combo_score_is_full_at_high_power():
    prov = _combo_provenance(_Combo(card_names=["A", "B"]), ["A", "B"], scale=1.0)

    assert prov.score == WEIGHT_COMBO * 2.0
    assert "damped" not in prov.detail


def test_combo_score_scales_and_says_so():
    """The damping is provenance, not a silent reweight — the detail string
    is what the row and the score radar print."""
    prov = _combo_provenance(_Combo(card_names=["A", "B"]), ["A", "B"], scale=0.5)

    assert prov.score == WEIGHT_COMBO * 2.0 * 0.5
    assert prov.detail.endswith("damped at this speed")


def test_a_boosted_combo_says_so_too():
    """Same contract in the other direction — a bracket 4-5 boost is printed,
    never a silent reweight."""
    prov = _combo_provenance(_Combo(card_names=["A", "B"]), ["A", "B"], scale=2.0)

    assert prov.score == WEIGHT_COMBO * 2.0 * 2.0
    assert prov.detail.endswith("boosted at this speed")


# --- game changers --------------------------------------------------------


def test_game_changers_withheld_below_bracket_three():
    pool = [_candidate("Sol Ring"), _candidate("Rhystic Study", game_changer=True)]

    kept, notes = _withhold_bracket_breakers(pool, speed=0.3)

    assert [c.name for c in kept] == ["Sol Ring"]
    assert "1 game changer withheld" in notes[0].text
    assert notes[0].code == "game-changers-withheld"


def test_game_changers_kept_from_bracket_three_up():
    """Bracket 3 allows up to three game changers, so a "Low 3" deck — the
    band's first value — must not have them withheld while the deck is under
    its cap."""
    pool = [_candidate("Rhystic Study", game_changer=True)]

    for speed in (SPEED_BRACKET_THREE, 0.7):
        kept, notes = _withhold_bracket_breakers(pool, speed=speed, deck_game_changers=2)
        assert kept == pool
        assert notes == []


def test_game_changers_withheld_at_bracket_threes_cap():
    """A deck already playing its three gets no game-changer suggestions —
    accepting any one of them would make the legality band contradict the
    advisor that put it there."""
    pool = [_candidate("Sol Ring"), _candidate("Rhystic Study", game_changer=True)]

    kept, notes = _withhold_bracket_breakers(pool, speed=0.5, deck_game_changers=3)

    assert [c.name for c in kept] == ["Sol Ring"]
    assert notes[0].code == "game-changers-at-cap"
    assert "already plays bracket 3's 3" in notes[0].text


def test_mass_land_denial_withheld_through_bracket_three():
    """The one rule that stayed a yes or no: the band flags any of it through
    bracket 3, so through bracket 3 none is a suggestion. The flags come from
    the same patterns the catalog sync stamps onto the cards the band counts."""
    pool = [_candidate("Sol Ring"), _candidate("Armageddon")]
    flags = {"Armageddon": {"extra_turns": False, "mass_land_denial": True}}

    for speed in (0.0, 0.5):
        kept, notes = _withhold_bracket_breakers(pool, speed=speed, flags=flags)
        assert [c.name for c in kept] == ["Sol Ring"]
        assert {n.code for n in notes} == {"mass-land-denial-withheld"}

    # Bracket 4 withholds nothing at all.
    kept, notes = _withhold_bracket_breakers(
        pool, speed=SPEED_BRACKET_FOUR, deck_game_changers=9, flags=flags
    )
    assert kept == pool
    assert notes == []


def test_extra_turns_withheld_only_where_they_would_chain():
    """Only Exhibition plays no extra turn at all. Core and Upgraded ask that
    they cannot be chained, and a deck holding none cannot chain the first one
    it is offered — so the rule follows the deck, not the bracket alone."""
    pool = [_candidate("Sol Ring"), _candidate("Time Warp")]
    flags = {"Time Warp": {"extra_turns": True, "mass_land_denial": False}}

    # Bracket 1 plays none, deck or no deck.
    kept, notes = _withhold_bracket_breakers(pool, speed=0.0, flags=flags)
    assert [c.name for c in kept] == ["Sol Ring"]
    assert notes[0].code == "extra-turns-withheld"
    assert "bracket 1 plays none" in notes[0].text

    # Core and Upgraded seat the first one.
    for speed in (0.25, 0.5):
        kept, notes = _withhold_bracket_breakers(pool, speed=speed, flags=flags)
        assert kept == pool
        assert notes == []

    # The second is the chain, so it is the deck's own count that arms the rule.
    kept, notes = _withhold_bracket_breakers(pool, speed=0.5, deck_extra_turns=1, flags=flags)
    assert [c.name for c in kept] == ["Sol Ring"]
    assert notes[0].code == "extra-turns-would-chain"
    assert "the deck already plays 1" in notes[0].text


def test_no_note_when_nothing_was_withheld():
    """A note about withholding zero cards would be noise wearing honesty."""
    pool = [_candidate("Sol Ring")]

    kept, notes = _withhold_bracket_breakers(pool, speed=0.3)

    assert kept == pool
    assert notes == []


def test_withheld_note_counts_and_pluralises():
    pool = [
        _candidate("Rhystic Study", game_changer=True),
        _candidate("Smothering Tithe", game_changer=True),
    ]

    kept, notes = _withhold_bracket_breakers(pool, speed=0.0)

    assert kept == []
    assert "2 game changers withheld" in notes[0].text
    assert notes[0].params["amount"] == "2"


# --- theme preferences ----------------------------------------------------


def _prov(channel: str, score: float, key=None) -> Provenance:
    return Provenance(channel=channel, detail=channel, score=score, key=key)


def test_unknown_theme_ids_are_noted_and_dropped():
    """Preferences outlive releases; a dead id is expected, never a 422."""
    notes: list[str] = []

    pins, outs = _resolve_theme_prefs(["landfall", "gone"], ["also_gone"], None, notes)

    assert [t.id for t in pins] == ["landfall"]
    assert outs == []
    assert [n.text for n in notes] == ["Ignoring unknown themes: also_gone, gone."]
    assert [n.code for n in notes] == ["themes-unknown"]


def test_pin_beats_exclude_on_overlap():
    notes: list[str] = []

    pins, outs = _resolve_theme_prefs(["landfall"], ["landfall", "mill"], None, notes)

    assert [t.id for t in pins] == ["landfall"]
    assert [t.id for t in outs] == ["mill"]
    assert "the pin wins" in notes[0].text


def test_focus_beats_exclude_for_one_request():
    """The focus is the explicit per-request ask; the exclusion is standing
    state. The focus wins here, and only here."""
    notes: list[str] = []

    _, outs = _resolve_theme_prefs([], ["landfall"], "landfall", notes)

    assert outs == []
    assert "the focus wins" in notes[0].text


def test_focus_deduplicates_a_matching_pin():
    """The focus block already ran the channel; running it again for the pin
    would double every landfall card's theme provenance."""
    notes: list[str] = []

    pins, _ = _resolve_theme_prefs(["landfall", "tokens"], [], "landfall", notes)

    assert [t.id for t in pins] == ["tokens"]
    assert notes == []


def test_exclusion_cancels_a_card_that_wholly_is_the_theme():
    """Fit 1.0 — every real Vehicle — loses its whole argument, however it got
    there. The old formula subtracted what a *pin* would have granted, which
    barely dented a card the empirical channel had put at 7."""
    candidate = _candidate("Smuggler's Copter")
    candidate.playability = 0.27
    candidate.provenance = [_prov("edhrec_synergy", 7.0)]

    kept, demoted = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Smuggler's Copter", "theme_id": "vehicles", "fit": 1.0}],
        {"vehicles": "Vehicles"},
    )

    assert demoted == 1
    assert kept[0].score() == pytest.approx(0.0)
    negative = kept[0].provenance[-1]
    assert negative.channel == "theme_excluded"
    assert "you excluded" in negative.detail


def test_a_partial_fit_keeps_the_rest_of_its_case():
    """Proportional, so a card that half-reads as the theme keeps half."""
    candidate = _candidate("Altar of the Brood")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]
    before = candidate.score()

    kept, _ = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Altar of the Brood", "theme_id": "mill", "fit": 0.6}],
        {"mill": "Mill"},
    )

    assert kept[0].score() == pytest.approx(before * 0.4)


def test_an_already_demoted_card_is_not_promoted_by_the_double_negative():
    """Clamped at zero: -fit * (a negative score) would be a *positive* entry."""
    candidate = _candidate("Something Bad")
    candidate.provenance = [_prov("edhrec_synergy", 1.0), _prov("type_saturation", -3.0)]

    kept, _ = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Something Bad", "theme_id": "mill", "fit": 1.0}],
        {"mill": "Mill"},
    )

    assert kept[0].provenance[-1].score == 0.0
    assert kept[0].score() < 0


def test_multi_channel_card_sinks_but_survives():
    candidate = _candidate("Altar of the Brood")
    candidate.provenance = [_prov("edhrec_synergy", 2.0), _prov("resource_bridge", 0.5)]
    before = candidate.score()

    kept, _ = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Altar of the Brood", "theme_id": "mill", "fit": 0.5}],
        {"mill": "Mill"},
    )

    assert kept == [candidate]
    assert candidate.score() < before


def test_max_fit_theme_only_one_negative_entry():
    """Max-not-sum, the bridge's rule: two excluded themes do not stack."""
    candidate = _candidate("Ashiok")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]

    kept, demoted = _apply_theme_exclusions(
        [candidate],
        [
            {"oracle_id": "Ashiok", "theme_id": "mill", "fit": 0.4},
            {"oracle_id": "Ashiok", "theme_id": "reanimator", "fit": 0.7},
        ],
        {"mill": "Mill", "reanimator": "Graveyard"},
    )

    assert demoted == 1
    negatives = [p for p in kept[0].provenance if p.channel == "theme_excluded"]
    assert len(negatives) == 1
    assert negatives[0].key == "reanimator"


def test_negative_entry_earns_no_multi_channel_bonus():
    """Two positive channels plus a demotion is still two channels agreeing;
    counting the demotion would refund half the bonus."""
    candidate = _candidate("Altar of the Brood")
    candidate.provenance = [
        _prov("edhrec_synergy", 2.0),
        _prov("resource_bridge", 0.5),
        _prov("theme_excluded", -0.9),
    ]

    assert candidate.score() == 2.0 + 0.5 - 0.9 + MULTI_CHANNEL_BONUS


def test_stripped_theme_only_candidate_is_dropped():
    """The defensive path: a theme_fit entry for an excluded theme is stripped,
    and a candidate with nothing left is not a suggestion."""
    candidate = _candidate("Sphinx's Tutelage")
    candidate.provenance = [_prov("theme_fit", 1.0, key="mill")]

    kept, demoted = _apply_theme_exclusions([candidate], [], {"mill": "Mill"})

    assert kept == []
    assert demoted == 0


def test_empty_exclusions_change_nothing():
    candidate = _candidate("Sol Ring")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]

    kept, demoted = _apply_theme_exclusions([candidate], [], {})

    assert kept == [candidate]
    assert demoted == 0
    assert candidate.provenance == [_prov("edhrec_synergy", 2.0)]


# --- card-normalised share, the keystone fix (Task 1) -----------------------


def test_a_card_that_is_wholly_the_theme_by_share_loses_its_case_despite_a_weak_stored_fit():
    """Foundry Inspector: the stored `FITS_THEME` fit is theme-normalised —
    0.15, because it only touches one of `artifacts`' five weighted terms —
    while the card's own gate-side identity is 100% artifacts. The old
    formula only ever saw the 0.15 and would have left 4.0 * (1 - 0.15) = 3.4
    of this candidate's score standing, nowhere near zero: this assertion
    fails on the pre-change code, which had no `share_rows` to fold in."""
    candidate = _candidate("Foundry Inspector")
    candidate.provenance = [_prov("edhrec_synergy", 4.0)]

    kept, demoted = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Foundry Inspector", "theme_id": "artifacts", "fit": 0.15}],
        {"artifacts": "Artifacts"},
        share_rows=[{"oracle_id": "Foundry Inspector", "theme_id": "artifacts", "share": 1.0}],
    )

    assert demoted == 1
    assert kept[0].score() == pytest.approx(0.0)


def test_a_mixed_identity_candidate_keeps_half_its_case_from_share_alone():
    """No stored `FITS_THEME` row at all here — the share is the only signal,
    and a card that is half the excluded theme by its own identity keeps
    half its case, the same proportional promise `fit` makes elsewhere."""
    candidate = _candidate("Mixed Signal")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]
    before = candidate.score()

    kept, _ = _apply_theme_exclusions(
        [candidate],
        [],
        {"artifacts": "Artifacts"},
        share_rows=[{"oracle_id": "Mixed Signal", "theme_id": "artifacts", "share": 0.5}],
    )

    assert kept[0].score() == pytest.approx(before * 0.5)


def test_a_candidate_with_no_stored_fit_is_no_longer_invisible_to_exclusion():
    """Myr Battlesphere's shape: below `FIT_THRESHOLD`, or on the wrong side
    of the theme's gate, `fits_theme_among` never returns a row for it at
    all — `best_fit` used to have nothing to key on and the card sailed
    through untouched. The card-normalised share has no such floor, so a
    candidate with a real identity match is demoted even with an empty
    `fits_rows`."""
    candidate = _candidate("Myr Battlesphere")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]

    kept, demoted = _apply_theme_exclusions(
        [candidate],
        [],
        {"artifacts": "Artifacts"},
        share_rows=[{"oracle_id": "Myr Battlesphere", "theme_id": "artifacts", "share": 0.4}],
    )

    assert demoted == 1
    assert kept[0].score() == pytest.approx(2.0 * 0.6)


def test_a_stored_fit_above_the_share_still_wins_the_max():
    """TRAP 3: `max`, never replacement — a card the stored edge already
    condemned harder than its own share suggests must not demote *less*
    once share enters the mix."""
    candidate = _candidate("Altar of the Brood")
    candidate.provenance = [_prov("edhrec_synergy", 2.0)]
    before = candidate.score()

    kept, _ = _apply_theme_exclusions(
        [candidate],
        [{"oracle_id": "Altar of the Brood", "theme_id": "mill", "fit": 0.8}],
        {"mill": "Mill"},
        share_rows=[{"oracle_id": "Altar of the Brood", "theme_id": "mill", "share": 0.3}],
    )

    assert kept[0].score() == pytest.approx(before * 0.2)


def test_theme_share_among_restricts_the_match_to_the_given_sides():
    """Structural guard, `test_cares_about_supply_matches_only_at_allowed_
    resources`'s shape: the identity walk must filter on `type(rel) IN
    $sides` so the caller's gate choice (TRAP 1) actually reaches the
    query."""
    from deck_lab import graph

    assert "type(rel) IN theme.sides" in graph.THEME_SHARE_AMONG


def test_theme_share_among_zeroes_a_card_that_fails_the_requires_any_gate():
    """TRAP 2 (this fix): raw vocabulary overlap is not membership. Defy
    Death's tribal *rider* — a "+1/+1 counter if it's a Spirit" clause on an
    otherwise pure reanimation sorcery — read a vocabulary share of 0.333 on
    `tribal` before this gate existed, despite none of its identity
    belonging to `requires_any`. Same structural shape as the sides test
    above: the `$gate` clause has to be what decides zero, not merely
    present somewhere in the string."""
    from deck_lab import graph

    assert "CASE WHEN any(x IN identity WHERE x IN theme.gate)" in graph.THEME_SHARE_AMONG
    assert "ELSE 0.0 END" in graph.THEME_SHARE_AMONG


def test_theme_vocabulary_is_the_union_of_weights_and_requires_any():
    """The extraction from `_supply_match_targets` must keep the union, not
    just the weighted half — a `requires_any` resource that carries no
    weight of its own is still part of what the theme owns."""
    from deck_lab import themes

    fake = themes.Theme(
        id="fake",
        label="Fake",
        requires_any=("landfall_trigger",),
        weights={"extra_land_drop": 1.0},
    )

    assert _theme_vocabulary(fake) == {"landfall_trigger", "extra_land_drop"}


def test_theme_gate_sides_reads_cares_only_for_a_cares_gated_theme():
    """TRAP 1: `artifacts` is cares-gated (`gate_on="cares"`, no
    `retrieve_on` override). Counting the produces side too would make Sol
    Ring — which only *produces* `mana_rock`, one BROADER hop from
    `artifact_matters` — read as 100% artifacts, and an artifacts exclusion
    would then zero every mana rock in the pool. Sol Ring cares about
    nothing, so cares-only leaves it with no identity row at all."""
    from deck_lab.themes import THEMES

    assert _theme_gate_sides(THEMES["artifacts"]) == ["CARES_ABOUT"]


def test_theme_gate_sides_reads_produces_only_for_a_produces_gated_theme():
    from deck_lab import themes

    fake = themes.Theme(
        id="fake-produces",
        label="Fake",
        requires_any=("mana_rock",),
        weights={"mana_rock": 1.0},
        gate_on="produces",
    )

    assert _theme_gate_sides(fake) == ["PRODUCES"]


def test_theme_gate_sides_reads_both_sides_for_an_either_gated_theme():
    from deck_lab import themes

    fake = themes.Theme(
        id="fake-either",
        label="Fake",
        requires_any=("mana_rock",),
        weights={"mana_rock": 1.0},
        gate_on="either",
    )

    assert _theme_gate_sides(fake) == ["CARES_ABOUT", "PRODUCES"]


def test_theme_gate_sides_prefers_retrieve_on_over_gate_on():
    """The stored `FITS_THEME` edges are written against `retrieve_on` when
    the theme sets one (`theme_fit(..., retrieval=True)` in `themes.py`) —
    exclusion strength must read the same side those edges do."""
    from deck_lab import themes

    fake = themes.Theme(
        id="fake-retrieve",
        label="Fake",
        requires_any=("mana_rock",),
        weights={"mana_rock": 1.0},
        gate_on="cares",
        retrieve_on="produces",
    )

    assert _theme_gate_sides(fake) == ["PRODUCES"]


# --- grouping under theme preferences -------------------------------------


def _suggestion(provenance: list[Provenance]) -> Suggestion:
    return Suggestion(
        oracle_id="x",
        name="X",
        cmc=1.0,
        type_line="Artifact",
        price_usd=None,
        score=1.0,
        provenance=provenance,
    )


def test_theme_hits_group_under_their_own_theme():
    row = {
        "oracle_id": "c",
        "fit": 0.5,
        "theme_id": "landfall",
        "theme_label": "Landfall",
        "playability": 0.5,
    }

    key, label = _primary_group(_suggestion([_theme_provenance(row)]))

    assert key == "theme:landfall"
    assert label == "Landfall"


def test_keyless_theme_provenance_keeps_the_generic_group():
    """Reports serialized before `key` existed still group, just anonymously."""
    keyless = Provenance(channel="theme_fit", detail="reads as Landfall", score=1.0)

    key, label = _primary_group(_suggestion([keyless]))

    assert key == "theme:focus"
    assert label == "Theme"


def test_theme_excluded_never_heads_a_group():
    """The demotion is visible on the card but can never be the argument the
    heading makes for it."""
    suggestion = _suggestion(
        [
            _prov("edhrec_synergy", 2.0),
            _prov("theme_excluded", -0.5, key="mill"),
        ]
    )

    key, _ = _primary_group(suggestion)

    assert key == "staples"


# --- detected themes -------------------------------------------------------


class _Share:
    """A `ThemeShare` stand-in — the three fields the selector reads."""

    def __init__(self, theme, share):
        self.theme = theme
        self.label = theme.capitalize()
        self.share = share


def test_detected_targets_floor_cap_and_declared_skip():
    """Sorted-descending input: the floor breaks, the cap stops at two, and a
    declared theme (focused, pinned, or excluded) never fires twice."""
    shares = [
        _Share("counters", 0.34),
        _Share("tokens", 0.18),
        _Share("lifegain", 0.16),
        _Share("blink", 0.07),
    ]

    picked = _detected_theme_targets(shares, declared={"counters"})

    assert [s.theme for s in picked] == ["tokens", "lifegain"]


def test_detected_targets_respect_the_floor():
    shares = [_Share("counters", 0.34), _Share("mill", 0.02)]

    assert [s.theme for s in _detected_theme_targets(shares, declared=set())] == ["counters"]


# --- the deck's theme identity, the non-tribal analog of deck_tribes -------


def _theme_share(theme, share):
    from deck_lab.diagnostics import ThemeShare

    return ThemeShare(theme=theme, label=theme.capitalize(), share=share)


def test_deck_theme_ids_respects_the_share_floor():
    shares = [_theme_share("counters", DETECTED_THEME_FLOOR - 0.01)]

    assert _deck_theme_ids(shares, [], set()) == []


def test_deck_theme_ids_caps_detected_themes_at_the_limit():
    shares = [_theme_share(f"theme{i}", 0.9 - i * 0.01) for i in range(DETECTED_THEME_LIMIT + 2)]

    assert len(_deck_theme_ids(shares, [], set())) == DETECTED_THEME_LIMIT


def test_deck_theme_ids_appends_a_pinned_theme():
    shares = [_theme_share("counters", 0.34)]

    assert _deck_theme_ids(shares, ["landfall"], set()) == ["counters", "landfall"]


def test_deck_theme_ids_exclusion_wins_over_detection():
    shares = [_theme_share("counters", 0.34)]

    assert _deck_theme_ids(shares, [], {"counters"}) == []


def test_deck_theme_ids_exclusion_wins_over_a_pin():
    assert _deck_theme_ids([], ["counters"], {"counters"}) == []


def test_deck_theme_ids_does_not_duplicate_a_pin_already_detected():
    shares = [_theme_share("counters", 0.34)]

    assert _deck_theme_ids(shares, ["counters"], set()) == ["counters"]


def test_deck_theme_ids_never_carries_the_tribal_theme():
    """The type-blind `tribal` theme must not grant the boost — it would
    bless another tribe's lords in a Dragons deck, the Goblin Sledder
    failure all over again. The tribe connection is `_typal_hits`' job,
    which checks the deck's actual tribes. Dropped from detection AND from
    a pin, and the freed detection slot goes to the next real theme."""
    shares = [
        _theme_share("tribal", 0.67),
        _theme_share("counters", 0.34),
        _theme_share("treasure", 0.2),
    ]

    assert _deck_theme_ids(shares, [], set()) == ["counters", "treasure"]
    assert _deck_theme_ids([], ["tribal"], set()) == []


# --- the deck's supply side, the on-profile boost's third axis -------------


def _balance_row(resource, gap):
    from deck_lab.diagnostics import ResourceBalance

    return ResourceBalance(resource=resource, produced=0, wanted=0, gap=gap)


def test_deck_surplus_requires_the_full_floor():
    rows = [_balance_row("treasure", -(SUPPLY_SURPLUS_FLOOR - 1))]

    assert _deck_surplus(rows, {"treasure": SUPPLY_IDF_FLOOR + 0.5}) == []


def test_deck_surplus_qualifies_at_the_floor():
    rows = [_balance_row("treasure", -SUPPLY_SURPLUS_FLOOR)]

    assert _deck_surplus(rows, {"treasure": SUPPLY_IDF_FLOOR + 0.5}) == ["treasure"]


def test_deck_surplus_skips_a_vague_resource():
    """A resource vaguer than the corpus average says nothing about what the
    deck is doing, however large the surplus."""
    rows = [_balance_row("etb_trigger", -SUPPLY_SURPLUS_FLOOR)]

    assert _deck_surplus(rows, {"etb_trigger": SUPPLY_IDF_FLOOR - 0.6}) == []


def test_deck_surplus_skips_a_deficit():
    """A positive gap is what the bridge consumes, not a surplus — the sign
    that inverts the whole signal if got backwards."""
    rows = [_balance_row("treasure", SUPPLY_SURPLUS_FLOOR)]

    assert _deck_surplus(rows, {"treasure": SUPPLY_IDF_FLOOR + 0.5}) == []


def test_deck_surplus_caps_at_twelve_keeping_the_biggest():
    """`balance_rows` arrives deficits-first, so the qualifying surpluses sit
    at the tail smallest-first — a naive slice would keep the twelve weakest
    and drop the deck's actual engine. Rows are built in that arriving order
    (surplus growing down the list) to prove the cap picks the other end."""
    rows = [_balance_row(f"resource{i}", -(SUPPLY_SURPLUS_FLOOR + i)) for i in range(20)]
    idf = {f"resource{i}": SUPPLY_IDF_FLOOR + 0.5 for i in range(20)}

    kept = _deck_surplus(rows, idf)
    assert len(kept) == 12
    assert kept[0] == "resource19"
    assert "resource0" not in kept


# --- _supply_match_targets: the floor and exclusions, at the match level ---


def test_supply_match_targets_keeps_only_resources_at_or_above_the_idf_floor():
    """`_deck_surplus` floors the surplus resource; this floors where a match
    may *land*, the other half of closing the laundering the BROADER walk
    otherwise allows (a vague ancestor re-admitted through a specific
    child)."""
    idf = {
        "treasure": SUPPLY_IDF_FLOOR + 0.5,
        "mana_rock": SUPPLY_IDF_FLOOR,
        "artifact_matters": SUPPLY_IDF_FLOOR - 0.6,
    }

    assert _supply_match_targets(idf, []) == {"treasure", "mana_rock"}


def test_excluding_a_theme_removes_both_its_weights_and_its_requires_any_resources(monkeypatch):
    """The union, not just one half — a resource that only gates the theme
    (`requires_any`) and carries no weight of its own must be removed too, or
    the exclusion silently misses half of what defines the theme."""
    from deck_lab import themes

    fake = themes.Theme(
        id="fake",
        label="Fake",
        requires_any=("landfall_trigger",),
        weights={"extra_land_drop": 1.0},
    )
    monkeypatch.setitem(themes.THEMES, "fake", fake)
    idf = {
        "landfall_trigger": SUPPLY_IDF_FLOOR + 0.5,
        "extra_land_drop": SUPPLY_IDF_FLOOR + 0.5,
        "treasure": SUPPLY_IDF_FLOOR + 0.5,
    }

    assert _supply_match_targets(idf, ["fake"]) == {"treasure"}


def test_an_unknown_excluded_theme_id_changes_nothing():
    """Raw ids, like `_deck_theme_ids`: an id that matches no theme simply
    has no vocabulary to subtract."""
    idf = {"treasure": SUPPLY_IDF_FLOOR + 0.5}

    assert _supply_match_targets(idf, ["not-a-real-theme"]) == {"treasure"}


def test_excluding_a_theme_leaves_other_resources_alone():
    """Only the excluded theme's own vocabulary is subtracted — a surplus
    the deck makes for an unrelated reason still feeds its payoffs."""
    idf = {
        "treasure": SUPPLY_IDF_FLOOR + 0.5,
        "extra_combat": SUPPLY_IDF_FLOOR + 0.5,
    }

    assert _supply_match_targets(idf, ["artifacts"]) == {"extra_combat"}


def test_detected_theme_is_priced_below_a_pin():
    """Same card, same fit: the deck asking is weaker evidence than the user
    asking, even at a dominant share."""
    row = {"fit": 0.8, "theme_label": "Counters", "theme_id": "counters", "playability": 0.5}

    pinned = _theme_provenance(row)
    detected = _detected_theme_provenance(row, share=0.9)

    assert detected.score < pinned.score
    assert detected.channel == "theme_fit"
    assert detected.key == "counters"
    assert "of the deck" in detected.detail


def test_detected_theme_scales_with_share():
    row = {"fit": 0.8, "theme_label": "Counters", "theme_id": "counters", "playability": 0.5}

    loud = _detected_theme_provenance(row, share=0.5)
    quiet = _detected_theme_provenance(row, share=0.2)

    assert loud.score > quiet.score


def test_typal_provenance_carries_its_creature_type_as_key():
    prov = _typal_provenance(
        {"creature_type": "Angel", "share": 0.24, "relations": ["CARES_ABOUT_TYPE"]}
    )

    assert prov.key == "Angel"


# --- type saturation --------------------------------------------------------


def _type_row(type_, count, low, high):
    from deck_lab.diagnostics import TypeReport

    status = "high" if count > high else ("low" if count < low else "ok")
    return TypeReport(
        type=type_,
        count=count,
        low=low,
        high=high,
        deviation=max(count - high, low - count, 0.0),
        status=status,
    )


def _typed_candidate(name, type_line, *scores):
    candidate = _candidate(name)
    candidate.type_line = type_line
    candidate.provenance = [_prov(f"ch{i}", s) for i, s in enumerate(scores)]
    return candidate


def test_saturation_demotes_scaled_by_overage():
    """40 creature cards against a high of 34.8: overage 5.2 → −1.3."""
    candidate = _typed_candidate("Bear", "Creature — Bear", 2.0)

    _, demoted = _apply_type_saturation([candidate], [_type_row("Creature", 40, 23.2, 34.8)])

    assert demoted == 1
    negative = candidate.provenance[-1]
    assert negative.channel == "type_saturation"
    assert negative.key == "Creature"
    assert negative.score == pytest.approx(
        -WEIGHT_TYPE_SATURATION * (40 - 34.8) / TYPE_SATURATION_RAMP
    )
    assert "40 creature cards" in negative.detail


def test_saturation_caps_at_the_ramp():
    """Past the ramp the demotion saturates — never louder than −1.5."""
    candidate = _typed_candidate("Bear", "Creature — Bear", 2.0)

    _apply_type_saturation([candidate], [_type_row("Creature", 50, 23.2, 34.8)])

    assert candidate.provenance[-1].score == -WEIGHT_TYPE_SATURATION


def test_saturation_is_silent_inside_the_range():
    candidate = _typed_candidate("Bear", "Creature — Bear", 2.0)

    kept, demoted = _apply_type_saturation([candidate], [_type_row("Creature", 30, 23.2, 34.8)])

    assert kept == [candidate]
    assert demoted == 0
    assert len(candidate.provenance) == 1


def test_saturation_leaves_other_types_alone():
    instant = _typed_candidate("Bolt", "Instant", 2.0)
    creature = _typed_candidate("Bear", "Artifact Creature — Golem", 2.0)

    _, demoted = _apply_type_saturation(
        [instant, creature], [_type_row("Creature", 40, 23.2, 34.8)]
    )

    assert demoted == 1
    assert len(instant.provenance) == 1
    assert creature.provenance[-1].channel == "type_saturation"


def test_lands_are_demoted_from_the_high_edge_on():
    """At the high edge the next land is one too many; below it nothing moves."""
    full = _typed_candidate("Command Tower", "Land", 2.0)
    short = _typed_candidate("Command Tower", "Land", 2.0)

    _, demoted = _apply_type_saturation([full], [_type_row("Land", 38, 30, 38)])
    _, untouched = _apply_type_saturation([short], [_type_row("Land", 37, 30, 38)])

    assert demoted == 1
    assert full.provenance[-1].channel == "type_saturation"
    assert untouched == 0


def test_a_short_type_lifts_its_cards_in_proportion():
    """A multiplier on the reasons a card has, so no reason is invented."""
    from deck_lab.suggestions import TYPE_GAP_BOOST, _apply_type_gap

    strong = _typed_candidate("Archon", "Creature — Archon", 2.0)
    weak = _typed_candidate("Bear", "Creature — Bear", 0.5)
    spell = _typed_candidate("Animate Dead", "Enchantment — Aura", 2.0)

    rows = [
        _type_row("Creature", 12, 24, 36),
        _type_row("Enchantment", 6, 5, 9),
        _type_row("Land", 34, 31, 38),
    ]

    _, lifted = _apply_type_gap([strong, weak, spell], rows)

    # Creature is fully short and the other rows are met: the full lift.
    assert lifted == 2
    assert strong.score() == pytest.approx(2.0 * (1 + TYPE_GAP_BOOST))
    assert weak.score() == pytest.approx(0.5 * (1 + TYPE_GAP_BOOST))
    assert spell.score() == pytest.approx(2.0)


def test_a_deck_short_on_everything_gets_no_lift():
    from deck_lab.suggestions import _apply_type_gap

    bear = _typed_candidate("Bear", "Creature — Bear", 1.0)
    rows = [_type_row("Creature", 0, 24, 36), _type_row("Land", 0, 31, 38)]

    _, lifted = _apply_type_gap([bear], rows)

    assert lifted == 0


def test_a_short_land_count_is_left_to_the_basics_channel():
    from deck_lab.suggestions import _apply_type_gap

    land = _typed_candidate("Command Tower", "Land", 2.0)

    _, lifted = _apply_type_gap([land], [_type_row("Land", 20, 30, 38)])

    assert lifted == 0


def test_saturated_creature_sinks_but_survives():
    """A multi-channel standout outlives the demotion; a single-channel mid
    creature drops below a comparable noncreature — the intended reorder."""
    standout = _typed_candidate("Craterhoof", "Creature — Beast", 2.5, 0.9, 0.8)
    mid = _typed_candidate("Bear", "Creature — Bear", 1.5)
    noncreature = _typed_candidate("Sign in Blood", "Sorcery", 1.2)

    _apply_type_saturation([standout, mid, noncreature], [_type_row("Creature", 41, 23.2, 34.8)])

    assert standout.score() > noncreature.score() > mid.score()


def test_saturation_earns_no_multi_channel_bonus():
    candidate = _typed_candidate("Bear", "Creature — Bear", 2.0, 0.5)
    before_channels = len({p.channel for p in candidate.provenance if p.score > 0})

    _apply_type_saturation([candidate], [_type_row("Creature", 45, 23.2, 34.8)])
    after_channels = len({p.channel for p in candidate.provenance if p.score > 0})

    assert after_channels == before_channels
    assert candidate.score() == pytest.approx(
        2.0 + 0.5 - WEIGHT_TYPE_SATURATION + MULTI_CHANNEL_BONUS
    )


def test_type_saturation_never_heads_a_group():
    suggestion = _suggestion(
        [
            _prov("edhrec_synergy", 2.0),
            _prov("type_saturation", -1.3, key="Creature"),
        ]
    )

    key, _ = _primary_group(suggestion)

    assert key == "staples"


def test_type_saturation_channel_is_known_to_the_frontend():
    """Same contract as the positive channels: an unknown channel renders no
    badge, and a demotion the user cannot see is a silent reweight."""
    from pathlib import Path

    component = (
        Path(__file__).resolve().parents[2] / "frontend/src/components/ui/Provenance/Provenance.js"
    )
    if not component.exists():
        return

    assert "type_saturation:" in component.read_text()


# --- basic lands ------------------------------------------------------------


def test_basics_match_the_deck_identity():
    assert _basic_names(["R"]) == ["Mountain"]
    assert _basic_names(["W", "U", "B", "R", "G"]) == [
        "Plains",
        "Island",
        "Swamp",
        "Mountain",
        "Forest",
    ]


def test_a_colourless_deck_gets_wastes():
    assert _basic_names([]) == ["Wastes"]


def test_land_famine_towers_over_every_spell_score():
    """The observed failure: an 88-card mono-red deck on 9 lands. Mountain
    must outrank a strong multi-channel spell (~4.5 fused), not merely
    appear — the deck's problem is not solvable by better spells."""
    prov = _basic_land_provenance(9, 32, 39)

    assert prov.channel == "basic_lands"
    assert prov.score == WEIGHT_BASIC_LAND * BASIC_LAND_CAP
    assert prov.score > 4.5
    assert "9 lands against a target of ~36 (32–39)" in prov.detail


def test_a_mild_land_shortfall_speaks_like_a_staple():
    """Three lands short is advice, not an alarm — comparable to a pinned
    theme hit, well under a combo completion."""
    assert _basic_land_provenance(33, 34, 38).score == pytest.approx(1.0)


def test_the_shortfall_prices_to_the_target_not_the_low_edge():
    """The second observed failure: a Necrobloom deck at 25 lands against a
    39 mean scored as 6 short because the band's low edge sat at 31 — and
    heard less about lands with every one it added. The range is a tolerance
    band for the report; the argument is to the mean."""
    prov = _basic_land_provenance(25, 35.5, 42.5)

    assert prov.score == pytest.approx((39 - 25) / BASIC_LAND_RAMP)
    assert "25 lands against a target of ~39 (36–42)" in prov.detail


def test_the_famine_score_is_capped_against_absurd_input():
    assert _basic_land_provenance(0, 40, 44).score == WEIGHT_BASIC_LAND * BASIC_LAND_CAP


def test_basics_speak_at_full_voice_through_bracket_three():
    for speed in (0.0, SPEED_BRACKET_THREE, SPEED_BRACKET_FOUR - 0.01):
        assert _basic_scale(speed) == 1.0


def test_basics_are_devalued_across_bracket_four_and_floored_at_cedh():
    """An optimized mana base answers a shortfall with fetches and duals, so
    the basic's voice ramps down across bracket 4 — but only to half: a cEDH
    deck nine lands short still needs land drops before better spells."""
    midpoint = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2

    assert _basic_scale(midpoint) == pytest.approx((1.0 + BASIC_FLOOR_BRACKET_FIVE) / 2)
    assert _basic_scale(SPEED_BRACKET_FIVE) == BASIC_FLOOR_BRACKET_FIVE
    assert _basic_scale(1.0) == BASIC_FLOOR_BRACKET_FIVE


def test_a_damped_basic_says_so_in_its_provenance():
    """Same contract as combo damping: the reweight is printed, not silent."""
    prov = _basic_land_provenance(31, 34, 40, scale=BASIC_FLOOR_BRACKET_FIVE)

    assert prov.score == pytest.approx((37 - 31) / BASIC_LAND_RAMP * BASIC_FLOOR_BRACKET_FIVE)
    assert prov.detail.endswith("damped at this speed")
    assert "31 lands against a target of ~37 (34–40)" in prov.detail


def test_a_lands_theme_keeps_basics_at_full_voice_at_any_speed():
    """The fetches-and-duals rationale inverts when lands are the payoff: a
    bracket-4 Necrobloom wants its basics undamped."""
    for speed in (SPEED_BRACKET_FOUR, SPEED_BRACKET_FIVE, 1.0):
        assert _basic_scale(speed, lands_theme=True) == 1.0


def test_fixing_shortfall_prices_a_staple_over_a_gate():
    """The score carries `weight_within_group`, so the channel's voice follows
    the candidate: Command Tower's rank speaks, an obscure gate whispers."""
    staple = {"edhrec_rank": 2, "rarity": "common"}
    obscure = {"edhrec_rank": 25000, "rarity": "common"}

    loud = _fixing_provenance(staple, 4, 18, 3)
    quiet = _fixing_provenance(obscure, 4, 18, 3)

    assert loud.channel == "fixing_lands"
    assert loud.key == "Land"
    assert loud.score > quiet.score > 0
    assert "4 fixing lands against ~18" in loud.detail


def test_fixing_score_is_capped_and_sits_under_the_basics_famine():
    """A colour-starved mana base is advice; a land-starved one is an alarm.
    Even at the cap and a perfect rank, fixing must not outshout basics."""
    prov = _fixing_provenance({"edhrec_rank": 1, "rarity": "common"}, 0, 30, 5)

    assert prov.score <= WEIGHT_FIXING_LAND * FIXING_CAP
    assert prov.score < _basic_land_provenance(9, 28.4, 42.6).score


def test_fixing_lands_seat_in_the_mana_sources_group():
    suggestion = _suggestion([_prov("fixing_lands", 0.8, key="Land")])

    key, label = _primary_group(suggestion)

    assert key == "bucket:mana sources"
    assert label == "Mana Sources"


def test_fixing_lands_channel_is_known_to_the_frontend():
    from pathlib import Path

    component = (
        Path(__file__).resolve().parents[2] / "frontend/src/components/ui/Provenance/Provenance.js"
    )
    if not component.exists():
        return

    assert "fixing_lands:" in component.read_text()


def test_land_name_decks_get_snow_covered_twins():
    """The Necrobloom and Field of the Dead count lands with different names,
    and a snow basic is the extra name a mana base gets for free."""
    assert _suggested_land_names(["B", "G"], True) == [
        "Swamp",
        "Forest",
        "Snow-Covered Swamp",
        "Snow-Covered Forest",
    ]
    assert _suggested_land_names(["B", "G"], False) == ["Swamp", "Forest"]
    assert "Snow-Covered Wastes" in _suggested_land_names([], True)


def test_basics_head_the_mana_sources_group():
    """Their detail is a shortfall sentence, not "fills X" — the seat must
    come from the channel, never from parsing prose."""
    suggestion = _suggestion([_prov("basic_lands", 6.4, key="Land")])

    key, label = _primary_group(suggestion)

    assert key == "bucket:mana sources"
    assert label == "Mana Sources"


def test_basic_lands_channel_is_known_to_the_frontend():
    from pathlib import Path

    component = (
        Path(__file__).resolve().parents[2] / "frontend/src/components/ui/Provenance/Provenance.js"
    )
    if not component.exists():
        return

    assert "basic_lands:" in component.read_text()


# --- tutor access -----------------------------------------------------------


def test_tutor_target_is_flat_below_bracket_four_and_climbs_to_five():
    """Unlike combos, tutors carry no bracket restriction — the target never
    floors at zero, it only climbs from `TUTOR_TARGET_BASE`."""
    assert _tutor_target(0.0) == TUTOR_TARGET_BASE
    assert _tutor_target(SPEED_BRACKET_THREE) == TUTOR_TARGET_BASE
    assert _tutor_target(SPEED_BRACKET_FOUR) == TUTOR_TARGET_BASE
    assert _tutor_target(SPEED_BRACKET_FIVE) == TUTOR_TARGET_BRACKET_FIVE
    assert _tutor_target(1.0) == TUTOR_TARGET_BRACKET_FIVE

    midpoint = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2
    mid_target = _tutor_target(midpoint)
    assert TUTOR_TARGET_BASE < mid_target < TUTOR_TARGET_BRACKET_FIVE


def test_tutor_target_scales_with_deck_size():
    assert _tutor_target(SPEED_BRACKET_FIVE, deck_size_scale=60 / 99) == pytest.approx(
        TUTOR_TARGET_BRACKET_FIVE * 60 / 99
    )


def test_tutor_target_is_floored_by_the_decks_complete_combos():
    """A combo has to be found before it is played: one tutor per complete
    line, capped — past the cap more lines share the same tutors."""
    bracket_four = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2
    bare = _tutor_target(bracket_four)

    floored = _tutor_target(bracket_four, complete_combos=TUTOR_TARGET_BRACKET_FIVE + 1)
    assert floored == TUTOR_TARGET_BRACKET_FIVE + 1 > bare

    capped = _tutor_target(bracket_four, complete_combos=50)
    assert capped == TUTOR_COMBO_TARGET_CAP

    # The floor never lowers a target the bracket already sets higher.
    assert _tutor_target(SPEED_BRACKET_FIVE, complete_combos=1) == TUTOR_TARGET_BRACKET_FIVE


def test_tutor_combo_floor_is_silent_below_bracket_three():
    """Below bracket 3 combos are not scored at all — the same line gates
    the combo floor, so a casual deck with accidental Spellbook lines is
    not pushed toward a tutor package it never asked for."""
    assert _tutor_target(0.25, complete_combos=6) == TUTOR_TARGET_BASE


def test_joker_provenance_reaches_a_full_completion_at_the_cap():
    """At `TUTOR_COMBO_TARGET_CAP` lines a tutor argues exactly like a named
    completion — same channel, same ramp, full score — and at half the cap,
    half of it. The joker's reach is the lines it can serve."""
    row = {"edhrec_rank": 100, "rarity": "rare"}
    scale = _power_scale(SPEED_BRACKET_FIVE)

    full = _tutor_joker_provenance(row, TUTOR_COMBO_TARGET_CAP, scale)
    half = _tutor_joker_provenance(row, TUTOR_COMBO_TARGET_CAP // 2, scale)
    completion = _combo_provenance(_Combo(card_names=("A", "B")), ["A"], scale)

    assert full.channel == "combo_completion"
    assert full.code == "combo-joker"
    assert full.score == pytest.approx(completion.score * weight_within_group(100, rarity="rare"))
    assert half.score == pytest.approx(full.score / 2)


def test_combo_dense_decks_joker_their_tutors_even_at_quota(monkeypatch):
    """The joker arms on the deck's complete lines alone, not the tutor
    shortfall — a deck at its tutor count still values the card that
    completes whichever line is closest. Land fetchers share the role but
    cannot put a piece in hand, so they never collect the bump."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    monkeypatch.setattr(
        "deck_lab.spellbook.deck_combos",
        lambda ids, names: {
            "included": [object()] * TUTOR_JOKER_MIN_LINES,
            "almost_included": [],
        },
    )
    monkeypatch.setattr(graph, "cards_by_name", lambda names, deck, identity, pool_filter=None: [])
    # At quota: the combo floor sets the target to the line count, and the
    # deck holds one more tutor than that — the shortfall arm must stay out.
    monkeypatch.setattr(graph, "deck_tutor_count", lambda deck: TUTOR_JOKER_MIN_LINES + 1)
    monkeypatch.setattr(
        graph,
        "channel_tutors",
        lambda deck, identity, limit=20, pool_filter=None: [
            {
                "oracle_id": "demonic-tutor",
                "name": "Demonic Tutor",
                "edhrec_rank": 62,
                "rarity": "rare",
                "joker_destinations": ["tutor_to_hand"],
            },
            {
                "oracle_id": "solemn",
                "name": "Solemn Simulacrum",
                "edhrec_rank": 38,
                "rarity": "rare",
                "joker_destinations": [],
            },
        ],
    )

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"tutor_access", "combo_completion"},
        include_combos=True,
        speed=SPEED_BRACKET_FOUR,
    )

    by_name = {s.name: s for s in report.suggestions}
    joker = by_name.get("Demonic Tutor")
    assert joker is not None
    assert [p.code for p in joker.provenance] == ["combo-joker"]
    assert not any(p.channel == "tutor_access" for p in joker.provenance)
    assert "Solemn Simulacrum" not in by_name


def test_combo_suggestions_are_capped_at_the_strongest_lines(monkeypatch):
    """Uncapped, the channel flooded a bracket-4 list with ~30 flat-scored
    completions. The cut is by Spellbook popularity, so the strongest lines
    survive and the overflow is counted in a note rather than hidden."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})

    class _Line:
        def __init__(self, index):
            self.missing = [f"Missing {index}"]
            self.card_names = [f"Missing {index}", "Partner"]
            self.popularity = index
            self.bracket = ""
            self.produces = ["Infinite mana"]

    lines = [_Line(index) for index in range(COMBO_SUGGESTION_LIMIT + 8)]
    monkeypatch.setattr(
        "deck_lab.spellbook.deck_combos",
        lambda ids, names: {"included": [], "almost_included": lines},
    )
    monkeypatch.setattr(
        graph,
        "cards_by_name",
        lambda names, deck, identity, pool_filter=None: [
            {"oracle_id": f"oid-{name}", "name": name, "matched": name, "playability": 0.1}
            for name in names
        ],
    )

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"combo_completion"},
        include_combos=True,
        speed=SPEED_BRACKET_FOUR,
    )

    combo_hits = [
        s for s in report.suggestions if any(p.channel == "combo_completion" for p in s.provenance)
    ]
    assert len(combo_hits) == COMBO_SUGGESTION_LIMIT
    kept = {s.name for s in combo_hits}
    assert f"Missing {len(lines) - 1}" in kept
    assert "Missing 0" not in kept
    assert any(note.code == "combo-suggestions-capped" for note in report.notes)


def test_tutor_shortfall_prices_a_staple_over_a_gate():
    staple = {"edhrec_rank": 2, "rarity": "common"}
    obscure = {"edhrec_rank": 25000, "rarity": "common"}

    loud = _tutor_provenance(staple, 0, 3, _tutor_scale(SPEED_BRACKET_FIVE))
    quiet = _tutor_provenance(obscure, 0, 3, _tutor_scale(SPEED_BRACKET_FIVE))

    assert loud.channel == "tutor_access"
    assert loud.score > quiet.score > 0
    assert "0 against ~3" in loud.detail


def test_tutor_score_is_capped():
    prov = _tutor_provenance({"edhrec_rank": 1, "rarity": "common"}, 0, 30, 1.0)

    assert prov.score <= WEIGHT_TUTOR_ACCESS * TUTOR_CAP


def test_tutor_access_seats_in_its_own_group():
    """Not folded into Synergy — a fetch already blurs into that bucket by
    incidence, so a deck genuinely short on tutors must read as "Tutors"."""
    suggestion = _suggestion([_prov("tutor_access", 0.8)])

    key, label = _primary_group(suggestion)

    assert key == "bucket:tutors"
    assert label == "Tutors"


def test_tutor_access_channel_fires_independent_of_synergy_bucket(monkeypatch):
    """The bug this channel exists to fix: a synergy-dense deck reads "full"
    on SYNERGY_WINCON from payoffs alone, which starves `role_gap` for tutor
    entirely (see TUTORS-PLAN.md). `tutor_access` must not depend on that
    bucket's own status — it fires purely off the deck's own tutor count."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    monkeypatch.setattr(graph, "deck_tutor_count", lambda deck: 0)
    monkeypatch.setattr(
        graph,
        "channel_tutors",
        lambda deck, identity, limit=20, pool_filter=None: [
            {
                "oracle_id": "demonic-tutor",
                "name": "Demonic Tutor",
                "edhrec_rank": 50,
                "rarity": "rare",
            }
        ],
    )

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"tutor_access"},
        include_combos=False,
        speed=SPEED_BRACKET_FIVE,
    )

    hits = [s for s in report.suggestions if any(p.channel == "tutor_access" for p in s.provenance)]
    assert any(s.oracle_id == "demonic-tutor" for s in hits)


# --- fast mana & free interaction ------------------------------------------


def test_fast_mana_target_is_zero_below_bracket_four_and_climbs_to_five():
    """Unlike tutors, fast mana carries no format-wide floor — WotC's bracket
    document names it as part of what makes bracket 5 a different format, so
    a deck below bracket 4 is told nothing about it at all."""
    assert _fast_mana_target(0.0) == 0.0
    assert _fast_mana_target(SPEED_BRACKET_THREE) == 0.0
    assert _fast_mana_target(SPEED_BRACKET_FOUR) == 0.0
    assert _fast_mana_target(SPEED_BRACKET_FIVE) == FAST_MANA_TARGET_BRACKET_FIVE
    assert _fast_mana_target(1.0) == FAST_MANA_TARGET_BRACKET_FIVE

    midpoint = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2
    mid_target = _fast_mana_target(midpoint)
    assert 0.0 < mid_target < FAST_MANA_TARGET_BRACKET_FIVE


def test_fast_mana_target_scales_with_deck_size():
    assert _fast_mana_target(SPEED_BRACKET_FIVE, deck_size_scale=60 / 99) == pytest.approx(
        FAST_MANA_TARGET_BRACKET_FIVE * 60 / 99
    )


def test_fast_mana_shortfall_prices_a_staple_over_a_gate():
    staple = {"edhrec_rank": 2, "rarity": "common"}
    obscure = {"edhrec_rank": 25000, "rarity": "common"}

    loud = _fast_mana_provenance(staple, 0, FAST_MANA_TARGET_BRACKET_FIVE)
    quiet = _fast_mana_provenance(obscure, 0, FAST_MANA_TARGET_BRACKET_FIVE)

    assert loud.channel == "fast_mana"
    assert loud.code == "fast-mana"
    assert loud.score > quiet.score > 0
    assert f"0 against ~{FAST_MANA_TARGET_BRACKET_FIVE}" in loud.detail


def test_fast_mana_score_is_capped():
    prov = _fast_mana_provenance({"edhrec_rank": 1, "rarity": "common"}, 0, 100)

    assert prov.score <= WEIGHT_FAST_MANA * FAST_MANA_CAP


def test_fast_mana_seats_in_its_own_group():
    """Not folded into Resources by the resource_bridge technicality — a deck
    genuinely short on fast mana at bracket 5 must read as "Fast Mana". Built
    from the real provenance (not `_prov`'s placeholder detail) because the
    grouping is parsed off `detail`, same as every other bucket channel."""
    row = {"edhrec_rank": 1, "rarity": "common"}
    suggestion = _suggestion([_fast_mana_provenance(row, 0, FAST_MANA_TARGET_BRACKET_FIVE)])

    key, label = _primary_group(suggestion)

    assert key == "bucket:fast mana"
    assert label == "Fast Mana"


def test_free_spell_target_is_zero_below_bracket_four_and_climbs_to_five():
    castable = 15  # a two-colour blue identity's share of the 21

    assert _free_spell_target(0.0, castable) == 0.0
    assert _free_spell_target(SPEED_BRACKET_THREE, castable) == 0.0
    assert _free_spell_target(SPEED_BRACKET_FOUR, castable) == 0.0
    ceiling = castable * FREE_SPELL_CASTABLE_RATIO
    assert _free_spell_target(SPEED_BRACKET_FIVE, castable) == pytest.approx(ceiling)
    assert _free_spell_target(1.0, castable) == pytest.approx(ceiling)

    midpoint = (SPEED_BRACKET_FOUR + SPEED_BRACKET_FIVE) / 2
    mid_target = _free_spell_target(midpoint, castable)
    assert 0.0 < mid_target < ceiling


def test_free_spell_target_scales_with_the_identitys_castable_pool():
    """The whole point of the channel: a mono-white and a blue identity climb
    to different targets, because 12 of the format's 21 free spells are blue
    and a mono-white deck cannot cast them regardless of bracket."""
    mono_white = _free_spell_target(SPEED_BRACKET_FIVE, castable=3)
    blue = _free_spell_target(SPEED_BRACKET_FIVE, castable=15)

    assert mono_white == pytest.approx(3 * FREE_SPELL_CASTABLE_RATIO)
    assert blue == pytest.approx(15 * FREE_SPELL_CASTABLE_RATIO)
    assert 0.0 < mono_white < blue


def test_free_spell_target_is_zero_when_nothing_is_castable():
    """A colourless commander can cast at most one of the 21 (`Not of This
    World`) — the target must not demand cards the deck's colours refuse."""
    assert _free_spell_target(SPEED_BRACKET_FIVE, castable=0) == 0.0


def test_free_spell_shortfall_prices_a_staple_over_a_gate():
    staple = {"edhrec_rank": 2, "rarity": "common"}
    obscure = {"edhrec_rank": 25000, "rarity": "common"}
    target = 15 * FREE_SPELL_CASTABLE_RATIO

    loud = _free_spell_provenance(staple, 0, target)
    quiet = _free_spell_provenance(obscure, 0, target)

    assert loud.channel == "free_spell"
    assert loud.code == "free-spell"
    assert loud.score > quiet.score > 0
    assert f"0 against ~{target:.0f}" in loud.detail


def test_free_spell_score_is_capped():
    prov = _free_spell_provenance({"edhrec_rank": 1, "rarity": "common"}, 0, 100)

    assert prov.score <= WEIGHT_FREE_SPELL * FREE_SPELL_CAP


def test_free_spell_seats_in_its_own_group():
    row = {"edhrec_rank": 1, "rarity": "common"}
    suggestion = _suggestion([_free_spell_provenance(row, 0, 15 * FREE_SPELL_CASTABLE_RATIO)])

    key, label = _primary_group(suggestion)

    assert key == "bucket:free interaction"
    assert label == "Free Interaction"


def test_fast_mana_and_free_spell_channels_fire_at_bracket_five(monkeypatch):
    """Integration: both channels reach the pool through `suggest()` when the
    deck is short and the bracket clears `SPEED_BRACKET_FOUR`."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("U",))
    monkeypatch.setattr(graph, "deck_resource_count", lambda resource, deck: 0)
    monkeypatch.setattr(graph, "resource_identity_supply", lambda resource, identity: 13)
    monkeypatch.setattr(
        graph,
        "channel_resource_supply",
        lambda resource, deck, identity, limit=25, pool_filter=None: [
            {
                "oracle_id": f"{resource}-staple",
                "name": f"{resource} staple",
                "edhrec_rank": 10,
                "rarity": "rare",
            }
        ],
    )

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"fast_mana", "free_spell"},
        include_combos=False,
        speed=SPEED_BRACKET_FIVE,
    )

    channels_seen = {p.channel for s in report.suggestions for p in s.provenance}
    assert "fast_mana" in channels_seen
    assert "free_spell" in channels_seen


def test_fast_mana_and_free_spell_channels_are_silent_below_bracket_four(monkeypatch):
    """Below `SPEED_BRACKET_FOUR` the target is zero by construction, and the
    channel must not even query the graph for a shortfall it can never find —
    a `channel_resource_supply` call here is the bug, whether or not it
    would have returned rows."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("U",))
    monkeypatch.setattr(graph, "deck_resource_count", lambda resource, deck: 0)
    monkeypatch.setattr(graph, "resource_identity_supply", lambda resource, identity: 13)

    def _boom(resource, deck, identity, limit=25, pool_filter=None):
        raise AssertionError("channel_resource_supply queried below bracket 4")

    monkeypatch.setattr(graph, "channel_resource_supply", _boom)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"fast_mana", "free_spell"},
        include_combos=False,
        speed=SPEED_BRACKET_THREE,
    )

    channels_seen = {p.channel for s in report.suggestions for p in s.provenance}
    assert "fast_mana" not in channels_seen
    assert "free_spell" not in channels_seen


# --- off-theme lean -------------------------------------------------------


class _Share:
    """The two fields of a diagnostics theme row this reads."""

    def __init__(self, theme, share):
        self.theme = theme
        self.share = share


def _page(n: int) -> list:
    return [
        Suggestion(
            oracle_id=f"c{i}",
            name=f"Card {i}",
            cmc=2.0,
            type_line="Artifact",
            price_usd=None,
            score=1.0,
            provenance=[],
        )
        for i in range(n)
    ]


def _fits(ids, theme_id, fit=1.0):
    return [{"oracle_id": i, "theme_id": theme_id, "fit": fit} for i in ids]


def test_a_theme_the_page_is_about_and_the_deck_is_not_is_reported(monkeypatch):
    """The real case: a Shorikai reanimator deck shown 13 vehicles in 25."""
    top = _page(20)
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among",
        lambda ids, themes: _fits([s.oracle_id for s in top[:11]], "vehicles"),
    )

    leans = _off_theme_lean(top, [_Share("reanimator", 0.71)], already=[])

    assert [(t.theme, t.share) for t in leans] == [("vehicles", 0.55)]
    assert leans[0].deck_share == 0.0


def test_a_theme_the_deck_actually_plays_is_not_reported(monkeypatch):
    """Suggestions matching the deck are the tool working, not a warning."""
    top = _page(20)
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among",
        lambda ids, themes: _fits([s.oracle_id for s in top], "reanimator"),
    )

    assert _off_theme_lean(top, [_Share("reanimator", 0.71)], already=[]) == []


def test_an_incidental_theme_stays_quiet(monkeypatch):
    """Below a fifth of the page a theme is passing through, not steering."""
    top = _page(20)
    few = [s.oracle_id for s in top[: int(OFF_THEME_SHARE * 20) - 1]]
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among", lambda ids, themes: _fits(few, "vehicles")
    )

    assert _off_theme_lean(top, [], already=[]) == []


def test_an_already_excluded_theme_is_not_offered_again(monkeypatch):
    """Its cards are demoted but still present; offering to exclude what is
    excluded reads as the setting having failed.

    Asserted on the query rather than the result: the theme is dropped before
    anything is asked, so a fake that answered for it anyway would be testing
    a filter that does not exist."""
    top = _page(20)
    asked: list[list[str]] = []

    def _record(ids, themes):
        asked.append(themes)
        return _fits([s.oracle_id for s in top], "reanimator")

    monkeypatch.setattr("deck_lab.graph.fits_theme_among", _record)

    _off_theme_lean(top, [], already=["vehicles"])

    assert "vehicles" not in asked[0]
    assert "reanimator" in asked[0]


def test_a_weak_fit_does_not_count_toward_the_share(monkeypatch):
    """Counting every brush with a theme would make every page look like
    everything."""
    top = _page(20)
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among",
        lambda ids, themes: _fits([s.oracle_id for s in top], "vehicles", fit=0.2),
    )

    assert _off_theme_lean(top, [], already=[]) == []


def test_an_empty_page_asks_nothing(monkeypatch):
    def _boom(ids, themes):
        raise AssertionError("queried on an empty page")

    monkeypatch.setattr("deck_lab.graph.fits_theme_among", _boom)


# --- combo channel gating ---------------------------------------------------


class _EmptyDiagnostics:
    """Just enough of `Diagnostics`' shape for `suggest()` to read from —
    every list it touches, empty, so every channel that gates on one stays
    quiet and the run reaches the end with nothing in the pool."""

    deck_size: int = 99
    lands: int = 36
    theme_spells: int = 63

    balance: list = []
    buckets: list = []
    types: list = []
    typal: list = []
    themes: list = []


def test_the_combo_channel_runs_with_no_deck_card_names(monkeypatch):
    """The channel used to gate on a non-empty `deck_card_names`, but
    `deck_combos` only needs names for its HTTP fallback — the graph path
    works from oracle ids alone. An empty `deck_card_names` (the frontend no
    longer widens `/swaps` and friends to carry ~100 names) must not silently
    turn combo completion off."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "is_legal_commander", lambda oid: True)
    monkeypatch.setattr(
        graph,
        "fetch_deck",
        lambda counts: [{"oracle_id": "cmdr", "name": "Test Commander", "color_identity": ["G"]}],
    )

    calls: list[tuple] = []

    def _deck_combos(deck_oracle_ids, card_names):
        calls.append((deck_oracle_ids, card_names))
        return {"included": [], "almost_included": []}

    monkeypatch.setattr("deck_lab.spellbook.deck_combos", _deck_combos)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"combo_completion"},
        include_combos=True,
    )

    assert calls, "deck_combos was never called — the combo channel stayed gated"
    assert calls[0] == (["cmdr"], None)
    assert report.suggestions == []

    assert _off_theme_lean([], [_Share("reanimator", 0.71)], already=[]) == []


# --- Rule 0 identity override ------------------------------------------------
# The deck may claim colours other than its commander's — a house rule. The
# override replaces the derived identity at one choke point, so every channel,
# the basics, and the report's echo follow it; `None` derives as before and
# `[]` deliberately means colourless.


def _stub_commander(monkeypatch, colors=("G",)):
    """The minimal graph for a `suggest()` run: one legal commander of `colors`.

    `fits_theme_among` belongs to that minimum: every run that returns a
    suggestion ends in the off-theme lean, which queries it for the whole
    page. Leave it out and the test quietly falls through to a real Neo4j.
    """
    from deck_lab import graph

    monkeypatch.setattr(graph, "is_legal_commander", lambda oid: True)
    monkeypatch.setattr(
        graph,
        "fetch_deck",
        lambda counts: [
            {"oracle_id": "cmdr", "name": "Test Commander", "color_identity": list(colors)}
        ],
    )
    monkeypatch.setattr(graph, "fits_theme_among", lambda ids, themes: [])
    # The voiceless-seat voice asks both of these on every default-channel
    # run: whether each seat has a page, and — only for the ones that do
    # not — what the seat itself reads as. A warm seat keeps the voice
    # silent; a test about cold seats overrides `has_recommendations` after
    # calling this and gets the empty fits below.
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "cards_theme_fits", lambda ids: {})


def test_an_explicit_identity_reaches_the_channel_queries(monkeypatch):
    """The claimed colours scope retrieval, not the commander's own."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("G",))
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)

    seen: list[list[str]] = []

    def _channel_edhrec(commander_oracle_id, deck_oracle_ids, identity, pool_filter=None):
        seen.append(identity)
        return []

    monkeypatch.setattr(graph, "channel_edhrec", _channel_edhrec)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        identity=["W", "U"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert seen == [["W", "U"]]
    assert report.identity == ["W", "U"]


def test_a_colourless_override_suggests_wastes(monkeypatch):
    """`[]` is a deliberate "colourless only": a land shortfall is answered
    with Wastes, never with the commander's own basics."""
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "is_legal_commander", lambda oid: True)

    def _fetch_deck(counts):
        if "cmdr" in counts:
            return [{"oracle_id": "cmdr", "name": "Test Commander", "color_identity": ["G"]}]
        return [{"oracle_id": oid, "name": oid.removeprefix("oid-")} for oid in counts]

    monkeypatch.setattr(graph, "fetch_deck", _fetch_deck)
    monkeypatch.setattr(graph, "land_name_payoffs", lambda oracle_ids: [])
    monkeypatch.setattr(graph, "fits_theme_among", lambda ids, themes: [])

    asked: list[list[str]] = []

    def _resolve_names(names):
        asked.append(names)
        return {name: f"oid-{name}" for name in names}

    monkeypatch.setattr(graph, "oracle_ids_for_names", _resolve_names)

    class _LandShort(_EmptyDiagnostics):
        types = [_type_row("Land", 9, 32, 39)]

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        identity=[],
        diagnostics=_LandShort(),
        channels={"basic_lands"},
        include_combos=False,
    )

    assert asked == [["Wastes"]]
    assert [s.name for s in report.suggestions] == ["Wastes"]
    assert report.identity == []
    note = next(n for n in report.notes if n.code == "identity-overridden")
    assert note.params["colors"] == "colourless"


def test_the_override_note_says_the_claimed_colours(monkeypatch):
    """Said, not silent — a run scoped to colours the commander does not have
    must say so, in the claimed colours' own letters."""
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("G",))

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        identity=["W", "U"],
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    note = next(n for n in report.notes if n.code == "identity-overridden")
    assert note.params["colors"] == "WU"
    assert "WU" in note.text


def test_no_note_when_the_override_matches_the_derived_identity(monkeypatch):
    """The same set of colours in any order is not an override worth
    announcing — the note would be noise wearing honesty."""
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("W", "U"))

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        identity=["U", "W"],
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    assert not any(n.code == "identity-overridden" for n in report.notes)
    assert report.identity == ["U", "W"]


def test_no_override_derives_from_the_commander(monkeypatch):
    """`None` is today's behaviour: the commander's identity, no note."""
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("G",))

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    assert report.identity == ["G"]
    assert not any(n.code == "identity-overridden" for n in report.notes)


# --- Rule 0 deck sizes -------------------------------------------------------
# The deck may target another size than 99. Every quota scales by deck_size/99
# and the answer must say so — a rescaling is guidance, not measured data.


def test_a_non_default_deck_size_says_the_targets_are_scaled(monkeypatch):
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        deck_size=60,
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    note = next(n for n in report.notes if n.code == "deck-size-scaled")
    assert note.params["size"] == "60"
    assert "60-card" in note.text


def test_the_default_deck_size_stays_silent(monkeypatch):
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    assert not any(n.code == "deck-size-scaled" for n in report.notes)


def test_the_fixing_target_scales_with_deck_size(monkeypatch):
    """Six per colour is per-99 tuning: a 60-card two-colour deck is asked
    for ~7 fixing lands, not 12."""
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch, colors=("B", "G"))
    monkeypatch.setattr(graph, "deck_fixing_count", lambda deck, fetch_types: 0)
    monkeypatch.setattr(
        graph,
        "channel_fixing",
        lambda deck, identity, fetch_types, limit=20, pool_filter=None: [
            {"oracle_id": "tower", "name": "Command Tower", "edhrec_rank": 1, "rarity": "common"}
        ],
    )

    def target(deck_size=None):
        report = suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_EmptyDiagnostics(),
            channels={"fixing_lands"},
            include_combos=False,
            **({"deck_size": deck_size} if deck_size else {}),
        )
        [suggestion] = report.suggestions
        [provenance] = suggestion.provenance
        return provenance.params["target"]

    assert target(60) == "7"  # round(6 * 2 * 60/99)
    assert target() == "12"


# --- Rule 0 command zone -----------------------------------------------------
# The deck may field more commanders than the anchor — partners, backgrounds,
# Rule 0 extras. The extras are deliberately unvalidated (the request cap is
# the guard), widen the derived identity to the union of all commanders'
# colours, and join the channels' exclusion list.


def test_effective_commanders_orders_and_dedups():
    from deck_lab.suggestions import effective_commanders

    assert effective_commanders("a", ["b", "a", "c", "b"]) == ["a", "b", "c"]
    assert effective_commanders("a", None) == ["a"]
    assert effective_commanders(None, ["b", "b"]) == ["b"]
    assert effective_commanders(None, None) == []


def _stub_partners(monkeypatch):
    """Two known commanders; anything else the graph does not know."""
    from deck_lab import graph

    rows = {
        "cmdr": {"oracle_id": "cmdr", "name": "Partner A", "color_identity": ["W", "U"]},
        "partner": {"oracle_id": "partner", "name": "Partner B", "color_identity": ["R", "G"]},
    }
    monkeypatch.setattr(graph, "is_legal_commander", lambda oid: True)
    monkeypatch.setattr(
        graph, "fetch_deck", lambda counts: [rows[oid] for oid in counts if oid in rows]
    )


def _record_edhrec(monkeypatch):
    """Enable the EDHREC channel and record what it is asked with."""
    from deck_lab import graph

    calls: list[tuple] = []

    def _channel_edhrec(commander_oracle_id, deck_oracle_ids, identity, pool_filter=None):
        calls.append((deck_oracle_ids, identity))
        return []

    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "channel_edhrec", _channel_edhrec)
    return calls


def test_partner_identities_union_in_wubrg_order(monkeypatch):
    """The latent partner bug: a WU+RG deck was scoped to the anchor's WU."""
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    calls = _record_edhrec(monkeypatch)

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert calls[0][1] == ["W", "U", "R", "G"]
    assert report.identity == ["W", "U", "R", "G"]


def test_an_explicit_override_still_beats_the_union(monkeypatch):
    """Rule 0 colours outrank the command zone's own, exactly as they outrank
    a single commander's."""
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    calls = _record_edhrec(monkeypatch)

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        identity=["B"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert calls[0][1] == ["B"]
    assert report.identity == ["B"]


def test_every_commander_joins_the_channel_exclusion_list(monkeypatch):
    """No channel may ever offer a commander as an add — even for a caller
    whose card list does not include the command zone."""
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    calls = _record_edhrec(monkeypatch)

    suggest(
        ["x1"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert set(calls[0][0]) >= {"x1", "cmdr", "partner"}


def test_the_report_names_every_commander(monkeypatch):
    """Resolved names, anchor first; an extra the graph does not know is
    simply absent rather than an error — Rule 0 permits odd commanders."""
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner", "ghost"],
        diagnostics=_EmptyDiagnostics(),
        channels={"basic_lands"},
        include_combos=False,
    )

    assert report.commander == "Partner A"
    assert report.commanders == ["Partner A", "Partner B"]


# --- multi-commander EDHREC --------------------------------------------------
# Each seat in the command zone has its own EDHREC page: the channel runs once
# per effective commander, `_merge` unions the pools, and the cold/tombstoned
# three-way is judged seat by seat — every cold seat gets its own note.


def test_channel_edhrec_runs_once_per_effective_commander(monkeypatch):
    """One query per seat, side by side; an extra the graph does not know is
    skipped rather than queried: it has no page to ask for."""
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)

    asked: list[str] = []

    def _channel_edhrec(commander_oracle_id, deck_oracle_ids, identity, pool_filter=None):
        asked.append(commander_oracle_id)
        return []

    monkeypatch.setattr(graph, "channel_edhrec", _channel_edhrec)

    suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner", "ghost"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert sorted(asked) == ["cmdr", "partner"]


def test_seats_the_caller_found_cold_are_not_asked_about_again(monkeypatch):
    from deck_lab import edhrec, graph
    from deck_lab.suggestions import Known, suggest

    _stub_partners(monkeypatch)

    def asked_again(oracle_id):
        raise AssertionError(f"{oracle_id}: the caller already said which seats are cold")

    monkeypatch.setattr(graph, "has_recommendations", asked_again)
    monkeypatch.setattr(graph, "channel_edhrec", lambda *args, **kwargs: [])
    monkeypatch.setattr(edhrec, "is_tombstoned", lambda name: False)

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        known=Known(cold_seats=("partner",)),
        allow_network=False,
    )

    assert [note.code for note in report.notes][:2] == ["edhrec-missing", "edhrec-pending"]


def _edhrec_row(oracle_id, name):
    return {"oracle_id": oracle_id, "name": name, "synergy": 0.2, "inclusion_rate": 0.5}


def test_merged_edhrec_pools_dedup_and_name_their_recommender(monkeypatch):
    """A card both pages recommend keeps one row and gains provenance; each
    entry names the seat whose page argued for it, so a three-commander UI
    can say who recommended a card."""
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "fits_theme_among", lambda ids, themes: [])
    # role_gap is not among this test's channels, so the overlap gate never
    # matters to it — stubbed only because a nonzero inclusion_rate above
    # makes `page_inclusion` non-empty, which is what asks the question.
    monkeypatch.setattr(graph, "deck_page_overlap", lambda commanders, deck: (0, 0))

    rows = {
        "cmdr": [_edhrec_row("shared", "Shared Hit"), _edhrec_row("a-only", "A Only")],
        "partner": [_edhrec_row("shared", "Shared Hit")],
    }
    monkeypatch.setattr(
        graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: rows[cid]
    )

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert sorted(s.oracle_id for s in report.suggestions) == ["a-only", "shared"]
    shared = next(s for s in report.suggestions if s.oracle_id == "shared")
    assert [p.params["commander"] for p in shared.provenance] == ["Partner A", "Partner B"]


def test_a_single_commander_keeps_the_historical_provenance_shape(monkeypatch):
    """N=1 is byte-identical to before the loop: no commander param, and the
    detail still reads "% of decks" rather than naming the only seat."""
    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    from deck_lab import graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "fits_theme_among", lambda ids, themes: [])
    # role_gap is not among this test's channels, so the overlap gate never
    # matters to it — stubbed only because a nonzero inclusion_rate above
    # makes `page_inclusion` non-empty, which is what asks the question.
    monkeypatch.setattr(graph, "deck_page_overlap", lambda commanders, deck: (0, 0))
    monkeypatch.setattr(
        graph,
        "channel_edhrec",
        lambda cid, deck, identity, pool_filter=None: [_edhrec_row("hit", "The Hit")],
    )

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    [provenance] = report.suggestions[0].provenance
    assert "commander" not in provenance.params
    assert provenance.detail.endswith("% of decks")


def test_each_cold_commander_gets_its_own_pending_note(monkeypatch):
    """Two cold seats, two notes, each naming its commander — and with
    `allow_network=False` no HTTP ever, exactly as for a single seat."""
    from deck_lab import edhrec, graph
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: False)
    monkeypatch.setattr(graph, "channel_edhrec", lambda *a, **kw: [])
    monkeypatch.setattr(edhrec, "is_tombstoned", lambda name: False)

    def fail_if_called(name, *, force=False):
        raise AssertionError("ingest_commander must not be called when allow_network=False")

    monkeypatch.setattr(edhrec, "ingest_commander", fail_if_called)

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        allow_network=False,
    )

    pending = [n for n in report.notes if n.code == "edhrec-pending"]
    assert [n.params["commander"] for n in pending] == ["Partner A", "Partner B"]
    assert not any(n.code == "edhrec-missing" for n in report.notes)


def test_a_tombstoned_seat_reads_missing_while_the_other_stays_pending(monkeypatch):
    """The three-way is judged per seat: EDHREC already said no to one page,
    and that answer must not colour the seat whose warm is still on its way."""
    from deck_lab import edhrec, graph
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: False)
    monkeypatch.setattr(graph, "channel_edhrec", lambda *a, **kw: [])
    monkeypatch.setattr(edhrec, "is_tombstoned", lambda name: name == "Partner B")

    report = suggest(
        ["cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        allow_network=False,
    )

    pending = [n.params["commander"] for n in report.notes if n.code == "edhrec-pending"]
    missing = [n.params["commander"] for n in report.notes if n.code == "edhrec-missing"]
    assert pending == ["Partner A"]
    assert missing == ["Partner B"]


def test_a_single_cold_commander_still_emits_exactly_one_note(monkeypatch):
    """N=1 keeps today's single-note behaviour — the loop must not double it."""
    from deck_lab import edhrec, graph
    from deck_lab.suggestions import suggest

    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: False)
    monkeypatch.setattr(graph, "channel_edhrec", lambda *a, **kw: [])
    monkeypatch.setattr(edhrec, "is_tombstoned", lambda name: False)

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        allow_network=False,
    )

    pending = [n for n in report.notes if n.code == "edhrec-pending"]
    assert len(pending) == 1
    assert pending[0].params["commander"] == "Test Commander"
    assert not any(n.code == "edhrec-missing" for n in report.notes)


def test_the_deck_vetoes_its_own_cards(monkeypatch):
    """The whole deck rides the exclusion binding the channels receive, so no
    channel ever offers a card the deck already has."""
    from deck_lab.suggestions import suggest

    _stub_partners(monkeypatch)
    calls = _record_edhrec(monkeypatch)

    suggest(
        ["x1", "cmdr", "partner"],
        [],
        commander_oracle_id="cmdr",
        commander_oracle_ids=["partner"],
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
    )

    assert set(calls[0][0]) >= {"x1", "cmdr", "partner"}


# --- pinned themes actually reach the answer ------------------------------


class _Pin:
    """The slice of `Theme` the reservation reads."""

    def __init__(self, theme_id: str, label: str = "T"):
        self.id = theme_id
        self.label = label


def _pinned_candidate(name: str, score: float, theme: str | None) -> _Candidate:
    candidate = _Candidate(oracle_id=name, name=name)
    candidate.provenance.append(_prov("edhrec_synergy", score))
    if theme is not None:
        candidate.provenance.append(_prov("theme_fit", 0.0, key=theme))
    return candidate


def test_a_pin_promotes_theme_cards_over_the_truncation_line():
    """Score alone cannot deliver what a pin promises.

    The theme channel is the weakest in the layer and the answer is cut at
    `limit`, so a pinned card ranked past it is absent however much its own
    term is raised. Here every pinned card scores below every generic one and
    the floor still has to be met.
    """
    ranked = [_pinned_candidate(f"generic{i}", 100 - i, None) for i in range(10)]
    ranked += [_pinned_candidate(f"themed{i}", 1 - i * 0.01, "treasure") for i in range(5)]

    out, promoted = _reserve_pinned_slots(ranked, [_Pin("treasure")], limit=10)

    assert promoted == 3, "floor is int(10 * 0.30) = 3"
    kept = [c.name for c in out[:10]]
    assert [n for n in kept if n.startswith("themed")] == ["themed0", "themed1", "themed2"]
    # Best-first among the promoted, and the weakest generics made way.
    assert "generic0" in kept and "generic9" not in kept


def test_a_pin_that_the_ranking_already_satisfies_promotes_nothing():
    ranked = [_pinned_candidate(f"themed{i}", 100 - i, "treasure") for i in range(5)]
    ranked += [_pinned_candidate(f"generic{i}", 50 - i, None) for i in range(10)]

    out, promoted = _reserve_pinned_slots(ranked, [_Pin("treasure")], limit=10)

    assert promoted == 0
    assert out == ranked


def test_reservation_never_evicts_another_pinned_theme():
    """Two pins would otherwise evict each other and meet the floor with
    cards that were already there."""
    ranked = [_pinned_candidate(f"a{i}", 100 - i, "treasure") for i in range(4)]
    ranked += [_pinned_candidate(f"b{i}", 50 - i, "artifacts") for i in range(4)]
    ranked += [_pinned_candidate(f"c{i}", 10 - i, "artifacts") for i in range(4)]

    out, _ = _reserve_pinned_slots(ranked, [_Pin("treasure"), _Pin("artifacts")], limit=6)

    assert {c.name for c in out[:6]} >= {"a0", "a1", "a2", "a3"}


def test_nothing_is_reserved_when_nothing_is_truncated():
    """No card is being lost, so none needs rescuing."""
    ranked = [_pinned_candidate(f"generic{i}", 10 - i, None) for i in range(5)]

    assert _reserve_pinned_slots(ranked, [_Pin("treasure")], limit=45) == (ranked, 0)
    assert _reserve_pinned_slots(ranked, [], limit=2) == (ranked, 0)


def test_a_declared_theme_outscores_a_detected_one_by_more_than_a_hair():
    """The defect this split fixed: pinning a theme the deck already read as
    swapped one formula for another of near-identical magnitude, on a term
    worth ~1% of the answer, so the returned list came back identical."""
    row = {"fit": 0.8, "playability": 0.1, "theme_id": "treasure", "theme_label": "Treasure"}

    declared = _theme_provenance(row).score
    detected = _detected_theme_provenance(row, 0.5).score

    assert declared > detected * 3


# --- the tribal channel must not argue for other tribes -------------------


def _ref(types=(), text="", changeling=False) -> dict:
    return {"types": list(types), "oracle_text": text, "changeling": changeling}


def test_an_off_tribe_lord_is_off_tribe():
    """The bug's shape: Goblin Sledder's whole payoff is "Sacrifice a Goblin:"

    — no cares edge for the extraction to find, so his only graph facts are
    IS Goblin and a type-blind tribal-theme fit. The fill solver, shopping
    the 300-deep pool for cheap curve-fillers, put him and Falkenrath Pit
    Fighter into a mono-red Dragons deck with zero Goblins and zero Vampires.
    """
    sledder = _ref(types=["Goblin"], text="Sacrifice a Goblin: Target creature gets +1/+1.")
    assert _row_is_off_tribe(sledder, ["Dragon"])
    assert not _row_is_off_tribe(sledder, ["Goblin"])


def test_the_text_scan_condemns_edgeless_off_tribe_cards():
    """Goblin Grenade has no typal edges at all — the sacrifice template is
    invisible to the extraction — but its text plainly names the tribe. The
    facts query folds text-named types into `types`, so the same rule reads
    both signals."""
    grenade = _ref(types=["Goblin"], text="Sacrifice a Goblin: ... deals 5 damage.")
    assert _row_is_off_tribe(grenade, ["Dragon"])


def test_the_text_scan_rescues_off_tribe_bodies_with_on_tribe_text():
    """Dragonlord's Servant is a *Goblin* whose Dragon-ness exists only as the
    word in his text; Dragonspeaker Shaman is a Human. Their cares edges were
    never extracted, and dropping a deck's own cost-reducers would be worse
    than the bug."""
    servant = _ref(
        types=["Goblin", "Shaman", "Dragon"],
        text="Dragon spells you cast cost {1} less to cast.",
    )
    assert not _row_is_off_tribe(servant, ["Dragon"])


def test_every_tribe_at_once_is_never_off_tribe():
    """Changelings by rule; Adaptive Automaton and Metallic Mimic by the
    "choose a creature type" template — a Construct and a Shapeshifter, and
    dropping the format's premier any-tribe lords for the type on their own
    type line would be the filter failing at its own game."""
    assert not _row_is_off_tribe(_ref(types=["Shapeshifter"], changeling=True), ["Dragon"])
    automaton = _ref(
        types=["Construct"],
        text="As this enters, choose a creature type.",
    )
    assert not _row_is_off_tribe(automaton, ["Dragon"])


def test_type_agnostic_support_is_kept():
    """Cavern of Souls, the banners, Pyre of Heroes: no type referenced
    anywhere is what the channel is *for* once the deck's own tribe is
    already argued by the typal channel."""
    assert not _row_is_off_tribe(_ref(), ["Dragon"])


def test_only_tribal_rows_are_filtered_and_only_with_known_tribes(monkeypatch):
    rows = [
        {"oracle_id": "a", "theme_id": "tribal"},
        {"oracle_id": "b", "theme_id": "treasure"},
    ]
    monkeypatch.setattr(
        "deck_lab.graph.tribe_references",
        lambda ids: [{"oracle_id": "a", "types": ["Goblin"], "oracle_text": ""}],
    )

    kept = _drop_off_tribe_rows(rows, ["Dragon"])
    assert [r["oracle_id"] for r in kept] == ["b"]

    # A Morophon-style deck with no fixed tribe keeps the channel as it was —
    # and never pays the graph round trip.
    monkeypatch.setattr(
        "deck_lab.graph.tribe_references",
        lambda ids: (_ for _ in ()).throw(AssertionError("queried with no tribes")),
    )
    assert _drop_off_tribe_rows(rows, []) == rows


# --- resource-bridge rows pass a functional tribe filter (Task 2) ---------


def test_a_goblin_king_shaped_bridge_row_is_dropped_for_a_dragon_deck(monkeypatch):
    """The measured verdict: Goblin King's granted ability ("Goblin creatures
    you control get...") is tribal whatever its own type line says —
    `ability_tribe_references` reads exactly that from the oracle text, and
    `_row_is_off_tribe` condemns it unchanged."""
    rows = [{"oracle_id": "king"}]
    monkeypatch.setattr(
        "deck_lab.graph.ability_tribe_references",
        lambda ids: [
            {
                "oracle_id": "king",
                "types": ["Goblin"],
                "oracle_text": "Goblin creatures you control get +1/+1 and have menace.",
                "changeling": False,
            }
        ],
    )

    assert _drop_off_tribe_bridge_rows(rows, ["Dragon"]) == []


def test_an_anger_shaped_bridge_row_is_kept(monkeypatch):
    """Anger is an Incarnation with no tribal text — the variant's own facts
    carry no type reference at all, so it reads as tribe-agnostic support
    and survives, same as any other type-agnostic card."""
    rows = [{"oracle_id": "anger"}]
    monkeypatch.setattr(
        "deck_lab.graph.ability_tribe_references",
        lambda ids: [{"oracle_id": "anger", "types": [], "oracle_text": "", "changeling": False}],
    )

    assert _drop_off_tribe_bridge_rows(rows, ["Dragon"]) == rows


def test_a_changeling_flagged_bridge_row_is_kept(monkeypatch):
    """Metallic Mimic naming the deck's own tribe must still be rescued here,
    exactly as it is on the type-blind theme channel."""
    rows = [{"oracle_id": "mimic"}]
    monkeypatch.setattr(
        "deck_lab.graph.ability_tribe_references",
        lambda ids: [
            {
                "oracle_id": "mimic",
                "types": ["Shapeshifter"],
                "oracle_text": "",
                "changeling": True,
            }
        ],
    )

    assert _drop_off_tribe_bridge_rows(rows, ["Dragon"]) == rows


def test_no_tribes_keeps_every_bridge_row_and_never_queries_the_graph(monkeypatch):
    """A Morophon-style deck with no fixed tribe (or `tribal` excluded) keeps
    the bridge exactly as it was — and never pays the graph round trip."""
    rows = [{"oracle_id": "king"}]
    monkeypatch.setattr(
        "deck_lab.graph.ability_tribe_references",
        lambda ids: (_ for _ in ()).throw(AssertionError("queried with no tribes")),
    )

    assert _drop_off_tribe_bridge_rows(rows, []) == rows


def test_the_ability_tribe_references_query_never_reads_is_type():
    """Structural: the whole difference from `tribe_references` is dropping
    `IS_TYPE` from the edge pattern — what a card *is* must never condemn it
    here, only what its granted ability references."""
    from deck_lab import graph

    assert "IS_TYPE" not in graph.ABILITY_TRIBE_REFERENCES


def test_types_named_in_the_text_join_the_ones_on_the_edges(monkeypatch):
    """The text half of both lookups: capitalised type names as substrings,
    so a plural counts and "itself" does not name an Elf."""
    from deck_lab import graph

    monkeypatch.setattr(
        graph,
        "creature_types_by_initial",
        lambda: {"D": ["Dragon"], "E": ["Elf"], "G": ["Goblin"]},
    )
    rows = [
        {"oracle_id": "grenade", "types": [], "oracle_text": "Sacrifice a Goblin: deal 5."},
        {"oracle_id": "servant", "types": ["Goblin"], "oracle_text": "Dragons cost {1} less."},
        {"oracle_id": "mirror", "types": [], "oracle_text": "Copy it, except it's itself."},
        {"oracle_id": "vanilla", "types": ["Elf"], "oracle_text": None},
    ]

    types = {row["oracle_id"]: row["types"] for row in graph._with_text_types(rows)}

    assert types == {
        "grenade": ["Goblin"],
        "servant": ["Goblin", "Dragon"],
        "mirror": [],
        "vanilla": ["Elf"],
    }


def test_a_goblin_king_shaped_bridge_row_survives_without_tribes_and_dies_with_them(monkeypatch):
    """The suggest()-level version of the unit tests above: the same bridge
    row survives a tribeless deck and is dropped once the deck has a tribe
    of its own that the row's granted ability does not reference."""
    from deck_lab import diagnostics, graph
    from deck_lab.diagnostics import TypalShare
    from deck_lab.suggestions import suggest

    # A creature candidate makes the suggestion engine ask whether this deck

    # is under a deck lock; no graph here.

    monkeypatch.setattr(graph, "deck_lock_counts", lambda ids: ({}, {}))

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: [])
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])
    monkeypatch.setattr(diagnostics, "resource_relative_idf", lambda: {})

    king_row = {
        "oracle_id": "king",
        "name": "Goblin King",
        "cmc": 3,
        "type_line": "Creature — Goblin",
        "resources": ["combat_damage_trigger"],
        "gap": 3,
        "edhrec_rank": 2000,
        "rarity": "rare",
        "playability": 0.5,
    }
    monkeypatch.setattr(
        graph,
        "channel_bridge",
        lambda wanted, deck, identity, pool_filter=None: [king_row],
    )
    monkeypatch.setattr(
        graph,
        "ability_tribe_references",
        lambda ids: [
            {
                "oracle_id": "king",
                "types": ["Goblin"],
                "oracle_text": "Goblin creatures you control get +1/+1 and have menace.",
                "changeling": False,
            }
        ],
    )

    class _NoTribeDeck(_EmptyDiagnostics):
        balance = [_balance_row("combat_damage_trigger", 3.0)]

    class _DragonDeck(_EmptyDiagnostics):
        balance = [_balance_row("combat_damage_trigger", 3.0)]
        typal = [TypalShare(creature_type="Dragon", share=0.6, bodies=12, payoffs=3)]

    def _run(deck):
        return suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=deck,
            channels={"resource_bridge"},
            include_combos=False,
        )

    survives = _run(_NoTribeDeck())
    dies = _run(_DragonDeck())

    assert any(s.oracle_id == "king" for s in survives.suggestions)
    assert not any(s.oracle_id == "king" for s in dies.suggestions)


# --- role_gap boosts a synergy_wincon hit that is actually on the deck's
# tribe, rather than treating a Dragon payoff and an unrelated one alike ----


def test_an_on_tribe_lord_is_on_tribe():
    dragon_lord = _ref(types=["Dragon"])
    assert _row_is_on_tribe(dragon_lord, ["Dragon"])
    assert not _row_is_on_tribe(dragon_lord, ["Goblin"])


def test_every_tribe_at_once_is_on_tribe():
    """The mirror of `test_every_tribe_at_once_is_never_off_tribe`: a
    changeling or a "choose a creature type" card plays as every tribe at
    once, which argues for the boost as strongly as a literal type match."""
    assert _row_is_on_tribe(_ref(types=["Shapeshifter"], changeling=True), ["Dragon"])
    automaton = _ref(types=["Construct"], text="As this enters, choose a creature type.")
    assert _row_is_on_tribe(automaton, ["Dragon"])


def test_type_agnostic_support_is_not_on_tribe():
    """Unlike the off-tribe filter, which keeps a type-agnostic card as
    neutral (kept, but not favoured), the boost reads it as not-on-tribe: no
    lift, though — a different code path — it is never dropped either."""
    assert not _row_is_on_tribe(_ref(), ["Dragon"])


def test_typal_hits_finds_the_on_tribe_rows(monkeypatch):
    rows = [{"oracle_id": "a"}, {"oracle_id": "b"}]
    monkeypatch.setattr(
        "deck_lab.graph.tribe_references",
        lambda ids: [{"oracle_id": "a", "types": ["Dragon"], "oracle_text": ""}],
    )
    assert _typal_hits(rows, ["Dragon"]) == {"a"}


def test_typal_hits_skips_the_round_trip_with_nothing_to_check(monkeypatch):
    """No rows, or a Morophon-style deck with no fixed tribe: either way
    there is nothing to ask the graph, so it is never asked."""
    monkeypatch.setattr(
        "deck_lab.graph.tribe_references",
        lambda ids: (_ for _ in ()).throw(AssertionError("queried with nothing to check")),
    )
    assert _typal_hits([{"oracle_id": "a"}], []) == set()
    assert _typal_hits([], ["Dragon"]) == set()


# --- role_gap boosts a synergy_wincon hit that connects to the deck's own
# theme identity, the non-tribal analog of the tribe boost above ------------


def test_theme_hits_finds_the_on_theme_rows(monkeypatch):
    rows = [{"oracle_id": "a"}, {"oracle_id": "b"}]
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among",
        lambda oracle_ids, theme_ids: [{"oracle_id": "a", "theme_id": "treasure", "fit": 0.8}],
    )
    assert _theme_hits(rows, ["treasure"]) == {"a"}


def test_theme_hits_skips_the_round_trip_with_nothing_to_check(monkeypatch):
    """No rows, or no deck theme identity: either way there is nothing to ask
    the graph, so it is never asked."""
    monkeypatch.setattr(
        "deck_lab.graph.fits_theme_among",
        lambda *a, **k: (_ for _ in ()).throw(AssertionError("queried with nothing to check")),
    )
    assert _theme_hits([], ["treasure"]) == set()
    assert _theme_hits([{"oracle_id": "a"}], []) == set()


# --- role_gap boosts a synergy_wincon hit that consumes a resource the deck
# already makes in surplus, the non-tribal, non-theme third axis -----------


def test_supply_hits_finds_the_fed_payoffs(monkeypatch):
    rows = [{"oracle_id": "a"}, {"oracle_id": "b"}]
    monkeypatch.setattr(
        "deck_lab.graph.cares_about_supply", lambda oracle_ids, made, allowed: {"a"}
    )
    assert _supply_hits(rows, ["treasure"], {"treasure"}) == {"a"}


def test_supply_hits_skips_the_round_trip_with_nothing_to_check(monkeypatch):
    """No rows, or no surplus: either way there is nothing to ask the graph,
    so it is never asked."""
    monkeypatch.setattr(
        "deck_lab.graph.cares_about_supply",
        lambda *a, **k: (_ for _ in ()).throw(AssertionError("queried with nothing to check")),
    )
    assert _supply_hits([], ["treasure"], {"treasure"}) == set()
    assert _supply_hits([{"oracle_id": "a"}], [], {"treasure"}) == set()


def test_supply_hits_skips_the_round_trip_with_nothing_allowed(monkeypatch):
    """Every surplus resource failed the floor (or every candidate was
    excluded): still nothing the match may land on, so the graph is never
    asked."""
    monkeypatch.setattr(
        "deck_lab.graph.cares_about_supply",
        lambda *a, **k: (_ for _ in ()).throw(AssertionError("queried with nothing to check")),
    )
    assert _supply_hits([{"oracle_id": "a"}], ["treasure"], set()) == set()


def test_cares_about_supply_matches_only_at_allowed_resources():
    """Structural guard: the BROADER walk must filter at the match level
    (`cr.name IN $allowed`), not just at the surplus level, or a vague
    ancestor launders a rejected resource back in — a specific child a few
    BROADER hops down re-admits exactly the conclusion the floor rejected."""
    from deck_lab import graph

    assert "cr.name IN $allowed" in graph.CARES_ABOUT_SUPPLY


def test_an_on_tribe_role_gap_hit_outscores_an_identical_off_tribe_one():
    """The fix for the actual complaint: two candidates with the same
    shortfall, weight and popularity must not rank the same when one is
    built on the deck's own tribe and the other is generic goodstuff."""
    row = {"shortfall": 4.0, "weight": 0.6, "edhrec_rank": 5000, "rarity": "rare"}

    off_tribe = _role_provenance(row, "synergy wincon")
    on_tribe = _role_provenance(row, "synergy wincon", on_profile=True)

    assert on_tribe.score == pytest.approx(off_tribe.score * ON_PROFILE_BOOST)
    # The boost moves the ranking, not what the user is told — the reason
    # shown for a role-gap hit does not (yet) say the tribe argued for it.
    assert on_tribe.detail == off_tribe.detail
    assert on_tribe.code == off_tribe.code


# --- role_gap retrieves each of the bucket's roles on its own terms --------


def test_the_role_channel_gives_every_role_its_own_allowance():
    """The defect that made the on-profile boost a no-op: one `LIMIT` across
    all six roles of a bucket ranked the *roles* against each other, because
    `f.weight` tops out at 1.0 for `tutor` and 0.6 for the derived `payoff`.
    The 25 slots went to the popular head of the heaviest role and the
    synergy_wincon bucket could not return a payoff or a wincon at all."""
    from deck_lab import graph

    # Sliced per role, the way CHANNEL_THEMES slices per theme...
    assert "[0..$limit]" in graph.CHANNEL_ROLES
    # ...and never again capped across the union of them.
    assert "\nLIMIT $limit" not in graph.CHANNEL_ROLES
    # Weights compared on a common scale, not on which role grants the louder
    # one. `coalesce` keeps a role missing from the map at its raw weight
    # rather than turning the division into a null and dropping the row.
    assert "coalesce($ceilings[want.role], 1.0)" in graph.CHANNEL_ROLES


def test_a_short_bucket_contributes_only_its_best_allowance(monkeypatch):
    """Retrieval reads deep — several times `PER_BUCKET_LIMIT`, since each
    role is capped separately — so the boost has something past the popular
    head to find. What the bucket hands to the ranking stays capped, and the
    cap is applied *after* scoring: the rows that survive are the highest
    scoring ones, not the first ones the query happened to return."""
    from deck_lab import diagnostics, graph
    from deck_lab.diagnostics import BucketReport
    from deck_lab.suggestions import PER_BUCKET_LIMIT, suggest

    retrieved = PER_BUCKET_LIMIT * 3
    # Deliberately worst-first: a cap that trusted retrieval order would keep
    # exactly the rows this asserts are dropped.
    rows = [
        {
            "oracle_id": f"role-{i}",
            "name": f"Role Card {i}",
            "shortfall": 4.0,
            "weight": (i + 1) / retrieved,
            "edhrec_rank": 5000,
            "rarity": "rare",
        }
        for i in range(retrieved)
    ]

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: False)
    monkeypatch.setattr(diagnostics, "role_weight_ceiling", dict)
    monkeypatch.setattr(
        graph,
        "channel_roles",
        lambda wanted, deck, identity, limit=None, pool_filter=None, ceilings=None: rows,
    )

    class _SynergyBucket(_EmptyDiagnostics):
        buckets = [
            BucketReport(
                bucket="synergy_wincon", coverage=2, low=5, high=8, deviation=4, status="low"
            )
        ]

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        limit=60,
        diagnostics=_SynergyBucket(),
        channels={"role_gap"},
        allow_network=False,
    )

    kept = [
        s.name for s in report.suggestions if any(p.channel == "role_gap" for p in s.provenance)
    ]
    assert len(kept) == PER_BUCKET_LIMIT
    assert set(kept) == {f"Role Card {i}" for i in range(retrieved - PER_BUCKET_LIMIT, retrieved)}


# --- role_gap corroborates a synergy_wincon hit against the commander's own
# page, but only when the deck plays like the commander's usual builds -----


def test_page_aligned_boundaries():
    """`(deck_n, hits)` at the two floors that gate corroboration: below the
    size floor a deck has not declared a strategy yet (19 nonbasics, even at
    a perfect 100% overlap); at the size floor, exactly on and just under the
    0.25 overlap floor; and the empty case a cold/disabled channel produces."""
    at_floor = round(PAGE_OVERLAP_MIN_DECK * PAGE_OVERLAP_FLOOR)

    assert _page_aligned(PAGE_OVERLAP_MIN_DECK - 1, PAGE_OVERLAP_MIN_DECK - 1) is False
    assert _page_aligned(PAGE_OVERLAP_MIN_DECK, at_floor) is True
    assert _page_aligned(PAGE_OVERLAP_MIN_DECK, at_floor - 1) is False
    assert _page_aligned(0, 0) is False


def test_an_off_theme_build_gets_no_playrate_boost():
    """The user's requirement, at the unit that carries it: with no
    corroboration passed through (an off-theme build, or a deck too small to
    have declared a strategy), a role-gap score is byte-identical to a row
    that never saw a commander page at all. Only a gated, nonzero
    corroboration moves it."""
    row = {"shortfall": 4.0, "weight": 0.6, "edhrec_rank": 5000, "rarity": "rare"}

    base = _role_provenance(row, "synergy wincon")
    ungated = _role_provenance(row, "synergy wincon", corroboration=0.0)
    corroborated = _role_provenance(row, "synergy wincon", corroboration=0.6)

    assert ungated.score == base.score
    assert corroborated.score == pytest.approx(base.score * (1.0 + EDHREC_CORROBORATION_SPAN * 0.6))


def test_corroboration_stacks_on_the_profile_boost():
    """The one thing allowed to stack on `on_profile`: a different evidence
    axis (empirical playrate vs. mechanical connection), so both apply."""
    row = {"shortfall": 4.0, "weight": 0.6, "edhrec_rank": 5000, "rarity": "rare"}

    boosted = _role_provenance(row, "synergy wincon", on_profile=True, corroboration=0.6)

    base = _role_provenance(row, "synergy wincon").score
    expected = base * ON_PROFILE_BOOST * (1.0 + EDHREC_CORROBORATION_SPAN * 0.6)
    assert boosted.score == pytest.approx(expected)


def test_page_alignment_gates_the_corroboration_boost_in_suggest(monkeypatch):
    """The guardrail exercised through the full pipeline: the same
    synergy_wincon candidate, with the same commander-page inclusion rate
    captured from Channel 1, scores differently only when `deck_page_overlap`
    says the deck's card pool actually overlaps the commander's page."""
    from deck_lab import diagnostics, graph
    from deck_lab.diagnostics import BucketReport
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    # The bucket-shortfall channel asks the corpus for each role's weight
    # ceiling; the stubbed rows carry a normalised weight already.
    monkeypatch.setattr(diagnostics, "role_weight_ceiling", dict)
    monkeypatch.setattr(
        graph,
        "channel_edhrec",
        lambda cid, deck, identity, pool_filter=None: [
            {"oracle_id": "wincon", "name": "Wincon Card", "synergy": 0.1, "inclusion_rate": 0.6}
        ],
    )
    monkeypatch.setattr(
        graph,
        "channel_roles",
        lambda wanted, deck, identity, limit=None, pool_filter=None, ceilings=None: [
            {
                "oracle_id": "wincon",
                "name": "Wincon Card",
                "shortfall": 4.0,
                "weight": 0.6,
                "edhrec_rank": 5000,
                "rarity": "rare",
            }
        ],
    )

    class _SynergyBucket(_EmptyDiagnostics):
        buckets = [
            BucketReport(
                bucket="synergy_wincon", coverage=2, low=5, high=8, deviation=3, status="low"
            )
        ]

    def _role_gap_score(overlap):
        monkeypatch.setattr(graph, "deck_page_overlap", lambda commanders, deck: overlap)
        report = suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_SynergyBucket(),
            channels={"edhrec_synergy", "role_gap"},
            include_combos=False,
        )
        candidate = next(s for s in report.suggestions if s.oracle_id == "wincon")
        return next(p for p in candidate.provenance if p.channel == "role_gap").score

    off_theme = _role_gap_score((40, 2))  # 2 < 40 * 0.25 — below the overlap floor
    aligned = _role_gap_score((40, 30))  # 30 >= 40 * 0.25 — aligned

    assert aligned == pytest.approx(off_theme * (1.0 + EDHREC_CORROBORATION_SPAN * 0.6))
    assert aligned > off_theme


def test_excluding_a_theme_denies_the_supply_boost_in_suggest(monkeypatch):
    """The integration path: a synergy_wincon candidate whose only on-profile
    claim is a supply match on `treasure` scores as if it had none, once the
    user excludes `artifacts` — the theme `treasure` belongs to. A second,
    un-excluded surplus (`extra_combat`) keeps `supply_targets` non-empty, so
    the round trip to `cares_about_supply` still happens — the real
    `_supply_match_targets` is what turns the specific match away, not an
    empty-input skip."""
    from deck_lab import diagnostics, graph
    from deck_lab.diagnostics import BucketReport
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(diagnostics, "role_weight_ceiling", dict)
    monkeypatch.setattr(graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: [])
    # The exclusion pass now also asks for card-normalised share (Task 1) —
    # this test is about the supply arm, not the exclusion strength, so an
    # empty result is enough to keep it off the real Neo4j.
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])

    wincon_row = {
        "oracle_id": "wincon",
        "name": "Wincon Card",
        "shortfall": 4.0,
        "weight": 0.6,
        "edhrec_rank": 5000,
        "rarity": "rare",
    }
    monkeypatch.setattr(
        graph,
        "channel_roles",
        lambda wanted, deck, identity, limit=None, pool_filter=None, ceilings=None: [wincon_row],
    )
    supply_idf = {
        "treasure": SUPPLY_IDF_FLOOR + 0.5,
        "extra_combat": SUPPLY_IDF_FLOOR + 0.5,
    }
    monkeypatch.setattr(diagnostics, "resource_relative_idf", lambda: supply_idf)
    # Honours `allowed` rather than being stubbed away — the assertion below
    # only means something if the real `_supply_match_targets` is what kept
    # `treasure` out of it.
    monkeypatch.setattr(
        graph,
        "cares_about_supply",
        lambda oracle_ids, made, allowed: set(oracle_ids) if "treasure" in allowed else set(),
    )

    class _SynergyBucketWithSupply(_EmptyDiagnostics):
        balance = [
            _balance_row("treasure", -SUPPLY_SURPLUS_FLOOR),
            _balance_row("extra_combat", -SUPPLY_SURPLUS_FLOOR),
        ]
        buckets = [
            BucketReport(
                bucket="synergy_wincon", coverage=2, low=5, high=8, deviation=3, status="low"
            )
        ]

    def _role_gap_score(excluded):
        report = suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_SynergyBucketWithSupply(),
            channels={"edhrec_synergy", "role_gap"},
            include_combos=False,
            excluded_themes=excluded,
        )
        candidate = next(s for s in report.suggestions if s.oracle_id == "wincon")
        return next(p for p in candidate.provenance if p.channel == "role_gap").score

    # Both sides, like the page-alignment test above: asserting only the
    # denied side would also pass with a supply arm that never fires at all —
    # the exact silent death this file exists to rule out.
    boosted = _role_gap_score(None)
    denied = _role_gap_score(["artifacts"])
    base = _role_provenance(wincon_row, "synergy wincon", on_profile=False).score
    assert boosted == pytest.approx(base * ON_PROFILE_BOOST)
    assert denied == pytest.approx(base)


def test_excluding_a_theme_keeps_its_resources_out_of_the_bridge_channel(monkeypatch):
    """Task 2: the same conclusions-not-facts rule as the supply arm above —
    a wanted deficit whose resource belongs to an excluded theme's own
    vocabulary (`treasure`, inside `artifacts`) never reaches
    `channel_bridge`, while an unrelated deficit in the same request
    (`extra_combat`) still does. Two-sided, like the supply-boost test: run
    without the exclusion first, so the un-narrowed list proves the filter
    actually did something rather than the channel silently seeing nothing
    either way."""
    from deck_lab import diagnostics, graph
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: [])
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])
    monkeypatch.setattr(diagnostics, "resource_relative_idf", lambda: {})

    seen: list[list[dict]] = []
    monkeypatch.setattr(
        graph,
        "channel_bridge",
        lambda wanted, deck, identity, pool_filter=None: (seen.append(wanted), [])[1],
    )

    class _DeckWantingTreasureAndExtraCombat(_EmptyDiagnostics):
        balance = [
            _balance_row("treasure", 4.0),
            _balance_row("extra_combat", 3.0),
        ]

    def _run(excluded):
        suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_DeckWantingTreasureAndExtraCombat(),
            channels={"resource_bridge"},
            include_combos=False,
            excluded_themes=excluded,
        )

    _run(None)
    _run(["artifacts"])

    assert seen[0] == [
        {"resource": "treasure", "gap": 4.0},
        {"resource": "extra_combat", "gap": 3.0},
    ]
    assert seen[1] == [{"resource": "extra_combat", "gap": 3.0}]


def test_tribal_payoff_never_reaches_the_bridge_channel(monkeypatch):
    """Task 1: `creatures_supply_typal` (graph.py) gives every creature in the
    corpus a PRODUCES edge to `tribal_payoff` — a deficit there has no
    specificity for retrieval to act on, unlike the per-tribe typal channel.
    Unconditional, unlike the excluded-theme filter above: no `excluded_themes`
    involved, and an unrelated deficit in the same request (`extra_combat`)
    still reaches the channel."""
    from deck_lab import diagnostics, graph
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: [])
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])
    monkeypatch.setattr(diagnostics, "resource_relative_idf", lambda: {})

    seen: list[list[dict]] = []
    monkeypatch.setattr(
        graph,
        "channel_bridge",
        lambda wanted, deck, identity, pool_filter=None: (seen.append(wanted), [])[1],
    )

    class _DeckWantingTribalPayoffAndExtraCombat(_EmptyDiagnostics):
        balance = [
            _balance_row("tribal_payoff", 5.0),
            _balance_row("extra_combat", 3.0),
        ]

    suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_DeckWantingTribalPayoffAndExtraCombat(),
        channels={"resource_bridge"},
        include_combos=False,
    )

    assert seen == [[{"resource": "extra_combat", "gap": 3.0}]]


def test_a_tribal_payoff_only_deficit_gets_no_bridge_rows_and_no_false_no_gaps_note(monkeypatch):
    """`bridge_wanted` drops `tribal_payoff` always, but `wanted` — the "no
    gaps" note's source — still carries it: a deck whose only deficit is
    `tribal_payoff` gets no bridge rows and no false "no gaps" note, since
    `wanted` is non-empty even though the channel argued nothing."""
    from deck_lab import diagnostics, graph
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "channel_edhrec", lambda cid, deck, identity, pool_filter=None: [])
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])
    monkeypatch.setattr(diagnostics, "resource_relative_idf", lambda: {})

    seen: list[list[dict]] = []
    monkeypatch.setattr(
        graph,
        "channel_bridge",
        lambda wanted, deck, identity, pool_filter=None: (seen.append(wanted), [])[1],
    )

    class _DeckWantingOnlyTribalPayoff(_EmptyDiagnostics):
        balance = [_balance_row("tribal_payoff", 5.0)]

    report = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_DeckWantingOnlyTribalPayoff(),
        channels={"resource_bridge"},
        include_combos=False,
    )

    assert seen == [[]]
    assert not any(n.code == "bridge-no-gaps" for n in report.notes)


# --- excluding `tribal` silences the tribe-driven suggestions (Task 6) -----


def test_excluding_tribal_silences_the_typal_channel_and_the_on_profile_boost_in_suggest(
    monkeypatch,
):
    """Two-sided, per the review rule from the supply round: run without the
    exclusion first, so a Goblin Lord in the `typal_bridge` channel and a
    Goblin-typed wincon's on-profile boost are proven to fire at all: only
    then does excluding `tribal` mean anything by making both go quiet —
    `deck_tribes` empties, so `typal_bridge` never queries and the role-gap
    boost has nothing on-tribe to find. `report.typal` itself is untouched
    either run — this gate gives up conclusions, not the deck's own facts."""
    from deck_lab import diagnostics, graph
    from deck_lab.diagnostics import BucketReport, TypalShare
    from deck_lab.suggestions import suggest

    monkeypatch.setattr(graph, "bracket_breakers", lambda ids: {})
    _stub_commander(monkeypatch)
    monkeypatch.setattr(diagnostics, "role_weight_ceiling", dict)
    # Task 1's card-normalised share, along the same "keep it off real Neo4j"
    # line as the supply-boost integration test above — this gate is about
    # the tribal switch, not exclusion strength.
    monkeypatch.setattr(graph, "theme_share_among", lambda ids, themes: [])

    typal_row = {
        "oracle_id": "lord",
        "name": "Goblin Lord",
        "creature_type": "Goblin",
        "share": 0.6,
        "relations": ["CARES_ABOUT_TYPE"],
    }
    monkeypatch.setattr(
        graph,
        "channel_typal",
        lambda wanted, deck, identity, pool_filter=None: [typal_row],
    )

    wincon_row = {
        "oracle_id": "wincon",
        "name": "Wincon Card",
        "shortfall": 4.0,
        "weight": 0.6,
        "edhrec_rank": 5000,
        "rarity": "rare",
    }
    monkeypatch.setattr(
        graph,
        "channel_roles",
        lambda wanted, deck, identity, limit=None, pool_filter=None, ceilings=None: [wincon_row],
    )
    monkeypatch.setattr(
        graph,
        "tribe_references",
        lambda oracle_ids: [{"oracle_id": "wincon", "types": ["Goblin"]}],
    )

    class _GoblinDeck(_EmptyDiagnostics):
        typal = [TypalShare(creature_type="Goblin", share=0.6, bodies=12, payoffs=3)]
        buckets = [
            BucketReport(
                bucket="synergy_wincon", coverage=2, low=5, high=8, deviation=3, status="low"
            )
        ]

    def _run(excluded):
        return suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_GoblinDeck(),
            channels={"typal_bridge", "role_gap"},
            include_combos=False,
            excluded_themes=excluded,
        )

    fired = _run(None)
    silenced = _run(["tribal"])
    # A pinned type-diversity theme is the same switch.
    monkeypatch.setattr(graph, "channel_themes", lambda *args, **kwargs: [])
    assert not [
        s
        for s in suggest(
            ["cmdr"],
            [],
            commander_oracle_id="cmdr",
            diagnostics=_GoblinDeck(),
            channels={"typal_bridge"},
            include_combos=False,
            pinned_themes=["type_diversity"],
        ).suggestions
        if any(p.channel == "typal_bridge" for p in s.provenance)
    ]

    fired_typal = [
        s for s in fired.suggestions if any(p.channel == "typal_bridge" for p in s.provenance)
    ]
    silenced_typal = [
        s for s in silenced.suggestions if any(p.channel == "typal_bridge" for p in s.provenance)
    ]
    assert fired_typal, "typal_bridge never fired — the fixture proves nothing either way"
    assert silenced_typal == []

    fired_score = next(
        p.score
        for p in next(s for s in fired.suggestions if s.oracle_id == "wincon").provenance
        if p.channel == "role_gap"
    )
    silenced_score = next(
        p.score
        for p in next(s for s in silenced.suggestions if s.oracle_id == "wincon").provenance
        if p.channel == "role_gap"
    )
    base = _role_provenance(wincon_row, "synergy wincon", on_profile=False).score

    assert fired_score == pytest.approx(base * ON_PROFILE_BOOST)
    assert silenced_score == pytest.approx(base)


# --- combo completions are gated by bracket, not only damped ---------------


def _combo_of(pieces: int, bracket: str = "E"):
    from deck_lab.spellbook import Combo

    names = tuple(f"Piece {i}" for i in range(pieces))
    return Combo(
        id=f"c-{pieces}-{bracket}",
        uses=tuple(f"o-{i}" for i in range(pieces)),
        card_names=names,
        produces=("Infinite damage",),
        popularity=10,
        missing=(names[-1],),
        bracket=bracket,
    )


def test_two_card_infinites_are_hidden_below_bracket_four():
    """`_power_scale` decides how loud the channel is; this decides what it
    may say. A bracket-3 deck got 27 of 45 suggestions from this channel,
    half of them two-card infinites damped to one flat score — damping is
    not a gate, and WotC's bracket 3 draws its line at exactly two-card
    infinite combos."""
    combos = [_combo_of(2), _combo_of(3), _combo_of(4)]

    kept, note = _gate_combos_for_bracket(combos, speed=0.5)

    assert [len(c.card_names) for c in kept] == [3, 4]
    assert note.code == "combos-hidden-below-bracket-four"
    assert note.params["amount"] == "1"


def test_ruthless_combos_are_hidden_below_bracket_four():
    """Spellbook's own taxonomy: "R" is the Thassa's Oracle end of it, and
    recommending one moves a bracket-3 deck up a bracket whether its owner
    meant to or not. Piece count does not save it — a three-card Ruthless
    line is still Ruthless."""
    combos = [_combo_of(3, bracket="R"), _combo_of(3, bracket="S")]

    kept, note = _gate_combos_for_bracket(combos, speed=0.5)

    assert [c.bracket for c in kept] == ["S"]
    assert note is not None and note.params["amount"] == "1"


def test_bracket_four_and_up_gate_nothing():
    """The boost in `_power_scale` is the statement at 4-5 — hiding there
    would contradict it."""
    combos = [_combo_of(2, bracket="R"), _combo_of(3)]

    for speed in (0.6, 0.75, 1.0):
        kept, note = _gate_combos_for_bracket(combos, speed)
        assert kept == combos and note is None


def test_the_gate_reads_the_combo_size_not_the_missing_count():
    """A two-card infinite the deck already half-owns is still a two-card
    infinite — every one-short combo has exactly one missing piece, so a
    gate on `missing` would hide everything or nothing."""
    two_card = _combo_of(2)
    assert len(two_card.missing) == 1

    _, note = _gate_combos_for_bracket([two_card], speed=0.5)
    assert note is not None and note.params["amount"] == "1"


# --- _combo_payoff_resource / _gate_combos_for_payoff ----------------------


def test_combo_payoff_resource_reads_a_trigger_out_of_free_text():
    assert _combo_payoff_resource(["Infinite magecraft triggers"]) == Resource.MAGECRAFT_TRIGGER
    assert _combo_payoff_resource(["Infinite landfall triggers"]) == Resource.LANDFALL_TRIGGER


def test_combo_payoff_resource_is_none_for_a_direct_resource():
    """ "Infinite mana"/"infinite tokens" are the payoff themselves — nothing
    downstream has to consume them for the combo to matter."""
    assert _combo_payoff_resource(["Infinite mana"]) is None
    assert _combo_payoff_resource(["Infinite colorless mana"]) is None


def test_combo_payoff_resource_is_case_insensitive():
    assert _combo_payoff_resource(["INFINITE MAGECRAFT TRIGGERS"]) == Resource.MAGECRAFT_TRIGGER


def test_combos_with_no_payoff_in_the_deck_are_hidden():
    """A deck with zero cards caring about magecraft gets nothing out of
    looping a magecraft trigger to infinity — the trigger has no creature to
    land on, so the combo is not a plan this deck can use."""
    combo = dataclasses.replace(_combo_of(2), produces=("Infinite magecraft triggers",))
    balance = [_balance_row("magecraft_trigger", gap=0)]  # wanted=0: no payoff in the deck

    kept, note = _gate_combos_for_payoff([combo], balance)

    assert kept == []
    assert note is not None
    assert note.code == "combos-hidden-no-payoff"
    assert note.params["amount"] == "1"


def test_combos_with_a_payoff_already_in_the_deck_pass_through():
    from deck_lab.diagnostics import ResourceBalance

    combo = dataclasses.replace(_combo_of(2), produces=("Infinite magecraft triggers",))
    balance = [ResourceBalance(resource="magecraft_trigger", produced=0, wanted=1, gap=1)]

    kept, note = _gate_combos_for_payoff([combo], balance)

    assert kept == [combo]
    assert note is None


def test_combos_producing_a_direct_resource_are_never_gated():
    """ "Infinite damage" needs no payoff card to matter — nothing in the
    trigger vocabulary names it, so it always passes through."""
    combo = _combo_of(2)  # produces=("Infinite damage",)
    kept, note = _gate_combos_for_payoff([combo], balance=[])

    assert kept == [combo]
    assert note is None


def test_the_casual_page_is_damped_once_the_cedh_page_answers(monkeypatch):
    """A deck that claimed cEDH is ranked mostly by cEDH evidence.

    The two EDHREC channels are layered rather than swapped, and layering
    them at face value put the ordering backwards — the casual page emitted
    a 1.72 median against the cEDH page's 0.89, so a card only casual decks
    play outranked a card only cEDH decks play. `EDHREC_CASUAL_SCALE_AT_CEDH`
    is the correction, and this pins it in both directions: damped when the
    cEDH page answered, full voice when it did not, so no deck ever loses
    evidence it would have had before the channel existed.
    """
    from deck_lab import graph
    from deck_lab.suggestions import EDHREC_CASUAL_SCALE_AT_CEDH, suggest

    monkeypatch.setattr("deck_lab.graph.bracket_breakers", lambda ids: {})
    _stub_partners(monkeypatch)
    monkeypatch.setattr(graph, "has_recommendations", lambda oid: True)
    monkeypatch.setattr(graph, "has_recommendations_cedh", lambda oid: True)
    monkeypatch.setattr(graph, "fits_theme_among", lambda ids, themes: [])
    monkeypatch.setattr(graph, "deck_page_overlap", lambda commanders, deck: (0, 0))
    # Comfortably past CEDH_MIN_DECKS — the floor has its own tests.
    monkeypatch.setattr("deck_lab.edhrec.load_bracket_counts", lambda name: {5: 5_000})

    # Synergies at each corpus's measured median (base 0.147, cEDH 0.346):
    # the weights are calibrated against those real distributions, so a test
    # feeding both channels the same synergy would ask about a case that
    # does not occur and fail on it.
    casual = [dict(_edhrec_row("casual-only", "Casual Only"), synergy=0.15)]
    cedh = [dict(_edhrec_row("cedh-only", "cEDH Only"), synergy=0.35)]

    def _channel_edhrec(
        commander_oracle_id, deck_oracle_ids, identity, pool_filter=None, cedh=False
    ):
        return list(cedh_rows if cedh else casual)

    def _score(report, name):
        suggestion = next(s for s in report.suggestions if s.name == name)
        return next(p.score for p in suggestion.provenance if p.channel.startswith("edhrec"))

    monkeypatch.setattr(graph, "channel_edhrec", _channel_edhrec)

    cedh_rows = cedh
    answered = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        speed=1.0,
    )

    # The cEDH page said nothing: the casual page must not be penalised for it.
    cedh_rows = []
    silent = suggest(
        ["cmdr"],
        [],
        commander_oracle_id="cmdr",
        diagnostics=_EmptyDiagnostics(),
        channels={"edhrec_synergy"},
        include_combos=False,
        speed=1.0,
    )

    full = _score(silent, "Casual Only")
    assert _score(answered, "Casual Only") == pytest.approx(full * EDHREC_CASUAL_SCALE_AT_CEDH)
    # And the ordering the whole round exists to fix: cEDH evidence leads.
    assert _score(answered, "cEDH Only") > _score(answered, "Casual Only")


# --- the seat grant ---------------------------------------------------------
# `commander_matters` argued from the command zone's size, for decks that
# field two or more commanders while running none of the family. The formula
# is `_detected_theme_provenance`'s with `seat_scale(seats) - 1.0` in the
# share term's seat, so these pin the substitution and its edges.


def _seat_row(fit=0.8, playability=0.5):
    return {
        "oracle_id": "bastion",
        "name": "Bastion Protector",
        "fit": fit,
        "playability": playability,
        "theme_id": "commander_matters",
        "theme_label": "Commander matters",
    }


def test_seat_provenance_scales_with_the_zone():
    from deck_lab.suggestions import _seat_theme_provenance

    two = _seat_theme_provenance(_seat_row(), 2)
    three = _seat_theme_provenance(_seat_row(), 3)
    four = _seat_theme_provenance(_seat_row(), 4)
    assert 0 < two.score < three.score < four.score


def test_seat_provenance_matches_the_detected_formula_with_seats_in_the_share_seat():
    from deck_lab.suggestions import WEIGHT_THEME_DETECTED, _seat_theme_provenance
    from deck_lab.themes import seat_scale

    row = _seat_row(fit=0.8, playability=0.5)
    entry = _seat_theme_provenance(row, 3)
    assert entry.score == pytest.approx(WEIGHT_THEME_DETECTED * 0.8 * (seat_scale(3) - 1.0) * 0.75)


def test_seat_provenance_rides_the_theme_channel_and_names_the_seats():
    """Same channel as detection (grouping, priority), its own code (wording).

    The detail must not say "reads as" — the deck's share of this theme is
    zero, and the radar would visibly contradict the sentence. The seats are
    the argument, so the sentence carries them, and `params` carries them for
    the localised UI.
    """
    from deck_lab.suggestions import _seat_theme_provenance

    entry = _seat_theme_provenance(_seat_row(), 3)
    assert entry.channel == "theme_fit"
    assert entry.code == "theme-seats"
    assert entry.key == "commander_matters"
    assert entry.params["seats"] == "3"
    assert "reads as" not in entry.detail.lower()
    assert "3" in entry.detail


def test_a_partner_pair_argues_below_the_detected_floor_multiplier():
    """Two seats stay a whisper: `seat_scale(2) - 1.0` (0.35) sits under the
    0.5 floor of the detected formula's `(0.5 + 0.5 * share)`, so a partner
    deck hears about the family more quietly than any detected theme argues.
    A zone of three overtakes it."""
    from deck_lab.themes import seat_scale

    assert seat_scale(2) - 1.0 < 0.5 < seat_scale(3) - 1.0


# --- the seat reserve --------------------------------------------------------
# The grant's scores cannot clear a themed deck's top-40 cutoff (measured at
# `_reserve_seat_slots`), so the floor is what makes three commanders visible.


def _seat_candidate(
    name: str, score: float, *, seat: bool = False, pinned: str | None = None
) -> _Candidate:
    candidate = _Candidate(oracle_id=name, name=name)
    candidate.provenance.append(_prov("edhrec_synergy", score))
    if seat:
        candidate.provenance.append(
            Provenance(
                channel="theme_fit",
                detail="seat",
                score=0.2,
                code="theme-seats",
                key="commander_matters",
            )
        )
    if pinned is not None:
        candidate.provenance.append(_prov("theme_fit", 0.0, key=pinned))
    return candidate


def test_seat_reserve_floor_is_the_seat_count():
    ranked = [_seat_candidate(f"generic{i}", 100 - i) for i in range(10)]
    ranked += [_seat_candidate(f"family{i}", 1 - i * 0.01, seat=True) for i in range(5)]

    out, promoted = _reserve_seat_slots(ranked, [], 3, limit=10)

    assert promoted == 3
    kept = [c.name for c in out[:10]]
    assert [n for n in kept if n.startswith("family")] == ["family0", "family1", "family2"]


def test_seat_reserve_is_capped_below_the_zone_cap():
    """Eight seats must not turn the floor into a focus."""
    ranked = [_seat_candidate(f"generic{i}", 100 - i) for i in range(10)]
    ranked += [_seat_candidate(f"family{i}", 1 - i * 0.01, seat=True) for i in range(8)]

    _, promoted = _reserve_seat_slots(ranked, [], 8, limit=10)

    assert promoted == SEAT_THEME_SLOTS


def test_seat_reserve_never_fires_for_a_single_commander():
    ranked = [_seat_candidate(f"generic{i}", 100 - i) for i in range(10)]
    ranked += [_seat_candidate("family", 0.5, seat=True)]

    assert _reserve_seat_slots(ranked, [], 1, limit=10) == (ranked, 0)


def test_seat_reserve_never_evicts_a_pinned_promotion():
    """The pin floor ran first and said something the user asked it to say."""
    ranked = [_seat_candidate(f"generic{i}", 100 - i) for i in range(8)]
    ranked += [_seat_candidate(f"pinned{i}", 50 - i, pinned="treasure") for i in range(2)]
    ranked += [_seat_candidate(f"family{i}", 1 - i * 0.01, seat=True) for i in range(4)]

    out, promoted = _reserve_seat_slots(ranked, [_Pin("treasure")], 2, limit=10)

    assert promoted == 2
    kept = {c.name for c in out[:10]}
    assert {"pinned0", "pinned1"} <= kept, "pinned cards survived the eviction"
    assert {"family0", "family1"} <= kept


def test_seat_reserve_counts_cards_already_over_the_line():
    """A family card that made the cut on its own fills a floor slot."""
    ranked = [_seat_candidate("tyrant", 100, seat=True)]
    ranked += [_seat_candidate(f"generic{i}", 90 - i) for i in range(9)]
    ranked += [_seat_candidate(f"family{i}", 1 - i * 0.01, seat=True) for i in range(4)]

    out, promoted = _reserve_seat_slots(ranked, [], 3, limit=10)

    assert promoted == 2, "one of three slots was already earned by rank"


# --- the voiceless-seat voice ------------------------------------------------
# A commander with no EDHREC page gets its own themes argued from mechanics —
# the constants block tells the Far Traveler story these pin down.


def test_voice_provenance_scales_with_the_commanders_own_fit():
    from deck_lab.suggestions import SEAT_VOICE, WEIGHT_THEME_DETECTED, _seat_voice_provenance

    row = _seat_row(fit=0.8, playability=0.5)
    full = _seat_voice_provenance(row, "Far Traveler", 1.0)
    half = _seat_voice_provenance(row, "Far Traveler", 0.5)
    assert full.score == pytest.approx(WEIGHT_THEME_DETECTED * 0.8 * SEAT_VOICE * 0.75)
    assert half.score == pytest.approx(full.score / 2)


def test_voice_provenance_names_the_commander_not_the_deck():
    """ "Reads as" would claim a share the radar visibly lacks."""
    from deck_lab.suggestions import _seat_voice_provenance

    entry = _seat_voice_provenance(_seat_row(), "Far Traveler", 1.0)
    assert entry.channel == "theme_fit"
    assert entry.code == "theme-seat-voice"
    assert entry.params["commander"] == "Far Traveler"
    assert "Far Traveler" in entry.detail
    assert "reads as" not in entry.detail.lower()


def _voice_candidate(
    name: str, score: float, *, voice: str | None = None, seat: bool = False
) -> _Candidate:
    candidate = _seat_candidate(name, score, seat=seat)
    if voice is not None:
        candidate.provenance.append(
            Provenance(
                channel="theme_fit",
                detail="voice",
                score=0.2,
                code="theme-seat-voice",
                key=voice,
            )
        )
    return candidate


def test_voice_reserve_floors_each_voiced_theme_not_the_headcount():
    """The Bear Umbra failure: a total floor read "satisfied" off riders on
    cards already in the answer, and the seat's 1.00-fit theme still landed
    nothing. One slot per theme is the promise kept."""
    from deck_lab.suggestions import _reserve_voice_slots

    ranked = [_voice_candidate(f"generic{i}", 100 - i) for i in range(9)]
    ranked += [_voice_candidate("umbra", 50, voice="enchantress")]  # in on other merits
    ranked += [_voice_candidate(f"blink{i}", 1 - i * 0.01, voice="blink") for i in range(3)]

    voiced = {"blink": ("Far Traveler", 1.0), "enchantress": ("Far Traveler", 0.733)}
    out, promoted = _reserve_voice_slots(ranked, [], voiced, limit=10)

    assert promoted == 1, "enchantress was already served; blink still gets its slot"
    kept = {c.name for c in out[:10]}
    assert "blink0" in kept
    assert "umbra" in kept

    assert _reserve_voice_slots(ranked, [], {}, limit=10) == (ranked, 0)


def test_voice_reserve_caps_the_themes_at_the_shared_ceiling():
    """Strongest seat fit first, so truncation keeps what defines the seat."""
    from deck_lab.suggestions import _reserve_voice_slots

    ranked = [_voice_candidate(f"generic{i}", 100 - i) for i in range(10)]
    themes = [f"t{i}" for i in range(6)]
    for theme in themes:
        ranked += [_voice_candidate(f"{theme}-card", 0.5, voice=theme)]

    voiced = {theme: ("Seat", 1.0 - i * 0.1) for i, theme in enumerate(themes)}
    _, promoted = _reserve_voice_slots(ranked, [], voiced, limit=10)

    assert promoted == SEAT_THEME_SLOTS


def test_voice_reserve_never_evicts_a_seat_grant_promotion():
    """Each earlier floor said something this one must not unsay."""
    from deck_lab.suggestions import _reserve_voice_slots

    ranked = [_voice_candidate(f"generic{i}", 100 - i) for i in range(9)]
    ranked += [_voice_candidate("granted", 50, seat=True)]
    ranked += [_voice_candidate(f"blink{i}", 1 - i * 0.01, voice="blink") for i in range(2)]

    out, promoted = _reserve_voice_slots(ranked, [], {"blink": ("Far Traveler", 1.0)}, limit=10)

    assert promoted == 1
    kept = {c.name for c in out[:10]}
    assert "granted" in kept, "the seat-grant card survived the eviction"
    assert "blink0" in kept


def test_proactive_protection_is_a_bracket_five_demand_scaled_by_what_the_scene_plays():
    """The class is white in practice: an identity without white can cast five
    or six of the 36 cards and plays 0.01 of them, so its supply is zero and
    its target is zero. Below bracket 5 nothing is asked at all."""
    from deck_lab.suggestions import (
        PROACTIVE_PROTECTION_RATIO,
        _proactive_protection_target,
    )

    assert _proactive_protection_target(1.0, 0) == 0.0
    assert _proactive_protection_target(1.0, 5) == 5 * PROACTIVE_PROTECTION_RATIO
    assert _proactive_protection_target(0.75, 5) == 0.0
    assert _proactive_protection_target(1.0, 5, deck_size_scale=0.5) == (
        5 * PROACTIVE_PROTECTION_RATIO * 0.5
    )
