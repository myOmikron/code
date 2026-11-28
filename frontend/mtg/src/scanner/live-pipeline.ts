//! The recognition chain, split for live use.
//!
//! A single-shot scan may spend seconds on one picture. A live scanner may not: it sees four to
//! ten frames a second and has to stay responsive between them. What makes that possible is that
//! the two halves of the chain cost wildly different amounts. Detection, embedding and the index
//! search are local and quick. Verification loads reference images over the network and compares
//! descriptors, and it is the only part that can say for certain which printing this is.
//!
//! Verification waits for a recurring candidate on every backend. References are fetched
//! concurrently within a time budget and retained in a bounded cache.
import { detectCardsIn, rectifyCardIn, shrinkQuad } from "./card-detect";
import type { CardQuad, Point, RgbaImage } from "./card-detect";
import type { EmbeddingIndex, IndexMatch, NameMatch } from "./embedding-index";
import type { Embedder } from "./embedder";
import { describeCard, discriminatePrintings, verifyAgainst } from "./feature-verify";
import { loadReader } from "./ocr";
import type { ScanLanguage, ScanLanguageChoice } from "./ocr";
import { loadReferences, prefetchReferences, type CachedReference } from "./reference-cache";
import { createLiveBudget } from "./live-budget";
import { conservativeScanner } from "./runtime-policy";
import { createFrameGate } from "./frame-gate";
import type { Shortcoming } from "./frame-gate";
import { measureFrame } from "./image-quality";
import { decideScan } from "./scan-decision";
import type { ScanOutcome } from "./scan-decision";
import { DEFAULT_SCANNER_TUNING, readsTitle } from "./scanner-tuning";
import type { AgreementTuning, DetectionTuning, ScannerTuning } from "./scanner-tuning";
import type { PreviewReadout, VerificationReadout } from "./scan-readout";

/**
 * The crop variants, one per frame rather than all per frame.
 *
 * A sleeve's thickness and whether the card is upside down are both unknown, and a single-shot
 * scan has to try every combination because it gets one look. A live scanner does not: it gets
 * another frame, so it spends one model run per frame instead of four.
 *
 * The list used to be padded with duplicates so that the upright crops came up more often than
 * the upside-down ones. {@link createVariantSelector} makes that unnecessary and harmful: it
 * follows whichever variant is scoring best anyway, and duplicates only cost it exploration
 * slots.
 *
 * Rotations are only upright and upside down. Cards are held roughly the way the camera is, and
 * a card lying on its side is rare enough to be worth catching on a later frame instead.
 */
const VARIANTS: { inset: number; rotation: number }[] = [
    { inset: 0.04, rotation: 0 },
    { inset: 0, rotation: 0 },
    { inset: 0.04, rotation: 2 },
    { inset: 0, rotation: 2 },
];
/** Trims tried when reading the title: as detected, then pulled in far enough to clear a sleeve. */
const OCR_INSETS = [0, 0.04];
/**
 * The scripts auto-detection walks, most printings first.
 *
 * Latin leads because it covers six languages and most of the catalogue, and because its model is
 * the one already on the device. The rest are only ever loaded once a card has actually defeated
 * the current guess, which is what keeps a Latin-only collection from downloading ninety megabytes
 * of Japanese, Chinese, Korean and Russian traineddata it will never read.
 */
const SCRIPTS: ScanLanguage[] = ["en", "ja", "zhs", "zht", "ko", "ru"];
const OCR_DISABLED = "OCR im WebKit-Schutzmodus deaktiviert (Speicherbedarf)";

/** What auto-detection currently believes it is reading, and how long that has been failing. */
let guessed: ScanLanguage = "en";
let misses = 0;
/** The last script that actually produced a name, which is where a fruitless search returns to. */
let settled: ScanLanguage = "en";
/** Scripts tried since the last success, so the walk stops after one lap instead of looping. */
let tried = 0;
/**
 * How often the variant selector tries something other than its current favourite.
 *
 * Cycling blindly through the variants assumes frames are cheap. On a phone running the model on
 * WASM a frame costs the better part of two seconds, and half of them were being spent on a crop
 * that was wrong for the card in view: on one sleeved card the 4% inset named the right printing
 * every time and the bare crop a different, wrong one, turn and turn about. Following whichever
 * variant is currently scoring best, and spending every third frame checking the others, keeps
 * the discovery without paying for it on every frame.
 */
