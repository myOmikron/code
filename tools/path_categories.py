"""
Path categorization shared by `changed-crates` and `release-tracker`.

A changed file that is not an input of a specific crate or Release Unit is
classified per tool:
  - GLOBAL   -> affects everything Rust (changed-crates: full rebuild)
  - LOCKFILE -> handled by closure comparison (release-tracker only)
  - NOOP     -> known not to matter; ignored
  - None     -> not categorized here; the caller maps it to a crate/Unit or
                treats it as unknown (conservative)

Standard library only.
"""

from __future__ import annotations

import enum
import pathlib
from dataclasses import dataclass

# Workspace-wide inputs of every Rust build, global for both tools.
_RUST_BUILD_GLOBS = (
    ".cargo/**",
    "Cargo.toml",
    "proto/**",
    "rust-toolchain.toml",
)

# CI image and lint config: changed-crates re-checks everything on a change,
# but they never go into an image, so they are noop for release-tracker.
_RUST_CI_GLOBS = (
    ".rustfmt.toml",
    "clippy.toml",
    "deny.toml",
    "tools/ci-image/**",
)

# Files that never affect a Rust build, noop for both tools. Paths below a
# Release Unit's inputs (e.g. `frontend/<name>`) still affect that Unit.
_COMMON_NOOP_GLOBS = (
    "**/*.md",
    ".ast-grep/**",
    ".dockerignore",
    ".editorconfig",
    ".gitea/**",
    ".github/**",
    ".gitignore",
    ".idea/**",
    ".taplo.toml",
    "charts/**",
    "dev/**",
    "docker/**",
    "frontend/**",
    "services/mtg-graph/**",
    "sgconfig.yml",
)


class Category(enum.Enum):
    """How a changed path is treated by a tool."""

    GLOBAL = "global"
    LOCKFILE = "lockfile"
    NOOP = "noop"


@dataclass(frozen=True)
class Classifier:
    """Per-tool glob lists; earlier categories win on overlap."""

    global_globs: tuple[str, ...]
    lockfile_globs: tuple[str, ...]
    noop_globs: tuple[str, ...]

    def classify(self, path: pathlib.PurePath | str) -> Category | None:
        """Classify a repo-relative path, or return None if no glob matches."""
        p = pathlib.PurePath(path)
        for category, globs in (
            (Category.GLOBAL, self.global_globs),
            (Category.LOCKFILE, self.lockfile_globs),
            (Category.NOOP, self.noop_globs),
        ):
            if any(p.full_match(g, case_sensitive=False) for g in globs):
                return category
        return None


# changed-crates: Cargo.lock forces a full rebuild; anything else outside the
# workspace members and the noop list is unknown (full rebuild as well).
CHANGED_CRATES = Classifier(
    global_globs=(*_RUST_BUILD_GLOBS, *_RUST_CI_GLOBS, "Cargo.lock"),
    lockfile_globs=(),
    noop_globs=_COMMON_NOOP_GLOBS,
)

# release-tracker: lockfiles are compared by closure; CI tooling, lint config,
# dev and deploy setup and the shared frontend workspace files never ship.
# The root `package.json` and `pnpm-workspace.yaml` are copied into frontend
# builds, but what they pin shows up in pnpm-lock.yaml.
RELEASE_TRACKER = Classifier(
    global_globs=_RUST_BUILD_GLOBS,
    lockfile_globs=("Cargo.lock", "pnpm-lock.yaml"),
    noop_globs=(
        *_COMMON_NOOP_GLOBS,
        *_RUST_CI_GLOBS,
        "**/.gitattributes",
        "**/justfile",
        "**/openapitools.json",
        "**/package.json",
        ".claude/**",
        ".gitguardian.yaml",
        ".vscode/**",
        "components-atlantis/**",
        "components/**",
        "deploy/**",
        "docs/**",
        "pnpm-workspace.yaml",
        "renovate.json",
        "tools/**",
    ),
)
