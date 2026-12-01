# code

Home of a handful of self-hosted web apps: **mtg**, a Magic: The Gathering
collection manager with a card scanner, deck advisor and tournament organizer;
**semmelei**, the pre-order shop of a neighbourhood-help association;
**bnv-manager-v2**, which manages clubs and their mailboxes; and
**home-automation**, the household's home automation.

They share one way of being built. Each app is a Rust backend (galvyn, rorm on
Postgres) with a React frontend in front of it. They sign people in through
the shared `galvyn-identity` library: mtg and semmelei with passkeys, no
passwords, plus Google login on mtg; home-automation only through the
household's own OpenID provider. Services talk to each other over NATS with
protobuf payloads; mtg and semmelei, for example, send mail by publishing a
message that `mail-gateway` delivers. Every release is a git tag that builds
Docker images and rolls them out to the production host.

## What lives here

### Services (`services/`)

| Service           | What it does                                                                                      | Frontend                   |
| ----------------- | ------------------------------------------------------------------------------------------------- | -------------------------- |
| `mtg`             | Magic: The Gathering collections, decks, tournaments and a card scanner                           | `frontend/mtg`             |
| `mtg-graph`       | Graph-backed Commander deck advisor for mtg (Python, FastAPI, Neo4j)                              | via `frontend/mtg`         |
| `semmelei`        | Pre-order shop of a neighbourhood-help association: customers order bakery goods for a pickup day | `frontend/semmelei`        |
| `bnv-manager-v2`  | Manages clubs, their accounts and Mailcow mailboxes; acts as an OIDC provider                     | `frontend/bnv-manager-v2`  |
| `home-automation` | Home automation of the household; presses the wall switches through Node-RED                      | `frontend/home-automation` |
| `mail-gateway`    | Delivers `mail.>` NATS messages via SMTP; producers render the mail, the gateway only sends it    | none                       |

Each Rust service is its own crate with a multi-stage `Dockerfile` and its rorm
migrations in `migrations/`. Services that have a domain vocabulary keep it in
their `GLOSSARY.md`; `GLOSSARY-MAP.md` links them all.

### Shared code

| Path                           | Contents                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `libs/service-bootstrap`       | Startup boilerplate: config loading, tracing/OpenTelemetry, NATS, OpenAPI    |
| `libs/service-bootstrap-build` | `build.rs` helper that compiles the protobuf definitions                     |
| `libs/galvyn-identity`         | Login for all services: passkeys (WebAuthn) and OIDC                         |
| `libs/nats-subjects`           | The NATS subject and stream names, in one place                              |
| `libs/mailcow`                 | Client for the Mailcow API                                                   |
| `libs/sqlx-sqlite`             | Empty stub that works around a dependency resolver issue, see its README     |
| `proto/`                       | Protobuf messages and gRPC services, by domain (`proto/<domain>/v1/`)        |
| `components/`                  | Shared React component library used by the frontends, except home-automation |
| `components-atlantis/`         | Ancient console look (Stargate Atlantis) used by home-automation             |

### Frontends (`frontend/`)

One app per service: TypeScript, React, Vite, TanStack Router, Tailwind.
`frontend/example` is the template for new apps. API clients are generated
from each backend's OpenAPI spec (`just gen-api`), never written by hand.

### Running and shipping

| Path       | Contents                                                                              |
| ---------- | ------------------------------------------------------------------------------------- |
| `dev/`     | Docker compose dev stacks: `dev/infra.yml` (Postgres, NATS, ...) plus one per service |
| `deploy/`  | Production compose stacks and the deploy script, see `deploy/README.md`               |
| `docker/`  | Release manifests: which images a service tag builds and pushes to ghcr.io            |
| `tools/`   | Developer and CI tooling: API generation, release script, CI image, lint helpers      |
| `.github/` | GitHub Actions workflows                                                              |

### Documentation

- `CODING_STANDARDS.md`: the rules a review checks
- `docs/adr/`: architecture decisions that span services; service-specific ones
  live in `services/<name>/docs/adr/`
- `GLOSSARY-MAP.md`: entry point to the per-service glossaries
- `CLAUDE.md`: conventions in detail (written for the coding agent, but just as
  useful for people)

## Getting started

You need Rust (nightly for `rustfmt`), Node with pnpm, Docker and
[just](https://github.com/casey/just).

```sh
pnpm install                          # frontend dependencies for all apps
just dev infra up -d                  # shared infrastructure
just dev mtg up -d --build            # a service's dev stack, served on http://localhost
just ci                               # all Rust checks, as CI runs them
just --list                           # every other recipe
```

## Releasing

Tags look like `<service>/v<semver>`. `just release <service> <version>` creates
the tag on a clean `main`; pushing it builds the images listed in
`docker/<service>.yaml` and rolls them out to every stack in `deploy/` that
uses them.
`just release-tracker` lists the services whose images changed since their
latest release, e.g. after a dependency security fix.