const EXPLORE_EVERY = 3;
/**
 * Whether a variant may be settled on rather than merely sampled.
 *
 * Only upright crops. Rotated ones exist to help the embedding, and nothing downstream needs
 * them: ORB verification is rotation invariant, and the name is read from either end of the card.
 * Letting the selector settle on a rotated crop, meanwhile, costs twice: on a foil the model
 * cannot read at all, every crop scores around the same middling value, and it locked onto one
 * that was plainly upside down on screen, which then also put the title bar out of reach. A
 * margin was not enough, because the differences it was choosing between were noise. Sampling
 * them still happens, so an upside-down card is still seen.
 *
 * @param variant an index into the variant list
 * @returns whether the crop is upright, and so may be settled on and may vote
 */
export const uprightVariant = (variant: number): boolean => VARIANTS[variant].rotation === 0;

/**
 * The part of a frame detection is allowed to look at
 */
export type Region = { x: number; y: number; width: number; height: number };

/**
 * The frame that is drawn and searched, in frame coordinates.
 *
 * One rectangle, not two. Marking a card-shaped guide and then searching a quarter more around it
 * meant everything between the two was examined without being shown: a card box, a stack of
 * sleeves and the neighbouring pile all competed with the card being held up, and none of them
 * were anywhere near the frame the user was aiming at.
 *
 * @param width of the frame
 * @param height of the frame
 * @param viewAspect width over height of the element showing the frame, 0 when unknown
 * @param detection the guide's size and the slack searched around it
 * @returns the region to search
 */
export function guideRegion(
    width: number,
    height: number,
    viewAspect = 0,
    detection: Pick<DetectionTuning, "guideHeight" | "guideMargin"> = DEFAULT_SCANNER_TUNING.detection,
): Region {
    return centred(width, height, detection.guideMargin, viewAspect, detection.guideHeight);
}

/**
 * A centred card-shaped rectangle, sized against what the viewer can actually see.
 *
 * `object-cover` crops the frame to the element's aspect, so a landscape camera in a portrait
 * phone shows about a third of its width. Sizing against the whole frame put both rectangles
 * partly outside the picture.
 *
 * @param width the frame's width
 * @param height the frame's height
 * @param margin how much larger than the guide the rectangle should be
 * @param viewAspect width over height of the element showing the frame, 0 when unknown
 * @param heightFraction share of the visible height the guide covers
 * @returns the rectangle, in frame pixels
 */
function centred(width: number, height: number, margin: number, viewAspect: number, heightFraction: number): Region {
    const visibleWidth = viewAspect > 0 ? Math.min(width, height * viewAspect) : width;
    const visibleHeight = viewAspect > 0 ? Math.min(height, width / viewAspect) : height;
    const guideHeight = Math.min(visibleHeight * heightFraction, visibleWidth * 0.78 * (88 / 63));
    const guideWidth = guideHeight * (63 / 88);
    const boxHeight = Math.min(visibleHeight, guideHeight * margin);
    const boxWidth = Math.min(visibleWidth, guideWidth * margin);
    return {
        x: Math.round((width - boxWidth) / 2),
        y: Math.round((height - boxHeight) / 2),
        width: Math.round(boxWidth),
        height: Math.round(boxHeight),
    };
}

/**
 * Cuts a region out of a frame
 *
 * @param pixels the frame
 * @param region the part to keep
 * @returns the cut-out pixels
 */
function cutRegion(pixels: RgbaImage, region: Region): RgbaImage {
    const data = new Uint8ClampedArray(region.width * region.height * 4);
    for (let row = 0; row < region.height; row += 1) {
        const from = ((region.y + row) * pixels.width + region.x) * 4;
        data.set(pixels.data.subarray(from, from + region.width * 4), row * region.width * 4);
    }
    return { data, width: region.width, height: region.height };
}

/**
 * Moves a quad from region coordinates back into the frame's
 *
 * @param quad
 * @param region
 * @returns the quad in frame coordinates
 */
