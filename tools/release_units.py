"""
Release Units, their inputs, and how two refs of a Unit are compared.

Vocabulary (docs/adr/0005-release-units-track-their-inputs.md):
  - Release Unit: one `docker/<name>.yaml`, released as tag `<name>/v<semver>`
  - Inputs: everything that goes into the Unit's images
  - Affected: the inputs differ between the Unit's base (its latest stable
    release tag) and the head ref

Inputs are gathered by collectors: functions `(Snapshot, Unit) -> Inputs`
that `release-tracker.py` runs at both refs. A collector adds path inputs
(directories or files compared by content) and/or third-party packages
(compared as sets). `dockerfile_dirs` is the basic one; the closure
collectors live in `release_inputs_<ecosystem>.py`.

Standard library plus `git` only.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import tempfile
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from functools import cached_property
from pathlib import Path, PurePosixPath

from path_categories import RELEASE_TRACKER, Category


# `<name>/v<major>.<minor>.<patch>[suffix]`, the tag format release-docker.yaml triggers on.
TAG_RE = re.compile(r"^(?P<unit>.+)/v(?P<major>\d+)\.(?P<minor>\d+)\.(?P<patch>\d+)(?P<suffix>.*)$")


class GitError(Exception):
    """A git command failed, e.g. on an unreadable ref."""


def git(repo: Path, *args: str) -> str:
    """Run a git command in `repo`, raising GitError with its stderr on failure."""
    proc = subprocess.run(["git", *args], cwd=repo, capture_output=True, text=True)
    if proc.returncode != 0:
        raise GitError(f"git {' '.join(args)}: {proc.stderr.strip()}")
    return proc.stdout


class Snapshot:
    """One commit of the repo, read through git without checking it out."""

    def __init__(self, repo: Path, commit: str) -> None:
        self.repo = repo
        self.commit = commit
        self._changed: dict[str, list[str]] = {}
        self._worktree: Path | None = None

    @cached_property
    def files(self) -> frozenset[str]:
        """Every file path in the commit's tree."""
        out = git(self.repo, "ls-tree", "-r", "-z", "--name-only", self.commit)
        return frozenset(p for p in out.split("\0") if p)

    def exists(self, path: str) -> bool:
        """Whether `path` is a file in the commit."""
        return path in self.files

    def is_dir(self, path: str) -> bool:
        """Whether `path` is a directory in the commit, i.e. holds a file."""
        prefix = path.rstrip("/") + "/"
        return any(p.startswith(prefix) for p in self.files)

    def read(self, path: str) -> str | None:
        """The content of file `path`, or None if it doesn't exist in the commit."""
        if not self.exists(path):
            return None
        return git(self.repo, "show", f"{self.commit}:{path}")

    def changed_since(self, base: Snapshot) -> list[str]:
        """Files whose content differs from `base` (reverted changes cancel out)."""
        if base.commit not in self._changed:
            out = git(self.repo, "diff", "--no-renames", "--name-only", "-z", base.commit, self.commit)
            self._changed[base.commit] = sorted(p for p in out.split("\0") if p)
        return self._changed[base.commit]

    def checkout(self) -> Path:
        """A temporary detached worktree of the commit, created on first use; `close` removes it."""
        if self._worktree is None:
            tmp = Path(tempfile.mkdtemp(prefix="release-tracker-")).resolve()
            try:
                git(self.repo, "worktree", "add", "--detach", "--quiet", str(tmp / "tree"), self.commit)
            except GitError:
                shutil.rmtree(tmp, ignore_errors=True)
                raise
            self._worktree = tmp / "tree"
        return self._worktree

    def close(self) -> None:
        """Remove the temporary worktree, if any."""
        if self._worktree is None:
            return
        tmp, self._worktree = self._worktree.parent, None
        try:
            git(self.repo, "worktree", "remove", "--force", str(tmp / "tree"))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
            git(self.repo, "worktree", "prune")

    @cached_property
    def crate_dirs(self) -> frozenset[str]:
        """Directories below the root holding a `Cargo.toml` (workspace crates and path crates)."""
        return frozenset(
            str(PurePosixPath(p).parent) for p in self.files
            if p.endswith("/Cargo.toml")
        )


