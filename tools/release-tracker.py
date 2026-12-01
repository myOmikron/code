#!/usr/bin/env python3
"""
Report which Release Units are affected since their last release.

A Release Unit is a `docker/<name>.yaml`, released as tag `<name>/v<semver>`.
It is affected when its inputs differ between its latest stable release tag
and the head ref (see docs/adr/0005-release-units-track-their-inputs.md):

  - its `docker/<name>.yaml` and every Dockerfile directory of its images
    (compared by content)
  - its frontends' pnpm importer dirs and runtime `dependencies` closure
    in `pnpm-lock.yaml` (never `devDependencies`)
  - for a Dockerfile directory with a `Cargo.toml`: the `cargo tree` closure of
    that crate (musl target, normal + build edges); third-party crates are
    compared by version, workspace crates by content. Runs `cargo` in a
    temporary worktree of each ref, so the crates of both refs must be
    fetchable.
  - workspace-wide Rust inputs (`proto/**`, `.cargo/**`, ...) for Units that build Rust
  - files the tool doesn't know mark every Unit affected (conservative)

Units come from the head ref's `docker/*.yaml`. The latest stable tag ignores
prereleases and other suffixed tags. Against HEAD every stable tag counts,
branch releases too; with `--head`, tags that are neither in the head's
history nor older than its commit are ignored, so a pinned head gives
stable results.

Each reason names, best effort, the commits in `base..head` that touched its
path or changed its package's lockfile entry (`--json`: `commits` with `sha`
and `subject`; `--commits` lists them in the table). A reason without a
known commit is still reported, e.g. a change made while resolving a merge.

Statuses: `affected`, `up-to-date`, `never-released` (no stable tag). The exit
code is 0 whenever the analysis ran, 2 on tool errors (unreadable refs, missing
git, cargo or yq, `cargo tree` failing e.g. on crates it can't fetch).

Run `git fetch --tags` first: the tool only sees the tags you have locally.

Examples:
  tools/release-tracker.py                              # every Unit, latest tag vs HEAD
  tools/release-tracker.py --head origin/main           # same, vs another head
  tools/release-tracker.py --commits                    # every reason with its commits
  tools/release-tracker.py --base abc123~ --head abc123 # what did abc123 affect?
  tools/release-tracker.py --json | jq '.[] | select(.status == "affected") | .name'
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path

from release_units import (
    TAG_RE,
    Collector,
    GitError,
    Reason,
    Snapshot,
    Unit,
    compare,
    dockerfile_dirs,
    git,
    units_at,
)
from release_inputs_pnpm import YqError, pnpm_closure
from release_inputs_rust import CargoError, rust_closure
from release_commits import History

# The input collectors run for every Unit at both refs, see release_units.py.
COLLECTORS: tuple[Collector, ...] = (
    dockerfile_dirs,
    pnpm_closure,
    rust_closure,
)


@dataclass
class Status:
    """The result for one Release Unit."""

    unit: Unit
    latest_tag: str | None
    status: str
    reasons: list[Reason]

    def to_json(self) -> dict:
        """The `--json` entry."""
        return {
            "name": self.unit.name,
            "latest_tag": self.latest_tag,
            "status": self.status,
            "reasons": [r.to_json() for r in self.reasons],
        }


def resolve(repo: Path, ref: str) -> Snapshot:
    """The commit `ref` points to, raising GitError if it is unreadable."""
    try:
        commit = git(repo, "rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}").strip()
    except GitError:
        raise GitError(f"unreadable ref '{ref}'") from None
    return Snapshot(repo, commit)


def latest_stable_tags(repo: Path, head: Snapshot, pinned: bool) -> dict[str, str]:
    """Each Unit name's latest stable release tag.

    Every stable tag counts, branch releases included. With a `pinned` head,
    a tag counts only when its commit is in head's history or it is no newer
    than head's commit, so a pinned head gives stable results. Prereleases
    and other suffixed tags never count.
    """
    merged: set[str] = set()
    head_time = None
    if pinned:
        merged = set(git(repo, "tag", "--merged", head.commit).split())
        head_time = int(git(repo, "show", "-s", "--format=%ct", head.commit))
    out = git(repo, "for-each-ref", "--format=%(refname:short)\t%(creatordate:unix)", "refs/tags/")
    best: dict[str, tuple[tuple[int, int, int], str]] = {}
    for line in out.splitlines():
        tag, created = line.split("\t")
        match = TAG_RE.match(tag)
        if not match or match["suffix"]:
            continue
        if head_time is not None and tag not in merged and int(created) > head_time:
            continue
        version = (int(match["major"]), int(match["minor"]), int(match["patch"]))
        if match["unit"] not in best or version > best[match["unit"]][0]:
            best[match["unit"]] = (version, tag)
    return {unit: tag for unit, (_, tag) in best.items()}


def analyse(repo: Path, head: Snapshot, base: Snapshot | None, pinned: bool) -> list[Status]:
    """Compare every Unit at `head` against `base`, or against its latest stable tag if None.

    `pinned`: head was given explicitly, see `latest_stable_tags`.
    """
    tags = latest_stable_tags(repo, head, pinned)
    # One Snapshot per commit, so Units sharing a tag share its worktree.
    snapshots = {s.commit: s for s in (head, base) if s}
    history = History()
    statuses = []
    try:
        for unit in units_at(head):
            tag = tags.get(unit.name)
            unit_base = base
            if unit_base is None and tag:
                unit_base = resolve(repo, tag)
                unit_base = snapshots.setdefault(unit_base.commit, unit_base)
            if unit_base is None:
                statuses.append(Status(unit, tag, "never-released", []))
                continue
            reasons = history.attribute(unit_base, head, compare(COLLECTORS, unit, unit_base, head))
            statuses.append(Status(unit, tag, "affected" if reasons else "up-to-date", reasons))
    finally:
        # Head and base may share a commit but not their worktree; `close` is idempotent.
        for snapshot in (head, base, *snapshots.values()):
            if snapshot:
                snapshot.close()
    return statuses


def table(statuses: list[Status], commits: bool = False) -> str:
    """Human-readable table: Unit, last tag, status, short reason.

    With `commits`, every reason of an affected Unit follows on its own line,
    each with the commits behind it.
    """
    rows = [("UNIT", "LAST TAG", "STATUS", "REASON")]
    for s in statuses:
        reason = ""
        if s.reasons:
            reason = s.reasons[0].short()
            if len(s.reasons) > 1:
                reason += f" (+{len(s.reasons) - 1} more)"
        rows.append((s.unit.name, s.latest_tag or "-", s.status, reason))
    widths = [max(len(r[i]) for r in rows) for i in range(3)]
    lines = []
    for row, status in zip(rows, [None, *statuses]):
        lines.append(("  ".join(cell.ljust(w) for cell, w in zip(row[:3], widths)) + "  " + row[3]).rstrip())
        if commits and status:
            for r in status.reasons:
                lines.append(f"  {r.short()}")
                lines += [f"    {c.short()}" for c in r.commits] or ["    (no commit found)"]
    return "\n".join(lines)


def main() -> int:
    """Parse arguments, run the analysis and print the result."""
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--base", help="compare every Unit against this ref instead of its latest tag")
    parser.add_argument("--head", help="the ref to check (default: HEAD); ignores tags newer than it")
    parser.add_argument("--json", action="store_true", help="machine-readable output, one entry per Unit")
    parser.add_argument("--commits", action="store_true", help="list every reason with the commits behind it")
    args = parser.parse_args()

    try:
        repo = Path(git(Path.cwd(), "rev-parse", "--show-toplevel").strip())
        head = resolve(repo, args.head or "HEAD")
        base = resolve(repo, args.base) if args.base else None
        statuses = analyse(repo, head, base, pinned=args.head is not None)
    except (GitError, CargoError, YqError, FileNotFoundError) as e:
        print(f"release-tracker: {e}", file=sys.stderr)
        return 2

    if args.json:
        print(json.dumps([s.to_json() for s in statuses], indent=2))
    else:
        print(table(statuses, commits=args.commits))
    return 0


if __name__ == "__main__":
    sys.exit(main())
