"""
Rust inputs of a Release Unit: the `cargo tree` closures of its root crates.

An image whose Dockerfile directory holds a `Cargo.toml` builds that package,
the root. Its closure follows normal and build edges (dev-dependencies never
reach an image; build-dependencies and proc-macros do) for the image target
`x86_64-unknown-linux-musl`, so platform-specific crates that are never built
for it don't count. Third-party crates become packages (ecosystem `cargo`),
workspace and other path crates become path inputs.

Each root is resolved on its own, like `cargo build --package <root>` in its
Dockerfile, because closures are feature-dependent. `cargo tree` runs in a
temporary worktree of the snapshot (`Snapshot.checkout`).

Standard library plus `git` and `cargo` only.
"""

from __future__ import annotations

import re
import subprocess
import tomllib
from pathlib import Path

from release_units import Inputs, Package, Snapshot, Unit

TARGET = "x86_64-unknown-linux-musl"

# `name vX.Y.Z` followed by `(...)` groups: `(proc-macro)`, `(*)` (deduplicated
# repeat) and the source for non-registry crates (absolute path or git URL).
_LINE_RE = re.compile(r"^(?P<name>\S+) v(?P<version>\S+)(?P<rest>.*)$")
_GROUP_RE = re.compile(r"\(([^)]*)\)")

# (commit, root package) -> closure; several Units share roots and refs.
_CACHE: dict[tuple[str, str], tuple[frozenset[Package], frozenset[str]]] = {}


class CargoError(Exception):
    """`cargo` is missing or `cargo tree` failed, e.g. on a ref whose crates can't be fetched."""


def rust_closure(snapshot: Snapshot, unit: Unit) -> Inputs:
    """The closures of the Unit's root crates: third-party packages and workspace crate dirs."""
    inputs = Inputs()
    for directory in unit.dockerfile_dirs:
        manifest = snapshot.read(f"{directory}/Cargo.toml")
        if manifest is None:
            continue
        packages, paths = _closure(snapshot, tomllib.loads(manifest)["package"]["name"])
        inputs.packages |= packages
        inputs.paths |= paths
        inputs.rust = True
    return inputs


def _closure(snapshot: Snapshot, root: str) -> tuple[frozenset[Package], frozenset[str]]:
    """Run `cargo tree` for one root package at the snapshot, cached."""
    key = (snapshot.commit, root)
    if key not in _CACHE:
        workdir = snapshot.checkout()
        _CACHE[key] = _parse_tree(_cargo_tree(workdir, root), workdir)
    return _CACHE[key]


def _cargo_tree(workdir: Path, root: str) -> str:
    """`cargo tree` output for `root`, one package per line."""
    cmd = [
        "cargo", "tree", "--locked",
        "--package", root,
        "--edges", "normal,build",
        "--target", TARGET,
        "--prefix", "none",
        "--format", "{p}",
    ]
    try:
        proc = subprocess.run(cmd, cwd=workdir, capture_output=True, text=True)
    except FileNotFoundError:
        raise CargoError("cargo not found on PATH") from None
    if proc.returncode != 0:
        raise CargoError(f"cargo tree --package {root}: {proc.stderr.strip()}")
    return proc.stdout


def _parse_tree(output: str, workdir: Path) -> tuple[frozenset[Package], frozenset[str]]:
    """Split `cargo tree --prefix none` output into registry/git packages and repo-relative path crate dirs."""
    packages: set[Package] = set()
    paths: set[str] = set()
    for line in output.splitlines():
        match = _LINE_RE.match(line.strip())
        if not match:
            continue
        groups = [g for g in _GROUP_RE.findall(match["rest"]) if g not in ("proc-macro", "*")]
        source = groups[0] if groups else None
        if source and source.startswith("/"):
            path = Path(source)
            if path.is_relative_to(workdir):
                paths.add(path.relative_to(workdir).as_posix())
                continue
        packages.add(Package("cargo", match["name"], match["version"], source))
    return frozenset(packages), frozenset(paths)
