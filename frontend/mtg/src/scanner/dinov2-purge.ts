//! Removes what the DINOv2 scanner left on the devices that scanned with it.
//!
//! dhv-embed replaced DINOv2. Its model and index, about 170 MB, stay in Cache Storage until
//! something deletes them: no service worker rule matches them any more, so nothing expires them.

/** Set once the purge went through, so later loads skip it. */
export const DINOV2_PURGED_KEY = "scanner.dinov2-purged";

/** The cache that held DINOv2's index payload and nothing else. */
const DINOV2_INDEX_CACHE = "scanner-index";

/** Caches that hold DINOv2's files next to ones still in use: its index manifest and its model. */
const SHARED_CACHES = ["scanner-entry", "scanner-runtime"];

/** Storage keys only DINOv2 read: its WebGPU verdict and the Admin switch to it. */
const DINOV2_KEYS = ["scanner.webgpu-strategy.v2", "scanner.embedding-model"];

/**
 * Whether a cached request is one of DINOv2's files
 *
 * @param url the cached request's URL
 * @returns whether it is DINOv2's model or a file of its index
 */
export function isDinov2Leftover(url: string): boolean {
    const { pathname } = new URL(url, "http://localhost");
    return pathname === "/models/dinov2-small.onnx" || pathname.startsWith("/data/scan-index/");
}

/**
 * Whether this device already purged
 *
 * @returns whether the flag is set, false when storage is unavailable
 */
function alreadyPurged(): boolean {
    try {
        return localStorage.getItem(DINOV2_PURGED_KEY) !== null;
    } catch {
        return false;
    }
}

/** Removes DINOv2's storage keys, nothing when storage is blocked. */
function removeDinov2Keys(): void {
    try {
        for (const key of DINOV2_KEYS) localStorage.removeItem(key);
    } catch {
        return;
    }
}

/**
 * Deletes DINOv2's cached files and its storage keys, once per device.
 *
 * Leaves the dhv-embed index cache (`scanner-index-dhv`) and every other entry of the shared caches
 * alone, and creates no cache that is not there. Never throws: what could not be reached is tried
 * again on the next load.
 */
export async function purgeDinov2Leftovers(): Promise<void> {
    if (alreadyPurged()) return;
    removeDinov2Keys();
    try {
        if (typeof caches !== "undefined") {
            await caches.delete(DINOV2_INDEX_CACHE);
            for (const name of SHARED_CACHES) {
                if (!(await caches.has(name))) continue;
                const cache = await caches.open(name);
                for (const request of await cache.keys()) {
                    if (isDinov2Leftover(request.url)) await cache.delete(request);
                }
            }
        }
        localStorage.setItem(DINOV2_PURGED_KEY, "1");
    } catch {
        return;
    }
}
