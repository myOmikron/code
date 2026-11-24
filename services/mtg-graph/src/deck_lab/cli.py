"""Command line entry points: `uv run deck-lab <command>`."""

from __future__ import annotations

import logging
import re
from pathlib import Path

import structlog
import typer

from .dating import POOL_MIN_DECKS

app = typer.Typer(help="Deck Lab — graph-backed Commander deck advisor.", no_args_is_help=True)


def _parse_decklist(path: str) -> tuple[list[str], dict[str, int], str | None]:
    """Parse a plain-text decklist into names (in encounter order), per-name
    quantities, and the nominated commander.

    Reads the `Commander` section header the way the frontend parser does, so
    the CLI and the web path agree on which card is the commander rather than
    falling back to inference on a list that says so explicitly.
    """
    names: list[str] = []
    counts: dict[str, int] = {}
    commander_name: str | None = None
    section: str | None = None

    for line in Path(path).read_text().splitlines():
        stripped = line.strip()
        if re.fullmatch(r"(sideboard|commander|companion|maybeboard|deck)", stripped, re.I):
            section = stripped.lower()
            continue
        if match := re.match(r"^\s*(\d+)x?\s+(.+?)\s*$", line):
            name = match.group(2).strip()
            names.append(name)
            counts[name] = counts.get(name, 0) + int(match.group(1))
            if section == "commander" and commander_name is None:
                commander_name = name

    return names, counts, commander_name


def _configure_logging(verbose: bool) -> None:
    structlog.configure(
        wrapper_class=structlog.make_filtering_bound_logger(
            logging.DEBUG if verbose else logging.INFO
        ),
        processors=[
            structlog.processors.add_log_level,
            structlog.dev.ConsoleRenderer(),
        ],
    )


@app.callback()
def main(verbose: bool = typer.Option(False, "--verbose", "-v", help="Per-batch logging.")) -> None:
    _configure_logging(verbose)


@app.command()
def ingest(
    force_download: bool = typer.Option(
        False, "--force-download", help="Re-download the bulk file even if the cache is current."
    ),
    batch_size: int = typer.Option(1_000, help="Cards per write transaction."),
) -> None:
    """Download the Scryfall oracle_cards bulk and load it into Neo4j."""
    from .ingest import ingest as run_ingest

    summary = run_ingest(force_download=force_download, batch_size=batch_size)
    for key, value in summary.items():
        typer.echo(f"{key:>12}: {value:,}")


@app.command("ingest-tags")
def ingest_tags(
    force_download: bool = typer.Option(False, "--force-download", help="Ignore the cache."),
) -> None:
    """Ingest the Scryfall Tagger ontology as Tag nodes and edges."""
    from .tagger import ingest_tags as run

    for key, value in run(force_download=force_download).items():
        typer.echo(f"{key:>16}: {value:,}")


@app.command("tag")
def tag(
    slug: str = typer.Argument(..., help="Tag slug, e.g. sacrifice-outlet"),
    limit: int = typer.Option(15, help="Example cards to show."),
) -> None:
    """Count and sample the cards under a tag, following the taxonomy."""
    from .graph import cards_for_tag, count_for_tag

    typer.echo(f"{slug}: {count_for_tag(slug):,} cards (including descendants)")
    for name in cards_for_tag(slug, limit=limit):
        typer.echo(f"  {name}")


@app.command("warm-edhrec")
def warm_edhrec(
    top: int = typer.Option(1000, help="Commanders to warm, by EDHREC rank."),
    delay: float = typer.Option(
        1.0, help="Seconds between network fetches — json.edhrec.com is unofficial."
    ),
    every_hours: float | None = typer.Option(
        None, "--every-hours", help="Repeat forever, this many hours apart."
    ),
    min_decks: int = typer.Option(
        POOL_MIN_DECKS,
        "--min-decks",
        help="Also warm every commander EDHREC lists with this many decks; 0 skips the list.",
    ),
) -> None:
    """Pre-fetch EDHREC for the most-played commanders."""
    import time

    from .edhrec import warm_top_commanders

    while True:
        counts = warm_top_commanders(top, delay_seconds=delay, min_decks=min_decks)
        for key, value in counts.items():
            typer.echo(f"{key:>12}: {value:,}")
        if every_hours is None:
            return
        time.sleep(every_hours * 3600)


@app.command("ingest-combos")
def ingest_combos(
    force_download: bool = typer.Option(
        False, "--force-download", help="Re-download the bulk export even if the ETag matches."
    ),
) -> None:
    """Ingest Commander Spellbook combos as Combo nodes and USES edges."""
    from .spellbook import ingest_combos as run

    for key, value in run(force_download=force_download).items():
        typer.echo(f"{key:>16}: {value:,}")


@app.command("build-semantics")
def build_semantics() -> None:
    """Derive PRODUCES / CARES_ABOUT / FILLS_ROLE edges from the tag mapping."""
    from .graph import semantic_stats
    from .pipeline import run_build

    run_build()
    for key, value in semantic_stats().items():
        typer.echo(f"{key:>20}: {value:,}")


