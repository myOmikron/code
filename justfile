set dotenv-load

# Run all checks (CI)
ci: fmt-check lint lint-ast test-ast doc test deny

# Type-check the workspace
check:
    cargo check --workspace

# Run tests
test:
    cargo test --workspace

# Run clippy lints
lint:
    cargo clippy --workspace --all-targets -- -D warnings

# Run the ast-grep lints (.ast-grep/rules)
lint-ast:
    ast-grep scan

# Check the frontends' i18n keys and namespaces (CODING_STANDARDS.md, i18n)
lint-i18n:
    python3 tools/check-i18n.py

# Check the ast-grep lints against their test cases (.ast-grep/rule-tests)
test-ast:
    ast-grep test

# Build the docs, failing on broken intra-doc links
doc:
    RUSTDOCFLAGS="-D warnings" cargo doc --locked --workspace --no-deps

# Format code (Rust + TypeScript + TOML)
fmt: fmt-rust fmt-ts fmt-toml

# Format Rust code
fmt-rust:
    cargo +nightly fmt --all

# Format TypeScript code
fmt-ts:
    pnpm -r run format

# Format TOML files
fmt-toml:
    taplo fmt

# Check formatting (Rust + TypeScript + TOML)
fmt-check: fmt-check-rust fmt-check-ts fmt-check-toml

# Check Rust formatting
fmt-check-rust:
    cargo +nightly fmt --all -- --check

# Check TypeScript formatting
fmt-check-ts:
    pnpm -r run format-check

# Check TOML formatting
fmt-check-toml:
    taplo fmt --check

# Run cargo-deny checks
deny:
    cargo deny check

# Build a specific service (release)
build-service name:
    cargo build --release --package {{ name }}

# Make migrations for the given service
make-migrations name:
    cargo run --package {{ name }} -- make-migrations services/{{ name }}/migrations/

# Cut a Release: file the pending Release notes (mtg), commit, signed tag <name>/v<version>; never pushes
release name version:
    bash tools/release.sh {{ name }} {{ version }}

# Which Release Units ship something their latest release doesn't (`git fetch --tags` first), e.g. `just release-tracker --commits`
release-tracker *args:
    python3 tools/release-tracker.py {{ args }}

# Run the Python tests of tools/ (tools/tests; need the full git history and tags, cargo and yq)
test-tools:
    PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tools/tests

# Build Docker image for a service
docker-build name:
    docker build -t {{ name }}:local -f services/{{ name }}/Dockerfile .

# Ship a new mtg card index and release it: fetch, embed, pack, asset image <assets>, pin, Release note, commit, then `release mtg <version>`; never pushes git. Needs SCAN_CACHE on the corpus machine
mtg-index-release assets version:
    bash tools/mtg-index-release.sh {{ assets }} {{ version }}

# Build the mtg scanner asset image (card index + fine-tuned OCR models)
mtg-assets version="local":
    docker build -t ghcr.io/myomikron/mtg/assets:{{ version }} \
        -f frontend/mtg/assets.Dockerfile frontend/mtg/public

# Push the mtg scanner asset image (then pin its tag in frontend/mtg/Dockerfile)
mtg-assets-push version:
    docker push ghcr.io/myomikron/mtg/assets:{{ version }}

# Build the mtg frontend image against a given asset image
mtg-frontend-build version="v2":
    docker build -t mtg-nginx:local -f frontend/mtg/Dockerfile \
        --build-arg MTG_ASSETS_VERSION={{ version }} .

# Build the CI base image
build-ci-image:
    docker build -t apps-ci:local -f tools/ci-image/Dockerfile tools/ci-image

# Run the full CI pipeline inside the CI image, with cache volumes.
# Pass BASE (e.g. origin/main) to scope clippy/test to crates affected by the diff.
run-ci-image base="": build-ci-image
    docker run --rm \
        -v "$(pwd)":/workspace \
        -v apps-ci-cargo-registry:/usr/local/cargo/registry \
        -v apps-ci-cargo-git:/usr/local/cargo/git \
        -v apps-ci-target:/var/cache/cargo-target \
        -v apps-ci-sccache:/var/cache/sccache \
        -e "CI_BASE_REF={{ base }}" \
        --network dev \
        -e TEST_POSTGRES_HOST=test-postgres \
        apps-ci:local

# Operate a dev stack. Everything after the name is passed to docker compose.
# just dev borg-vinculum up -d --build | just dev borg-vinculum down | ... logs -f
dev name +args:
    docker compose -f dev/{{ name }}.yml {{ args }}

# Regenerate a frontend's API clients from its api-clients.json, every such frontend's without a name.
gen-api name="":
    python3 tools/gen-api/gen-api.py {{ name }}

# Run the deck-lab CLI inside the mtg dev stack's graph container.
# just graph ingest | just graph ingest-tags | just graph build-semantics | ...
graph +args:
    docker compose -f dev/mtg.yml exec graph uv run --frozen --extra api --extra solver --extra edhrec deck-lab {{ args }}

# Run the mtg-graph Python checks (same as CI: lint + format + tests)
graph-ci:
    cd services/mtg-graph && uv sync --locked --all-extras && uv run --no-sync ruff check . && uv run --no-sync ruff format --check . && uv run --no-sync pytest

# psql shell in a dev stack's database
db name:
    docker compose -f dev/{{ name }}.yml exec postgres sh -c 'psql -U $POSTGRES_USER $POSTGRES_DB'

# Feed a dev stack's database an sql script, e.g. `just db-run mtg < probe.sql`.
# The same shell as `just db`, without the terminal it insists on: a piped
# script has no tty, and `exec` refuses to run without one unless told.
db-run name:
    docker compose -f dev/{{ name }}.yml exec -T postgres sh -c 'psql -U $POSTGRES_USER -v ON_ERROR_STOP=1 $POSTGRES_DB'

# Operate a prod stack. Everything after the name is passed to docker compose.
# Run this on the host the stack is deployed to — it reads deploy/<name>/.env.
# just prod semmelei pull | just prod semmelei up -d | ... logs -f
prod name +args:
    docker compose -f deploy/{{ name }}/compose.yml {{ args }}

# psql shell in a prod stack's database
prod-db name:
    docker compose -f deploy/{{ name }}/compose.yml exec postgres sh -c 'psql -U $POSTGRES_USER $POSTGRES_DB'

# Dump a prod stack's database (plain sql, gzipped)
prod-db-dump name out=(name + ".sql.gz"):
    docker compose -f deploy/{{ name }}/compose.yml exec -T postgres \
        sh -c 'pg_dump -U $POSTGRES_USER $POSTGRES_DB' | gzip > {{ out }}

# Refresh the vendored AAGUID -> authenticator name list used to name passkeys
update-aaguids:
    python3 tools/update-aaguids.py
