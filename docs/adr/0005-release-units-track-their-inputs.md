# 5. Release Units track their inputs

Date: 2026-12-01

## Status

Accepted

## Context

Merging a fix into `main` ships nothing. A **Release Unit** (one `docker/<name>.yaml`, released as tag
`<name>/v<semver>`) only reaches prod after someone tags it with `just release`. A single change to `Cargo.lock`,
`pnpm-lock.yaml` or a Dockerfile base image often concerns several Units at once, and nobody could tell which ones
without digging through dependency trees. Security fixes got merged and some Units silently kept shipping the
vulnerable version.

`changed-crates` treats every `Cargo.lock` change as "rebuild everything". That is fine for CI, but far too coarse to
answer "does this Unit's image differ from its last release?".

## Decision

**Every Release Unit has a set of inputs, and it is affected when they differ between its latest stable release tag
and the ref we look at.** `tools/release-tracker.py` (`just release-tracker`) computes this.

Vocabulary:

| Term | Meaning |
|---|---|
| Release Unit | One `docker/<name>.yaml`, released as tag `<name>/v<semver>` |
| Inputs | Everything that goes into the Unit's images |
| Affected | The inputs differ between the Unit's latest stable release tag and `HEAD` (or another head ref) |

Against `HEAD`, every stable tag counts, including one released from a branch after `HEAD`'s last commit. Against an
explicit head ref, tags that are neither in its history nor older than it are ignored, so a pinned ref gives the same
answer later.

Rules:

- **Precise over coarse.** A lockfile change affects only the Units whose resolved dependency closure contains a
  changed package, not every Unit that has a lockfile.
- **Content over history.** Refs are compared by content, not by the commits between them. A change reverted before
  the release cancels out; a tag released from a branch is compared directly, without merge-base special cases.
- **Inputs are derived from `docker/*.yaml`, without a new config field.** The Unit's own `docker/<name>.yaml` and
  every Dockerfile directory are path inputs (this covers base image bumps and images that are neither Rust nor
  pnpm, like `services/mtg-graph` with its `uv.lock`). A Dockerfile directory with a `Cargo.toml` is a Rust root;
  pnpm importers are the optional `frontends:` list (else `frontend/<name>` if it exists), Dockerfile directories
  with a `package.json`, and the workspace importers they link (`components`, `components-atlantis`). Importer
  directories are path inputs.
- **Rust closures follow normal and build edges** for target `x86_64-unknown-linux-musl`. Dev-dependencies never ship;
  build-dependencies and proc-macros generate code that does. Workspace crates in a closure become path inputs.
- **pnpm closures follow only runtime `dependencies`** (and `optionalDependencies`), never `devDependencies`: bundlers,
  linters and test runners don't end up in the image.
- **Workspace-wide Rust inputs** (`proto/**`, `.cargo/**`, `rust-toolchain.toml`, the root `Cargo.toml`) affect every
  Unit that builds Rust. CI tooling and lint config (`tools/**`, `clippy.toml`, `deny.toml`, `.rustfmt.toml`) never
  go into an image and are no input, although `changed-crates` re-checks everything on some of them. The
  categorization (global / noop / unknown) is shared with `changed-crates` in `tools/path_categories.py`.
- **Unknown files are conservative**: a changed file that is no input of any Unit and in no known category marks
  every Unit affected, so a missing category never hides a needed release.
- **Out of scope**: an upstream re-publish of an image under an unchanged reference (a base image without digest, or
  a re-pushed tag like the mtg scanner assets' `v3`). Without a commit on our side there is no input change to see.

## Consequences

- One security fix in a lockfile flags exactly the Units that ship the fixed package, so releasing all of them is
  cheap and nothing is missed.
- Computing a closure needs the dependency tooling (`cargo`, `yq`) and the crates of both refs; the tool runs
  `cargo tree` in a temporary worktree of the tag.
- A Unit whose image takes a file from outside its inputs (e.g. the root `package.json` and `pnpm-workspace.yaml` a
  frontend Dockerfile copies) is not affected by changes to it; what they pin shows up in `pnpm-lock.yaml`. New such
  dependencies need a rule here, not a silent exception.
- The categorization of unknown files is a maintenance burden: every new top-level file that never ships has to be
  added to the noop list, or every change to it flags all Units.
- Rule changes (what counts as an input) are changes to this ADR.