@app.command()
def bootstrap(
    force: bool = typer.Option(
        False, "--force", help="Run every step, including the ones already in the graph."
    ),
) -> None:
    """Load whatever the graph is missing: cards, tags, semantics, combos.

    Idempotent by design — each step is skipped when the graph already holds
    its output, which is what makes it safe to run on every container start.
    See `deck_lab/bootstrap.py` for why an un-ingested graph needs this.
    """
    from .bootstrap import bootstrap as run

    failed = False
    for outcome in run(force=force):
        if outcome.error:
            typer.echo(f"{outcome.step:>12}: failed — {outcome.error}")
            failed = True
        else:
            verb = "ran" if outcome.ran else "skipped"
            typer.echo(f"{outcome.step:>12}: {verb} ({outcome.reason})")

    if failed:
        raise typer.Exit(1)


@app.command()
def bridge(
    resource: str = typer.Argument(..., help="Resource name, e.g. death_trigger"),
    limit: int = typer.Option(8, help="Pairs to show."),
) -> None:
    """Show the 2-hop bridge: cards that produce a resource, and cards that want it."""
    from .graph import bridge_sample
    from .vocabulary import Resource, is_bridge_resource

    pairs = bridge_sample(resource, limit=limit)
    if not pairs:
        try:
            supply_only = not is_bridge_resource(Resource(resource))
        except ValueError:
            supply_only = False

        if supply_only:
            typer.echo(
                f"{resource} is supply-only — cards provide it to the deck, nothing "
                "synergises with it. No bridge expected."
            )
            return

        typer.echo(f"No bridge pairs for {resource!r}. Two-sided resource with one side missing.")
        raise typer.Exit(1)

    for pair in pairs:
        typer.echo(f"  {pair['produces']}  ->  {pair['cares_about']}")


@app.command()
def diagnose(
    path: str = typer.Argument(..., help="Decklist file, one '<qty> <name>' per line."),
    speed: float = typer.Option(0.5, min=0.0, max=1.0, help="0 = battlecruiser, 1 = tuned."),
    balance_rows: int = typer.Option(12, help="Resource-balance rows to show."),
) -> None:
    """Run diagnostics on a decklist file, resolving names against the graph."""
    import re
    from pathlib import Path

    from .diagnostics import DeckEntry
    from .diagnostics import diagnose as run
    from .graph import resolve_names

    parsed: dict[str, int] = {}
    for line in Path(path).read_text().splitlines():
        if match := re.match(r"^\s*(\d+)x?\s+(.+?)\s*(?:\(|//|$)", line):
            parsed[match.group(2).strip()] = parsed.get(match.group(2).strip(), 0) + int(
                match.group(1)
            )

    if not parsed:
        typer.echo("No cards parsed.")
        raise typer.Exit(1)

    ids = resolve_names(list(parsed))
    missing = [name for name in parsed if name not in ids]
    # Recorded, not papered over: `DeckEntry.qty` is capped at 99 for the HTTP
    # surface, so a decklist line like `100 Plains` raises a ValidationError
    # traceback here rather than being clamped. Silently clamping a number the
    # user typed would be worse; a nicer message is the fix if it ever bites.
    entries = [DeckEntry(oracle_id=ids[name], qty=parsed[name]) for name in parsed if name in ids]

    report = run(entries, speed=speed)

    typer.echo(f"\n{report.deck_size} cards · {report.lands} lands · avg MV {report.average_mv}")
    typer.echo(f"template {report.template} · shape penalty {report.penalty}")
    if missing:
        typer.echo(f"unresolved: {', '.join(missing[:8])}")

    typer.echo("\nCOMPOSITION")
    for bucket in report.buckets:
        flag = {"ok": " ", "low": "-", "high": "+"}[bucket.status]
        typer.echo(
            f" {flag} {bucket.bucket:<16}{bucket.coverage:>6}   target {bucket.low}-{bucket.high}"
        )

    typer.echo("\nCURVE")
    for point in report.curve:
        label = f"{point.mv}+" if point.mv == 6 else str(point.mv)
        bar = "#" * int(point.count)
        typer.echo(f"  {label:>2} {point.count:>4.0f} (target {point.target:>4.1f})  {bar}")

    if report.themes:
        typer.echo(f"\nTHEMES  (consistency {report.consistency:.2f})")
        for share in report.themes[:6]:
            bar = "#" * int(share.share * 40)
            typer.echo(f"  {share.label:<22}{share.share * 100:>5.1f}%  {bar}")

    typer.echo("\nRESOURCE BALANCE  (wants vs makes)")
    for row in report.balance[:balance_rows]:
        marker = "<<" if row.gap > 0 else "  "
        typer.echo(f"  {marker} {row.resource:<28} wants {row.wanted:>3}   makes {row.produced:>3}")


@app.command("edhrec")
def edhrec(
    commander: str = typer.Argument(..., help="Commander name."),
    force: bool = typer.Option(False, "--force", help="Ignore the disk cache."),
    limit: int = typer.Option(12, help="Recommendations to show."),
) -> None:
    """Fetch a commander from EDHREC, persist RECOMMENDS edges, show top synergy."""
    from .edhrec import ingest_commander
    from .graph import recommendations_for

    summary = ingest_commander(commander, force=force)
    if not summary["fetched"]:
        typer.echo(f"EDHREC has no page for {commander!r}.")
        raise typer.Exit(1)

    typer.echo(f"fetched {summary['fetched']} cards, linked {summary['linked']} into the graph\n")
    for row in recommendations_for(commander, limit=limit):
        typer.echo(
            f"  {row['synergy']:+.3f}  {row['inclusion_rate'] * 100:5.1f}%  "
            f"{row['name']:<34} [{row['tag']}]"
        )