function offsetQuad(quad: CardQuad, region: Region): CardQuad {
    const move = (point: Point): Point => ({ x: point.x + region.x, y: point.y + region.y });
    return {
        topLeft: move(quad.topLeft),
        topRight: move(quad.topRight),
        bottomRight: move(quad.bottomRight),
        bottomLeft: move(quad.bottomLeft),
    };
}

/**
 * Where one frame's milliseconds went
 */
export type FrameTimings = {
    detect: number;
    gate: number;
    embed: number;
    search: number;
    ocr: number;
    references: number;
    verify: number;
};

/**
 * What the cheap half of the chain found in one frame
 */
export type FramePreview = {
    /** Best printings by embedding alone, best first */
    candidates: IndexMatch[];
    /** The rectified crops they came from, for verification to reuse */
    crops: RgbaImage[];
    /** Where the card sits in the frame, for the overlay */
    quad: CardQuad | null;
    /** How much of the frame the detection covers, 0 to 1 */
    areaFraction: number;
    /** The frame that is both drawn and searched */
    region: Region;
    /** Whether detection found no card (the name predates the removal of the guide fallback) */
    fromGuide: boolean;
    milliseconds: number;
    timings: FrameTimings;
    /** What the title bar read, empty when nothing legible was found */
    title: string;
    /** Why reading failed, empty when it did not */
    ocrError: string;
    /** Which traineddata read the title, so a wrong language is visible rather than guessed at */
    ocrModel: string;
    /** Whether the leading candidate came from the name rather than from the picture */
    named: boolean;
    /** How well the picture alone matched, which is what the variant selector is judged on */
    sightScore: number;
    /** False when there was no card or the gate refused it; such a frame is no evidence */
    attempted: boolean;
    /** Why the gate refused the card, worst first */
    shortcomings: Shortcoming[];
    /** What the gate found wrong without refusing the card, worst first */
    hints: Shortcoming[];
    /** What each stage did, for the debug readout */
    readout: PreviewReadout;
    /** What verification found, set by {@link confirmPreview} */
    verification?: VerificationReadout;
};

/** Geometry available before OCR, embedding or reference downloads. */
export type FrameDetection = Pick<FramePreview, "quad" | "region" | "areaFraction" | "fromGuide"> & {
    frameWidth: number;
    frameHeight: number;
    milliseconds: number;
};

/** A timed-out OCR job may finish, but must not queue work for later frames. */
const readWithinBudget = createLiveBudget();

const frameGate = createFrameGate();

/** Forgets what the frame gate has seen. */
export function resetFrameGate(): void {
    frameGate.reset();
}

/** Why the title was not read on a device where an Admin switched reading off. */
const OCR_SWITCHED_OFF = "OCR im Debug-Modus abgeschaltet";
/** Why the title was not read with a model whose picture path is quick enough on its own. */
const OCR_NOT_FOR_MODEL = "OCR für dieses Modell standardmäßig aus";

const NO_NAME: NameMatch = { name: "", kind: "none", distance: 0 };

/**
 * Identifies a candidate's face, to tell the same printing on two lists apart
 *
 * @param match the candidate
 * @returns its printing and face
 */
const faceOf = (match: IndexMatch): string => `${match.printing.id}/${match.printing.face}`;

/**
 * Runs the local half of the chain on one frame.
 *
 * @param pixels the frame
 * @param index the loaded index
 * @param embedder the loaded model
 * @param variantIndex which crop variant to try, from {@link createVariantSelector}
 * @param language which language of card is being held up
 * @param sets set codes the scan is narrowed to, empty for all
 * @param viewAspect width over height of the element showing the picture
 * @param onDetection receives geometry as soon as detection finishes
 * @param tuning thresholds and switches, the shipped ones unless an Admin changed them
 * @returns the best candidates and the crops they came from
 */
