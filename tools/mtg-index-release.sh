#!/usr/bin/env bash
# Ships a new mtg card index and releases it: fetches the current Scryfall catalogue, embeds
# the new and changed faces with dhv-embed, packs and self-tests the index, builds and pushes the
# asset image, pins it in the frontend Dockerfile, adds a Release note, commits, then cuts the
# Release through tools/release.sh. Never pushes git. The asset image carries only
# public/data/scan-index-dhv (see frontend/mtg/assets.Dockerfile), so a DINOv2 index left in
# public/data/scan-index is not shipped.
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

# The asset image also carries the fine-tuned OCR models, which no build here produces. A
# checkout without them takes them from the image currently pinned, so the new image ships the
# same models the last Release did. The image is FROM scratch: it is created, never started.
ocr_models=(mtg mtgjpn mtgkor mtgrus mtgzhs mtgzht)
missing=0
for model in "${ocr_models[@]}"; do
    [[ -f "$app/public/tesseract/$model.traineddata.gz" ]] || missing=1
done
if ((missing)); then
    echo "== OCR models from ghcr.io/myomikron/mtg/assets:$current"
    container="$(docker create "ghcr.io/myomikron/mtg/assets:$current" /none)"
    mkdir -p "$app/public/tesseract"
    for model in "${ocr_models[@]}"; do
        docker cp "$container:/tesseract/$model.traineddata.gz" "$app/public/tesseract/" ||
            { docker rm "$container" > /dev/null; fail "$model.traineddata.gz is not in assets:$current"; }
    done
    docker rm "$container" > /dev/null
fi

echo "== scanner models"
pnpm --dir "$app" run --silent scan:assets

echo "== catalogue"
pnpm --dir "$app" run scan:fetch

echo "== index"
pnpm --dir "$app" run scan:embed --parallel 4 --threads 6
pnpm --dir "$app" run scan:pack
pnpm --dir "$app" run scan:selftest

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
