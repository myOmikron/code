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

# Build context is the repo root: the app is a pnpm workspace member and needs
# the workspace manifest, lockfile, catalogs and the linked `components-atlantis` package.
# `--trust-lockfile`: `pnpm fetch` above already checked this lockfile against
# the supply-chain policies online; offline the check lacks the full metadata.
RUN <<EOF
set -e
pnpm install --frozen-lockfile --offline --trust-lockfile
pnpm --dir frontend/home-automation run build
mv frontend/home-automation/dist /frontend
EOF


FROM nginx:1.31.10@sha256:a786635fd3c7b9a57ea089ab1c0713e510f3b548b65fe699ce3d59e4a926b37e AS final

COPY --from=build-frontend /frontend /usr/share/nginx/html
COPY frontend/home-automation/nginx.conf /etc/nginx/conf.d/default.conf