export async function previewFrame(
    pixels: RgbaImage,
    index: EmbeddingIndex,
    embedder: Embedder,
    variantIndex: number,
    language: ScanLanguageChoice = "auto",
    sets: string[] = [],
    viewAspect = 0,
    onDetection?: (detection: FrameDetection) => void,
    tuning: ScannerTuning = DEFAULT_SCANNER_TUNING,
): Promise<FramePreview> {
    const started = performance.now();
    const timings: FrameTimings = { detect: 0, gate: 0, embed: 0, search: 0, ocr: 0, references: 0, verify: 0 };
    const { ocr: reading, verification } = tuning;

    const region = guideRegion(pixels.width, pixels.height, viewAspect, tuning.detection);
    const searched = cutRegion(pixels, region);
    let pass: PreviewReadout["detection"]["pass"] = "none";
    const detected = await detectCardsIn(searched, {
        maxCards: 1,
        workingSize: tuning.detection.workingSize,
        frameSpanFraction: tuning.detection.frameSpanFraction,
        quickPass: tuning.detection.quickPass,
        onPass: (used) => {
            pass = used;
        },
    });
    timings.detect = performance.now() - started;
    // No card, no recognition: an empty guide costs a detection and nothing else.
    const card = detected[0] ?? null;
    const fromGuide = card === null;
    onDetection?.({
        quad: card ? offsetQuad(card.quad, region) : null,
        areaFraction: card?.areaFraction ?? 0,
        region,
        fromGuide,
        frameWidth: pixels.width,
        frameHeight: pixels.height,
        milliseconds: timings.detect,
    });
    // A timed-out read keeps running. On WebKit that would boot a third WASM heap
    // alongside the first inference, defeating the low-memory startup policy.
    const ocrSkipped = conservativeScanner()
        ? OCR_DISABLED
        : readsTitle(reading, embedder.model)
          ? ""
          : reading.mode === "off"
            ? OCR_SWITCHED_OFF
            : OCR_NOT_FOR_MODEL;
    const useOcr = !ocrSkipped;
    const readout: PreviewReadout = {
        detection: { pass: card ? pass : "none", areaFraction: card?.areaFraction ?? 0 },
        gate: null,
        ocr: { readings: [], resolved: "", kind: "none", distance: 0, late: false, skipped: ocrSkipped },
        path: "none",
    };

    const unattempted = (shortcomings: Shortcoming[], hints: Shortcoming[] = []): FramePreview => ({
        candidates: [],
        crops: [],
        quad: card ? offsetQuad(card.quad, region) : null,
        areaFraction: card?.areaFraction ?? 0,
        region,
        fromGuide,
        title: "",
        ocrError: useOcr ? ocrError : ocrSkipped,
        ocrModel: useOcr ? ocrModel : "disabled",
        named: false,
        sightScore: 0,
        attempted: false,
        shortcomings,
        hints,
        milliseconds: performance.now() - started,
        timings,
        readout,
    });

    if (!card) {
        frameGate.missed(tuning.gate);
        return unattempted([]);
    }

    // Refuse a card that cannot be read before paying for OCR, the model and verification.
    const gateStarted = performance.now();
    // Measured on an upright, untrimmed crop; the variant crop may be rotated or trimmed.
    const upright = await rectifyCardIn(searched, card.quad, 0);
    const quality = await measureFrame(upright, card.quad, card.areaFraction, frameGate.previousQuad);
    const verdict = frameGate.judge(quality, card.quad, started, tuning.gate);
    readout.gate = { checks: verdict.checks, rawMotion: verdict.rawMotion, elapsed: verdict.elapsed };
    timings.gate = performance.now() - gateStarted;
    if (verdict.shortcomings.length > 0) return unattempted(verdict.shortcomings, verdict.hints);

    const variant = VARIANTS[variantIndex % VARIANTS.length];
    const quad = variant.inset === 0 ? card.quad : shrinkQuad(card.quad, variant.inset);
    const crop = await rectifyCardIn(searched, quad, variant.rotation);

    // Border, then name, then the model only if the name was not enough. The order is the whole
    // frame budget: reading the title costs around 70 ms against the better part of a second for
    // one model run, and a name is usually the entire answer — 42% of the catalogue's names have
    // exactly one printing and 94% have eight or fewer. Verification decides among a handful by
    // matching features, so for those there is nothing left for a ranking to do.
    // Its own crops, upright, rather than whatever the variant selector happens to be trying this
    // frame. The variants exist to feed the model, and two of the four are useless to a reader:
    // the rotated ones put the title at the bottom upside down. Tying the reading to that lottery
    // is how a legible card came back as "Ge Ly".
    //
    // Both trims are tried because neither is right twice. A quad that landed on the sleeve needs
    // trimming to reach the card; one already tight on the card is pushed off its own title bar by
    // the same trim, since the strip is cut at a fraction of the crop's height. Over 24 photographs
    // the untrimmed crop read 13 names and the trimmed one 5 — and the two together read 16, which
    // is the point: they fail on different cards. The second pass only runs when the first found
    // nothing, and costs a fraction of the model run it is trying to avoid.
    const ocrStarted = performance.now();
    const nameOptions = { fuzzy: reading.fuzzy, maxEdits: reading.maxEdits };
    let title = "";
    let nameMatch = NO_NAME;
    // A read that exceeds the wait budget may still finish while the model runs.
    // Keep it only for this frame, never as a name for a later camera image.
    let lateTitle = "";
    const readingLanguage = language === "auto" ? guessed : language;
    let readCompleted = false;
    for (const inset of useOcr ? OCR_INSETS : []) {
        const text = await readWithinBudget(
            async () => {
                const text = await readName(
                    readingLanguage,
                    await rectifyCardIn(searched, inset === 0 ? card.quad : shrinkQuad(card.quad, inset), 0),
                );
                lateTitle = text;
                return text;
            },
            reading.budgetMs - (performance.now() - ocrStarted),
        );
        if (text === undefined) break;
        readCompleted = true;
        if (!title) title = text;
        nameMatch = text ? index.matchName(text, nameOptions) : NO_NAME;
        readout.ocr.readings.push({
            inset,
            text,
            name: nameMatch.name,
            kind: nameMatch.kind,
            distance: nameMatch.distance,
        });
        if (nameMatch.name) {
            title = text;
            break;
        }
    }
    const resolved = nameMatch.name;
    // One script at a time, and only after the current one has had its chance. Trying them all in
    // a single frame would mean six model loads and two seconds before anything appeared on
    // screen; walking them costs one extra guess per second and settles on the right one for the
    // rest of the stack.
    if (language === "auto" && readCompleted) {
        if (resolved) {
            misses = 0;
            tried = 0;
            settled = guessed;
        } else if ((misses += 1) >= reading.scriptPatience) {
            misses = 0;
            // One lap and no further. A card the scanner cannot read at all looks exactly like a
            // card in an unexpected script, and a borderless Secret Lair walked the search through
            // every model on the list, downloading each of them for nothing. After a full lap it
            // goes back to whatever last worked and waits there rather than keeping shopping.
            if ((tried += 1) >= SCRIPTS.length) {
                tried = 0;
                guessed = settled;
            } else {
                guessed = SCRIPTS[(SCRIPTS.indexOf(guessed) + 1) % SCRIPTS.length];
            }
        }
    }
    timings.ocr = performance.now() - ocrStarted;

    /**
     * Runs the model and projects the result, for the branches that still need it
     *
     * @returns the projected query vector
     */
    const embedded = async (): Promise<Float32Array> => {
        const embedStarted = performance.now();
        const vector = await embedder.embed(crop);
        timings.embed = performance.now() - embedStarted;
        return index.project(vector);
    };

    let byName: IndexMatch[] = [];
    let bySight: IndexMatch[] = [];
    let vector: Float32Array | null = null;
    const searchStarted = performance.now();
    if (resolved && index.countNamed(resolved) <= verification.namedWithoutModel) {
        // Nothing to rank against, and nothing to rank: *all* the printings of this name go to
        // verification as they are. Trimming them to the usual shortlist would be picking six of
        // eight at random, and the two dropped ones are as likely as any to be the right answer.
        byName = index.searchNamed(new Float32Array(index.manifest.dim), resolved, verification.namedWithoutModel);
        timings.search = performance.now() - searchStarted;
    } else if (resolved) {
        // The long tail — one name has 898 printings — and the one job the model is reliably good
        // at even when it is struggling: on a foil whose correct printing sat at rank 1224 of
        // 111k, ranking it against its own namesakes put it first by a clear margin.
        vector = await embedded();
        byName = index.searchNamed(vector, resolved, verification.namedCandidates);
        timings.search = performance.now() - searchStarted - timings.embed;
    } else {
        vector = await embedded();
        const late = lateTitle ? index.matchName(lateTitle, nameOptions) : NO_NAME;
        if (late.name) {
            title = lateTitle;
            nameMatch = late;
            readout.ocr.late = true;
            byName = index.searchNamed(
                vector,
                late.name,
                index.countNamed(late.name) <= verification.namedWithoutModel
                    ? verification.namedWithoutModel
                    : verification.namedCandidates,
            );
        } else {
            bySight = index.search(vector, verification.shortlist);
        }
        timings.search = performance.now() - searchStarted - timings.embed;
    }

    if (reading.sightOnFuzzy && nameMatch.kind === "fuzzy" && bySight.length === 0) {
        const sightStarted = performance.now();
        const embedBefore = timings.embed;
        vector ??= await embedded();
        const listed = new Set(byName.map(faceOf));
        bySight = index.search(vector, verification.shortlist).filter((candidate) => !listed.has(faceOf(candidate)));
        timings.search += performance.now() - sightStarted - (timings.embed - embedBefore);
    }

    // The language the user said they are holding comes first. It is a tiebreak, not a filter:
    // the same card exists in up to eleven languages whose pictures are near identical, so the
    // ranking between them is close to arbitrary, and a Japanese card confirmed as its English
    // printing is the visible result. Wrong guesses cost nothing, since the others stay behind.
    // Two preferences, the narrower one first. A chosen set is an explicit "I am sorting this
    // box", which is a stronger statement than a language; both are preferences rather than
    // filters, so a card from outside the box is still identified and simply ranks behind.
    const wanted = new Set(sets.map((code) => code.toLowerCase()));
    const preferred = (match: IndexMatch) =>
        (wanted.size > 0 && !wanted.has(match.printing.set.toLowerCase()) ? 2 : 0) +
        (match.printing.lang === readingLanguage ? 0 : 1);
    const candidates = [...byName, ...bySight].sort((left, right) => preferred(left) - preferred(right));

    return {
        candidates,
        title,
        ocrError: useOcr ? ocrError : ocrSkipped,
        ocrModel: useOcr ? ocrModel : "disabled",
        named: byName.length > 0,
        sightScore: bySight[0]?.score ?? 0,
        attempted: true,
        shortcomings: [],
        hints: verdict.hints,
        crops: [crop],
        quad: offsetQuad(card.quad, region),
        areaFraction: card.areaFraction,
        region,
        fromGuide,
        milliseconds: performance.now() - started,
        timings,
        readout: {
            ...readout,
            ocr: { ...readout.ocr, resolved: nameMatch.name, kind: nameMatch.kind, distance: nameMatch.distance },
            path:
                byName.length > 0
                    ? bySight.length > 0
                        ? "name+sight"
                        : "name"
                    : bySight.length > 0
                      ? "sight"
                      : "none",
        },
    };
}