@app.command()
def combos(
    path: str = typer.Argument(..., help="Decklist file."),
    limit: int = typer.Option(10, help="Rows to show."),
) -> None:
    """Combos in a decklist, and combos one card short."""
    import re
    from pathlib import Path

    from .graph import oracle_ids_for_names
    from .spellbook import deck_combos

    names = [
        m.group(1).strip()
        for m in (
            re.match(r"^\s*\d+x?\s+(.+?)\s*$", line) for line in Path(path).read_text().splitlines()
        )
        if m
    ]
    if not names:
        typer.echo("No cards parsed.")
        raise typer.Exit(1)

    # The local path joins on oracle_id; names the graph cannot resolve would
    # vanish silently, so they are said out loud instead.
    resolved = oracle_ids_for_names(names)
    unresolved = [n for n in names if n not in resolved]
    if unresolved:
        typer.echo(f"unresolved: {', '.join(unresolved[:8])}\n")

    found = deck_combos(list(resolved.values()), names)
    complete = found["included"]
    one_short = sorted(
        (c for c in found["almost_included"] if len(c.missing) == 1),
        key=lambda c: -c.popularity,
    )

    typer.echo(f"{len(complete)} complete · {len(one_short)} one card short\n")

    for combo in complete[:limit]:
        typer.echo(f"  HAVE  {' + '.join(combo.card_names)}")
        typer.echo(f"        -> {', '.join(combo.produces[:2])}")

    for combo in one_short[:limit]:
        have = " + ".join(n for n in combo.card_names if n not in combo.missing)
        typer.echo(f"  ADD   {combo.missing[0]}")
        typer.echo(f"        completes {have} -> {combo.produces[0] if combo.produces else '?'}")


@app.command()
def suggest(
    path: str = typer.Argument(..., help="Decklist file."),
    limit: int = typer.Option(20, help="Suggestions to show."),
    max_price: float = typer.Option(None, help="Budget cap per card, USD."),
    pool_query: str = typer.Option(
        None, "--pool", help="Restrict the pool: a Scryfall-style query, e.g. 'eur<5 -t:artifact'."
    ),
    speed: float = typer.Option(0.5, min=0.0, max=1.0, help="0 = battlecruiser, 1 = tuned."),
    focus: str = typer.Option(
        None, help='More of one thing: "landfall", "bucket:ramp", "resource:etb_trigger".'
    ),
    grouped: bool = typer.Option(True, help="Group by the gap each card closes."),
) -> None:
    """Ranked adds for a decklist, with provenance."""
    from .graph import resolve_names
    from .poolquery import PoolQueryError, parse_pool_query
    from .suggestions import suggest as run

    try:
        pool_filter = parse_pool_query(pool_query or "", max_price=max_price)
    except PoolQueryError as exc:
        typer.echo(f"pool query, column {exc.position}: {exc}")
        raise typer.Exit(2) from exc

    names, counts, commander_name = _parse_decklist(path)
    ids = resolve_names(names)
    quantities = {oid: counts.get(name, 1) for name, oid in ids.items()}
    report = run(
        list(ids.values()),
        names,
        quantities=quantities,
        commander_oracle_id=ids.get(commander_name) if commander_name else None,
        limit=limit,
        pool_filter=pool_filter,
        speed=speed,
        focus=focus,
    )

    if report.commander:
        tag = " (inferred)" if report.commander_inferred else ""
        typer.echo(f"commander: {report.commander}{tag} · identity {''.join(report.identity)}")
    scope = f" · focused on {report.focus.label}" if report.focus else ""
    typer.echo(f"{report.considered} candidates considered{scope}\n")

    # `.text`, not the note itself: these carry a translation code now, and
    # the English rendering is what a terminal wants.
    for note in report.notes:
        typer.echo(f"  ! {note.text}")
    if report.notes:
        typer.echo("")

    def show(suggestion) -> None:
        channels = "+".join(sorted({p.channel.split("_")[0] for p in suggestion.provenance}))
        flag = " GC" if suggestion.game_changer else ""
        typer.echo(f"  {suggestion.score:>5.1f}  {suggestion.name:<32} [{channels}]{flag}")
        for prov in suggestion.provenance:
            typer.echo(f"          {prov.detail}")

    if grouped and report.groups:
        for group in report.groups:
            reason = f"  ({group.reason})" if group.reason else ""
            typer.echo(f"{group.label.upper()}{reason}")
            for suggestion in group.suggestions:
                show(suggestion)
            typer.echo("")
    else:
        for suggestion in report.suggestions:
            show(suggestion)


@app.command()
def typal(
    creature_type: str = typer.Argument(..., help="Creature type, e.g. Crab"),
    limit: int = typer.Option(8, help="Pairs to show."),
) -> None:
    """Payoffs for a creature type, and the bodies that satisfy them."""
    from .graph import typal_bridge

    pairs = typal_bridge(creature_type, limit=limit)
    if not pairs:
        typer.echo(f"No typal bridge for {creature_type!r}.")
        raise typer.Exit(1)

    for pair in pairs:
        typer.echo(f"  {pair['payoff']}  ->  {pair['body']}")


