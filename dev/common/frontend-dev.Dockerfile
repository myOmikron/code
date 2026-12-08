FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c

WORKDIR /app

RUN <<EOF
set -e
apt-get update
apt-get install -y --no-install-recommends default-jre-headless
rm -rf /var/lib/apt/lists/*
EOF

# Make pnpm non-interactive
ENV CI=true

# The compose files run this container as 1000:1000 (the `node` user, which
# matches the host uid) so everything it writes into the bind-mounted workspace
# — node_modules, .vite, generated api clients — stays owned by the developer.
# The pnpm home and the home directory therefore have to live outside root's home
# and be writable by it.
ENV HOME=/home/node
ENV PNPM_HOME=/opt/pnpm

# Node 26 images no longer ship corepack, so pnpm is installed with npm, at the
# version the root package.json's "packageManager" field pins.
COPY package.json .
RUN <<EOF
set -e
PNPM_VERSION="$(node -p "require('./package.json').packageManager.replace(/^pnpm@/, '').replace(/\+.*/, '')")"
npm install --global "pnpm@${PNPM_VERSION}"
mkdir -p "${PNPM_HOME}"
chown -R 1000:1000 "${PNPM_HOME}" "${HOME}"
EOF

EXPOSE 5173

# The workspace is bind-mounted at /app by the dev compose file.
# FRONTEND selects which frontend/<name> to serve.
ENV FRONTEND=example
CMD ["sh", "-c", "pnpm install && pnpm --dir frontend/${FRONTEND} run dev"]
