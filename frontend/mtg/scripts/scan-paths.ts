//! Where the scanner's Node tools find the reference cache, the catalogue and the vector stores.
//!
//! Kept apart from `node-scanner.ts`, which loads the model runtime, so the fetcher can share
//! these without it.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The frontend's directory, `frontend/mtg`. */
export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Reads a `--flag value` pair from the command line
 *
 * @param flag
 * @param fallback returned when the flag is absent
 * @returns the value
 */
export function option(flag: string, fallback: string): string {
    const index = process.argv.indexOf(flag);
    return index === -1 ? fallback : process.argv[index + 1];
}

/**
 * The reference cache: `faces.jsonl` and the `images/` it names.
 *
 * `--cache` or `SCAN_CACHE`, so a second checkout can read the 40 GB of images another one
 * already holds instead of downloading them again.
 *
 * @returns the directory
 */
export function cacheDir(): string {
    return option("--cache", process.env.SCAN_CACHE ?? join(root, ".cache", "scryfall"));
}

/**
 * The catalogue a tool works from, `--faces` or `SCAN_FACES`, else `<cache>/faces.jsonl`.
 *
 * Image paths in it stay relative to the cache, so a trimmed copy elsewhere still finds them.
 *
 * @returns the path
 */
export function facesPath(): string {
    return option("--faces", process.env.SCAN_FACES ?? join(cacheDir(), "faces.jsonl"));
}

/**
 * Where vector stores are written and read, `--embeddings` or `<cache>/embeddings`
 *
 * @returns the directory
 */
export function embeddingsDir(): string {
    return option("--embeddings", process.env.SCAN_EMBEDDINGS ?? join(cacheDir(), "embeddings"));
}