@dataclass(frozen=True)
class Unit:
    """A Release Unit as defined by `docker/<name>.yaml`."""

    name: str
    dockerfile_dirs: tuple[str, ...]
    """Image name -> Dockerfile directory values of the `dockerfiles:` map."""
    frontends: tuple[str, ...]
    """The `frontends:` list; empty when the file has none."""


def parse_unit(name: str, text: str) -> Unit:
    """Parse a `docker/<name>.yaml`.

    Hand-rolled to stay stdlib-only: the files are top-level keys holding a
    flat `key: value` map (`dockerfiles:`) or a `- item` list (`frontends:`,
    `changelogs:`), plus comments.
    """
    blocks: dict[str, list[str]] = {}
    current: list[str] | None = None
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].rstrip()
        if not line:
            continue
        if not line[0].isspace():
            current = blocks.setdefault(line.strip().removesuffix(":"), [])
            continue
        if current is None:
            continue
        item = line.strip()
        if item.startswith("- "):
            current.append(item[2:].strip())
        else:
            _, _, value = item.partition(":")
            if value.strip():
                current.append(value.strip())
    return Unit(
        name=name,
        dockerfile_dirs=tuple(blocks.get("dockerfiles", ())),
        frontends=tuple(blocks.get("frontends", ())),
    )


def units_at(snapshot: Snapshot) -> list[Unit]:
    """The Release Units defined by the snapshot's `docker/*.yaml`, sorted by name."""
    units = []
    for path in sorted(snapshot.files):
        p = PurePosixPath(path)
        if p.parent == PurePosixPath("docker") and p.suffix == ".yaml":
            units.append(parse_unit(p.stem, snapshot.read(path) or ""))
    return sorted(units, key=lambda u: u.name)


@dataclass(frozen=True)
class Package:
    """A resolved third-party package, e.g. one Cargo.lock or pnpm-lock.yaml entry."""

    ecosystem: str
    """`cargo` or `pnpm`."""
    name: str
    version: str
    source: str | None = None
    """Where it comes from when that's part of its identity (registry, git URL)."""


@dataclass
class Inputs:
    """What a collector found for one Unit at one ref."""

    paths: set[str] = field(default_factory=set)
    """Repo-relative directories or files; any content change below them affects the Unit."""
    packages: set[Package] = field(default_factory=set)
    """Third-party packages that go into the Unit's images."""
    rust: bool = False
    """Whether the Unit builds Rust, so workspace-wide Rust inputs (GLOBAL) affect it."""

    def update(self, other: Inputs) -> None:
        """Add `other`'s inputs to these."""
        self.paths |= other.paths
        self.packages |= other.packages
        self.rust |= other.rust


Collector = Callable[[Snapshot, Unit], Inputs]


def dockerfile_dirs(snapshot: Snapshot, unit: Unit) -> Inputs:
    """The Unit's `docker/<name>.yaml` and every Dockerfile directory are path inputs.

    A Dockerfile directory with a Cargo.toml makes it a Rust Unit. Releasing
    only pushes a tag, it never rewrites the manifest.
    """
    return Inputs(
        paths={f"docker/{unit.name}.yaml", *unit.dockerfile_dirs},
        rust=any(snapshot.exists(f"{d}/Cargo.toml") for d in unit.dockerfile_dirs),
    )


@dataclass(frozen=True)
class Commit:
    """A commit that caused a reason."""

    sha: str
    subject: str

    def to_json(self) -> dict:
        """The `--json` representation."""
        return {"sha": self.sha, "subject": self.subject}

    def short(self) -> str:
        """One-line description for the table."""
        return f"{self.sha[:9]} {self.subject}"


@dataclass(frozen=True)
class PathReason:
    """A changed file that affects the Unit."""

    path: str
    category: str
    """`input` (below a path input), `global` (workspace-wide Rust input) or `unknown` (conservative)."""
    commits: tuple[Commit, ...] = ()
    """Best effort: the commits in the compared range that touched the path."""

    def to_json(self) -> dict:
        """The `--json` representation."""
        return {"kind": "path", "path": self.path, "category": self.category,
                "commits": [c.to_json() for c in self.commits]}

    def short(self) -> str:
        """One-line description for the table."""
        return self.path if self.category == "input" else f"{self.path} ({self.category})"


