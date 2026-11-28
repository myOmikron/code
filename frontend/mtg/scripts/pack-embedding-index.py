"""Packs the vectors of a keyed vector store into the runtime index.

Takes the catalogue (faces.jsonl) in its order, looks each face's vector up in the store that
`scan:embed` writes (scripts/vector-store.ts describes the format), fits a PCA on a sample,
projects every vector to a much smaller dimension, quantises to int8 and writes the files the
app loads. A face without a vector of its current image stops the pack and is listed, unless
--skip-missing leaves such faces out of the index.

The PCA is refit on every pack. The whole index ships as one unit anyway, so a fixed projection
would keep no row stable for any client, and a fit on the catalogue being shipped is the one that
describes it: a new set with a new frame or treatment is part of the variance it keeps.

The quantisation scale is a single global factor, not one per dimension. A per-dimension scale
would represent each vector more accurately but would distort the dot product, because the
squared scale of each dimension would then weight the sum. One factor keeps the integer dot
product proportional to the real one.

Which model, model file, pooling and preprocessing the vectors come from is read from the store's
segment headers and carried into the manifest, which the app checks against what it embeds its
queries with.

Usage: python3 scripts/pack-embedding-index.py (--store DIR | --model M) [--faces F] [--cache DIR]
           [--embeddings DIR] [--dim 128] [--projection pca|identity] [--sample 50000] [--out DIR]
           [--skip-missing]
"""

import argparse
import gzip
import hashlib
import json
import os
import sys
import uuid
import zlib
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
PUBLIC_DATA = HERE.parent / "public" / "data"
HEADER_BYTES = 4096
MAGIC = b"SCANVEC1"


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dim", type=int, default=128, help="target dimension after the projection")
    parser.add_argument(
        "--projection",
        default="pca",
        choices=["pca", "identity"],
        help="identity keeps the raw vectors as they are and needs --dim equal to their length",
    )
    parser.add_argument("--sample", type=int, default=50000, help="vectors used to fit the PCA")
    parser.add_argument("--seed", type=int, default=17)
    parser.add_argument("--store", default=None, help="vector store directory, or its name under --embeddings")
    parser.add_argument("--model", default=None, help="without --store: the one store of this model under --embeddings")
    parser.add_argument(
        "--cache",
        default=os.environ.get("SCAN_CACHE", str(HERE.parent / ".cache" / "scryfall")),
        help="reference cache holding faces.jsonl and the images, or SCAN_CACHE",
    )
    parser.add_argument(
        "--faces", default=os.environ.get("SCAN_FACES"), help="catalogue, or SCAN_FACES; defaults to <cache>/faces.jsonl"
    )
    parser.add_argument(
        "--embeddings",
        default=os.environ.get("SCAN_EMBEDDINGS"),
        help="where stores are looked up, or SCAN_EMBEDDINGS; defaults to <cache>/embeddings",
    )
    parser.add_argument("--out", default=None, help="index directory, defaults to the one the app serves")
    parser.add_argument("--skip-missing", action="store_true", help="leave faces without a vector out of the index")
    # pnpm 12 forwards a literal `--` from `pnpm run scan:pack -- ...`, which argparse rejects.
    return parser.parse_args([arg for arg in sys.argv[1:] if arg != "--"])


def find_store(args):
    """The store directory named by --store or --model."""
    embeddings = Path(args.embeddings) if args.embeddings else Path(args.cache) / "embeddings"
    if args.store:
        path = Path(args.store)
        return path if path.is_dir() else embeddings / args.store
    if not args.model:
        raise SystemExit("--store oder --model angeben")
    found = sorted(p for p in embeddings.glob(f"{args.model}.*") if p.is_dir())
    if len(found) != 1:
        names = [p.name for p in found]
        raise SystemExit(f"{len(found)} Speicher für {args.model} unter {embeddings}, mit --store wählen: {names}")
    return found[0]


def record_dtype(dim):
    return np.dtype(
        [
            ("id", "V16"),
            ("face", "<u4"),
            ("bytes", "<u4"),
            ("mtime", "<i8"),
            ("digest", "V16"),
            ("vector", "<f4", (dim,)),
            ("crc", "<u4"),
        ]
    )


def read_store(path):
    """Every record of every segment whose checksum holds, and the identity they share."""
    segments = sorted(path.glob("*.vec"))
    if not segments:
        raise SystemExit(f"{path} enthält keine Vektoren")
    identity = None
    parts = []
    damaged = 0
    for segment in segments:
        with open(segment, "rb") as handle:
            header = handle.read(HEADER_BYTES)
        if len(header) < HEADER_BYTES or header[:8] != MAGIC:
            raise SystemExit(f"{segment} ist kein Vektorspeicher")
        length = int.from_bytes(header[8:12], "little")
        found = json.loads(header[12 : 12 + length].decode("utf-8"))
        if identity is None:
            identity = found
        elif found != identity:
            raise SystemExit(f"{segment} gehört zu anderen Vektoren als {segments[0]}: {found} statt {identity}")
        dtype = record_dtype(identity["dim"])
        count = (segment.stat().st_size - HEADER_BYTES) // dtype.itemsize
        if count == 0:
            continue
        records = np.memmap(segment, dtype=dtype, mode="r", offset=HEADER_BYTES, shape=(count,))
        raw = records.view(np.uint8).reshape(count, dtype.itemsize)
        intact = np.fromiter((zlib.crc32(row[:-4]) for row in raw), dtype=np.uint32, count=count) == records["crc"]
        damaged += int(count - intact.sum())
        parts.append((records, np.flatnonzero(intact)))
    return identity, parts, damaged


