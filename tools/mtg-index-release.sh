#!/usr/bin/env bash
# Ships a new mtg card index and releases it: fetches the current Scryfall catalogue, embeds
# the new and changed faces for every shipped model, packs and self-tests both indexes, builds
# and pushes the asset image, pins it in the frontend Dockerfile, adds a Release note, commits,
# then cuts the Release through tools/release.sh. Never pushes git.
#
# Has to run on the machine that holds the reference corpus: point SCAN_CACHE at it (and
# SCAN_EMBEDDINGS, if the vector stores live elsewhere than <cache>/embeddings).
#
# Usage: tools/mtg-index-release.sh <assets-version> <app-version>, e.g. v3 0.74.0

set -euo pipefail

assets="${1:?usage: mtg-index-release.sh <assets-version> <app-version>}"
version="${2:?usage: mtg-index-release.sh <assets-version> <app-version>}"
version="${version#v}"

fail() {
    echo "mtg-index-release: $*" >&2
    exit 1
}

cd "$(git rev-parse --show-toplevel)"
app=frontend/mtg
dockerfile="$app/Dockerfile"
fragment="$app/release-notes/unreleased/card-index-$assets.yaml"

# The same preconditions as tools/release.sh, checked before an hour of work rather than after.
[[ "$assets" =~ ^v[0-9]+$ ]] || fail "$assets is not an asset version like v3"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "$version is not a major.minor.patch version"
[[ -z "$(git status --porcelain)" ]] || fail "the working tree is dirty"
[[ "$(git branch --show-current)" == "main" ]] || fail "not on main"
git fetch --quiet origin main
[[ "$(git rev-list --count HEAD..origin/main)" == "0" ]] || fail "main is behind origin/main"
if git rev-parse --quiet --verify "refs/tags/mtg/v$version" > /dev/null; then
    fail "mtg/v$version already exists"
fi
current="$(sed -n 's/^ARG MTG_ASSETS_VERSION=//p' "$dockerfile")"
[[ -n "$current" ]] || fail "no MTG_ASSETS_VERSION pin in $dockerfile"
[[ "$current" != "$assets" ]] || fail "$dockerfile already pins $assets"

# The asset image also carries the fine-tuned OCR models, which no build here produces.
for model in mtg mtgjpn mtgkor mtgrus mtgzhs mtgzht; do
    [[ -f "$app/public/tesseract/$model.traineddata.gz" ]] || fail "$app/public/tesseract/$model.traineddata.gz is missing"
done

echo "== scanner models"
pnpm --dir "$app" run --silent scan:assets

echo "== catalogue"
pnpm --dir "$app" run scan:fetch

for model in dinov2-small dhv-embed; do
    echo "== $model"
    pnpm --dir "$app" run scan:embed -- --model "$model" --parallel 4 --threads 6
    pnpm --dir "$app" run scan:pack -- --model "$model"
    pnpm --dir "$app" run scan:selftest -- --model "$model"
done

echo "== asset image $assets"
just mtg-assets "$assets"
just mtg-assets-push "$assets"

sed -i "s/^ARG MTG_ASSETS_VERSION=.*/ARG MTG_ASSETS_VERSION=$assets/" "$dockerfile"
cat > "$fragment" << 'EOF'
kind: improved
de: Der Scanner erkennt die Karten der neuesten Sets.
en: The scanner recognises cards from the newest sets.
EOF
git add "$dockerfile" "$fragment"
git commit --quiet -m "mtg: card index $assets"

bash tools/release.sh mtg "$version"
