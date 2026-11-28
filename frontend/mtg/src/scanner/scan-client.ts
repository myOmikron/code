//! Main-thread handle for the scan worker.
//!
//! One worker for the whole app, started on first use. Requests are numbered because a live
//! scanner fires them faster than they complete, and an answer that arrives after the card has
//! already been swapped has to be discardable by its caller rather than mistaken for the current
//! one.
import type { ScanReport } from "./pipeline";
import { nextStrategy } from "./webgpu-strategy";
import { conservativeScanner } from "./runtime-policy";
import type { WebgpuStrategy } from "./webgpu-strategy";
import type { ScanOutcome } from "./scan-decision";
import type { CardQuad } from "./card-detect";
import type { IndexedPrinting } from "./embedding-index";
import type { ScanLanguageChoice } from "./ocr";
import type { FrameDetection, FrameTimings } from "./live-pipeline";
import type { Shortcoming } from "./frame-gate";
import { DEFAULT_EMBEDDING_MODEL, EMBEDDING_MODELS, isEmbeddingModel } from "./embedding-models";
import type { EmbeddingModel } from "./embedding-models";
import type { ScannerTuning } from "./scanner-tuning";
import type { FrameReadout } from "./scan-readout";

export type { Shortcoming } from "./frame-gate";
export type { ScanLanguage, ScanLanguageChoice } from "./ocr";
import type { ScanLoadProgress } from "./pipeline";

export type { ScanLoadProgress, ScanLoadStage } from "./pipeline";

/**
 * What the worker reports once it is loaded
 */
export type ScannerStatus = {
    printings: number;
    /** Which embedding model produces the shortlist */
    model: EmbeddingModel;
    /** Which execution provider the model ended up on */
    backend: "webgpu" | "wasm";
    /** Which WebGPU arrangement this load tried */
    strategy: WebgpuStrategy;
    /** Version of the inference runtime that produced this verdict */
    runtime: string;
    /** Why a faster backend was passed over; empty when the first one worked */
    notes: string[];
};

/**
 * A request waiting for the worker's answer
 */
type Resolver = { resolve: (value: never) => void; reject: (error: Error) => void };

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, Resolver>();
const listeners = new Map<number, (progress: ScanLoadProgress) => void>();
const detectionListeners = new Map<number, (detection: FrameDetection) => void>();

/**
 * Drops a worker that never came up and fails everything that waited on it
 *
 * @param dead the worker to drop
 * @param reason what the browser said went wrong
 */
function abandonWorker(dead: Worker, reason: string): void {
    dead.terminate();
    if (worker === dead) worker = null;
    const error = new Error(
        reason ? `Der Scanner konnte nicht starten: ${reason}` : "Der Scanner konnte nicht starten.",
    );
    for (const resolver of pending.values()) resolver.reject(error);
    pending.clear();
    listeners.clear();
    detectionListeners.clear();
}

/**
 * Starts the worker on first use
 *
 * @returns the worker
 */
function ensureWorker(): Worker {
    if (worker) return worker;
    const created = new Worker(new URL("./scan-worker.ts", import.meta.url), { type: "module" });
    let started = false;
    created.onerror = (event) => {
        if (started) return;
        event.preventDefault();
        abandonWorker(created, event.message);
    };
    created.onmessage = (event) => {
        started = true;
        const message = event.data;
        if (message.type === "detected") {
            detectionListeners.get(message.id)?.(message.detection);
            return;
        }
        if (message.type === "progress") {
            listeners.get(message.id)?.(message.progress);
            return;
        }
        const resolver = pending.get(message.id);
        if (!resolver) return;
        pending.delete(message.id);
        listeners.delete(message.id);
        detectionListeners.delete(message.id);
        if (message.type === "error") resolver.reject(new Error(message.message));
        else if (message.type === "ready")
            resolver.resolve({
                printings: message.printings,
                model: message.model ?? DEFAULT_EMBEDDING_MODEL,
                backend: message.backend,
                strategy: message.strategy ?? "full",
                runtime: message.runtime ?? "",
                notes: message.notes ?? [],
            } as never);
        else if (message.type === "live")
            resolver.resolve({
                quad: message.quad,
                frameWidth: message.frameWidth,
                frameHeight: message.frameHeight,
                crop: message.crop,
                areaFraction: message.areaFraction,
                title: message.title ?? "",
                ocrError: message.ocrError ?? "",
                ocrModel: message.ocrModel ?? "",
                region: message.region,
                fromGuide: message.fromGuide ?? false,
                timings: message.timings,
                preview: message.preview,
                candidates: message.candidates ?? [],
                named: message.named ?? false,
                outcome: message.outcome,
                milliseconds: message.milliseconds,
                attempts: message.attempts,
                embedAverage: message.embedAverage ?? { runs: 0, milliseconds: 0 },
                shortcomings: message.shortcomings ?? [],
                hints: message.hints ?? [],
                readout: message.readout ?? null,
            } as never);
        else if (message.type === "printings") resolver.resolve(message.printings as never);
        else if (message.type === "sets") resolver.resolve(message.sets as never);
        else if (message.type === "crop") resolver.resolve(message.crop as never);
        else if (message.type === "frame")
            resolver.resolve({ frame: message.frame ?? null, sequence: message.sequence ?? 0 } as never);
        else resolver.resolve(message.report as never);
    };
    worker = created;
    return created;
}