def image_digest(path):
    with open(path, "rb") as handle:
        return hashlib.sha256(handle.read()).digest()[:16]


def resolve(faces, cache, parts):
    """For each face, the segment and record holding a vector of its current image, or None."""
    candidates = {}
    columns = []
    for part, (records, intact) in enumerate(parts):
        ids = records["id"].tobytes()
        faces_of = records["face"].tolist()
        columns.append((records["bytes"].tolist(), records["mtime"].tolist(), records["digest"]))
        for row in intact.tolist():
            candidates.setdefault((ids[16 * row : 16 * row + 16], faces_of[row]), []).append((part, row))
    chosen = []
    for face in faces:
        found = candidates.get((uuid.UUID(face["id"]).bytes, face["face"]))
        path = Path(cache) / face["image"]
        info = path.stat() if found and path.exists() else None
        if info is None:
            chosen.append(None)
            continue
        newest_first = found[::-1]
        pick = next(
            (
                (part, row)
                for part, row in newest_first
                if columns[part][0][row] == info.st_size and columns[part][1][row] == info.st_mtime_ns
            ),
            None,
        )
        if pick is None:
            digest = image_digest(path)
            pick = next(((part, row) for part, row in newest_first if bytes(columns[part][2][row]) == digest), None)
        chosen.append(pick)
    return chosen


def load_faces(path):
    with open(path, encoding="utf-8") as handle:
        return [json.loads(line) for line in handle if line.strip()]


def gather(parts, chosen, dim):
    """The vectors of the chosen records, in catalogue order."""
    vectors = np.empty((len(chosen), dim), dtype=np.float32)
    part_of = np.array([pick[0] for pick in chosen], dtype=np.int64)
    row_of = np.array([pick[1] for pick in chosen], dtype=np.int64)
    for part, (records, _) in enumerate(parts):
        rows = np.flatnonzero(part_of == part)
        if rows.size:
            vectors[rows] = records["vector"][row_of[rows]]
    return vectors


def fit_pca(vectors, dim, sample_size, seed):
    rng = np.random.default_rng(seed)
    take = min(sample_size, vectors.shape[0])
    sample = vectors[rng.choice(vectors.shape[0], size=take, replace=False)].astype(np.float64)
    mean = sample.mean(axis=0)
    centred = sample - mean
    # Covariance eigenvectors via SVD of the centred sample: numerically better behaved than
    # forming the covariance matrix explicitly.
    _, singular, components = np.linalg.svd(centred, full_matrices=False)
    explained = float((singular[:dim] ** 2).sum() / (singular**2).sum())
    return mean.astype(np.float32), components[:dim].astype(np.float32), explained


