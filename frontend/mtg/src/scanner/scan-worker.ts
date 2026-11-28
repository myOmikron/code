/// <reference lib="webworker" />
//! Runs the recognition chain off the main thread.
//!
//! Everything here is CPU or GPU bound for seconds at a time: OpenCV's detection, the model, and
//! a few dozen descriptor comparisons. On the main thread that would freeze the camera preview,
//! which is the one part of the interface that has to stay smooth for the scanner to be usable
//! at all.
import { loadEmbedder } from "./embedder";
import { conservativeScanner } from "./runtime-policy";
import type { WebgpuStrategy } from "./webgpu-strategy";
import type { Embedder } from "./embedder";
import { DEFAULT_EMBEDDING_MODEL, EMBEDDING_MODELS } from "./embedding-models";
import type { EmbeddingModel } from "./embedding-models";
import {
    confirmPreview,
    createAgreementTracker,
    createVariantSelector,
    prefetchPreview,
    previewFrame,
    resetFrameGate,
    uprightVariant,
} from "./live-pipeline";
import { DEFAULT_SCANNER_TUNING, sanitizeTuning } from "./scanner-tuning";
import type { ScannerTuning } from "./scanner-tuning";
import type { FrameReadout } from "./scan-readout";
import type { Shortcoming } from "./frame-gate";
import { loadScanIndex, scanFrame } from "./pipeline";
import type { LoadedIndex, ScanLoadProgress, ScanReport } from "./pipeline";
import type { IndexedPrinting } from "./embedding-index";
import { loadOpenCv } from "./opencv";
import { loadReader } from "./ocr";
import type { ScanLanguageChoice } from "./ocr";
import type { ScanOutcome } from "./scan-decision";
import type { RgbaImage } from "./card-detect";
import type { FrameDetection, FrameTimings } from "./live-pipeline";

/**
 * Anything the main thread may send
 */
type IncomingMessage =
    | {
          type: "load";
          id: number;
          strategy?: WebgpuStrategy;
          language?: ScanLanguageChoice;
          model?: EmbeddingModel;
      }
    | { type: "scan"; id: number; frame: ImageBitmap }
    | {
          type: "live";
          id: number;
          frame: ImageBitmap;
          debug: boolean;
          language?: ScanLanguageChoice;
          sets?: string[];
          viewAspect?: number;
          /** An Admin's thresholds and switches; absent for the shipped ones */
          tuning?: ScannerTuning;
      }
    | { type: "reset"; id: number }
    | { type: "crop"; id: number }
    | { type: "frame"; id: number }
    | { type: "printings"; id: number; name: string }
    | { type: "sets"; id: number };

/**
 * Anything the worker may send back
 */
type OutgoingMessage =
    | { type: "detected"; id: number; detection: FrameDetection }
    | { type: "progress"; id: number; progress: ScanLoadProgress }
    | {
          type: "ready";
          id: number;
          printings: number;
          model: EmbeddingModel;
          backend: Embedder["backend"];
          notes: string[];
          strategy: WebgpuStrategy;
          runtime: string;
      }
    | { type: "scanned"; id: number; report: ScanReport }
    | { type: "printings"; id: number; printings: IndexedPrinting[] }
    | { type: "sets"; id: number; sets: { code: string; name: string; cardCount: number }[] }
    | { type: "crop"; id: number; crop: ImageBitmap | null }
    | { type: "frame"; id: number; frame: ImageBitmap | null; sequence: number }
    | {
          type: "live";
          id: number;
          /** Where the card sits, so the overlay can follow it every frame */
          quad: ScanReport["quad"];
          /** The frame's own pixel size, which the overlay needs to place the quad */
          frameWidth: number;
          frameHeight: number;
          /** What the title bar read, empty when nothing legible was found */
          title: string;
          /** Why reading failed, empty when it did not */
          ocrError: string;
          ocrModel: string;
          /** What the recogniser actually saw, sent only in debug mode */
          crop: ImageBitmap | null;
          /** How much of the frame the detection covers, 0 to 1 */
          areaFraction: number;
          /** The part of the frame that was searched, so the guide marks exactly it */
          region: { x: number; y: number; width: number; height: number };
          fromGuide: boolean;
          /** Where the milliseconds went, for the debug view */
          timings: FrameTimings;
          attempts: number;
          /** Model runs of this worker's live frames so far, and their mean duration */
          embedAverage: { runs: number; milliseconds: number };
          /** Why the gate refused the card, worst first */
          shortcomings: Shortcoming[];
          /** What the gate found wrong without refusing the card, worst first */
          hints: Shortcoming[];
          /** The leading candidate by embedding alone, shown while the answer is still forming */
          preview: { name: string; set: string; collectorNumber: string; score: number } | null;
          /** The best five candidates, best first */
          candidates: { name: string; set: string; collectorNumber: string; score: number }[];
          /** Whether the candidates came from the name rather than from the picture */
          named: boolean;
          /** Set once the frame was confirmed; absent while the cheap half is still running */
          outcome: ScanOutcome | null;
          milliseconds: number;
          /** What each stage did, for the Admin debug readout */
          readout: FrameReadout;
      }
    | { type: "error"; id: number; message: string };