/**
 * Sends one request and waits for its answer
 *
 * @param build produces the message for a given id
 * @param transfer objects handed over rather than copied
 * @param onProgress receives load progress for this request
 * @param onDetection receives geometry while recognition is still running
 * @returns the worker's answer
 */
function request<T>(
    build: (id: number) => object,
    transfer: Transferable[] = [],
    onProgress?: (progress: ScanLoadProgress) => void,
    onDetection?: (detection: FrameDetection) => void,
): Promise<T> {
    const id = (nextId += 1);
    const target = ensureWorker();
    return new Promise<T>((resolve, reject) => {
        pending.set(id, { resolve: resolve as never, reject });
        if (onProgress) listeners.set(id, onProgress);
        if (onDetection) detectionListeners.set(id, onDetection);
        target.postMessage(build(id), transfer);
    });
}

/**
 * Loads index and model. Safe to call repeatedly; the worker keeps both.
 *
 * @param onProgress receives byte progress while loading
 * @param language which cards are going to be scanned, so the worker can warm the right reader
 * @returns what was loaded
 */
export function loadScanner(
    onProgress?: (progress: ScanLoadProgress) => void,
    language: ScanLanguageChoice = "auto",
): Promise<ScannerStatus> {
    const model = chosenEmbeddingModel();
    const strategy = plannedStrategy(model);
    return request<ScannerStatus>((id) => ({ type: "load", id, strategy, language, model }), [], onProgress).then(
        (status) => {
            rememberStrategy(strategy, status);
            return status;
        },
    );
}

/** Where the WebGPU verdict for this device is kept between loads. */
const STRATEGY_KEY = "scanner.webgpu-strategy.v2";

/** Where this device's choice of embedding model is kept. */
const MODEL_KEY = "scanner.embedding-model";

/**
 * Which embedding model this device scans with.
 *
 * Only a choice that differs from the default is stored, so a device that never chose follows the
 * default when it changes, as it did from DINOv2 to dhv-embed, and one that chose keeps its choice.
 *
 * @returns the stored choice, the default model when none or an unknown one is stored
 */
export function chosenEmbeddingModel(): EmbeddingModel {
    try {
        const stored = localStorage.getItem(MODEL_KEY);
        return isEmbeddingModel(stored) ? stored : DEFAULT_EMBEDDING_MODEL;
    } catch {
        return DEFAULT_EMBEDDING_MODEL;
    }
}

/**
 * Switches this device to another embedding model and reloads the page.
 *
 * The worker holds one model and the index built for it, so a switch starts a fresh worker, and
 * a reload is what does that for every screen holding the old one's status.
 *
 * @param model the model to scan with from now on
 */
export function chooseEmbeddingModel(model: EmbeddingModel): void {
    try {
        if (model === DEFAULT_EMBEDDING_MODEL) localStorage.removeItem(MODEL_KEY);
        else localStorage.setItem(MODEL_KEY, model);
    } catch {
        return;
    }
    window.location.reload();
}

/**
 * Where the WebGPU verdict for one model is kept.
 *
 * Per model, because the verdict is about the inference library's kernels for that model's
 * operators: a transformer failing on a GPU says nothing about a CNN. DINOv2 keeps the key it had
 * as the first model, whatever the default is now, so no device loses its verdict and no model
 * inherits another's.
 *
 * @param model the model the verdict is about
 * @returns the storage key
 */
export function strategyKey(model: EmbeddingModel): string {
    return model === "dinov2-small" ? STRATEGY_KEY : `${STRATEGY_KEY}.${model}`;
}

/**
 * Retry WebGPU in a fresh page, since the runtime caches its first adapter.
 * The saved scan list is unaffected; only the backend verdict is cleared.
 */