@app.command()
def search(
    produces: str = typer.Option(None, help="Comma-separated resources the card supplies."),
    cares: str = typer.Option(None, help="Comma-separated resources the card wants."),
    role: str = typer.Option(None, help="Comma-separated roles."),
    theme: str = typer.Option(None, help="Comma-separated theme ids."),
    is_type: str = typer.Option(None, "--type", help="Comma-separated creature types."),
    identity: str = typer.Option(None, help="Colour identity to fit inside, e.g. WUB."),
    max_price: float = typer.Option(None, help="Budget cap, USD."),
    game_changers: bool = typer.Option(None, help="Only, or exclude, Game Changers."),
    sort: str = typer.Option("playability", help="playability|price|cmc|name|rank"),
    limit: int = typer.Option(15),
) -> None:
    """Search the graph for what Scryfall cannot express."""
    from .search import SearchQuery
    from .search import search as run

    def split(value):
        return [x.strip() for x in value.split(",") if x.strip()] if value else []

    query = SearchQuery(
        produces=split(produces),
        cares_about=split(cares),
        roles=split(role),
        themes=split(theme),
        creature_types=split(is_type),
        identity=list(identity.upper()) if identity else None,
        max_price=max_price,
        game_changers=game_changers,
        sort=sort,
        limit=limit,
    )

    rows = run(query)
    if not rows:
        typer.echo("No cards matched.")
        raise typer.Exit(1)

    for row in rows:
        flag = "GC" if row["game_changer"] else "  "
        price = f"${row['price_usd']:.2f}" if row["price_usd"] else "     —"
        typer.echo(
            f"  {row['playability']:.2f} {flag} {price:>8}  {row['name'][:38]:<40}"
            f"{row['mana_cost']}"
        )


@app.command()
def swaps(
    path: str = typer.Argument(..., help="Decklist file."),
    focus: str = typer.Option(None, help='e.g. "landfall" or "bucket:ramp".'),
    speed: float = typer.Option(0.5, min=0.0, max=1.0),
    limit: int = typer.Option(8, help="Adds to pair."),
    per_add: int = typer.Option(2, help="Cut partners per add."),
) -> None:
    """Adds paired with the cuts that make room for them."""
    from .cuts import suggest_swaps
    from .graph import resolve_names

    names, counts, commander_name = _parse_decklist(path)
    ids = resolve_names(names)
    result = suggest_swaps(
        list(ids.values()),
        names,
        quantities={oid: counts.get(name, 1) for name, oid in ids.items()},
        commander_oracle_id=ids.get(commander_name) if commander_name else None,
        speed=speed,
        focus=focus,
        limit=limit,
        per_add=per_add,
    )

    if not result["swaps"]:
        typer.echo("No swap pairs — nothing shares a role with a viable cut.")
        raise typer.Exit(1)

    current = None
    for swap in result["swaps"]:
        if swap.add_name != current:
            current = swap.add_name
            typer.echo(f"\nADD  {swap.add_name}")
        typer.echo(f"  cut  {swap.cut.name:<28} [{', '.join(swap.shared_roles)}]")
        for reason in swap.cut.reasons[:2]:
            typer.echo(f"       {reason.text}")


@app.command()
def replace(
    path: str = typer.Argument(..., help="Decklist file."),
    card: str = typer.Argument(..., help="Card to replace, by name."),
    speed: float = typer.Option(0.5, min=0.0, max=1.0),
    limit: int = typer.Option(6),
) -> None:
    """Shape-preserving alternatives to one card."""
    from .cuts import find_replacements
    from .graph import resolve_names

    names, counts, commander_name = _parse_decklist(path)
    ids = resolve_names(names)
    target = ids.get(card) or next((v for k, v in ids.items() if k.lower() == card.lower()), None)
    if target is None:
        typer.echo(f"{card!r} is not in this decklist.")
        raise typer.Exit(1)

    result = find_replacements(
        list(ids.values()),
        names,
        target,
        quantities={oid: counts.get(name, 1) for name, oid in ids.items()},
        commander_oracle_id=ids.get(commander_name) if commander_name else None,
        speed=speed,
        limit=limit,
    )

    for note in result["notes"]:
        typer.echo(f"  ! {note}")

    if not result["replacements"]:
        raise typer.Exit(1)

    typer.echo(f"\nreplacing {result['target']['name']}\n")
    for option in result["replacements"]:
        arrow = "improves" if option.delta and option.delta.improves else "holds"
        price = f"  {option.delta.price_change:+.2f} USD" if option.delta.price_change else ""
        typer.echo(f"  {option.name:<30} [{', '.join(option.shared_roles)}] {arrow}{price}")
        for bucket in option.delta.buckets if option.delta else []:
            if bucket.moved:
                typer.echo(
                    f"       {bucket.bucket}: {bucket.before} -> {bucket.after}"
                    f"  (target {bucket.low}-{bucket.high})"
                )
        for reason in option.reasons[:1]:
            typer.echo(f"       {reason}")


