"""
Best-effort attribution of a Unit's reasons to the commits that caused them.

A reason's commits are those in `base..head` (in head, not in base, so
branch-released bases work too) that touched its path, or that changed its
package's entry in the ecosystem's lockfile. Some reasons have no such
commit: a change made only while resolving a merge (merges carry no diff of
their own here), or a package that entered a closure without its own lockfile
entry changing. A reason without commits is still a reason.

One `git log` per compared range and lockfile, cached for every Unit that
shares the range. Standard library plus `git` only.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import replace

from release_units import Commit, PackageReason, PathReason, Reason, Snapshot, git

LOCKFILES = {"cargo": "Cargo.lock", "pnpm": "pnpm-lock.yaml"}

# Commit header in the `git log` output: \x01<sha>\x00<subject>
_HEADER = "--format=%x01%H%x00%s"

# Patch lines that are no lockfile content; they end the current entry.
_PATCH_HEADERS = ("@@", "diff ", "index ", "--- ", "+++ ")

_CARGO_NAME = re.compile(r'^name = "(?P<name>[^"]+)"$')
_CARGO_VERSION = re.compile(r'^version = "(?P<version>[^"]+)"$')


def _cargo_entries(patch: str) -> set[tuple[str, str]]:
    """(name, version) of the Cargo.lock entries whose `version` line a patch adds or removes."""
    entries = set()
    name = None
    for line in patch.splitlines():
        if line.startswith(_PATCH_HEADERS):
            name = None
            continue
        content = line[1:]
        if match := _CARGO_NAME.match(content):
            name = match["name"]
        elif line[:1] in "+-" and name and (match := _CARGO_VERSION.match(content)):
            entries.add((name, match["version"]))
    return entries


# pnpm-lock.yaml (v9) lines naming a version; quotes around scoped names are
# stripped first, peer suffixes `(...)` are no part of the version:
#   packages/snapshots key   `react-toastify@11.2.0(react@19.2.7):`
#   snapshot dependency      `react-toastify: 11.2.0(react@19.2.7)`
#   importer entry key       `react-toastify:` followed by `version: 11.2.0(...)`
_PNPM_KEY = re.compile(r"^(?P<name>@?[^@\s(]+)@(?P<version>[^(:\s]+)")
_PNPM_DEP = re.compile(r"^(?P<name>@?[^:\s]+): (?P<version>[^(\s]+)")
_PNPM_PARENT = re.compile(r"^(?P<name>@?[^:\s]+):$")


def _pnpm_entries(patch: str) -> set[tuple[str, str]]:
    """(name, version) pairs named by the pnpm-lock.yaml lines a patch adds or removes."""
    entries = set()
    parent = None
    for line in patch.splitlines():
        if line.startswith(_PATCH_HEADERS):
            parent = None
            continue
        content = line[1:].strip().replace("'", "")
        if match := _PNPM_PARENT.match(content):
            parent = match["name"]
            continue
        if line[:1] not in "+-":
            continue
        if match := _PNPM_KEY.match(content):
            entries.add((match["name"], match["version"]))
        elif match := _PNPM_DEP.match(content):
            name = parent if match["name"] == "version" and parent else match["name"]
            entries.add((name, match["version"]))
    return entries


_ENTRY_PARSERS = {"cargo": _cargo_entries, "pnpm": _pnpm_entries}


def _commits(out: str) -> Iterable[tuple[Commit, str]]:
    """Split `git log` output in `_HEADER` format into (commit, rest of its entry)."""
    for chunk in out.split("\x01")[1:]:
        header, _, rest = chunk.partition("\n")
        sha, _, subject = header.partition("\x00")
        yield Commit(sha, subject), rest


class History:
    """The commits of compared ranges, cached per range."""

    def __init__(self) -> None:
        self._lock_entries: dict[tuple[str, str, str], list[tuple[Commit, set[tuple[str, str]]]]] = {}
        self._path_commits: dict[tuple[str, str], dict[str, list[Commit]]] = {}

    def _touching(self, base: Snapshot, head: Snapshot, path: str) -> tuple[Commit, ...]:
        """The commits in the range that touched file `path`."""
        key = (base.commit, head.commit)
        if key not in self._path_commits:
            out = git(head.repo, "-c", "core.quotePath=false", "log", "--name-only", "--no-renames",
                      _HEADER, f"{base.commit}..{head.commit}")
            by_path: dict[str, list[Commit]] = {}
            for commit, files in _commits(out):
                for file in files.splitlines():
                    if file:
                        by_path.setdefault(file, []).append(commit)
            self._path_commits[key] = by_path
        return tuple(self._path_commits[key].get(path, ()))

    def _lockfile_commits(
        self, base: Snapshot, head: Snapshot, ecosystem: str,
    ) -> list[tuple[Commit, set[tuple[str, str]]]]:
        """Each commit in the range touching the ecosystem's lockfile, with the (name, version) entries it changed."""
        key = (base.commit, head.commit, ecosystem)
        if key not in self._lock_entries:
            out = git(head.repo, "log", "-p", "--no-renames", _HEADER,
                      f"{base.commit}..{head.commit}", "--", LOCKFILES[ecosystem])
            parse = _ENTRY_PARSERS[ecosystem]
            self._lock_entries[key] = [(commit, parse(patch)) for commit, patch in _commits(out)]
        return self._lock_entries[key]

    def attribute(self, base: Snapshot, head: Snapshot, reasons: Iterable[Reason]) -> list[Reason]:
        """The reasons with their causing commits filled in, best effort."""
        out: list[Reason] = []
        for reason in reasons:
            commits: tuple[Commit, ...] = ()
            if isinstance(reason, PackageReason) and reason.ecosystem in LOCKFILES:
                versions = {(reason.name, v) for v in (reason.old, reason.new) if v}
                commits = tuple(
                    commit for commit, entries in self._lockfile_commits(base, head, reason.ecosystem)
                    if entries & versions
                )
            elif isinstance(reason, PathReason):
                commits = self._touching(base, head, reason.path)
            out.append(replace(reason, commits=commits))
        return out
