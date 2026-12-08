"""Diagnostics assembly. Pure arithmetic — no database involved."""

from __future__ import annotations

import pytest

from deck_lab.composition import OVER_TARGET_COST, TargetOverride, template_for
from deck_lab.diagnostics import build_diagnostics
from deck_lab.themes import ThemeEvidence
from deck_lab.vocabulary import Bucket


def _card(name, cmc, *, land=False, qty=1):
    return {
        "oracle_id": name,
        "name": name,
        "cmc": cmc,
        "type_line": "Land" if land else "Creature",
        "is_land": land,
        "color_identity": [],
        "price_usd": None,
        "qty": qty,
    }


def _card_roles(*entries):
    """Build the per-card role rows `build_diagnostics` expects."""
    return [{"oracle_id": oid, "roles": roles, "qty": qty} for oid, roles, qty in entries]


def _report(cards, roles=None, balance=None, card_roles=None, **kwargs):
    default = [{"oracle_id": c["oracle_id"], "roles": {}, "qty": c["qty"]} for c in cards]
    return build_diagnostics(
        cards,
        roles or {},
        balance or {},
        card_roles if card_roles is not None else default,
        **kwargs,
    )


def test_counts_deck_size_and_lands_by_quantity():
    report = _report([_card("Forest", 0, land=True, qty=9), _card("Bear", 2)])

    assert report.deck_size == 10
    assert report.lands == 9


def test_average_mv_excludes_lands():
    """Lands would drag the average toward zero and misreport the curve."""
    report = _report([_card("Forest", 0, land=True, qty=10), _card("Bear", 4)])

    assert report.average_mv == 4.0


def test_average_mv_is_none_without_spells():
    assert _report([_card("Forest", 0, land=True, qty=5)]).average_mv is None


def test_curve_buckets_six_plus_together():
    cards = [_card("Big", 9), _card("Bigger", 12)]
    report = _report(cards)

    assert next(p for p in report.curve if p.mv == 6).count == 2


def test_curve_targets_scale_to_spell_count():
    cards = [_card(f"c{i}", 2) for i in range(20)]
    report = _report(cards)

    assert sum(p.target for p in report.curve) == pytest.approx(20, abs=0.1)


def test_a_curve_override_moves_the_reported_targets():
    cards = [_card(f"c{i}", 1) for i in range(10)]
    shaped = _report(cards, template=template_for(0.5, None, {1: 1.0}))

    assert next(p for p in shaped.curve if p.mv == 1).target == pytest.approx(10)
    assert next(p for p in shaped.curve if p.mv == 3).target == 0.0


def test_the_report_carries_the_preset_beside_the_edited_target():
    cards = [_card(f"c{i}", 2) for i in range(10)]
    edited = template_for(0.5, {Bucket.RAMP: TargetOverride(low=20, high=24)}, {2: 1.0})
    report = _report(cards, template=edited, defaults=template_for(0.5))

    ramp = next(b for b in report.buckets if b.bucket == "ramp")
    assert (ramp.low, ramp.high) == (20, 24)
    assert (ramp.default_low, ramp.default_high) == (
        pytest.approx(template_for(0.5).buckets[Bucket.RAMP].low, abs=0.1),
        pytest.approx(template_for(0.5).buckets[Bucket.RAMP].high, abs=0.1),
    )
    two = next(p for p in report.curve if p.mv == 2)
    assert two.target == pytest.approx(10)
    assert two.default_target < two.target


def test_without_a_preset_the_template_is_its_own_default():
    report = _report([_card("c", 2)])
    ramp = next(b for b in report.buckets if b.bucket == "ramp")

    assert (ramp.default_low, ramp.default_high) == (ramp.low, ramp.high)


def test_theme_shares_carry_the_cards_behind_them():
    evidence = ThemeEvidence(cards={"landfall": 12}, themed=14, total=99)
    report = _report(
        [_card("c", 1)],
        theme_profile={"landfall": 0.6, "tokens": 0.4},
        theme_evidence=evidence,
    )

    assert {t.theme: t.cards for t in report.themes} == {"landfall": 12, "tokens": 0}
    assert report.themed_cards == 14