@app.command()
def fill(
    path: str = typer.Argument(..., help="Incomplete decklist file."),
    speed: float = typer.Option(0.5, min=0.0, max=1.0),
    focus: str = typer.Option(None, help='e.g. "landfall".'),
    budget: float = typer.Option(None, help="Total budget for the added cards, USD."),
    deck_size: int = typer.Option(99, help="Target size, excluding the commander."),
) -> None:
    """Fill an incomplete deck to a full 99, respecting the chosen ratios."""
    from .graph import resolve_names
    from .solver import fill_deck

    names, counts, commander_name = _parse_decklist(path)
    ids = resolve_names(names)
    result = fill_deck(
        list(ids.values()),
        names,
        quantities={oid: counts.get(name, 1) for name, oid in ids.items()},
        commander_oracle_id=ids.get(commander_name) if commander_name else None,
        speed=speed,
        focus=focus,
        budget=budget,
        deck_size=deck_size,
    )

    # `.text`, not the note itself: these carry a translation code now, and
    # the English rendering is what a terminal wants.
    for note in result.notes:
        typer.echo(f"  ! {note.text}")

    typer.echo(f"\n{result.status} · {result.slots} slots · {result.solve_ms:.0f}ms")
    if not result.solved:
        raise typer.Exit(1)

    typer.echo(f"total added price ${result.total_price:.2f}\n")
    typer.echo("RESULTING COMPOSITION  (before -> after)")
    for bucket, value in sorted(result.coverage.items()):
        low, high = result.targets[bucket]
        before = result.base_coverage.get(bucket, 0.0)
        flag = " " if low - 0.01 <= value <= high + 0.01 else "!"
        typer.echo(f" {flag} {bucket:<16}{before:>6} -> {value:<6}  target {low}-{high}")

    typer.echo(f"\nADDING {sum(card.quantity for card in result.chosen)}")
    for card in result.chosen:
        price = f"${card.price_usd:.2f}" if card.price_usd else "    —"
        typer.echo(f"  {card.score:>5.1f}  {price:>8}  {card.quantity:>2}x {card.name}")


@app.command("eval")
def evaluate_cmd(
    commanders: str = typer.Argument(
        ...,
        help="Semicolon-separated commander names — they contain commas, "
        'e.g. "Atraxa, Praetors\' Voice; Tatyova, Benthic Druid".',
    ),
    k: int = typer.Option(25, help="Suggestions per case."),
    hold_out: int = typer.Option(10, help="Distinctive cards masked per commander."),
    seed: int = typer.Option(7, help="Sampling seed, so a run is reproducible."),
) -> None:
    """Measure whether the mechanical layer beats generic popularity."""
    from .evaluate import evaluate

    names = [c.strip() for c in commanders.split(";") if c.strip()]
    report = evaluate(names, k=k, hold_out=hold_out, seed=seed)

    for note in report.notes:
        typer.echo(f"  ! {note}")

    if not report.commanders:
        typer.echo("No usable cases.")
        raise typer.Exit(1)

    typer.echo(
        f"\n{len(report.commanders)} commanders · k={report.k} · "
        f"{report.arms[0].held_out} held-out cards\n"
    )
    typer.echo(f"{'arm':<22}{'recall@k':>10}{'novelty@k':>11}{'creature@k':>12}{'hits':>7}")
    typer.echo("-" * 62)
    for arm in report.arms:
        typer.echo(
            f"{arm.arm:<22}{arm.recall_at_k:>10.3f}{arm.novelty_at_k:>11.3f}"
            f"{arm.creature_share_at_k:>12.3f}{arm.hits:>7}"
        )

    if report.per_channel_hits:
        typer.echo("\nhits by channel (mechanical arm — which layer actually found them)")
        for channel, count in sorted(report.per_channel_hits.items(), key=lambda kv: -kv[1]):
            typer.echo(f"  {channel:<22}{count:>5}")


@app.command()
def audit() -> None:
    """Health of the extraction layer: half-wired and dead resources."""
    from .audit import audit as run

    report = run()

    typer.echo(f"vocabulary health {report.score() * 100:.0f}%  ({len(report.healthy)} wired)\n")

    if report.orphaned_consumers:
        typer.echo(
            f"CONSUMERS WITH NO PRODUCER  ({len(report.orphaned_consumers)}) — bridges to nothing"
        )
        for row in report.orphaned_consumers:
            typer.echo(f"  {row.resource:<30} wanted by {row.wanted_by:>5}, produced by none")

    if report.orphaned_producers:
        typer.echo(
            f"\nPRODUCERS WITH NO CONSUMER  ({len(report.orphaned_producers)})"
            " — not marked supply-only"
        )
        for row in report.orphaned_producers:
            typer.echo(f"  {row.resource:<30} produced by {row.produced_by:>5}, wanted by none")

    if report.dead:
        typer.echo(f"\nNO EDGES AT ALL  ({len(report.dead)})")
        typer.echo("  " + ", ".join(r.resource for r in report.dead))

    if report.unmapped_roles:
        typer.echo(f"\nROLES NO CARD FILLS  ({len(report.unmapped_roles)})")
        typer.echo("  " + ", ".join(report.unmapped_roles))

    if report.unreachable_roles:
        typer.echo(f"\nROLES IN NO BUCKET  ({len(report.unreachable_roles)})")
        typer.echo("  " + ", ".join(report.unreachable_roles))


@app.command()
def schema() -> None:
    """Apply constraints and indexes without ingesting."""
    from .graph import apply_schema

    apply_schema()
    typer.echo("Schema applied.")


@app.command()
def stats() -> None:
    """Print node counts from the graph."""
    from .graph import stats as run_stats

    for key, value in run_stats().items():
        typer.echo(f"{key:>12}: {value:,}")


@app.command()
def wipe(
    yes: bool = typer.Option(False, "--yes", help="Skip the confirmation prompt."),
) -> None:
    """Delete all Card nodes."""
    from .graph import wipe as run_wipe

    if not yes:
        typer.confirm("Delete every Card node?", abort=True)

    run_wipe()
    typer.echo("Cards deleted.")


