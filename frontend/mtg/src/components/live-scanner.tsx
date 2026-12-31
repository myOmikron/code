import {
    AdjustmentsHorizontalIcon,
    ArrowDownTrayIcon,
    ArrowLeftIcon,
    BugAntIcon,
    Cog6ToothIcon,
    RectangleStackIcon,
    SparklesIcon,
} from "@heroicons/react/20/solid";
import { useNavigate } from "@tanstack/react-router";
import { Alert, AlertActions, AlertDescription, AlertTitle, Button, Text } from "components";
import { PrimaryButton } from "src/components/primary-button";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScanCapture } from "src/components/scan-capture-strip";
import { ScanCaptureStrip } from "src/components/scan-capture-strip";
import { ScanDebugPanel } from "src/components/scan-debug-panel";
import { ScanDiagnostics } from "src/components/scan-diagnostics";
import { ScanLoadGate } from "src/components/scan-load-gate";
import { ScanSettingsSheet } from "src/components/scan-settings-sheet";
import { ScanStagingSheet } from "src/components/scan-staging-sheet";
import type { ScanPhase } from "src/components/scan-viewfinder";
import { ScanViewfinder } from "src/components/scan-viewfinder";
import type { CardQuad } from "src/scanner/card-detect";
import { createCaptureGate } from "src/scanner/capture-gate";
import { conservativeScanner } from "src/scanner/runtime-policy";
import { scanDelay } from "src/scanner/scan-pacing";
import { createScanRest } from "src/scanner/scan-rest";
import { complaintOf, createRecognitionWait, createScanHint } from "src/scanner/scan-hint";
import { searchTip } from "src/scanner/scan-tip";
import type { SearchTip } from "src/scanner/scan-tip";
import {
    inspectScanDownload,
    keepScanDataStored,
    lastScanCrop,
    lastScanFrame,
    loadScanner,
    resetLiveTracking,
    scanLiveFrame,
} from "src/scanner/scan-client";
import { readoutSummary } from "src/scanner/scan-readout";
import type { FrameReadout } from "src/scanner/scan-readout";
import {
    changedSettings,
    DEFAULT_SCANNER_TUNING,
    loadScannerTuning,
    saveScannerTuning,
} from "src/scanner/scanner-tuning";
import type { ScannerTuning } from "src/scanner/scanner-tuning";
import { Role } from "src/api/generated";
import type {
    LiveFrameResult,
    ScanDownload,
    ScanLanguageChoice,
    ScanLoadProgress,
    ScannerStatus,
    Shortcoming,
} from "src/scanner/scan-client";
import { usePendingScans } from "src/context/pending-scans-context";
import { useScannerSessions } from "src/context/scanner-session-context";
import { useScanScope } from "src/context/scan-scope-context";
import { useWorkspaceBelow } from "src/context/workspace-below-context";
import { useCamera } from "src/utils/use-camera";
import { loadScanLanguage, saveScanLanguage } from "src/utils/scan-language";
import { toCardRecord } from "src/utils/scanned-card";
import { BugReportDialog } from "src/components/bug-report-dialog";
import { useAccount } from "src/context/account";
import type { ReportStart, ScannerRecognition } from "src/utils/diagnostics";
import { shrinkImage } from "src/utils/shrink-image";
import { downloadScanFrame, scanFrameReport } from "src/utils/scan-frame-export";

/**
 * The properties for {@link LiveScanner}
 */
export type LiveScannerProps = {
    /** The staging area to scan into, `undefined` for whichever this device is filling */
    session?: string;
};

/** Widest a stored still is kept; a thumbnail never shows more and the strings add up. */
const STILL_WIDTH = 150;
/** Stills kept in memory. Older cards stay in the tally, they just lose their picture. */
const STILL_LIMIT = 40;
/**
 * Longest side a frame is handed to the worker at.
 *
 * The chain never looks at more: detection works on a 420 px copy and the card is rectified to
 * 488×680, so a 1920 px frame only made every step in between four times as heavy. On iOS that
 * was fatal rather than slow. Each frame became a canvas of that size in the worker, Safari counts
 * canvas memory against a tight budget and frees it late, and a few seconds of camera were enough
 * for WebKit to kill the tab and show "a problem repeatedly occurred".
 */
const FRAME_LONG_SIDE = 1280;
/**
 * Whether the browser says this connection is paid for by the megabyte.
 *
 * Advisory only: the Network Information API is not everywhere, and where it is it may report
 * nothing useful. A false answer only costs the extra warning, never the download itself.
 *
 * @returns whether to warn about the size
 */