/**
 * Starts fetching the reference images a preview's candidates would be verified against.
 *
 * @param preview a frame that produced candidates
 */
export function prefetchPreview(preview: FramePreview): void {
    if (preview.candidates.length > 0) void prefetchReferences(preview.candidates.map((match) => match.printing));
}

/**
 * Why the last attempt to read a name failed, for the debug panel.
 *
 * A silent fallback is the right behaviour and the wrong diagnosis: the first build of this shipped
 * with OCR never running at all, and the only symptom was an empty string next to a zero. The
 * reason is kept so the panel can show it.
 */
let ocrError = "";
let ocrModel = "";

/**
 * Reads the card's name, returning nothing rather than failing when OCR is unavailable.
 *
 * @param language which language of card is being held up, which picks the model
 * @param crop a rectified card
 * @returns the name, or an empty string
 */
async function readName(language: ScanLanguage, crop: RgbaImage): Promise<string> {
    try {
        const reader = await loadReader(language);
        ocrModel = reader.model;
        const name = await reader.readTitle(crop);
        ocrError = "";
        return name;
    } catch (error) {
        ocrError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        return "";
    }
}

/**
 * Reports why the last name reading failed
 *
 * @returns the message, or an empty string when nothing went wrong
 */
export function lastOcrError(): string {
    return ocrError;
}

