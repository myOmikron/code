# Scanner index

The scanner searches a packed index of dhv-embed reference vectors (`public/data/scan-index-dhv`),
built in three steps:

| Step | Command | Writes |
| --- | --- | --- |
| fetch | `pnpm run scan:fetch` | Scryfall bulk files, `images/`, `faces.jsonl` in the cache |
| embed | `pnpm run scan:embed` | a vector store under the embeddings directory |
| pack | `pnpm run scan:pack` | `public/data/scan-index-dhv/` (PCA, int8, `cards.json.gz`, manifest) |

`pnpm run scan:selftest` then embeds sample reference images and expects each to find itself;
`pnpm run scan:verify <photos> <truth> --recall-only` measures recall on photographed cards.
`--model-file F` runs another export of the model (the index manifest records which one it was
built with).

## Where things live

- **Cache** (`--cache` or `SCAN_CACHE`, default `.cache/scryfall`): bulk files, ~35 GB of images,
  `faces.jsonl`. A second checkout points `SCAN_CACHE` at the first one's cache.
- **Catalogue** (`--faces` or `SCAN_FACES`, default `<cache>/faces.jsonl`): one line per face:
  every paper face of `default_cards`, then the scanned printings of ko, zht, ru, pt, zhs, it,
  es, de, fr and ja from `all_cards` (front face only), 450,623 faces as of August 2026. The
  rules are in `scan-catalogue.ts`. Its order means nothing.
- **Vector stores** (`--embeddings` or `SCAN_EMBEDDINGS`, default `<cache>/embeddings`): one
  directory per model, preprocessing and model file, e.g. `dhv-embed.bilinear448x320.mtg_embed_fp32`.

## Vector store

`vector-store.ts` describes the format. In short: vectors are keyed by Scryfall id and face
index and carry the sha256 of the image they were made from, so a face is embedded again
exactly when its image changed. Every segment header names the model, the model file's sha256,
the preprocessing, pooling and dimension, and a store refuses to be opened for anything else.
Each run appends a new segment; an interrupted run leaves at most a partial record that readers
skip, and a rerun embeds what is still missing.

`scan:embed` reports what the store holds for the catalogue: present, new, image changed, without
image, orphaned (vectors of faces no longer in the catalogue, kept until `--prune`). Options:

- `--parallel 4 --threads 6`: four processes over disjoint shards (by id), for a full build
- `--dry-run`: only report
- `--prune`: rewrite the store with exactly the catalogue's vectors
- `--verify-images`: hash every image instead of trusting size and mtime
- `--limit N`: embed at most N faces this run

`scan:pack` takes the catalogue in its order and looks every vector up by identity. A face
without a vector of its current image stops it with a list; `--skip-missing` leaves such faces
out of the index instead.

The PCA is refit on every pack. The whole index ships as one download, so a fixed projection
would keep nothing stable for clients, and it measured no better. On the 145 test photos, dhv
printing@20 is 135 for the shipped refit, 132 with the projection fitted before the newest set was
added, and 132 for a refit over the same faces in another order. The last one shows that the PCA's
50,000-row sample alone moves the result by about three photos, which is more than the choice of
projection does. The sample is drawn by row, so a reordered catalogue packs to a slightly
different index even when its faces and vectors are the same.

## New set release

1. `pnpm run scan:fetch`. Downloads the current bulk files, the new images and every image
   Scryfall replaced, and rewrites `faces.jsonl`.
2. `pnpm run scan:embed`. Only the new and changed faces are embedded: a set of ~2,000 faces in
   six languages takes about a minute.
3. `pnpm run scan:pack`.
4. `pnpm run scan:selftest`; for a recall check, `scan:verify --recall-only` on the photo sets.
5. Ship the assets: `just mtg-assets vN`, `just mtg-assets-push vN`, set
   `ARG MTG_ASSETS_VERSION=vN` in `frontend/mtg/Dockerfile`, commit with a Release note fragment
   (`release-notes/README.md`), and release with `just release mtg <version>`.

The asset image takes `public/data/scan-index-dhv` and nothing else from `public/data`
(`frontend/mtg/assets.Dockerfile`), and the app build copies only that directory out of it. A
`public/data/scan-index` left from the DINOv2 scanner is therefore never shipped again, from any
asset image; it can be deleted, together with `public/models/dinov2-small.onnx`.

All of this, from fetch to the signed tag, is one command on a clean, up-to-date `main` of the
machine that holds the corpus:

```sh
SCAN_CACHE=/path/to/.cache/scryfall just mtg-index-release v3 0.74.0
```

It refuses to start on a dirty or outdated `main`, an existing tag or an asset version already
pinned, embeds and packs the index, stops on a failed self-test, pushes the asset image, pins it,
adds a Release note, commits and runs `just release mtg <version>`. It never pushes git; it prints
the `git push origin main mtg/v<version>` to run.

## Full build

The same commands from an empty cache, with `--parallel 4 --threads 6` on `scan:embed`: some
hours of downloads (450k images) and about an hour of embedding on 24 cores.

## Converting a row-ordered vector file

Vector files of the old builder (`<model>.<slug>.f32`, one row per line of the `faces.jsonl` they
were built against) convert without inference:

```sh
pnpm run scan:embed --import-rows .cache/embeddings/dhv-embed.bilinear.mtg_embed_fp32.f32 --dry-run
```

It refuses a file whose row count or sidecar disagrees with the catalogue, embeds ~100 sampled
rows again and refuses unless all agree, and leaves out images modified after the file was
written. `--dry-run` stops after the conversion.