export function retryWebGpu(): void {
    try {
        localStorage.removeItem(strategyKey(chosenEmbeddingModel()));
    } catch {
        // If storage is blocked, plannedStrategy already starts with a full attempt.
    }
    window.location.reload();
}

/**
 * Which WebGPU arrangement this load should try.
 *
 * The library only reads `env.webgpu.adapter` before its first session, so an arrangement can
 * only be tested by deciding it up front — one per page load. Remembering the verdict is not just
 * tidiness either: finding it out costs a graph build over an 85 MB model, and on a device where
 * WebGPU cannot work the answer has never once changed.
 *
 * The verdict is stored against the runtime version that produced it, and a different version
 * starts over. Without that the note is a trap: this fails because of a bug in the inference
 * library, the fix will arrive as a new version of exactly that library, and a verdict that
 * outlived it would make sure the fix was never noticed.
 *
 * @param model the model about to be loaded
 * @returns the arrangement to try
 */
function plannedStrategy(model: EmbeddingModel): WebgpuStrategy {
    if (conservativeScanner()) return "off";
    try {
        const [runtime, stored] = (localStorage.getItem(strategyKey(model)) ?? "").split(" ");
        if (runtime !== __SCANNER_RUNTIME_VERSION__) return "full";
        return stored === "no-subgroups" || stored === "no-subgroups-f16" || stored === "off" ? stored : "full";
    } catch {
        return "full";
    }
}

/**
 * Records what this arrangement achieved, so the next load moves on.
 *
 * A working WebGPU is written down as such, which also means a browser or driver update that
 * fixes this is not locked out for good: the moment one succeeds, that is what gets stored.
 *
 * @param tried what this load attempted
 * @param status what the worker reported
 */
function rememberStrategy(tried: WebgpuStrategy, status: ScannerStatus): void {
    try {
        const reached = status.backend === "webgpu" ? tried : nextStrategy(tried);
        localStorage.setItem(strategyKey(status.model), `${status.runtime} ${reached}`);
    } catch {
        // Private mode and blocked storage are fine; it just costs the attempts again.
    }
}

/**
 * Recognises the card in one frame. The bitmap is transferred and closed by the worker.
 *
 * @param frame
 * @returns what was found
 */
export function scanFrame(frame: ImageBitmap): Promise<ScanReport> {
    return request<ScanReport>((id) => ({ type: "scan", id, frame }), [frame]);
}

/**
 * What one live frame produced
 */
export type LiveFrameResult = {
    quad: CardQuad | null;
    /** The frame's own pixel size, which the overlay needs to place the quad */
    frameWidth: number;
    frameHeight: number;
    /** What the recogniser saw, only in debug mode */
    crop: ImageBitmap | null;
    /** How much of the frame the detection covers, 0 to 1 */
    areaFraction: number;
    /** The part of the frame that was searched */
    region: { x: number; y: number; width: number; height: number };
    /** Whether detection found no card */
    fromGuide: boolean;
    /** Where the milliseconds went, for the debug view */
    timings: FrameTimings;
    /** Frames processed since the previous recognition or reset. */
    attempts: number;
    /** Model runs of this scanner's live frames so far, and their mean duration */
    embedAverage: { runs: number; milliseconds: number };
    /** Why the gate refused the card, worst first; such a frame has no preview or outcome */
    shortcomings: Shortcoming[];
    /** What the gate found wrong without refusing the card, worst first */
    hints: Shortcoming[];
    /** What the title bar read, empty when nothing legible was found */
    title: string;
    /** Why reading failed, empty when it did not */
    ocrError: string;
    /** Which traineddata read the title */
    ocrModel: string;
    preview: { name: string; set: string; collectorNumber: string; score: number } | null;
    /** The best five candidates, best first */
    candidates: { name: string; set: string; collectorNumber: string; score: number }[];
    /** Whether the candidates came from the name rather than from the picture */
    named: boolean;
    /** Only set on frames where the answer was actually confirmed */
    outcome: ScanOutcome | null;
    milliseconds: number;
    /** What each stage did, for the Admin debug readout; null from a worker that sent none */
    readout: FrameReadout | null;
};

/**
 * Runs one live frame, reporting geometry early and verifying after agreement.
 *
 * @param frame transferred to the worker, which closes it
 * @param debug also return the rectified crop, so a wrong answer can be looked at
 * @param language which language of card is being held up, which picks the OCR model
 * @param sets set codes the scan is narrowed to, empty for all
 * @param viewAspect width over height of the element showing the picture
 * @param onDetection receives the outline before OCR and matching finish
 * @param tuning an Admin's thresholds and switches, omitted for the shipped ones
 * @returns what this frame produced
 */