def test_a_report_without_evidence_claims_no_cards():
    # The default for every caller that does not measure it — build_diagnostics
    # is reachable from the CLI and from tests — and it must read as "unknown",
    # never as "a hundred cards agree".
    report = _report([_card("c", 1)], theme_profile={"landfall": 1.0})

    assert report.themed_cards == 0
    assert report.themes[0].cards == 0


def test_bucket_status_flags_low_and_high():
    report = _report([_card("Forest", 0, land=True, qty=5)], speed=0.0)
    statuses = {b.bucket: b.status for b in report.buckets}

    assert statuses["mana_sources"] == "low"


def test_balance_sorts_biggest_gap_first():
    balance = {
        "artifact_matters": {"produced": 3, "wanted": 9},
        "lifegain": {"produced": 1, "wanted": 2},
        "treasure": {"produced": 5, "wanted": 0},
    }
    report = _report([_card("Bear", 2)], balance=balance)

    assert report.balance[0].resource == "artifact_matters"
    assert report.balance[0].gap == 6
    assert report.balance[-1].resource == "treasure"


def test_balance_drops_resources_with_no_signal():
    balance = {"noise": {"produced": 0, "wanted": 0}, "real": {"produced": 1, "wanted": 0}}
    report = _report([_card("Bear", 2)], balance=balance)

    assert [row.resource for row in report.balance] == ["real"]


def test_balance_rows_carry_the_cards_behind_the_counts():
    balance = {
        "treasure": {
            "produced": 2,
            "wanted": 1,
            "produced_cards": ["Dockside Extortionist", "Smothering Tithe"],
            "wanted_cards": ["Goblin Engineer"],
        },
    }
    row = _report([_card("Bear", 2)], balance=balance).balance[0]

    assert row.produced_cards == ["Dockside Extortionist", "Smothering Tithe"]
    assert row.wanted_cards == ["Goblin Engineer"]


def test_balance_rows_default_to_no_cards_when_the_caller_omits_them():
    """Every other test in this file builds `balance` by hand without the new
    keys — a stale caller must still get empty lists, not a KeyError."""
    balance = {"treasure": {"produced": 1, "wanted": 0}}
    row = _report([_card("Bear", 2)], balance=balance).balance[0]

    assert row.produced_cards == []
    assert row.wanted_cards == []


def test_unknown_role_names_are_ignored():
    """A stale edge must not take diagnostics down."""
    report = _report([_card("Bear", 2)], card_roles=_card_roles(("Bear", {"not_a_role": 1.0}, 1)))

    assert all(b.coverage == 0.0 for b in report.buckets)


def test_speed_changes_the_verdict_not_the_deck():
    """Same list, different template — the shape penalty should move."""
    cards = [_card("Forest", 0, land=True, qty=36)] + [_card(f"s{i}", 2) for i in range(63)]
    card_roles = _card_roles(("Forest", {"land": 1.0}, 36)) + _card_roles(
        *((f"s{i}", {}, 1) for i in range(63))
    )

    slow = _report(cards, card_roles=card_roles, template=template_for(0.0))
    fast = _report(cards, card_roles=card_roles, template=template_for(1.0))

    assert slow.penalty != fast.penalty


# --- Task D (cEDH Pro round): the cedh_stats consistency-math block --------


def test_cedh_stats_is_none_below_bracket_five():
    report = _report([_card("Bear", 2)], speed=0.5)

    assert report.cedh_stats is None


def test_cedh_stats_reads_resource_and_role_counts_at_bracket_five():
    balance = {
        "fast_mana": {"produced": 4, "wanted": 0},
        # Rituals count as fast mana in this block — Dark Ritual is fast
        # mana at a cEDH table; the producer sets are disjoint (measured),
        # so the stat is their sum.
        "ritual_mana": {"produced": 3, "wanted": 0},
        "free_spell": {"produced": 2, "wanted": 0},
    }
    report = _report([_card("Bear", 2)], roles={"tutor": 7.8}, balance=balance, speed=1.0)

    stats = report.cedh_stats
    assert stats is not None
    assert stats.fast_mana_count == 7.0
    assert stats.free_spell_count == 2.0
    assert stats.tutor_count == pytest.approx(7.8)  # fractional — Role.TUTOR's own weight


def test_cedh_stats_omits_resources_the_deck_never_produces():
    report = _report([_card("Bear", 2)], speed=1.0)

    stats = report.cedh_stats
    assert stats.fast_mana_count == 0.0
    assert stats.free_spell_count == 0.0
    assert stats.tutor_count == 0.0