const worker = self as unknown as {
    /**
     * Posts a typed message back to the main thread
     *
     * @param message
     * @param transfer objects handed over rather than copied
     */
    postMessage(message: OutgoingMessage, transfer?: Transferable[]): void;
    onmessage: ((event: MessageEvent<IncomingMessage>) => void) | null;
};

/**
 * Whether onnxruntime started this copy of the bundle as one of its WASM threads.
 *
 * The runtime starts its threads from the script it runs in, which is this whole bundle. Such a
 * copy has to become the runtime's thread rather than a scanner: importing the runtime runs its
 * thread setup, which replaces `onmessage`.
 */
const runtimeThread = (globalThis.self?.name ?? "").startsWith("em-pthread");

let index: LoadedIndex | null = null;
let embedder: Embedder | null = null;
const agreement = createAgreementTracker();
const variants = createVariantSelector();
/** Whether the last frame read a name, which makes exploring pointless. */
let named = false;
let attempts = 0;
let trackingGeneration = 0;
/** Model runs over all live frames, for the mean the diagnostics show */
let embedRuns = 0;
let embedMilliseconds = 0;
/** The rectified crop of the last frame that reached the model, for a Bug report */
let lastCrop: RgbaImage | null = null;
/** Live frames this worker has started, which numbers their readouts */
let sequence = 0;
/** Which live frame the frame canvas holds, 0 when none */
let canvasSequence = 0;
// Counted so the crop variants can be spread over frames rather than all tried in each one.

/**
 * Everyone waiting on the load that is running, so one load answers all of them.
 *
 * Progress goes to every one of them rather than to whoever asked first, which is what lets a
 * second screen join a load already under way and still show a bar that moves.
 */
const loaders = new Set<number>();

/** The load in flight, or nothing when none is */
let loading: Promise<void> | null = null;

/**
 * Downloads and prepares everything the scanner needs, once.
 *
 * The title reader is warmed only for a model that reads titles by default (its `readsTitle`).
 * With any other model its runtime and models are never fetched, unless an Admin switches reading
 * on, and then the first frame that reads loads them.
 *
 * @param strategy which WebGPU arrangement to try, from what earlier loads found out
 * @param language which cards are going to be held up, which picks the reader warmed alongside
 * @param model which embedding model to run, which also picks its index
 */