/**
 * Confirms a preview by matching local features against the candidates' reference scans.
 *
 * @param preview what the cheap half produced; receives what verification found
 * @param tuning thresholds, the shipped ones unless an Admin changed them
 * @returns the answer, or why there is none
 */
export async function confirmPreview(
    preview: FramePreview,
    tuning: ScannerTuning = DEFAULT_SCANNER_TUNING,
): Promise<ScanOutcome> {
    const { minTieInliers, tieRatio, minAcceptInliers } = tuning.verification;
    if (preview.candidates.length === 0 || preview.crops.length === 0) {
        return { status: "unrecognised", reason: "no-card", bestInliers: 0 };
    }

    const referencesStarted = performance.now();
    const entries = await loadReferences(preview.candidates.map((match) => match.printing));
    preview.timings.references = performance.now() - referencesStarted;
    const verifyStarted = performance.now();
    const query = await describeCard(preview.crops[0]);
    const verified: { match: IndexMatch; inliers: number; homography: number[] | null }[] = [];
    for (const [index, match] of preview.candidates.entries()) {
        const entry = entries[index];
        if (!entry) continue;
        const result = await verifyAgainst(query, entry.features);
        verified.push({ match, inliers: result.inliers, homography: result.homography });
    }
    verified.sort((first, second) => second.inliers - first.inliers);

    let preferred: IndexMatch | undefined;
    const leader = verified[0];
    if (leader) {
        const tied = verified.filter(
            (candidate) =>
                candidate.inliers >= minTieInliers &&
                candidate.inliers >= leader.inliers * tieRatio &&
                candidate.homography !== null,
        );
        if (tied.length > 1) {
            const usable = tied
                .map((candidate) => ({
                    candidate,
                    entry: entries[preview.candidates.indexOf(candidate.match)],
                }))
                .filter((pair): pair is { candidate: (typeof tied)[0]; entry: CachedReference } => Boolean(pair.entry));
            if (usable.length > 1) {
                const decision = await discriminatePrintings(
                    preview.crops[0],
                    usable.map((pair) => ({ reference: pair.entry.image, homography: pair.candidate.homography! })),
                );
                if (decision) {
                    const winner = usable[decision.index].candidate;
                    preferred = winner.match;
                }
            }
        }
    }

    preview.timings.verify = performance.now() - verifyStarted;
    preview.verification = {
        candidates: verified.slice(0, 5).map((entry) => ({
            name: entry.match.printing.name,
            set: entry.match.printing.set,
            collectorNumber: entry.match.printing.collectorNumber,
            inliers: entry.inliers,
        })),
        preferred: preferred ? `${preferred.printing.set}/${preferred.printing.collectorNumber}` : null,
        references: entries.filter(Boolean).length,
    };
    return decideScan(
        verified.map((entry) => ({ match: entry.match, inliers: entry.inliers })),
        preferred,
        minAcceptInliers,
    );
}