def test_cedh_stats_mean_mana_value_matches_average_mv():
    report = _report([_card("Bear", 4)], speed=1.0)

    assert report.cedh_stats.mean_mana_value == report.average_mv == 4.0


def test_cedh_stats_land_count_matches_lands():
    report = _report([_card("Forest", 0, land=True, qty=33), _card("Bear", 2)], speed=1.0)

    assert report.cedh_stats.land_count == 33.0 == report.lands


def test_cedh_stats_tapped_lands_flow_through_the_parameter():
    """`build_diagnostics` never touches the graph itself (every existing
    call site, including this file's, must keep working with none live) —
    `diagnose()` is the one place that fetches tag membership and passes the
    result in, the same contract `interaction_grid` already has."""
    report = _report(
        [_card("Forest", 0, land=True, qty=36), _card("Bear", 2)],
        speed=1.0,
        tapped_lands=(4.0, 32.0),
    )

    assert report.cedh_stats.tapped_land_count == 4.0
    assert report.cedh_stats.untapped_land_count == 32.0


def test_cedh_stats_tapped_lands_default_to_none_measured():
    """A caller predating Task D (every test above this one, and the CLI's
    direct callers) reads as "no tapped lands measured", not as a missing
    value — the safe direction, since it only understates a mana-base
    problem D3 exists to surface, never invents one."""
    report = _report([_card("Forest", 0, land=True, qty=36), _card("Bear", 2)], speed=1.0)

    assert report.cedh_stats.tapped_land_count == 0.0
    assert report.cedh_stats.untapped_land_count == 36.0


# --- Task D3: tapped_land_counts, the graph-touching half -------------------


def test_tapped_land_counts_short_circuits_below_cedh():
    """Safe to call with no live graph — the same short-circuit
    `interaction.build_interaction_grid` uses (see `test_interaction.py`'s
    `test_build_interaction_grid_is_none_below_bracket_five`)."""
    from deck_lab.diagnostics import tapped_land_counts

    cards = [_card("Some Tapland", 0, land=True, qty=1)]
    assert tapped_land_counts(cards, 0.5) == (0.0, 0.0)


def test_tapped_land_counts_is_a_noop_on_an_empty_deck():
    from deck_lab.diagnostics import tapped_land_counts

    assert tapped_land_counts([], 1.0) == (0.0, 0.0)


def test_tapped_land_counts_prefers_conditional_over_tapland(monkeypatch):
    """The shockland trap the task file names: a land carrying *both* the
    broad `tapland` tag and the narrower `conditional-tapland` tag (the LOTR
    "Roads" cycle really does — see the survey comment above `TAPLAND_TAG`)
    must read as untapped-capable, not tapped. Closed here by set
    difference, not by asserting on the live graph's tag data."""
    from deck_lab import diagnostics as diag

    monkeypatch.setattr(
        diag,
        "_land_tag_membership",
        lambda oracle_ids: {
            diag.TAPLAND_TAG: {"karoo", "shock"},
            diag.CONDITIONAL_TAPLAND_TAG: {"shock"},
        },
    )
    cards = [
        {"oracle_id": "karoo", "is_land": True, "qty": 4},  # unconditional -> tapped
        {"oracle_id": "shock", "is_land": True, "qty": 6},  # both tags -> untapped-capable
        {"oracle_id": "basic", "is_land": True, "qty": 26},  # neither tag -> untapped
        {"oracle_id": "bear", "is_land": False, "qty": 1},  # not a land at all
    ]

    tapped, untapped = diag.tapped_land_counts(cards, 1.0)

    assert tapped == 4.0
    assert untapped == 32.0


# --- the type axis --------------------------------------------------------


def _typed_template(**targets):
    from deck_lab.composition import BucketTarget, apply_type_targets

    return apply_type_targets(
        template_for(0.5),
        {name: BucketTarget(*spec) for name, spec in targets.items()},
    )


def test_type_rows_flag_low_and_high():
    template = _typed_template(Creature=(23, 35, 0.35), Instant=(7, 11, 0.35))
    cards = [_card(f"c{i}", 2) for i in range(40)]  # _card's type_line is Creature

    report = _report(cards, template=template)
    rows = {row.type: row for row in report.types}

    assert rows["Creature"].status == "high"
    assert rows["Creature"].count == 40
    assert rows["Creature"].deviation == 5.0
    assert rows["Instant"].status == "low"