function onMeteredConnection(): boolean {
    const connection = (navigator as { connection?: { saveData?: boolean; type?: string } }).connection;
    return Boolean(connection?.saveData) || connection?.type === "cellular";
}

/** Where the "this stack is foils" switch is kept, because a stack outlives a reload. */
const FOIL_KEY = "cardlens.scanFoil.v1";

/** How each phase paints the status dot. */
const DOT: Record<ScanPhase, string> = {
    loading: "bg-white/40",
    idle: "bg-white/40",
    warming: "animate-pulse bg-white/60",
    searching: "bg-white/50",
    preview: "bg-amber-300",
    confirmed: "bg-blue-400",
};

/** Advice per shortcoming; literal keys so the translation scanner can find them. */
const HINTS: Record<Shortcoming, string> = {
    closer: "label.hint-closer",
    tilted: "label.hint-tilted",
    glare: "label.hint-glare",
    dark: "label.hint-dark",
    moving: "label.hint-moving",
    blurred: "label.hint-blurred",
};

/** Tip per search tip kind; literal keys for the same reason. */
const TIPS: Record<SearchTip, string> = {
    "more-light": "label.tip-more-light",
    "lighter-surface": "label.tip-lighter-surface",
};

/**
 * Empty frames before resting on an empty guide. Must be at least capture-gate's two misses, or a
 * second copy of the same card is never booked.
 */
const EMPTY_FRAMES_BEFORE_REST = 2;

/** Recognitions a Bug report from the scanner carries */
const RECOGNITIONS_KEPT = 3;

/** Frames the Admin debug log keeps. */
const READOUTS_KEPT = 30;

/**
 * What a frame that reached the recogniser tells a Bug report
 *
 * @param result the frame's result
 * @returns the recognition, `null` for a frame that never reached the recogniser
 */
function recognitionOf(result: LiveFrameResult): ScannerRecognition | null {
    if (result.candidates.length === 0 && !result.title) return null;
    const outcome = result.outcome?.status === "recognised" ? result.outcome : null;
    return {
        ocr_text: result.title,
        ocr_model: result.ocrModel,
        path: result.named ? "name" : "embedding",
        candidates: result.candidates.map((candidate) => ({
            name: candidate.name,
            set: candidate.set,
            collector_number: candidate.collectorNumber,
            score: candidate.score,
        })),
        chosen: outcome
            ? {
                  name: outcome.printing.name,
                  set: outcome.printing.set,
                  collector_number: outcome.printing.collectorNumber,
                  inliers: outcome.inliers,
              }
            : null,
    };
}

/** The one canvas every still is drawn through, rather than one per recognised card. */
let stillCanvas: HTMLCanvasElement | null = null;

/**
 * Cuts the card out of the picture that is on screen right now.
 *
 * Taken from the video rather than from the worker's rectified crop, which only exists in debug
 * mode: this costs one canvas draw, needs no round trip and captures the frame the user was
 * actually looking at when it landed.
 *
 * @param video the running camera
 * @param quad where the card was found, in the pixels of the frame the worker saw
 * @param frameWidth how wide that frame was, which is smaller than the video
 * @returns a jpeg data url, or an empty string when the frame could not be drawn
 */
function still(video: HTMLVideoElement, quad: CardQuad, frameWidth: number): string {
    const scale = frameWidth > 0 ? video.videoWidth / frameWidth : 1;
    const corners = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft].map((corner) => ({
        x: corner.x * scale,
        y: corner.y * scale,
    }));
    const left = Math.max(0, Math.min(...corners.map((corner) => corner.x)));
    const top = Math.max(0, Math.min(...corners.map((corner) => corner.y)));
    const width = Math.min(video.videoWidth - left, Math.max(...corners.map((corner) => corner.x)) - left);
    const height = Math.min(video.videoHeight - top, Math.max(...corners.map((corner) => corner.y)) - top);
    if (width <= 0 || height <= 0) return "";

    stillCanvas ??= document.createElement("canvas");
    const canvas = stillCanvas;
    canvas.width = STILL_WIDTH;
    canvas.height = Math.round((STILL_WIDTH * height) / width);
    const context = canvas.getContext("2d");
    if (!context) return "";
    context.drawImage(video, left, top, width, height, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
}