@app.command()
def ping() -> None:
    """Check that Neo4j is reachable."""
    from .config import settings
    from .graph import verify_connectivity

    verify_connectivity()
    typer.echo(f"Connected to {settings.neo4j_uri}")


if __name__ == "__main__":
    app()


@app.command("theme-agreement")
def theme_agreement(
    theme: str = typer.Argument(None, help="Theme id. Omitted, runs every known check."),
    tag: str = typer.Argument(None, help="EDHREC tag slug. Defaults to the theme's known tags."),
    retrieval: bool = typer.Option(
        False, "--retrieval", help="Score the retrieval gate instead of the detection gate."
    ),
    limit: int = typer.Option(10, "--limit", help="How much of the High Synergy list to score."),
) -> None:
    """Score a theme against EDHREC's High Synergy list for a tag.

    The layer's external check, and the source of every agreement number in
    `docs/themes.md`. A miss is not automatically a defect — a cares-gated
    theme is right to exclude the enablers a deck co-plays, which is what
    `--retrieval` is for comparing against.
    """
    from .agreement import CHECK_SLUGS, score
    from .themes import THEMES

    if theme and theme not in THEMES:
        raise typer.BadParameter(f"unknown theme {theme!r}; have {', '.join(sorted(THEMES))}")

    pairs = (
        [(theme, tag)]
        if theme and tag
        else [(t, s) for t in ([theme] if theme else CHECK_SLUGS) for s in CHECK_SLUGS.get(t, ())]
    )
    if not pairs:
        raise typer.BadParameter(f"no known tag for {theme!r} — pass one explicitly")

    for theme_id, tag_slug in pairs:
        result = score(theme_id, tag_slug, retrieval=retrieval, limit=limit)
        typer.echo(str(result))
        for name in result.misses:
            typer.echo(f"    miss    {name}")
        for name in result.absent:
            typer.echo(f"    absent  {name}  (not in the corpus — not scored)")


@app.command("channel-scale")
def channel_scale(
    commanders: str = typer.Option(
        "Prosper, Tome-Bound; Atraxa, Praetors' Voice; Sram, Senior Edificer; "
        "Anje Falkenrath; Veyran, Voice of Duality; Baylen, the Haymaker",
        help="Semicolon-separated commander names — they contain commas.",
    ),
    limit: int = typer.Option(60, help="Suggestions per commander."),
    speed: float = typer.Option(
        0.5, "--speed", help="Bracket, on the speed scale. 1.0 is cEDH — see `is_cedh`."
    ),
) -> None:
    """What each retrieval channel's scores actually look like, side by side.

    The `WEIGHT_*` constants are not on a common scale — each is multiplied by
    a different factor before it lands in a score, so comparing them directly
    tells you nothing. That is how `theme_fit` ended up the weakest channel in
    the layer while carrying the user's explicit "argue for this", and why
    favouring a theme changed nothing anyone could see. This is the table that
    says so; re-run it before moving any weight.
    """
    import statistics
    from collections import defaultdict

    from .composition import is_cedh
    from .config import settings
    from .graph import driver
    from .suggestions import suggest

    names = [c.strip() for c in commanders.split(";") if c.strip()]
    scores: dict[str, list[float]] = defaultdict(list)

    with driver() as instance, instance.session(database=settings.neo4j_database) as session:
        for name in names:
            row = session.run("MATCH (c:Card {name: $n}) RETURN c.oracle_id AS o", n=name).single()
            if row is None:
                typer.echo(f"  ! no card named {name!r}")
                continue
            # The seed deck comes from the same corpus the run is measuring.
            # A cEDH run seeded from the casual page would score the cedh
            # channel against a deck no cEDH player would register, and the
            # hard filter ("not already in the deck") would then let through
            # exactly the staples the channel exists to rank.
            edge = "RECOMMENDS_CEDH" if is_cedh(speed) else "RECOMMENDS"
            deck = [
                dict(r)
                for r in session.run(
                    f"MATCH (c:Card {{oracle_id: $o}})-[r:{edge}]->(x:Card) "
                    "RETURN x.oracle_id AS o, x.name AS n ORDER BY r.synergy DESC LIMIT 70",
                    o=row["o"],
                )
            ]
            if not deck:
                typer.echo(f"  ! {name} has no {edge} data — run `warm-edhrec` first")
                continue
            report = suggest(
                [c["o"] for c in deck],
                [c["n"] for c in deck],
                commander_oracle_id=row["o"],
                limit=limit,
                speed=speed,
            )
            for suggestion in report.suggestions:
                for provenance in suggestion.provenance:
                    if provenance.score:
                        scores[provenance.channel].append(provenance.score)

    if not scores:
        typer.echo("No usable commanders.")
        raise typer.Exit(1)

    typer.echo(f"\n{'channel':<22}{'n':>6}{'median':>9}{'p90':>9}{'max':>9}")
    typer.echo("-" * 55)
    for channel, values in sorted(scores.items(), key=lambda kv: -statistics.median(kv[1])):
        ordered = sorted(values)
        p90 = ordered[int(len(ordered) * 0.9)] if len(ordered) > 1 else ordered[0]
        typer.echo(
            f"{channel:<22}{len(ordered):>6}{statistics.median(ordered):>9.2f}"
            f"{p90:>9.2f}{max(ordered):>9.2f}"
        )