def test_type_penalty_joins_the_shape_penalty():
    bare = _report([_card(f"c{i}", 2) for i in range(40)])
    typed = _report(
        [_card(f"c{i}", 2) for i in range(40)],
        template=_typed_template(Creature=(23, 35, 0.5)),
    )

    # abs, because the report rounds each penalty it stores and the two
    # roundings need not agree in the last place.
    assert typed.penalty == pytest.approx(bare.penalty + 0.5 * OVER_TARGET_COST * 5.0, abs=0.01)
    assert bare.types == []


def test_type_source_is_stamped_on_the_report():
    report = _report([_card("Bear", 2)], type_source="edhrec:muldrotha-the-gravetide/spellslinger")

    assert report.type_source == "edhrec:muldrotha-the-gravetide/spellslinger"


def test_land_row_fines_a_short_deck():
    """Land used to inform without fining, on the argument that the
    mana_sources bucket owned land count. It owns sources — rocks and dorks
    included — so a deck short on lands alone had nothing minding it. The
    Land row is graded like every other type now."""
    template = _typed_template(Land=(30, 38, 0.35))
    cards = [_card("Forest", 0, land=True, qty=25)]

    report = _report(cards, template=template)
    bare = _report(cards)

    [row] = report.types
    assert row.status == "low"
    assert report.penalty == pytest.approx(bare.penalty + 0.35 * 5.0, abs=0.01)


def test_commander_supply_counts_for_more_than_one_card():
    """A resource the commander makes is reachable, and the gap says so.

    The commander is in the command zone every game where a singleton in the
    99 is roughly an eleven-in-ninety-nine chance by turn five, so a deck whose
    commander mills is not as short of self-mill as counting cards suggests.
    The reported counts stay physical; only the gap carries the reliability.
    """
    from deck_lab.diagnostics import COMMANDER_SUPPLY
    from deck_lab.vocabulary import Resource

    cards = [_card("commander", 4), _card("other", 2)]
    balance = {"self_mill": {"produced": 1, "wanted": 6}}

    plain = _report(cards, balance=balance)
    assert plain.balance[0].gap == 5
    assert plain.balance[0].from_commander is False

    anchored = _report(
        cards,
        balance=balance,
        commander_resources=({Resource.SELF_MILL}, set()),
    )
    row = anchored.balance[0]
    # The counts are untouched — they say how many cards, and that is still one.
    assert (row.produced, row.wanted) == (1, 6)
    assert row.gap == 5 - (COMMANDER_SUPPLY - 1)
    assert row.from_commander is True


def test_a_resource_the_commander_does_not_make_is_unaffected():
    from deck_lab.vocabulary import Resource

    cards = [_card("commander", 4)]
    balance = {"card_draw": {"produced": 1, "wanted": 6}}

    row = _report(
        cards,
        balance=balance,
        commander_resources=({Resource.SELF_MILL}, set()),
    ).balance[0]

    assert row.gap == 5
    assert row.from_commander is False


# --- multi-commander anchoring ---------------------------------------------
# `diagnose()` anchors both profiles on the *union* across every effective
# commander — a WU+RG partner pair anchors both halves of its strategy — while
# type targets stay keyed on the primary alone (each target set is one page's
# empirical distribution; a union of distributions would be invented data).
# These tests stub the graph reads `diagnose()` makes.