/**
 * Live scanner on the rebuilt recognition chain.
 *
 * One frame is in flight at a time. Anything else buries a phone: frames arrive far faster than
 * a scan completes, and a queue of stale frames only delays the one that matters. Dropping
 * whatever arrives while busy keeps the answer about the card currently in view.
 *
 * The screen is the camera. Someone using this is holding a card in one hand and a phone in the
 * other, working through a stack, and the three states they need to tell apart are told apart by
 * the outline rather than by a sentence: dim corners mean keep looking, a warm outline means hold
 * still, a blue flash means the card is in. Everything else floats out of the way.
 *
 * @returns the page
 */
export function LiveScanner({ session }: LiveScannerProps) {
    const [t, { language }] = useTranslation("scan");
    const [tg] = useTranslation();
    const navigate = useNavigate();
    const below = useWorkspaceBelow();
    const { scans, add: stage } = usePendingScans();
    // What the button over the thumb counts: everything staged, whether the server has it yet or
    // not. A card that was just scanned is staged from the reader's point of view.
    const { entries: sessionEntries, active, choose } = useScannerSessions();
    const stagedCount = sessionEntries.reduce((sum, entry) => sum + entry.quantity, 0) + scans.length;
    const { codes: setScope, choose: chooseSets } = useScanScope();
    const camera = useCamera();
    const shell = useRef<HTMLElement | null>(null);
    const [status, setStatus] = useState<ScannerStatus | null>(null);
    const [download, setDownload] = useState<ScanDownload | null>(null);
    const [consented, setConsented] = useState(0);
    const [progress, setProgress] = useState<ScanLoadProgress | null>(null);
    const [error, setError] = useState("");
    const [frame, setFrame] = useState<LiveFrameResult | null>(null);
    // Whether the chain has ever come back. Everything the scanner needs beyond the index and the
    // model is paid for on the first frame — the name reader boots, the model runs its first
    // inference — and that is seconds during which the camera is already live.
    const [warm, setWarm] = useState(false);
    const [captures, setCaptures] = useState<ScanCapture[]>([]);
    const [diagnostics, setDiagnostics] = useState(false);
    const [cameraNotice, setCameraNotice] = useState(false);
    const [staging, setStaging] = useState(false);
    const [settings, setSettings] = useState(false);
    const [forceFoil, setForceFoil] = useState(() => Boolean(localStorage.getItem(FOIL_KEY)));
    const [cardLanguage, setCardLanguage] = useState<ScanLanguageChoice>(loadScanLanguage);
    const foilRef = useRef(forceFoil);
    foilRef.current = forceFoil;
    const languageRef = useRef(cardLanguage);
    languageRef.current = cardLanguage;
    const scopeRef = useRef(setScope);
    scopeRef.current = setScope;
    const busy = useRef(false);
    const running = useRef(false);
    const diagnosticsRef = useRef(false);
    const captureGate = useRef(createCaptureGate());
    const scanGeneration = useRef(0);
    const scanRest = useRef(createScanRest());
    const scanHint = useRef(createScanHint());
    const recognitionWait = useRef(createRecognitionWait());
    const emptyFrames = useRef(0);
    const [tip, setTip] = useState<SearchTip | null>(null);
    const lastCardAt = useRef(0);
    const lastSample = useRef<Uint8ClampedArray | null>(null);
    const [hint, setHint] = useState<Shortcoming | null>(null);
    const sampleCanvas = useRef<HTMLCanvasElement | null>(null);
    const nextScanDelay = useRef(DEFAULT_SCANNER_TUNING.pacing.idleMs);
    const fastBackend = useRef(false);
    fastBackend.current = status?.backend === "webgpu" && !conservativeScanner();
    const cropCanvas = useRef<HTMLCanvasElement | null>(null);
    const recognitions = useRef<ScannerRecognition[]>([]);
    const [report, setReport] = useState<ReportStart | null>(null);
    const { account } = useAccount();
    const signedIn = account !== null;
    const admin = account?.role === Role.Admin;
    const [storedTuning, setStoredTuning] = useState<ScannerTuning>(loadScannerTuning);
    const tuning = admin ? storedTuning : DEFAULT_SCANNER_TUNING;
    const tuningRef = useRef(tuning);
    tuningRef.current = tuning;
    const adminRef = useRef(admin);
    adminRef.current = admin;
    const debugChanges = admin ? changedSettings(storedTuning).length : 0;
    const [debugPanel, setDebugPanel] = useState(false);
    const [readouts, setReadouts] = useState<FrameReadout[]>([]);
    const [staleFrame, setStaleFrame] = useState<LiveFrameResult | null>(null);
    diagnosticsRef.current = diagnostics;

    // A scanner reached by a session's url fills that session. Without this the cards would go
    // into whichever box this device happened to be pointed at, which for a link handed over from
    // a desk is never the one that was meant.
    useEffect(() => {
        if (session !== undefined && session !== active?.uuid) void choose(session);
    }, [session, active, choose]);

    // The shell sits under whatever the app puts above it, today a version banner whose height
    // depends on how its sentence wraps. A viewport-tall element would then hang past the fold and
    // take the controls with it, so it is told how much room it actually has.
    useLayoutEffect(() => {
        const element = shell.current;
        if (!element) return;
        const measure = () => {
            const offset = element.getBoundingClientRect().top + window.scrollY;
            element.style.setProperty("--scan-offset", `${offset}px`);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(document.body);
        return () => observer.disconnect();
    }, []);

    // What a first scan costs, before anything is spent on finding out.
    useEffect(() => {
        let cancelled = false;
        inspectScanDownload()
            .then((found) => {
                if (!cancelled) setDownload(found);
            })
            .catch((reason: Error) => {
                if (!cancelled) setError(reason.message);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Started only once it is paid for: either the files are already on the device, in which case
    // there is nothing to ask about, or the size was put to the user and accepted.
    useEffect(() => {
        if (!download || (!download.cached && !consented)) return;
        let cancelled = false;
        loadScanner((update) => {
            if (!cancelled) setProgress(update);
        })
            .then((loaded) => {
                if (!cancelled) setStatus(loaded);
            })
            .catch((reason: Error) => {
                if (!cancelled) setError(reason.message);
            });
        return () => {
            cancelled = true;
        };
    }, [download, consented]);

    const step = useCallback(async () => {
        const video = camera.videoRef.current;
        if (!video || busy.current || video.readyState < 2) return;
        const generation = scanGeneration.current;
        const canvas = (sampleCanvas.current ??= document.createElement("canvas"));
        if (canvas.width !== 32) canvas.width = canvas.height = 32;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context?.drawImage(video, 0, 0, 32, 32);
        const sample = context?.getImageData(0, 0, 32, 32).data;
        // Before the rest check, so the tip sees the current light while resting.
        lastSample.current = sample ?? null;
        if (sample && !scanRest.current.needsScan(sample, performance.now())) {
            nextScanDelay.current = 200;
            return;
        }
        const started = performance.now();
        let searching = false;
        busy.current = true;
        try {
            const longSide = conservativeScanner() ? 960 : FRAME_LONG_SIDE;
            const shrink = Math.min(1, longSide / Math.max(video.videoWidth, video.videoHeight));
            const bitmap = await createImageBitmap(video, {
                resizeWidth: Math.round(video.videoWidth * shrink),
                resizeHeight: Math.round(video.videoHeight * shrink),
                resizeQuality: "medium",
            });
            if (!running.current || generation !== scanGeneration.current) {
                bitmap.close();
                return;
            }
            // What the element shows, not what the camera sends. `object-cover` crops a landscape
            // frame to a portrait phone, and a guide sized against the full frame lands outside it.
            const viewAspect = video.clientHeight > 0 ? video.clientWidth / video.clientHeight : 0;
            const result = await scanLiveFrame(
                bitmap,
                diagnosticsRef.current,
                languageRef.current,
                scopeRef.current,
                viewAspect,
                (detection) => {
                    if (!running.current || generation !== scanGeneration.current) return;
                    setWarm(true);
                    setFrame((previous) => ({
                        ...detection,
                        crop: null,
                        preview: null,
                        candidates: [],
                        named: false,
                        outcome: null,
                        title: "",
                        ocrError: "",
                        ocrModel: "",
                        attempts: 0,
                        embedAverage: previous?.embedAverage ?? { runs: 0, milliseconds: 0 },
                        shortcomings: [],
                        hints: [],
                        readout: null,
                        timings: {
                            detect: detection.milliseconds,
                            gate: 0,
                            ocr: 0,
                            embed: 0,
                            search: 0,
                            references: 0,
                            verify: 0,
                        },
                    }));
                },
                adminRef.current ? tuningRef.current : undefined,
            );
            if (!running.current || generation !== scanGeneration.current) {
                result.crop?.close();
                return;
            }
            setFrame(result);
            searching = !result.fromGuide && result.outcome?.status !== "recognised";
            const readout = result.readout;
            if (adminRef.current && readout) setReadouts((previous) => [...previous, readout].slice(-READOUTS_KEPT));
            const recognition = recognitionOf(result);
            if (recognition) recognitions.current = [...recognitions.current, recognition].slice(-RECOGNITIONS_KEPT);
            const { display, capture, gate } = tuningRef.current;
            const now = performance.now();
            const waited = recognitionWait.current.observe(
                result.quad !== null,
                result.outcome?.status === "recognised",
                now,
                gate.absentFrames,
            );
            setHint(
                scanHint.current.observe(
                    complaintOf(result.shortcomings, result.hints, waited, display.hintDelayMs),
                    now,
                    { dwell: display.hintDwellMs, confirmations: display.hintConfirmations },
                ),
            );

            if (result.crop) {
                const canvas = cropCanvas.current;
                if (canvas) {
                    canvas.width = result.crop.width;
                    canvas.height = result.crop.height;
                    canvas.getContext("2d")?.drawImage(result.crop, 0, 0);
                }
                result.crop.close();
            }

            captureGate.current.observe(result.outcome?.status === "recognised" || result.quad !== null, capture);
            // Rest on an empty guide until the picture changes.
            if (result.fromGuide) {
                emptyFrames.current += 1;
                if (sample && emptyFrames.current >= Math.max(EMPTY_FRAMES_BEFORE_REST, capture.absentFrames))
                    scanRest.current.hold(sample, performance.now());
            } else {
                emptyFrames.current = 0;
                // Any detected card counts, including one the gate refused.
                lastCardAt.current = performance.now();
                setTip(null);
            }
            if (result.outcome?.status === "recognised") {
                scanHint.current.clear();
                setHint(null);
                if (sample) scanRest.current.hold(sample, performance.now());
                const { printing } = result.outcome;
                const id = printing.id;
                const thumbnail = result.quad ? still(video, result.quad, result.frameWidth) : "";
                // A transient missing outline or a fluctuating edition is not another copy.
                if (captureGate.current.accept(printing)) {
                    // Foil without being asked where there is nothing else to be: 19757 of the
                    // catalogue's printings were never sold unfoiled, and making someone tick a
                    // box whose answer the catalogue already knows is a step for nothing.
                    stage(toCardRecord(printing), printing.foilOnly || foilRef.current);
                    setCaptures((previous) =>
                        previous.some((entry) => entry.id === id)
                            ? previous
                            : [
                                  {
                                      id,
                                      name: printing.name,
                                      set: printing.set.toUpperCase(),
                                      number: printing.collectorNumber,
                                      thumbnail,
                                      foil: printing.foilOnly,
                                  },
                                  ...previous,
                              ].slice(0, STILL_LIMIT),
                    );
                }
            }
        } catch (reason) {
            if (running.current && generation === scanGeneration.current) {
                setError(reason instanceof Error ? reason.message : String(reason));
            }
        } finally {
            nextScanDelay.current = scanDelay(
                { elapsedMs: performance.now() - started, searching, fast: fastBackend.current },
                tuningRef.current.pacing,
            );
            busy.current = false;
            // On the attempt finishing rather than on it succeeding: a chain that throws is going
            // to keep throwing, and leaving the scrim up would hide the error it is throwing.
            if (running.current && generation === scanGeneration.current) setWarm(true);
        }
    }, [camera.videoRef, stage]);

    // Raised again for each new failure rather than tied to the error itself, so dismissing the
    // notice does not also dismiss the next one. It was not dismissable at all: the alert took an
    // onClose that did nothing, which on a device without a usable camera left the screen stuck
    // behind a dialog with no way out.
    useEffect(() => {
        if (camera.error) setCameraNotice(true);
    }, [camera.error]);

    // The agreement window and the variant selector live in the worker and outlive this screen.
    // Left alone, a card half-recognised before someone walked away would still be sitting there
    // on the way back, agreeing with the first frame of whatever is held up next.
    useEffect(
        () => () => {
            resetLiveTracking();
            captureGate.current.reset();
        },
        [],
    );

    useEffect(() => {
        if (!camera.active || !status) return;
        scanRest.current.reset();
        emptyFrames.current = 0;
        let timer: number | undefined;
        let videoFrame: { video: HTMLVideoElement; handle: number } | undefined;
        let disposed = false;
        let scheduleGeneration = 0;
        const cancel = () => {
            window.clearTimeout(timer);
            if (videoFrame) videoFrame.video.cancelVideoFrameCallback(videoFrame.handle);
            videoFrame = undefined;
        };
        const tick = async () => {
            videoFrame = undefined;
            if (disposed || !running.current) return;
            const generation = scheduleGeneration;
            await step();
            if (disposed || !running.current || generation !== scheduleGeneration) return;
            const video = camera.videoRef.current;
            if (nextScanDelay.current <= 0 && video && "requestVideoFrameCallback" in video)
                videoFrame = { video, handle: video.requestVideoFrameCallback(() => void tick()) };
            else timer = window.setTimeout(tick, nextScanDelay.current);
        };
        const visibility = () => {
            scheduleGeneration += 1;
            cancel();
            running.current =
                !document.hidden && !settings && !staging && !diagnostics && !debugPanel && report === null;
            recognitionWait.current.reset();
            if (!running.current) {
                scanGeneration.current += 1;
                resetLiveTracking();
                scanHint.current.clear();
                setHint(null);
                setTip(null);
                return;
            }
            // Time spent paused does not count towards the tip.
            lastCardAt.current = performance.now();
            if (!busy.current) {
                void tick();
            } else {
                // The previous inference cannot be interrupted; tick will recheck after it ends.
                timer = window.setTimeout(tick, 250);
            }
        };
        document.addEventListener("visibilitychange", visibility);
        visibility();
        // Own clock, because no frames arrive while resting on an empty guide.
        const tipClock = window.setInterval(() => {
            if (running.current) setTip(searchTip(lastSample.current, lastCardAt.current, performance.now()));
        }, 1000);
        return () => {
            disposed = true;
            running.current = false;
            scanGeneration.current += 1;
            cancel();
            window.clearInterval(tipClock);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [camera.active, camera.videoRef, status, step, settings, staging, diagnostics, debugPanel, report]);

    const { hideStaleQuad, staleQuadMs } = tuning.display;
    useEffect(() => {
        if (!hideStaleQuad || !frame?.quad) return;
        const timer = window.setTimeout(() => setStaleFrame(frame), staleQuadMs);
        return () => window.clearTimeout(timer);
    }, [frame, hideStaleQuad, staleQuadMs]);

    const changeTuning = (next: ScannerTuning) => {
        setStoredTuning(next);
        saveScannerTuning(next);
    };

    const saveFrame = async () => {
        const copy = await lastScanFrame();
        try {
            const report = scanFrameReport({
                sequence: copy.sequence,
                frame: copy.frame ? { width: copy.frame.width, height: copy.frame.height } : null,
                log: readouts,
                tuning: tuningRef.current,
                status,
                now: new Date(),
            });
            await downloadScanFrame(copy.frame, report);
        } finally {
            copy.frame?.close();
        }
    };

    const startReport = async () => {
        const bitmap = await lastScanCrop().catch(() => null);
        const crop = bitmap ? await shrinkImage(bitmap).catch(() => null) : null;
        bitmap?.close();
        setReport({ kind: "scanner", recognitions: recognitions.current, crop });
    };

    const confirmed = frame?.outcome?.status === "recognised" ? frame.outcome : null;
    const preview = frame?.preview ?? null;
    const phase: ScanPhase = !status
        ? "loading"
        : !camera.active
          ? "idle"
          : !warm
            ? "warming"
            : confirmed
              ? "confirmed"
              : preview
                ? "preview"
                : "searching";
    const message = !status
        ? t("label.scanner-loading")
        : !camera.active
          ? t("label.scanner-ready", {
                count: status.printings,
                amount: status.printings.toLocaleString(language),
                backend: status.backend,
            })
          : !warm
            ? t("label.scanner-warming")
            : confirmed
              ? t("label.card-confirmed")
              : hint && !(tuning.display.previewWins && preview)
                ? t(HINTS[hint])
                : preview
                  ? t("label.hold-still", { name: preview.name })
                  : tip
                    ? t(TIPS[tip])
                    : t("label.point-at-card");

    return (
        <main
            ref={shell}
            style={{ height: "calc(100svh - var(--scan-offset, 0px))" }}
            className="relative flex items-center justify-center overflow-hidden bg-zinc-950 text-white"
        >
            {/* Full bleed on a phone, a card-shaped column on anything wider: a viewfinder two
                thousand pixels across puts the card in a tenth of the frame and the controls an
                arm's length from it. */}
            <div className="relative isolate size-full sm:aspect-3/4 sm:h-full sm:max-h-[44rem] sm:w-auto sm:overflow-hidden sm:rounded-2xl sm:ring-1 sm:ring-white/10">
                <ScanViewfinder
                    videoRef={camera.videoRef}
                    frame={hideStaleQuad && frame && staleFrame === frame ? { ...frame, quad: null } : frame}
                    phase={phase}
                    confirmations={captures.length}
                >
                    {/* Everything that is set once and then left alone lives up here, out of the
                        way of a thumb: a phone is held in one hand and the lower right corner is
                        the only part of the screen that hand reaches without shifting its grip. */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 bg-gradient-to-b from-black/70 to-transparent p-4 pb-12">
                        <button
                            type="button"
                            aria-label={below?.label ?? t("button.back")}
                            onClick={below?.uncover ?? (() => void navigate({ to: "/scan" }))}
                            className="pointer-events-auto shrink-0 rounded-full bg-black/55 p-2 text-white/70 ring-1 ring-white/10 backdrop-blur hover:text-lime-300"
                        >
                            <ArrowLeftIcon className="size-5" />
                        </button>

                        <p
                            role="status"
                            className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2 rounded-full bg-black/55 px-3.5 py-2 text-sm ring-1 ring-white/10 backdrop-blur"
                        >
                            <span className={`size-2 shrink-0 rounded-full ${DOT[phase]}`} />
                            <span className="truncate">{message}</span>
                        </p>

                        {status ? (
                            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                                {debugChanges > 0 ? (
                                    <button
                                        type="button"
                                        aria-label={t("accessibility.open-debug")}
                                        onClick={() => setDebugPanel(true)}
                                        className="rounded-full bg-amber-400 px-2.5 py-2 text-xs font-semibold text-zinc-950 ring-1 ring-amber-200/60"
                                    >
                                        {t("label.debug-active", { count: debugChanges })}
                                    </button>
                                ) : null}

                                {setScope.length > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => setSettings(true)}
                                        className="rounded-full bg-black/55 px-2.5 py-2 text-xs text-white/80 ring-1 ring-white/10 backdrop-blur"
                                    >
                                        {setScope.length === 1
                                            ? setScope[0].toUpperCase()
                                            : t("label.sets-limited", { count: setScope.length })}
                                    </button>
                                ) : null}

                                {/* For a stack that is all foils. The catalogue already marks the
                                    printings that were never sold any other way; this is for the
                                    ones where being foil is not in the data. */}
                                <button
                                    type="button"
                                    aria-pressed={forceFoil}
                                    aria-label={t("button.mark-foil")}
                                    onClick={() => {
                                        const next = !forceFoil;
                                        setForceFoil(next);
                                        localStorage.setItem(FOIL_KEY, next ? "1" : "");
                                    }}
                                    className={`rounded-full p-2 ring-1 backdrop-blur ${
                                        forceFoil
                                            ? "bg-blue-500/25 text-blue-200 ring-blue-400/40"
                                            : "bg-black/55 text-white/70 ring-white/10 hover:text-lime-300"
                                    }`}
                                >
                                    <SparklesIcon className="size-5" />
                                </button>

                                <button
                                    type="button"
                                    aria-label={t("heading.scan-settings")}
                                    onClick={() => setSettings(true)}
                                    className="rounded-full bg-black/55 p-2 text-white/70 ring-1 ring-white/10 backdrop-blur hover:text-lime-300"
                                >
                                    <Cog6ToothIcon className="size-5" />
                                </button>

                                {signedIn ? (
                                    <button
                                        type="button"
                                        aria-label={tg("button.report-bug")}
                                        onClick={() => void startReport()}
                                        className="rounded-full bg-black/55 p-2 text-white/70 ring-1 ring-white/10 backdrop-blur hover:text-lime-300"
                                    >
                                        <BugAntIcon className="size-5" />
                                    </button>
                                ) : null}

                                <button
                                    type="button"
                                    aria-label={t("button.open-diagnostics")}
                                    onClick={() => setDiagnostics((previous) => !previous)}
                                    className="rounded-full bg-black/55 p-2 text-white/70 ring-1 ring-white/10 backdrop-blur hover:text-lime-300"
                                >
                                    <AdjustmentsHorizontalIcon className="size-5" />
                                </button>
                            </div>
                        ) : null}
                    </div>

                    {admin && tuning.display.readout && readouts.length > 0 ? (
                        <div className="pointer-events-auto absolute inset-x-3 top-18 z-20 flex items-start gap-2 rounded-lg bg-black/65 px-2.5 py-1.5 ring-1 ring-white/10 backdrop-blur">
                            <p className="min-w-0 flex-1 font-mono text-[11px]/4 break-words text-white/85">
                                {readoutSummary(readouts[readouts.length - 1])}
                            </p>
                            <button
                                type="button"
                                aria-label={t("button.save-frame")}
                                onClick={() => void saveFrame().catch(() => undefined)}
                                className="shrink-0 rounded-full p-1 text-white/70 hover:text-lime-300"
                            >
                                <ArrowDownTrayIcon className="size-4" />
                            </button>
                        </div>
                    ) : null}

                    {/* Shown as soon as the scanner is ready, not only while the camera runs: the
                        staged cards outlive a reload, and hiding the way to them behind starting a
                        camera meant a stack scanned yesterday could not be reached at all. */}
                    <AnimatePresence>
                        {status ? (
                            <motion.div
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 24 }}
                                className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 bg-gradient-to-t from-black/80 via-black/55 to-transparent p-4 pt-16"
                            >
                                {captures.length > 0 ? <ScanCaptureStrip captures={captures} /> : null}

                                <div className="flex items-center justify-end">
                                    {/* The one control reached for over and over, and the only one
                                        placed where a thumb already is. */}
                                    <button
                                        type="button"
                                        onClick={() => setStaging(true)}
                                        className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-3 text-white ring-1 ring-white/15 backdrop-blur hover:bg-lime-400/25"
                                    >
                                        <RectangleStackIcon className="size-5" />
                                        <span className="text-base tabular-nums">{stagedCount}</span>
                                        <span className="sr-only">{t("button.open-staged")}</span>
                                    </button>
                                </div>
                            </motion.div>
                        ) : null}
                    </AnimatePresence>

                    {!camera.active && status ? (
                        <div className="absolute inset-0 z-10 grid place-items-center bg-zinc-950/70">
                            <PrimaryButton onClick={() => void camera.start()}>
                                {t("button.start-camera")}
                            </PrimaryButton>
                        </div>
                    ) : null}

                    {!status ? (
                        <ScanLoadGate
                            total={download?.total ?? 0}
                            metered={onMeteredConnection()}
                            progress={progress}
                            error={error}
                            onConfirm={() => {
                                void keepScanDataStored();
                                setError("");
                                setConsented((attempt) => attempt + 1);
                            }}
                        />
                    ) : null}
                </ScanViewfinder>

                <ScanSettingsSheet
                    open={settings}
                    onClose={() => setSettings(false)}
                    camera={camera}
                    language={cardLanguage}
                    onLanguage={(chosen) => {
                        setCardLanguage(chosen);
                        saveScanLanguage(chosen);
                    }}
                    sets={setScope}
                    onSets={chooseSets}
                />

                <ScanStagingSheet open={staging} onClose={() => setStaging(false)} />

                <ScanDiagnostics
                    open={diagnostics}
                    onClose={() => setDiagnostics(false)}
                    status={status}
                    frame={frame}
                    cropRef={cropCanvas}
                    onOpenDebug={
                        admin
                            ? () => {
                                  setDiagnostics(false);
                                  setDebugPanel(true);
                              }
                            : undefined
                    }
                />

                {admin ? (
                    <ScanDebugPanel
                        open={debugPanel}
                        onClose={() => setDebugPanel(false)}
                        tuning={storedTuning}
                        onChange={changeTuning}
                        log={readouts}
                        onSaveFrame={saveFrame}
                    />
                ) : null}

                {report ? <BugReportDialog open={true} onClose={() => setReport(null)} start={report} /> : null}

                {error ? (
                    <p className="absolute inset-x-3 bottom-20 z-30 rounded-lg bg-red-950/90 px-3 py-2 text-sm text-red-200 ring-1 ring-red-500/30">
                        {error}
                    </p>
                ) : null}
            </div>

            <Alert open={Boolean(camera.error) && cameraNotice} onClose={() => setCameraNotice(false)}>
                <AlertTitle>{t("heading.camera-unavailable")}</AlertTitle>
                <AlertDescription>{t(`description.camera-${camera.error ?? "missing"}`)}</AlertDescription>
                {/* Only the browser knows why a camera it has will not open — another app holding
                    it, a driver that gave up — and only it can say so. */}
                {camera.errorDetail ? (
                    <Text className="mt-3 font-mono text-xs break-all">{camera.errorDetail}</Text>
                ) : null}
                <AlertActions>
                    <Button plain onClick={() => setCameraNotice(false)}>
                        {tg("button.close")}
                    </Button>
                </AlertActions>
            </Alert>
        </main>
    );
}