@app.command("measure-archetypes")
def measure_archetypes(
    theme: str = typer.Argument(None, help="Theme id. Omitted, measures every mapped theme."),
    top_k: int = typer.Option(20, "--top-k", help="Best-sampled commanders to fetch per tag."),
    delay: float = typer.Option(
        1.0, "--delay", help="Seconds between network fetches — json.edhrec.com is unofficial."
    ),
    min_commanders: int = typer.Option(
        3, "--min-commanders", help="Floor: commanders that had to answer."
    ),
    min_decks: int = typer.Option(1000, "--min-decks", help="Floor: pooled taglink deck count."),
) -> None:
    """Measure archetype type profiles from EDHREC commander×tag subpages.

    The source for `ARCHETYPE_TYPE_COUNTS` in `type_targets.py` (tier 2.5,
    the profile a decisive theme falls back on when no commander page
    exists to condition on) — prints a paste-ready block plus per-tag
    diagnostics, reviewed like any other diff before it lands. Needs
    `warm-edhrec` to have populated the commander corpus this walks; it
    discovers nothing on its own.
    """
    from .archetype_profiles import measure_tag, render_constants
    from .edhrec import THEME_TAG_SLUGS

    if theme and theme not in THEME_TAG_SLUGS:
        raise typer.BadParameter(
            f"unknown or unmapped theme {theme!r}; have {', '.join(sorted(THEME_TAG_SLUGS))}"
        )
    tags = {theme: THEME_TAG_SLUGS[theme]} if theme else dict(THEME_TAG_SLUGS)

    results = {
        theme_id: measure_tag(
            tag_slug,
            top_k=top_k,
            delay_seconds=delay,
            min_commanders=min_commanders,
            min_decks=min_decks,
        )
        for theme_id, tag_slug in tags.items()
    }

    typer.echo(render_constants(results))


@app.command("measure-cedh")
def measure_cedh_cmd(
    top_k: int = typer.Option(
        40, "--top-k", help="Best-sampled (by bracket-5 deck count) commanders to fetch."
    ),
    delay: float = typer.Option(
        1.0, "--delay", help="Seconds between network fetches — json.edhrec.com is unofficial."
    ),
    min_commanders: int = typer.Option(
        3, "--min-commanders", help="Floor: commanders that had to answer."
    ),
    min_decks: int = typer.Option(1000, "--min-decks", help="Floor: pooled bracket-5 deck count."),
    classes: bool = typer.Option(
        False,
        "--classes",
        help=(
            "Also classify the edhtop16 tournament corpus into cEDH "
            "sub-archetypes (turbo/midrange/stax) and print each class's "
            "own bucket corridor, curve and confusion table (Task E). "
            "Reads `:TournamentDeck` nodes from Neo4j directly — no "
            "network calls, unlike the measurement above."
        ),
    ),
) -> None:
    """Measure the pooled cEDH type profile, curve, and bucket coverage.

    The source for `CEDH_TYPE_COUNTS` in `type_targets.py` (tier 0's
    fallback, for a bracket-5 deck whose own commander's `/cedh` subpage is
    thin, absent, or unreadable) and for the `CEDH` `DeckTemplate` a
    follow-up task still owes — prints a paste-ready block plus per-type,
    per-bucket, and synthetic-deck-validation diagnostics, reviewed like any
    other diff before it lands. Needs `warm-edhrec` to have populated the
    commander corpus `cedh_corpus` ranks; it discovers nothing on its own.

    `--classes` (cEDH Pro round Task E) appends a second, independent
    report from `cedh_archetypes.measure_cedh_classes` — the sub-archetype
    classifier's joint distribution, its confusion table over publicly-known
    anchor commanders, and each class's own measured `DeckTemplate` corridor
    — sourced from Task A's tournament corpus rather than the EDHREC pages
    the measurement above reads, so it needs `ingest-edhtop16` to have run
    instead of `warm-edhrec`. Kept as an opt-in flag on the same command
    rather than a new one: both are "measure the cEDH numbers a template
    should carry", just from two different corpora.
    """
    from .cedh_profiles import measure_cedh, render_constants

    result = measure_cedh(
        top_k=top_k,
        delay_seconds=delay,
        min_commanders=min_commanders,
        min_decks=min_decks,
    )
    typer.echo(render_constants(result))

    if classes:
        from .cedh_archetypes import measure_cedh_classes, render_classifier_report

        typer.echo("")
        typer.echo(render_classifier_report(measure_cedh_classes()))


@app.command("measure-casual")
def measure_casual_cmd(
    min_decks_per_commander: int = typer.Option(
        200,
        "--min-decks-per-commander",
        help="Corpus floor: total deck count (all five brackets) a page must carry.",
    ),
    min_commanders: int = typer.Option(
        3, "--min-commanders", help="Floor: commanders that had to answer."
    ),
    min_decks: int = typer.Option(1000, "--min-decks", help="Floor: pooled deck count."),
    sd_gap: float = typer.Option(
        1.0,
        "--sd-gap",
        help=(
            "Bracket-lean split threshold, in pooled-sd units, before the "
            "corridor should branch by bracket lean instead of staying one."
        ),
    ),
) -> None:
    """Measure the casual pooled bucket corridors (ramp, card_draw,
    interaction, synergy_wincon) over cached casual commander pages.

    The source for `CASUAL_CORRIDORS` in `composition.py` — prints a
    paste-ready block plus the mean/sd/raw/authored table, the bracket-lean
    split check, the per-bracket 1-4 table, the pooled curve, the land
    delta, and the synthetic-deck validation table, reviewed like any other
    diff before it lands (`measure-cedh`'s discipline). Needs `warm-edhrec`
    to have populated the commander corpus `casual_corpus` reads; unlike
    `measure-cedh`, this is a disk-only walk — no network call happens
    anywhere in this command.
    """
    from .casual_profiles import measure_casual, render_constants

    result = measure_casual(
        min_decks_per_commander=min_decks_per_commander,
        min_commanders=min_commanders,
        min_decks=min_decks,
        sd_gap=sd_gap,
    )
    typer.echo(render_constants(result))