/**
 * Counts how often a printing has come up among the recent frames
 */
export type AgreementTracker = {
    /**
     * Records this frame's leading printing and reports whether the window backs it
     *
     * @param id the leading printing, or null when nothing was found
     * @param score how well it matched, which decides between candidates that both recur
     * @param named whether it came from the name on the card rather than from the picture
     * @param limits how far back to count and how often it must recur
     * @returns whether this printing is the window's best and has come up often enough
     */
    seen(id: string | null, score: number, named: boolean, limits?: AgreementTuning): boolean;
    /** @returns the frames currently in the window, oldest first */
    entries(): { id: string; score: number; named: boolean }[];
    /** Forgets the window, after a card is accepted or taken away */
    reset(): void;
};

/**
 * Chooses which crop variant a frame should spend its one model run on.
 *
 * @returns a selector that follows the best-scoring variant and keeps sampling the rest
 */
export function createVariantSelector(): VariantSelector {
    const recent = new Float32Array(VARIANTS.length).fill(-1);
    let frame = -1;
    let explored = -1;
    return {
        /**
         * Picks the variant for the next frame
         *
         * @param steady whether the last frame read a name, which leaves nothing to explore for
         * @returns an index into the variant list
         */
        next(steady = false): number {
            frame += 1;
            // Nothing to explore while the title is being read. The variants exist to find a crop
            // the model likes, and with a resolved name the model is not the one answering: the
            // crop no longer decides which card this is, so trying another one only costs a frame
            // that cannot agree with its neighbours.
            if (steady || frame % EXPLORE_EVERY !== 0) {
                let best = -1;
                for (let variant = 0; variant < VARIANTS.length; variant += 1) {
                    if (!uprightVariant(variant) || recent[variant] < 0) continue;
                    if (best < 0 || recent[variant] > recent[best]) best = variant;
                }
                if (best >= 0) return best;
            }
            // Its own counter, not the frame number: with a shared one the stride and the list
            // length share a factor and exploration keeps revisiting the same two variants.
            explored += 1;
            return explored % VARIANTS.length;
        },
        /**
         * Records how well a variant did, so the next choice can follow it
         *
         * @param variant
         * @param score
         */
        record(variant: number, score: number): void {
            recent[variant % VARIANTS.length] = score;
        },
        /**
         * Forgets what it learned, for when the card changes
         */
        reset(): void {
            recent.fill(-1);
            frame = -1;
            explored = -1;
        },
    };
}