export function scanLiveFrame(
    frame: ImageBitmap,
    debug = false,
    language: ScanLanguageChoice = "auto",
    sets: string[] = [],
    viewAspect = 0,
    onDetection?: (detection: FrameDetection) => void,
    tuning?: ScannerTuning,
): Promise<LiveFrameResult> {
    return request<LiveFrameResult>(
        (id) => ({ type: "live", id, frame, debug, language, sets, viewAspect, ...(tuning ? { tuning } : {}) }),
        [frame],
        undefined,
        onDetection,
    );
}

/**
 * Every printing the catalogue files under a name.
 *
 * Served from the index the scanner already holds, which carries all 450000 printings: correcting
 * a printing costs no second catalogue and no further download.
 *
 * @param name as read from the card or as catalogued
 * @returns the printings, empty for an unknown name
 */
export function listPrintingsNamed(name: string): Promise<IndexedPrinting[]> {
    return request<IndexedPrinting[]>((id) => ({ type: "printings", id, name }));
}

/**
 * Every set the catalogue holds, for narrowing a scan to the box being sorted.
 *
 * @returns the sets, largest first
 */
export function listScanSets(): Promise<{ code: string; name: string; cardCount: number }[]> {
    return request<{ code: string; name: string; cardCount: number }[]>((id) => ({ type: "sets", id }));
}

/**
 * The rectified crop of the last frame that reached the model, for a Bug report
 *
 * @returns the crop, `null` before the first such frame
 */
export function lastScanCrop(): Promise<ImageBitmap | null> {
    return request<ImageBitmap | null>((id) => ({ type: "crop", id }));
}

/**
 * The last camera frame the live scanner worked on, exactly as the worker saw it
 */
export type ScanFrameCopy = {
    /** The frame, `null` before the first live frame */
    frame: ImageBitmap | null;
    /** The frame's readout sequence, so it can be matched to its readout; 0 without a frame */
    sequence: number;
};

/**
 * Copies the last live frame out of the worker, for saving a failing frame
 *
 * @returns the frame and which readout it belongs to
 */
export function lastScanFrame(): Promise<ScanFrameCopy> {
    return request<ScanFrameCopy>((id) => ({ type: "frame", id }));
}

/**
 * Forgets how many frames have agreed so far, after a card is taken away or accepted
 */
export function resetLiveTracking(): void {
    ensureWorker().postMessage({ type: "reset", id: (nextId += 1) });
}

/**
 * What a first scan would have to download, and whether it already happened
 */
export type ScanDownload = {
    /** Transfer size of the index, in bytes */
    total: number;
    /** Whether every payload file of this build is already in the browser's cache */
    cached: boolean;
};

/**
 * Asks what the scanner still needs before it can run.
 *
 * Answered from the manifest and the cache rather than by starting the download: the whole point
 * is to be able to say what a load costs before committing someone's mobile data to it, and to
 * skip asking at all once the files are on the device.
 *
 * @returns the size and whether it is already paid for
 */
export async function inspectScanDownload(): Promise<ScanDownload> {
    const root = `/data/${EMBEDDING_MODELS[chosenEmbeddingModel()].index}`;
    const response = await fetch(`${root}/manifest.json`);
    if (!response.ok) throw new Error(`${root}/manifest.json: HTTP ${response.status}`);
    const manifest = (await response.json()) as { version?: string; bytes?: Record<string, number> };
    const total = Object.values(manifest.bytes ?? {}).reduce((sum, size) => sum + size, 0);

    const version = manifest.version ? `?v=${manifest.version}` : "";
    const files = ["projection.f32", "vectors.i8", "cards.json.gz"];
    // Cache Storage may be unavailable, in a private window for one, and a missing cache simply
    // means the download has not happened yet.
    const hits = await Promise.all(
        files.map((file) =>
            caches
                .match(`${root}/${file}${version}`, { ignoreVary: true })
                .then((hit) => Boolean(hit))
                .catch(() => false),
        ),
    );
    return { total, cached: hits.every(Boolean) };
}

/**
 * Asks the browser not to evict what the scanner is about to download.
 *
 * Cache Storage is best effort by default: under storage pressure a browser may throw the index
 * away, and the next scan then quietly costs another 85 MB. Requesting durability is only granted
 * off the back of a user gesture, which is why this belongs on the button that agreed to the
 * download rather than on page load.
 *
 * @returns whether storage is now durable, false where the browser does not offer the choice
 */
export async function keepScanDataStored(): Promise<boolean> {
    if (!navigator.storage?.persist) return false;
    return navigator.storage.persist().catch(() => false);
}