@app.command("ingest-edhtop16")
def ingest_edhtop16(
    months: int = typer.Option(12, help="Tournaments from this many months back."),
    min_players: int = typer.Option(
        32, "--min-players", help="Smallest tournament size counted — the results-not-brews filter."
    ),
    top: int = typer.Option(16, help="Standings kept per tournament."),
    force: bool = typer.Option(False, "--force", help="Ignore the disk cache."),
) -> None:
    """Ingest edhtop16.com tournament top cuts as `:TournamentDeck` nodes and
    recompute the derived `RECOMMENDS_META` aggregate for the `cedh` scene."""
    from .edhtop16 import ingest

    result = ingest(months=months, min_players=min_players, top=top, force=force)
    for key, value in result.items():
        typer.echo(f"{key:>24}: {value}")


@app.command("measure-meta")
def measure_meta(
    scene: str = typer.Option(
        "cedh", "--scene", help="Meta scene to measure (a data key, not a format)."
    ),
    top_n: int = typer.Option(15, "--top-n", help="Threats to keep, ranked by decayed meta share."),
    candidate_pool: int = typer.Option(
        40, "--candidate-pool", help="Raw candidate lines to fetch before decay ranking."
    ),
    interaction_profile: bool = typer.Option(
        True,
        "--interaction-profile/--no-interaction-profile",
        help=(
            "Also measure Task I1's scene interaction profile (mean stack/"
            "protection/hate counts by cost column, plus the stack alarm "
            "floor) and print its own paste-ready block. On by default; "
            "disable to re-run just the threat table (H1) on its own."
        ),
    ),
) -> None:
    """Measure the scene's threat table from the tournament corpus.

    The source for `MEASURED_THREATS` in `meta.py` — prints a paste-ready
    block plus per-threat diagnostics, reviewed like any other diff before
    it lands (`measure-cedh`'s discipline). Needs `ingest-edhtop16` to have
    populated the corpus; a live ~1.4M-edge join, operator-run only.

    With `--interaction-profile` (the default), also runs Task I1's
    measurement and appends `MEASURED_INTERACTION_PROFILES`'s own
    paste-ready block — a second, independent set of queries over the same
    corpus window, kept as one command since both answer "what does this
    scene's meta look like" from the same tournament decks.
    """
    from .meta import measure_threats, render_constants

    table = measure_threats(scene, top_n=top_n, candidate_pool=candidate_pool)
    typer.echo(render_constants(table))

    if interaction_profile:
        from .meta import measure_interaction_profile, render_interaction_profile_constants

        typer.echo("")
        profile = measure_interaction_profile(scene)
        typer.echo(render_interaction_profile_constants(profile))


@app.command("measure-axes")
def measure_axes_cmd(
    scene: str = typer.Option(
        "cedh", "--scene", help="Meta scene to measure (a data key, not a format)."
    ),
    candidate_pool: int = typer.Option(
        # 100, not measure-meta's 40: the landed CHOSEN_AXES/floor/map constants
        # were measured at 100, so a bare re-run must reproduce them, not a
        # noisier 40-pool variant.
        100,
        "--candidate-pool",
        help="H1's candidate-combo phase size — the same option `measure-meta` exposes.",
    ),
    bins: int = typer.Option(10, "--bins", help="Density-map bins per axis (K4)."),
) -> None:
    """Measure Task K's speed x interaction axes: which candidate pair
    separates turbo/midrange/stax best, each class's own interaction floor,
    and the coarse density map + centroids the cockpit's map will draw from.

    The source for `cedh_axes.CHOSEN_AXES`, `INTERACTION_FLOOR_BY_CLASS`,
    and `SCENE_AXES_MAP` — prints a paste-ready block plus the axis-
    selection table, reviewed like any other measured constant before it
    lands (`measure-meta`'s discipline). Reuses `cedh_archetypes.
    measure_cedh_classes`'s own per-deck fetch and Task H's own candidate-
    combo phase rather than paying for either corpus scan twice; needs
    `ingest-edhtop16` to have populated the corpus.
    """
    from .cedh_axes import measure_axes, render_axes_constants

    measurement = measure_axes(scene, candidate_pool=candidate_pool, bins_per_axis=bins)
    typer.echo(render_axes_constants(measurement))


@app.command()
def openapi(output: str = typer.Argument(..., help="File to write the spec to.")) -> None:
    """Write the API's OpenAPI spec, without a server or a graph (`just gen-api mtg`).

    Its server is the `--root-path` uvicorn serves the API under (see the Dockerfile),
    as in the spec the running API serves.
    """
    import json

    from .api import app as api

    spec = {**api.openapi(), "servers": [{"url": "/api/graph"}]}
    Path(output).write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