/**
 * Follows whichever crop variant is currently working
 */
export type VariantSelector = {
    /**
     * Picks the variant for the next frame
     *
     * @param steady whether the last frame read a name, which leaves nothing to explore for
     * @returns an index into the variant list
     */
    next(steady?: boolean): number;
    /**
     * Records how well a variant did
     *
     * @param variant
     * @param score
     */
    record(variant: number, score: number): void;
    /** Forgets what it learned, for when the card changes */
    reset(): void;
};

/**
 * Tracks agreement over a sliding window, which is what gates the expensive half.
 *
 * @returns a tracker that reports when a candidate has come up often enough
 */
export function createAgreementTracker(): AgreementTracker {
    let window: { id: string; score: number; named: boolean }[] = [];
    return {
        /**
         * Records this frame's leader and reports whether the window agrees
         *
         * @param id
         * @param score
         * @param named
         * @param limits how far back to count and how often it must recur
         * @returns whether it recurs and no rival in the window scored better
         */
        seen(
            id: string | null,
            score: number,
            named: boolean,
            limits: AgreementTuning = DEFAULT_SCANNER_TUNING.agreement,
        ): boolean {
            // A frame that found no card is not evidence about which card this is, so it does not
            // take a place in the window. It used to: with four places and a hand-held card that
            // drops out of detection every other frame, the two agreeing frames were pushed apart
            // before they could ever be counted together, and the panel said the frames did not
            // agree when in truth they had never been in the room at the same time.
            if (id === null) return false;

            window.push({ id, score, named });
            while (window.length > limits.window) window.shift();

            // A reading of the card beats a resemblance to it, and numbers only settle ties among
            // equals. The two are not the same quantity: a name-restricted search ranks a handful
            // of printings, a full search ranks 111k rows, and on a foil the right printing scored
            // 0.336 among its namesakes while an unrelated card scored 0.644 across the index.
            // Comparing them by number alone would rule out exactly the answer the name found.
            const tally = new Map<string, { hits: number; score: number; named: boolean }>();
            for (const entry of window) {
                const held = tally.get(entry.id);
                if (held) held.hits += 1;
                else tally.set(entry.id, { hits: 1, score: entry.score, named: entry.named });
            }

            const hits = tally.get(id)?.hits ?? 0;
            // A rival has to be at least as well attested before it counts as beating anything.
            // Any single better-scoring frame used to veto outright, so one stray reading in four
            // held up an answer that the other three agreed on, and the card had to be presented
            // again from scratch.
            let beaten = false;
            for (const [other, stats] of tally) {
                if (other === id) continue;
                // A name read off the card still wins outright, however rarely it turned up: the
                // two quantities are not comparable, and on a foil the right printing scored 0.336
                // among its namesakes while an unrelated card scored 0.644 across the whole index.
                if (stats.named !== named) {
                    if (stats.named) beaten = true;
                    continue;
                }
                // Between equals, though, a rival has to be at least as well attested. A single
                // better-scoring frame used to veto outright, so one stray reading in four held up
                // an answer the other three agreed on and the card had to be presented again.
                if (stats.hits >= hits && stats.score > score) beaten = true;
            }
            return hits >= limits.hits && !beaten;
        },
        /**
         * Lists the window
         *
         * @returns its frames, oldest first
         */
        entries() {
            return window.map((entry) => ({ ...entry }));
        },
        /**
         * Forgets the window
         */
        reset(): void {
            window = [];
        },
    };
}