def main():
    args = parse_args()
    store = find_store(args)
    meta, parts, damaged = read_store(store)
    source_dim = meta["dim"]
    output = Path(args.out) if args.out else PUBLIC_DATA / meta["index"]
    served = HERE.parent / "public" / "models" / meta["modelFile"]
    if served.exists() and hashlib.sha256(served.read_bytes()).hexdigest() != meta["modelSha256"]:
        raise SystemExit(f"{store} wurde mit einem anderen {meta['modelFile']} eingebettet, als {served} ist")

    faces_path = Path(args.faces) if args.faces else Path(args.cache) / "faces.jsonl"
    faces = load_faces(faces_path)
    chosen = resolve(faces, args.cache, parts)
    missing = [face for face, pick in zip(faces, chosen) if pick is None]
    if damaged:
        print(f"{damaged} beschädigte Einträge in {store} übergangen")
    if missing:
        listing = "\n".join(
            f"  {face['id']}/{face['face']} {face['set']} {face['collectorNumber']} {face['name']}" for face in missing[:20]
        )
        more = f"\n  ... und {len(missing) - 20} weitere" if len(missing) > 20 else ""
        if not args.skip_missing:
            raise SystemExit(
                f"{len(missing)} von {len(faces)} Faces ohne Vektor ihres aktuellen Bildes:\n{listing}{more}\n"
                "Erst pnpm run scan:embed, oder --skip-missing lässt sie aus dem Index."
            )
        print(f"{len(missing)} Faces ohne Vektor ausgelassen:\n{listing}{more}")
        faces = [face for face, pick in zip(faces, chosen) if pick is not None]
        chosen = [pick for pick in chosen if pick is not None]

    vectors = gather(parts, chosen, source_dim)
    count = vectors.shape[0]
    output.mkdir(parents=True, exist_ok=True)
    print(f"{count} Vektoren à {source_dim} von {meta['model']} ({meta['modelFile']}), {meta['preprocessing']}")
    print(f"aus {store}")

    if args.projection == "identity":
        if args.dim != source_dim:
            raise SystemExit(f"--projection identity braucht --dim {source_dim}")
        mean = np.zeros(source_dim, dtype=np.float32)
        components = np.eye(source_dim, dtype=np.float32)
        explained = 1.0
        print(f"keine Projektion, {source_dim} Dimensionen")
    else:
        mean, components, explained = fit_pca(vectors, args.dim, args.sample, args.seed)
        print(f"PCA {source_dim} -> {args.dim}, erklärte Varianz {explained * 100:.1f}%")

    projected = (vectors - mean) @ components.T
    norms = np.linalg.norm(projected, axis=1, keepdims=True)
    norms[norms == 0] = 1
    projected /= norms

    scale = 127.0 / float(np.abs(projected).max())
    quantised = np.clip(np.rint(projected * scale), -127, 127).astype(np.int8)

    reconstructed = quantised.astype(np.float32) / scale
    reconstructed /= np.maximum(np.linalg.norm(reconstructed, axis=1, keepdims=True), 1e-9)
    fidelity = float((reconstructed * projected).sum(axis=1).mean())
    print(f"int8-Skala {scale:.2f}, mittlerer Kosinus zum float-Vektor {fidelity:.5f}")

    (output / "vectors.i8").write_bytes(quantised.tobytes())
    projection = np.concatenate([mean.reshape(1, -1), components], axis=0).astype(np.float32)
    (output / "projection.f32").write_bytes(projection.tobytes())

    # Short keys and no image url: the url follows from the id, so storing 111k of them would
    # add megabytes for information the client can derive.
    identity = [
        {
            "i": face["id"],
            "n": face["name"],
            "s": face["set"],
            "S": face["setName"],
            "c": face["collectorNumber"],
            "l": face["lang"],
            "f": face["face"],
            "m": face.get("manaCost") or "",
            "t": face.get("typeLine") or "",
            "k": face.get("colors") or [],
            # Only when it differs: a Japanese card says 暴虐の覇王アスマディ and carries
            # "Vaevictis Asmadi" in its metadata, and the reader sees the former. Stored for the
            # 2% of printings where the two are not the same, so the file grows by that much.
            **({"p": face["printedName"]} if face.get("printedName") and face["printedName"] != face["name"] else {}),
            # Set only for printings that were never sold unfoiled, so the scanner can mark them
            # without asking. Written as a flag rather than the finish list because that is the
            # only question anyone asks of it, and absent when false to keep the file small.
            **({"o": 1} if face.get("finishes") and "nonfoil" not in face["finishes"] else {}),
        }
        for face in faces
    ]
    # mtime=0 rather than gzip's default of "now". The manifest's content hash is taken over these
    # bytes, and a timestamp in the header changes them on every run, so an unchanged catalogue
    # still got a new hash, a new URL and a fresh 85 MB download for everyone who already had it.
    with open(output / "cards.json.gz", "wb") as raw:
        with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as compressed:
            compressed.write(json.dumps(identity, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))

    # Content hash over the three payload files, so the app can request them under a URL that
    # changes whenever their bytes do. Without that the service worker's CacheFirst rule pins
    # whichever index the browser downloaded first, forever, and a rebuilt index never arrives.
    digest = hashlib.blake2b(digest_size=8)
    for name in ("vectors.i8", "projection.f32", "cards.json.gz"):
        digest.update((output / name).read_bytes())

    manifest = {
        "formatVersion": 1,
        "version": digest.hexdigest(),
        # Must match the model's entry in EMBEDDING_MODELS in src/scanner/embedding.ts. The app
        # refuses an index whose vectors were made by a different model, model file or
        # preprocessing than its queries.
        "model": meta["model"],
        "modelFile": meta["modelFile"],
        "pooling": meta["pooling"],
        "preprocessing": meta["preprocessing"],
        "projection": args.projection,
        "sourceDim": source_dim,
        "dim": args.dim,
        "count": count,
        "scale": scale,
        "explainedVariance": explained,
        "quantisationFidelity": fidelity,
        # What the app has to download before it can scan. Written here rather than asked for with
        # HEAD requests at load time: the app needs the total before it starts, to tell someone on
        # a mobile connection what they are agreeing to, and three extra round trips to learn it
        # would be paid on every visit.
        "bytes": {
            name: (output / name).stat().st_size for name in ("projection.f32", "vectors.i8", "cards.json.gz")
        },
    }
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    for name in ("vectors.i8", "projection.f32", "cards.json.gz", "manifest.json"):
        size = (output / name).stat().st_size
        print(f"  {name:18} {size / 1e6:7.2f} MB")


if __name__ == "__main__":
    main()