def _stub_diagnose_graph(monkeypatch, *, resources, names=None):
    from deck_lab import diagnostics as diag
    from deck_lab import graph, interaction, type_targets

    names = names or {}

    def fetch_deck(counts):
        return [
            {**_card(names.get(oid, oid), 2, qty=qty), "oracle_id": oid}
            for oid, qty in counts.items()
        ]

    monkeypatch.setattr(graph, "fetch_deck", fetch_deck)
    monkeypatch.setattr(graph, "deck_card_resources", lambda deck: resources)
    monkeypatch.setattr(graph, "deck_card_roles", lambda deck: [])
    monkeypatch.setattr(graph, "deck_card_types", lambda deck: [])
    monkeypatch.setattr(diag, "resource_idf", lambda: {})
    monkeypatch.setattr(diag, "typal_density", lambda: {})
    # `build_interaction_grid`'s graph touches — no-ops below bracket 5
    # (every test above this one), but the Task E follow-up tests below call
    # `diagnose()` at speed 1.0, which reaches it regardless of card count.
    monkeypatch.setattr(
        interaction, "_tag_members", lambda slugs, oracle_ids: {slug: set() for slug in slugs}
    )
    # The grid also asks how much of the proactive-protection class this
    # identity can play, to tell "you have none" from "there are none".
    monkeypatch.setattr(graph, "resource_scene_supply", lambda *a, **kw: 0)

    resolved: dict = {}

    def resolve(
        commander_name, profile, *, speed, allow_fetch=False, scale=1.0, typal_profile=None
    ):
        resolved["commander_name"] = commander_name
        resolved["typal_profile"] = typal_profile
        return {}, f"commander:{commander_name}" if commander_name else "default"

    monkeypatch.setattr(type_targets, "resolve_type_targets", resolve)
    return resolved


def test_role_totals_come_from_the_per_card_roles():
    from deck_lab.diagnostics import _role_weights

    roles = _card_roles(
        ("rock", {"ramp": 1.0, "fixing": 0.5}, 1),
        ("forest", {"ramp": 0.25}, 4),
        ("bear", {}, 2),
    )

    assert _role_weights(roles) == {"ramp": 2.0, "fixing": 0.5}


def test_the_balance_counts_supply_expanded_and_demand_exact():
    from deck_lab.diagnostics import _resource_balance

    cards = [_card("Smothering Tithe", 4), _card("Reckless Fireweaver", 2), _card("Bear", 2)]
    resources = {
        "Smothering Tithe": {
            "produces": {"treasure", "artifact_matters"},
            "produces_ordered": ["treasure", "artifact_matters"],
            "cares_about": set(),
            "wants": [],
        },
        "Reckless Fireweaver": {
            "produces": set(),
            "produces_ordered": [],
            "cares_about": {"artifact_matters", "permanent_matters"},
            "wants": ["artifact_matters", "etb_trigger"],
        },
    }

    balance = _resource_balance(cards, resources)

    assert balance == {
        "treasure": {
            "produced": 1,
            "wanted": 0,
            "produced_cards": ["Smothering Tithe"],
            "wanted_cards": [],
        },
        "artifact_matters": {
            "produced": 1,
            "wanted": 1,
            "produced_cards": ["Smothering Tithe"],
            "wanted_cards": ["Reckless Fireweaver"],
        },
        "etb_trigger": {
            "produced": 0,
            "wanted": 1,
            "produced_cards": [],
            "wanted_cards": ["Reckless Fireweaver"],
        },
    }
    # As the graph returned them, supplied ones first.
    assert list(balance) == ["treasure", "artifact_matters", "etb_trigger"]


def test_a_deck_without_one_card_keeps_the_other_rows():
    from deck_lab.diagnostics import DeckRows

    rows = DeckRows(
        [_card("a", 1), _card("b", 2)],
        _card_roles(("a", {"ramp": 1.0}, 1), ("b", {}, 1)),
        {"a": {"produces": {"ramp"}}, "b": {"produces": set()}},
    )

    assert rows.without("a") == DeckRows(
        [_card("b", 2)], _card_roles(("b", {}, 1)), {"b": {"produces": set()}}
    )
    assert DeckRows(rows.cards, rows.card_roles).without("a").resources_by_card is None


def test_rows_the_caller_fetched_are_not_read_again(monkeypatch):
    from deck_lab import graph
    from deck_lab.diagnostics import DeckEntry, DeckRows, diagnose

    _stub_diagnose_graph(monkeypatch, resources={}, names={"cmd": "The Ur-Dragon"})
    asked: list[dict] = []
    stubbed = graph.fetch_deck
    monkeypatch.setattr(graph, "fetch_deck", lambda deck: asked.append(deck) or stubbed(deck))
    dragon = {**_card("dragon", 5), "type_line": "Creature — Dragon"}
    fetched = DeckRows(cards=[dragon], card_roles=[], resources_by_card={})

    report = diagnose(
        [DeckEntry(oracle_id="dragon", qty=1)], commander_oracle_id="cmd", fetched=fetched
    )

    # Only the commander, which sits outside the list.
    assert asked == [{"cmd": 1}]
    # The eminence discount went into the report, not into the caller's row.
    assert report.average_mv == 4
    assert dragon["cmc"] == 5