async function runLoad(strategy: WebgpuStrategy, language: ScanLanguageChoice, model: EmbeddingModel): Promise<void> {
    const post = (progress: ScanLoadProgress) => {
        for (const waiting of loaders) worker.postMessage({ type: "progress", id: waiting, progress });
    };

    if (conservativeScanner()) {
        // Avoid overlapping catalogue JSON decoding, model compilation and two more WASM
        // runtimes. Live recognition also skips OCR to avoid adding its heap on the first frame.
        index ??= await loadScanIndex(post, model);
        embedder ??= await loadEmbedder(
            (detail) => post({ stage: "model", loaded: 0, total: 0, detail }),
            "off",
            model,
        );
        await loadOpenCv();
        return;
    }

    // Started with the download and never waited on. Neither of these is needed to answer this
    // request, and both used to be paid for by whoever asked for the first frame: OpenCV compiles
    // its WASM runtime, the reader downloads a model and boots a worker of its own, and until this
    // was here all of it happened with a camera already running and the viewfinder drawing
    // nothing. Here it overlaps the one wait that is unavoidable anyway — a hundred megabytes of
    // catalogue and model — and is done long before the first frame arrives.
    //
    // Failing is not this call's business: both have callers that handle their absence, OpenCV by
    // failing the scan with a message and the reader by identifying the card off the picture alone.
    void loadOpenCv().catch(() => undefined);
    if (EMBEDDING_MODELS[model].readsTitle)
        void loadReader(language === "auto" ? "en" : language).catch(() => undefined);

    // The bar follows the catalogue, which is the half that can be counted, and the model only
    // changes the label beside it. Letting the model post a progress of its own would knock the
    // bar back to nothing every time it said something, now that the two run at once.
    let counted = { loaded: 0, total: 0 };
    const postIndex = (progress: ScanLoadProgress) => {
        counted = { loaded: progress.loaded, total: progress.total };
        post(progress);
    };

    // Started together rather than one after the other. They need nothing from each other: the
    // catalogue is downloaded and parsed, the model is downloaded and handed to the inference
    // runtime, and running them in sequence simply added the two waits together.
    const [loadedIndex, loadedEmbedder] = await Promise.all([
        index ?? loadScanIndex(postIndex, model),
        embedder ?? loadEmbedder((detail) => post({ stage: "model", ...counted, detail }), strategy, model),
    ]);
    index = loadedIndex;
    embedder = loadedEmbedder;
}

/**
 * Answers one load request, joining the load already running rather than starting a second.
 *
 * Two screens ask for this: the scanner itself, and the page in front of it, which starts the
 * load early when the files are already on the device so that tapping through costs nothing. They
 * overlap by design, and nothing here is shared until it has finished loading — so two loads
 * running at once would each download, parse and keep their own copy of a hundred megabytes.
 *
 * The arrangement and the language of whoever asks second are therefore ignored: the load they
 * joined has already committed to the first caller's. Both come from the same stored settings, so
 * they only differ if the choice was changed between the two requests, and the next load picks
 * that up.
 *
 * A request for a different model than the one loaded is refused rather than answered with the
 * loaded one: its caller would search one model's index with another model's queries.
 *
 * @param id the request being answered
 * @param strategy which WebGPU arrangement to try, from what earlier loads found out
 * @param language which cards are going to be held up, which picks the reader warmed alongside
 * @param model which embedding model the caller expects
 */
async function load(
    id: number,
    strategy: WebgpuStrategy,
    language: ScanLanguageChoice,
    model: EmbeddingModel,
): Promise<void> {
    loaders.add(id);
    try {
        loading ??= runLoad(strategy, language, model);
        await loading;
    } catch (error) {
        // Cleared so a later attempt is a real attempt. Left set, a load that failed on a dropped
        // connection would be handed to every caller after it, and the scanner could not be
        // retried without a reload.
        loading = null;
        throw error;
    } finally {
        loaders.delete(id);
    }

    if (!index || !embedder) throw new Error("Der Scanner ist noch nicht bereit.");
    if (embedder.model !== model) {
        throw new Error(`Der Scanner läuft schon mit "${embedder.model}", nicht mit "${model}". Seite neu laden.`);
    }

    worker.postMessage({
        type: "ready",
        id,
        printings: index.manifest.count,
        model: embedder.model,
        backend: embedder.backend,
        notes: embedder.notes,
        strategy,
        runtime: embedder.runtime,
    });

    // After the answer, on purpose. This blocks the worker for the better part of a second on a
    // desktop and for several on a phone, and the main thread has what it asked for: it is showing
    // the camera button, and whoever is reading it has not tapped it yet. The alternative is not
    // "later", it is "in the first frame", where the same seconds are spent with someone holding a
    // card up to a viewfinder that cannot draw anything until they are over.
    // The low-memory path does not read names; keep the optional name index lazy.
    if (!conservativeScanner()) index.warm();
}

/**
 * Copies a rectified crop into a bitmap the main thread can draw
 *
 * @param image the crop
 * @returns the bitmap, ownership transferred to the caller
 */
function toBitmap(image: RgbaImage): ImageBitmap {
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D-Kontext im Worker nicht verfügbar");
    const pixels = context.createImageData(image.width, image.height);
    pixels.data.set(image.data);
    context.putImageData(pixels, 0, 0);
    return canvas.transferToImageBitmap();
}

