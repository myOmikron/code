# The card index and the fine-tuned OCR models, which no build can produce: they come from ~450000
# reference scans and hours of training on the machine that holds them. Built and pushed by hand
# with `just mtg-assets`, pinned here so a release records which index it shipped.
ARG MTG_ASSETS_VERSION=v3
FROM ghcr.io/myomikron/mtg/assets:${MTG_ASSETS_VERSION} AS scanner-assets

FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build-frontend

WORKDIR /app

# Make pnpm non-interactive
ENV CI=true

# Node 26 images no longer ship corepack, so pnpm is installed with npm, at the
# version the root package.json's "packageManager" field pins.
COPY ./package.json .
RUN <<EOF
set -e
PNPM_VERSION="$(node -p "require('./package.json').packageManager.replace(/^pnpm@/, '').replace(/\+.*/, '')")"
npm install --global "pnpm@${PNPM_VERSION}"
EOF

# The packages, in a layer of their own. `pnpm fetch` reads the lockfile and
# the workspace file and nothing else, so the layer survives every commit that
# leaves those alone — which is what makes the release cache worth having.
# Fetching into the image is the point: BuildKit does not export `type=cache`
# mounts, so a store kept in one is gone by the next build.
COPY ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
RUN <<EOF
set -e
pnpm config set store-dir /pnpm/store
pnpm fetch
EOF

COPY ./ .

# Ahead of the build, because vite copies public/ into dist/ wholesale. The root .dockerignore
# hides these two directories from the context on purpose: a working copy that happens to have
# them would otherwise stand in for the pinned image and hide the fact that a checkout has
# neither, which is how released images came to ship without a card index.
COPY --from=scanner-assets /data/scan-index-dhv frontend/mtg/public/data/scan-index-dhv
COPY --from=scanner-assets /tesseract frontend/mtg/public/tesseract

# Build context is the repo root: the app is a pnpm workspace member and needs
# the workspace manifest, lockfile, catalogs and the linked `components` package.
# The self-hosted OCR runtime is copied out of the tesseract.js packages into
# public/ (see scripts/setup-ocr-assets.mjs) — the app never talks to a CDN.
# `--trust-lockfile`: `pnpm fetch` above already checked this lockfile against
# the supply-chain policies online; offline the check lacks the full metadata.
RUN <<EOF
set -e
pnpm install --frozen-lockfile --offline --trust-lockfile
pnpm --dir frontend/mtg run ocr:assets
EOF

# The semver of the `mtg/v*` tag being released, handed down by
# release-docker.yaml. Left empty by any other build, in which case vite falls
# back to package.json — see the comment there. Declared this late on purpose:
# it changes with every release and would otherwise invalidate the steps above.
ARG APP_VERSION

RUN <<EOF
set -e
pnpm --dir frontend/mtg run build
mv frontend/mtg/dist /frontend
find /frontend -type f -size +1k \( -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.html' \
    -o -name '*.json' -o -name '*.svg' -o -name '*.wasm' -o -name '*.i8' \) -exec gzip -9 -k -n {} +
EOF


FROM nginx:1.31.11@sha256:b7045cf4e8f06ed868be035be6769cf74868104a44c0f137edb65385c9ebbae1 AS final

COPY frontend/mtg/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build-frontend /frontend /usr/share/nginx/html