def test_a_theme_only_the_second_commander_fits_gets_the_anchor(monkeypatch):
    """Union anchoring: the landfall payoff the primary cannot claim is the
    partner's whole strategy, and the deck's landfall share must rise for it.
    The zero-floor survives — the anchor only scales themes with deck cards."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {
        "payoff": {"produces": set(), "cares_about": {"landfall_trigger"}},
        "sac": {"produces": set(), "cares_about": {"death_trigger"}},
        "cmdr": {"produces": set(), "cares_about": set()},
        "partner": {"produces": set(), "cares_about": {"landfall_trigger"}},
    }
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="payoff", qty=1), DeckEntry(oracle_id="sac", qty=1)]

    def landfall_share(report):
        return next((t.share for t in report.themes if t.theme == "landfall"), 0.0)

    alone = diagnose(entries, commander_oracle_id="cmdr")
    unioned = diagnose(entries, commander_oracle_id="cmdr", commander_oracle_ids=["partner"])

    assert landfall_share(alone) > 0.0
    assert landfall_share(unioned) > landfall_share(alone)


def test_commander_anchored_when_only_the_extra_resolves(monkeypatch):
    """A primary the graph cannot anchor must not un-anchor the report when a
    co-commander resolves — any seat's anchor counts."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {
        "card": {"produces": set(), "cares_about": {"death_trigger"}},
        "partner": {"produces": {"treasure"}, "cares_about": set()},
    }
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    bare = diagnose(entries, commander_oracle_id="cmdr")
    anchored = diagnose(entries, commander_oracle_id="cmdr", commander_oracle_ids=["partner"])

    assert bare.commander_anchored is False
    assert anchored.commander_anchored is True


def test_type_targets_stay_keyed_on_the_primary_commander(monkeypatch):
    """Deliberate: `resolve_type_targets` sees the primary's name only, and
    `type_source` keeps naming that page even with a second commander."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {
        "cmdr": {"produces": set(), "cares_about": set()},
        "partner": {"produces": set(), "cares_about": set()},
    }
    resolved = _stub_diagnose_graph(
        monkeypatch,
        resources=resources,
        names={"cmdr": "Primary Name", "partner": "Partner Name"},
    )
    entries = [DeckEntry(oracle_id="card", qty=1)]

    report = diagnose(entries, commander_oracle_id="cmdr", commander_oracle_ids=["partner"])

    assert resolved["commander_name"] == "Primary Name"
    assert report.type_source == "commander:Primary Name"


def test_diagnose_forwards_the_typal_profile_to_type_targets(monkeypatch):
    """The type-target resolver's tribe candidate needs the same typal
    profile the report shows — computed once, threaded through, not
    recomputed with different inputs."""
    from deck_lab import diagnostics as diag
    from deck_lab import graph
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"goblin": {"produces": set(), "cares_about": set()}}
    resolved = _stub_diagnose_graph(monkeypatch, resources=resources)
    monkeypatch.setattr(
        graph,
        "deck_card_types",
        lambda deck: [
            {"oracle_id": "goblin", "is_type": ["Goblin"], "cares_type": [], "makes_type": []}
        ],
    )
    monkeypatch.setattr(diag, "typal_density", lambda: {"Goblin": 1.0})
    entries = [DeckEntry(oracle_id="goblin", qty=1)]

    report = diagnose(entries, commander_oracle_id="cmdr")

    assert resolved["typal_profile"] == {"Goblin": 1.0}
    assert [row.creature_type for row in report.typal] == ["Goblin"]


# --- Task E follow-up (cEDH Pro round): wiring the sub-archetype classifier
# into `diagnose()` -----------------------------------------------------------
# `cedh_archetypes.classify`/`deck_features` landed already; these prove the
# runtime actually calls them, off the exact `cards`/`card_roles`/
# `resources_by_card` trio `diagnose()` already fetches.


def test_cedh_class_is_none_below_bracket_five(monkeypatch):
    """The classifier must not even run below `is_cedh(speed)` — the same
    additive, non-consumer-moving contract `interaction_grid`/`cedh_stats`
    already keep."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"card": {"produces": set(), "cares_about": set()}}
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    report = diagnose(entries, speed=0.75)

    assert report.cedh_class is None


