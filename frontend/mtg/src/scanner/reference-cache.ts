import type { RgbaImage } from "./card-detect";
import type { IndexedPrinting } from "./embedding-index";
import { describeCard, type CardFeatures } from "./feature-verify";
import { loadReferenceImage } from "./reference-images";

/** A reference and its reusable geometric features. */
export type CachedReference = { image: RgbaImage; features: CardFeatures };
// About 41 MiB of decoded pixels, plus descriptors. A long scanning session must not
// retain one 1.3 MB image for every candidate it has ever considered.
const MAX_REFERENCES = 32;
const DOWNLOAD_BUDGET = 2500;
const CONCURRENCY = 3;
const cache = new Map<string, CachedReference>();
/** Prefetches still running, so verification joins one instead of downloading the image twice. */
const inflight = new Map<string, Promise<CachedReference | null>>();

/**
 * The cache key of a printing's face
 *
 * @param printing the printing
 * @returns its key
 */
const keyOf = (printing: IndexedPrinting): string => `${printing.id}/${printing.face}`;

/**
 * Downloads and describes one reference, keeping it in the cache
 *
 * @param printing the printing to fetch
 * @param signal aborts the download
 * @returns the reference, null when the image is unavailable
 */
async function fetchReference(printing: IndexedPrinting, signal: AbortSignal): Promise<CachedReference | null> {
    const image = await loadReferenceImage(printing.id, printing.face, signal);
    if (!image) return null;
    const entry = { image, features: await describeCard(image) };
    cache.set(keyOf(printing), entry);
    while (cache.size > MAX_REFERENCES) cache.delete(cache.keys().next().value!);
    return entry;
}

/**
 * Load a shortlist with bounded parallel downloads; failures are retried on later frames.
 *
 * @param printings
 * @returns references in shortlist order, or null for unavailable images
 */
export async function loadReferences(printings: IndexedPrinting[]): Promise<(CachedReference | null)[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_BUDGET);
    const results: (CachedReference | null)[] = Array(printings.length).fill(null);
    let next = 0;
    try {
        await Promise.all(
            Array.from({ length: Math.min(CONCURRENCY, printings.length) }, async () => {
                while (next < printings.length) {
                    const index = next++;
                    const printing = printings[index];
                    const key = keyOf(printing);
                    const known = cache.get(key);
                    if (known) {
                        cache.delete(key);
                        cache.set(key, known);
                        results[index] = known;
                        continue;
                    }
                    const pending = inflight.get(key);
                    const prefetched = pending ? await pending : null;
                    if (prefetched) {
                        results[index] = prefetched;
                        continue;
                    }
                    if (controller.signal.aborted) continue;
                    results[index] = await fetchReference(printing, controller.signal);
                }
            }),
        );
        return results;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Starts downloading references ahead of verification, without waiting for them.
 *
 * Bounded like {@link loadReferences}: three at a time, abandoned after the same budget. A
 * failure only means verification downloads that image itself.
 *
 * @param printings the candidates likely to be verified next
 * @returns settles once every started download has
 */
export function prefetchReferences(printings: IndexedPrinting[]): Promise<void> {
    const wanted = printings.filter((printing) => !cache.has(keyOf(printing)) && !inflight.has(keyOf(printing)));
    if (wanted.length === 0) return Promise.resolve();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_BUDGET);
    let next = 0;
    const lane = async () => {
        while (next < wanted.length && !controller.signal.aborted) {
            const printing = wanted[next++];
            const key = keyOf(printing);
            if (cache.has(key) || inflight.has(key)) continue;
            const job = fetchReference(printing, controller.signal)
                .catch(() => null)
                .finally(() => inflight.delete(key));
            inflight.set(key, job);
            await job;
        }
    };
    return Promise.all(Array.from({ length: Math.min(CONCURRENCY, wanted.length) }, lane)).then(
        () => clearTimeout(timer),
        () => clearTimeout(timer),
    );
}