/**
 * The one canvas every frame is read through.
 *
 * One rather than one per frame. Five frames a second each left a canvas of the camera's full
 * size behind for the collector, and Safari on iOS counts canvas backing stores against a small
 * budget it reclaims late: a few seconds of that and WebKit killed the tab. Resized only when the
 * camera's size changes, which is once.
 */
let frameCanvas: OffscreenCanvas | null = null;
let frameContext: OffscreenCanvasRenderingContext2D | null = null;

/**
 * Turns a frame into the pixel buffer the chain works on
 *
 * @param frame
 * @returns the pixels
 */
function readPixels(frame: ImageBitmap): RgbaImage {
    if (!frameCanvas || !frameContext) {
        frameCanvas = new OffscreenCanvas(frame.width, frame.height);
        frameContext = frameCanvas.getContext("2d", { willReadFrequently: true });
        if (!frameContext) throw new Error("2D-Kontext im Worker nicht verfügbar");
    } else if (frameCanvas.width !== frame.width || frameCanvas.height !== frame.height) {
        frameCanvas.width = frame.width;
        frameCanvas.height = frame.height;
    }
    frameContext.drawImage(frame, 0, 0);
    const pixels = frameContext.getImageData(0, 0, frame.width, frame.height);
    return { data: pixels.data, width: pixels.width, height: pixels.height };
}