def test_cedh_class_reads_the_live_classification_at_bracket_five(monkeypatch):
    """A deck with no stax/tax/denial producers classifies as turbo (the
    same low-interaction-goldfish case `cedh_archetypes`'s own docstring
    names) — proof the live wiring, not just the pure classifier already
    tested in `test_cedh_archetypes.py`, produces the class."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"card": {"produces": set(), "cares_about": set()}}
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    report = diagnose(entries, speed=1.0)

    assert report.cedh_class == "turbo"


def test_cedh_class_turbo_tightens_the_ramp_corridor_the_report_shows(monkeypatch):
    """The user-visible point of the whole feature: a turbo classification
    must move the report's RAMP corridor from the pooled `CEDH` range
    (13.3-25.3) to the measured turbo one (16.0-26.1), not just set a label
    nothing else reads."""
    from deck_lab.composition import CEDH, CEDH_TURBO
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"card": {"produces": set(), "cares_about": set()}}
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    report = diagnose(entries, speed=1.0)
    ramp = next(b for b in report.buckets if b.bucket == "ramp")

    assert report.cedh_class == "turbo"
    assert (ramp.low, ramp.high) == (
        round(CEDH_TURBO.buckets[Bucket.RAMP].low, 1),
        round(CEDH_TURBO.buckets[Bucket.RAMP].high, 1),
    )
    assert (ramp.low, ramp.high) != (
        round(CEDH.buckets[Bucket.RAMP].low, 1),
        round(CEDH.buckets[Bucket.RAMP].high, 1),
    )


def test_cedh_class_unclassified_deck_keeps_pooled_cedh_corridors(monkeypatch):
    """A deck landing in the classifier's honest gap (real stack interaction
    alongside a mid-range stax/tax count, neither threshold cleared) must
    score against the SAME pooled `CEDH` corridor a pre-Task-E report
    showed — the miss is reported, not forced either way."""
    from deck_lab import graph
    from deck_lab.composition import CEDH
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {
        "tax": {"produces": {"tax_effect"}, "cares_about": set()},
        "counter": {"produces": set(), "cares_about": set()},
    }
    _stub_diagnose_graph(monkeypatch, resources=resources)
    monkeypatch.setattr(
        graph,
        "deck_card_roles",
        lambda deck: [
            {"oracle_id": "tax", "roles": {}, "qty": deck.get("tax", 0)},
            {"oracle_id": "counter", "roles": {"counterspell": 1.0}, "qty": deck.get("counter", 0)},
        ],
    )
    entries = [DeckEntry(oracle_id="tax", qty=7), DeckEntry(oracle_id="counter", qty=6)]

    report = diagnose(entries, speed=1.0)
    ramp = next(b for b in report.buckets if b.bucket == "ramp")

    assert report.cedh_class == "unclassified"
    assert report.template == "cedh"
    assert (ramp.low, ramp.high) == (
        round(CEDH.buckets[Bucket.RAMP].low, 1),
        round(CEDH.buckets[Bucket.RAMP].high, 1),
    )


# --- Rule 0 deck sizes ------------------------------------------------------
# The request's target size scales every quota by deck_size/99; the response's
# own `deck_size` keeps meaning the observed count.


def _stub_default_targets(monkeypatch, resources):
    """The diagnose stubs, but with the *real* default-tier type targets, so
    the scale threads through `targets_from_counts` end to end."""
    from deck_lab import type_targets

    _stub_diagnose_graph(monkeypatch, resources=resources)

    def resolve(
        commander_name, profile, *, speed, allow_fetch=False, scale=1.0, typal_profile=None
    ):
        from deck_lab.type_targets import DEFAULT_TYPE_COUNTS, targets_from_counts

        return targets_from_counts(DEFAULT_TYPE_COUNTS, speed=speed, scale=scale), "default"

    monkeypatch.setattr(type_targets, "resolve_type_targets", resolve)


def test_deck_size_99_and_omitted_are_identical(monkeypatch):
    """The golden path: at 99 — stated or defaulted — no target anywhere
    moves, and the whole report serialises identically."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"card": {"produces": set(), "cares_about": {"death_trigger"}}}
    _stub_default_targets(monkeypatch, resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    baseline = diagnose(entries, commander_oracle_id="cmdr")
    explicit = diagnose(entries, commander_oracle_id="cmdr", deck_size=99)
    scaled = diagnose(entries, commander_oracle_id="cmdr", deck_size=60)

    assert explicit.model_dump_json() == baseline.model_dump_json()
    assert scaled.model_dump_json() != baseline.model_dump_json()


def test_deck_size_scales_the_reported_targets(monkeypatch):
    """Bucket bounds and type-target means resize by 60/99 — and the observed
    `deck_size` the report states is untouched by the request's target."""
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {"card": {"produces": set(), "cares_about": set()}}
    _stub_default_targets(monkeypatch, resources)
    entries = [DeckEntry(oracle_id="card", qty=1)]

    full = diagnose(entries, commander_oracle_id="cmdr")
    scaled = diagnose(entries, commander_oracle_id="cmdr", deck_size=60)

    def bucket(report, name):
        return next(b for b in report.buckets if b.bucket == name)

    # abs covers the one-decimal rounding the report applies to each bound.
    ramp_full, ramp_scaled = bucket(full, "ramp"), bucket(scaled, "ramp")
    assert ramp_scaled.low == pytest.approx(ramp_full.low * 60 / 99, abs=0.06)
    assert ramp_scaled.high == pytest.approx(ramp_full.high * 60 / 99, abs=0.06)

    # Mana sources are derived from the Land corridor, whose flat half-width
    # deliberately does not scale, so the corridor is rebuilt from the scaled
    # parts rather than scaled as a whole.
    from deck_lab.type_targets import LAND_HALF_WIDTH, NONLAND_SOURCE_SHARE

    land_mean = 35.0 * 60 / 99
    allowance = NONLAND_SOURCE_SHARE * (ramp_scaled.low + ramp_scaled.high) / 2
    sources_scaled = bucket(scaled, "mana_sources")
    assert sources_scaled.low == pytest.approx(land_mean - LAND_HALF_WIDTH + allowance, abs=0.1)
    assert sources_scaled.high == pytest.approx(land_mean + LAND_HALF_WIDTH + allowance, abs=0.1)

    def creature_mean(report):
        row = next(t for t in report.types if t.type == "Creature")
        return (row.low + row.high) / 2

    assert creature_mean(scaled) == pytest.approx(creature_mean(full) * 60 / 99, abs=0.11)

    assert scaled.deck_size == full.deck_size == 1


def test_a_stray_typal_edge_on_the_commander_does_not_flood_typal(monkeypatch):
    """Every creature supplies `tribal_payoff`, so a commander's Typal edge
    unlocks the theme for the whole deck. Yawgmoth's "protection from Humans"
    read 42 cards as Typal; only a commander naming a type keeps the unlock."""
    from deck_lab import graph
    from deck_lab.diagnostics import DeckEntry, diagnose

    resources = {
        "cmdr": {"produces": set(), "cares_about": {"tribal_payoff"}},
        **{f"body{i}": {"produces": {"tribal_payoff"}, "cares_about": set()} for i in range(6)},
    }
    _stub_diagnose_graph(monkeypatch, resources=resources)
    entries = [DeckEntry(oracle_id="cmdr", qty=1)] + [
        DeckEntry(oracle_id=f"body{i}", qty=1) for i in range(6)
    ]

    def typal_cards(cares_type):
        monkeypatch.setattr(
            graph,
            "deck_card_types",
            lambda deck: [
                {"oracle_id": "cmdr", "is_type": [], "cares_type": cares_type, "makes_type": []}
            ],
        )
        report = diagnose(entries, commander_oracle_id="cmdr")
        return next((t.cards for t in report.themes if t.theme == "tribal"), 0)

    assert typal_cards(["Goblin"]) >= 6
    assert typal_cards([]) <= 1


def test_theme_bands_are_shares_of_the_finished_deck():
    from deck_lab.type_targets import DEFAULT_TYPE_COUNTS, conditioned_template, targets_from_counts

    template = conditioned_template(0.5, None, targets_from_counts(DEFAULT_TYPE_COUNTS, speed=0.5))
    land = template.types["Land"]

    empty = _report([_card("Bear", 2)], template=template)
    full = _report([_card(f"c{i}", 2) for i in range(90)], template=template)

    assert empty.theme_spells == round(99 - (land.low + land.high) / 2)
    assert full.theme_spells == 90