@dataclass(frozen=True)
class PackageReason:
    """A third-party package that was bumped, added (`old` None) or removed (`new` None)."""

    ecosystem: str
    name: str
    old: str | None
    new: str | None
    commits: tuple[Commit, ...] = ()
    """Best effort: the commits in the compared range that changed the package's lockfile entry."""

    def to_json(self) -> dict:
        """The `--json` representation."""
        return {"kind": "package", "ecosystem": self.ecosystem, "name": self.name,
                "old": self.old, "new": self.new,
                "commits": [c.to_json() for c in self.commits]}

    def short(self) -> str:
        """One-line description for the table."""
        return f"{self.ecosystem} {self.name} {self.old or '(added)'} -> {self.new or '(removed)'}"


Reason = PathReason | PackageReason


def collect(collectors: Iterable[Collector], snapshot: Snapshot, unit: Unit) -> Inputs:
    """Run every collector for the Unit at one ref and merge their inputs."""
    inputs = Inputs()
    for collector in collectors:
        inputs.update(collector(snapshot, unit))
    return inputs


def _below(path: str, roots: Iterable[str]) -> bool:
    """Whether `path` is one of `roots` or inside one of them."""
    return any(path == r or path.startswith(r.rstrip("/") + "/") for r in roots)


def path_reasons(changed: Iterable[str], inputs: Inputs, crate_dirs: frozenset[str]) -> list[PathReason]:
    """Changed files that affect a Unit with these inputs, own inputs first.

    Path inputs win over the shared categorization (whose noop list holds
    e.g. `frontend/**`). Lockfiles are left to the package comparison. Files
    in a workspace crate that is no path input belong to some other crate and
    are decided by the closures, so they are not unknown.
    """
    reasons: list[PathReason] = []
    for path in changed:
        if _below(path, inputs.paths):
            reasons.append(PathReason(path, "input"))
            continue
        category = RELEASE_TRACKER.classify(path)
        if category is Category.GLOBAL:
            if inputs.rust:
                reasons.append(PathReason(path, "global"))
        elif category is None and not _below(path, crate_dirs):
            reasons.append(PathReason(path, "unknown"))
    order = {"input": 0, "global": 1, "unknown": 2}
    return sorted(reasons, key=lambda r: (order[r.category], r.path))


def package_reasons(base: set[Package], head: set[Package]) -> list[PackageReason]:
    """Package differences, grouped per (ecosystem, name).

    A name with exactly one version gone and one new is a bump; anything else
    is reported as separate removals and additions.
    """
    gone: dict[tuple[str, str], list[str]] = {}
    new: dict[tuple[str, str], list[str]] = {}
    for pkg in base - head:
        gone.setdefault((pkg.ecosystem, pkg.name), []).append(pkg.version)
    for pkg in head - base:
        new.setdefault((pkg.ecosystem, pkg.name), []).append(pkg.version)
    reasons = []
    for key in sorted(gone.keys() | new.keys()):
        olds, news = sorted(gone.get(key, [])), sorted(new.get(key, []))
        if len(olds) == 1 and len(news) == 1:
            reasons.append(PackageReason(*key, olds[0], news[0]))
        else:
            reasons += [PackageReason(*key, v, None) for v in olds]
            reasons += [PackageReason(*key, None, v) for v in news]
    return reasons


def compare(collectors: Iterable[Collector], unit: Unit, base: Snapshot, head: Snapshot) -> list[Reason]:
    """Why the Unit's inputs differ between `base` and `head`; empty when they don't."""
    collectors = list(collectors)
    at_base = collect(collectors, base, unit)
    at_head = collect(collectors, head, unit)
    union = Inputs()
    union.update(at_base)
    union.update(at_head)
    crate_dirs = base.crate_dirs | head.crate_dirs
    return [
        *package_reasons(at_base.packages, at_head.packages),
        *path_reasons(head.changed_since(base), union, crate_dirs),
    ]