worker.onmessage = async (event) => {
    const message = event.data;
    try {
        if (message.type === "load") {
            await load(
                message.id,
                message.strategy ?? "full",
                message.language ?? "auto",
                message.model ?? DEFAULT_EMBEDDING_MODEL,
            );
            return;
        }

        if (message.type === "reset") {
            trackingGeneration += 1;
            agreement.reset();
            variants.reset();
            resetFrameGate();
            named = false;
            attempts = 0;
            return;
        }

        // Answered from the index alone, so a printing can be corrected the moment the catalogue
        // is in, without waiting on the model.
        if (message.type === "sets") {
            if (!index) throw new Error("Der Scanner ist noch nicht bereit.");
            worker.postMessage({ type: "sets", id: message.id, sets: index.sets() });
            return;
        }

        if (message.type === "frame") {
            const frame = frameCanvas && canvasSequence > 0 ? await createImageBitmap(frameCanvas) : null;
            worker.postMessage(
                { type: "frame", id: message.id, frame, sequence: frame ? canvasSequence : 0 },
                frame ? [frame] : [],
            );
            return;
        }

        if (message.type === "crop") {
            const crop = lastCrop ? toBitmap(lastCrop) : null;
            worker.postMessage({ type: "crop", id: message.id, crop }, crop ? [crop] : []);
            return;
        }

        if (message.type === "printings") {
            if (!index) throw new Error("Der Scanner ist noch nicht bereit.");
            worker.postMessage({ type: "printings", id: message.id, printings: index.printingsNamed(message.name) });
            return;
        }

        if (!index || !embedder) throw new Error("Der Scanner ist noch nicht bereit.");

        if (message.type === "live") {
            try {
                const generation = trackingGeneration;
                const started = performance.now();
                const tuning = message.tuning ? sanitizeTuning(message.tuning) : DEFAULT_SCANNER_TUNING;
                attempts += 1;
                const frameSequence = (sequence += 1);
                const pixels = readPixels(message.frame);
                canvasSequence = frameSequence;
                const variant = variants.next(named);
                const preview = await previewFrame(
                    pixels,
                    index,
                    embedder,
                    variant,
                    message.language ?? "auto",
                    message.sets ?? [],
                    message.viewAspect ?? 0,
                    (detection) => {
                        if (generation === trackingGeneration)
                            worker.postMessage({ type: "detected", id: message.id, detection });
                    },
                    tuning,
                );
                if (generation !== trackingGeneration) throw new Error("Scan verworfen: Sitzung beendet.");
                // Never reached the model: must not count for the variant or the agreement window.
                const skipped = !preview.attempted;
                // The variant is judged on what the picture alone did with it. Judging it on the
                // merged leader would reward the variants where the name could *not* be read, since
                // a search across the whole index returns bigger numbers than one within a name.
                if (!skipped) variants.record(variant, preview.sightScore);
                const leader = preview.candidates[0] ?? null;
                const key = !leader
                    ? null
                    : tuning.agreement.key === "name"
                      ? `name:${leader.printing.name}`
                      : `${leader.printing.id}/${leader.printing.face}`;

                if (!skipped) named = preview.named;
                if (!skipped && preview.crops.length > 0) lastCrop = preview.crops[0];
                if (preview.timings.embed > 0) {
                    embedRuns += 1;
                    embedMilliseconds += preview.timings.embed;
                }

                // An isolated match must not become a collection entry. All backends require
                // agreement across frames before geometric verification, including WASM.
                const votes = !skipped && uprightVariant(variant);
                const agreed =
                    votes && agreement.seen(key, preview.candidates[0]?.score ?? 0, preview.named, tuning.agreement);
                const windowed = votes
                    ? agreement.entries().map((entry) => ({ key: entry.id, score: entry.score, named: entry.named }))
                    : [];
                if (votes && !agreed && tuning.verification.prefetch) prefetchPreview(preview);
                const outcome = agreed ? await confirmPreview(preview, tuning) : null;
                if (generation !== trackingGeneration) throw new Error("Scan verworfen: Sitzung beendet.");
                if (outcome?.status === "recognised") {
                    agreement.reset();
                    variants.reset();
                    named = false;
                }

                // The crop is what makes a wrong answer explainable: a plausible card name over
                // a picture of the table says something entirely different from the same name
                // over a correctly cut card. Only built when asked for, it costs a copy.
                const crop = message.debug && preview.crops.length > 0 ? toBitmap(preview.crops[0]) : null;
                const readout: FrameReadout = {
                    ...preview.readout,
                    sequence: frameSequence,
                    stage: outcome ? "verified" : skipped ? (preview.quad ? "refused" : "no-card") : "candidates",
                    agreement: votes
                        ? {
                              key,
                              entries: windowed,
                              agreed,
                              hits: tuning.agreement.hits,
                              window: tuning.agreement.window,
                          }
                        : null,
                    verification: outcome ? (preview.verification ?? null) : null,
                    outcome: outcome ? (outcome.status === "recognised" ? "recognised" : outcome.reason) : "",
                    leader: leader
                        ? `${leader.printing.name} ${leader.printing.set}/${leader.printing.collectorNumber}`
                        : "",
                    timings: preview.timings,
                    milliseconds: performance.now() - started,
                };

                worker.postMessage(
                    {
                        type: "live",
                        id: message.id,
                        quad: preview.quad,
                        frameWidth: pixels.width,
                        frameHeight: pixels.height,
                        crop,
                        areaFraction: preview.areaFraction,
                        region: preview.region,
                        fromGuide: preview.fromGuide,
                        title: preview.title,
                        ocrError: preview.ocrError,
                        ocrModel: preview.ocrModel,
                        preview: leader
                            ? {
                                  name: leader.printing.name,
                                  set: leader.printing.set,
                                  collectorNumber: leader.printing.collectorNumber,
                                  score: leader.score,
                              }
                            : null,
                        candidates: preview.candidates.slice(0, 5).map((candidate) => ({
                            name: candidate.printing.name,
                            set: candidate.printing.set,
                            collectorNumber: candidate.printing.collectorNumber,
                            score: candidate.score,
                        })),
                        named: preview.named,
                        outcome,
                        milliseconds: performance.now() - started,
                        attempts,
                        embedAverage: { runs: embedRuns, milliseconds: embedMilliseconds / Math.max(embedRuns, 1) },
                        shortcomings: preview.shortcomings,
                        hints: preview.hints,
                        timings: preview.timings,
                        readout,
                    },
                    crop ? [crop] : [],
                );
                if (outcome?.status === "recognised") attempts = 0;
            } finally {
                message.frame.close();
            }
            return;
        }

        try {
            canvasSequence = 0;
            const report = await scanFrame(readPixels(message.frame), index, embedder);
            worker.postMessage({ type: "scanned", id: message.id, report });
        } finally {
            message.frame.close();
        }
    } catch (error) {
        worker.postMessage({
            type: "error",
            id: message.id,
            message: error instanceof Error ? error.message : "Die Karte konnte nicht analysiert werden.",
        });
    }
};

if (runtimeThread) void import("onnxruntime-web/webgpu");
