/** What the advisor's answers come down to for a deck as it is right now. Knows nothing of React. */

import type { DeckCardResponse } from "src/api/generated";
import type {
    CombosResponse,
    CutCandidate,
    CutPhrase,
    Diagnostics,
    Provenance,
    SuggestionGroup,
    SwapsResponse,
} from "src/api/graph-generated";
import { fixOf, shiftTargets } from "src/utils/advisor-directions";
import type { Direction } from "src/utils/advisor-directions";
import { deckDims, needs, plateaued } from "src/utils/advisor-impact";
import type { Dim, Need } from "src/utils/advisor-impact";
import { buildMoves, rankedAdds } from "src/utils/advisor-moves";
import type { Move } from "src/utils/advisor-moves";
import type { AdvisorSettings } from "src/utils/advisor-settings";
import { filterCuts, filterReport } from "src/utils/deck-advisor";
import { curveCounts } from "src/utils/deck-targets";
import { themeListing } from "src/utils/deck-theme-read";
import type { TakenCard } from "src/workspace/deck/advisor-session";

/** The cut reasons that argue for letting a card go, worded as its one fact */
const ARGUES_OUT = new Set(["bucket-crowded", "excluded-theme", "improves-shape", "rarely-played", "stranded"]);

/** What {@link readAdvice} reads */
export type AdviceInput = {
    /** The deck's analysis, `null` until answered */
    report: Diagnostics | null;
    /** The adds, cuts and swaps, `null` until answered */
    answer: SwapsResponse | null;
    /** The reader's settings */
    settings: AdvisorSettings;
    /** The oracle ids of the cards taken from the advisor, see {@link stillTaken} */
    accepted: Array<string>;
    /** The deck as it is right now */
    cards: Array<DeckCardResponse>;
    /** Its cards minus the size it is built to */
    diff: number;
    /** Whether it is read as a cEDH deck */
    cedh: boolean;
    /** Only moves that improve this dimension, `null` for all */
    filter: string | null;
    /** Words the reasons */
    say: {
        /** Why a card is suggested */
        why: (reason: Provenance) => string;
        /** Why a card may go */
        cut: (reason: CutPhrase) => string;
    };
};

/** What the advisor has to say about a deck */
export type Advice = {
    /** Theme id to label */
    themeLabels: Record<string, string>;
    /** What the deck is measured by */
    dims: Array<Dim>;
    /** What it is short of or over on */
    needs: Array<Need>;
    /** What to do next, best first */
    moves: Array<Move>;
    /** The adds a short deck is swiped through, whatever is filtered by */
    swipeMoves: Array<Move>;
    /** The groups packages are cut from */
    groups: Array<SuggestionGroup>;
    /** What may make room for an add, best first */
    roomCuts: Array<CutCandidate>;
    /** One fact per card by oracle id */
    facts: Record<string, string>;
    /** Whether a full deck has nothing left a swap would clearly improve */
    settled: boolean;
};

/**
 * Reads the advisor's answers against the deck as it is right now: what was taken, cut or kept since
 * they were asked for is gone at once
 *
 * @param input the answers and the deck
 *
 * @returns what the advisor has to say
 */
export function readAdvice(input: AdviceInput): Advice {
    const { report, answer, settings, accepted, cards, diff, cedh, filter, say } = input;
    const themeLabels = themeNames(report, answer);
    const dims = report === null ? [] : dimsOf(report, settings, themeLabels);
    if (answer === null) {
        return {
            themeLabels,
            dims,
            needs: needs(dims),
            moves: [],
            swipeMoves: [],
            groups: [],
            roomCuts: [],
            facts: {},
            settled: false,
        };
    }

    const kept = protectedCards(settings, accepted);
    const suggested = filterReport(answer.suggestions, accepted);
    const adds = rankedAdds(suggested, cedh);
    const cuts = filterCuts(answer.cuts, kept, cards);
    const candidates = [...answer.cuts, ...answer.swaps.map((swap) => swap.cut)];
    const roomCuts = filterCuts(
        candidates.filter((cut, index) => candidates.findIndex((one) => one.oracle_id === cut.oracle_id) === index),
        kept,
        cards,
    );

    const facts: Record<string, string> = {};
    for (const add of adds) {
        const best = add.provenance
            .filter((reason) => reason.score > 0)
            .reduce<Provenance | null>(
                (held, reason) => (held !== null && held.score >= reason.score ? held : reason),
                null,
            );
        facts[add.oracle_id] = best === null ? "" : say.why(best);
    }
    for (const cut of roomCuts) {
        const reason = cut.reasons?.find((entry) => ARGUES_OUT.has(entry.code)) ?? cut.reasons?.[0];
        facts[cut.oracle_id] = reason === undefined ? "" : say.cut(reason);
    }

    const board = { diff, adds, cuts: diff === 0 ? roomCuts : cuts, dims, facts };
    return {
        themeLabels,
        dims,
        needs: needs(dims),
        moves: buildMoves({ ...board, filter }),
        swipeMoves: diff < 0 ? buildMoves({ ...board, filter: null }) : [],
        groups: suggested.groups ?? [],
        roomCuts,
        facts,
        settled: diff === 0 && report !== null && plateaued(adds, roomCuts, dims),
    };
}

/**
 * The names of the themes the answers mention
 *
 * @param report the deck's analysis
 * @param answer the adds, cuts and swaps
 *
 * @returns theme id to label
 */
function themeNames(report: Diagnostics | null, answer: SwapsResponse | null): Record<string, string> {
    const named = [
        ...(report?.themes ?? []).map((theme) => [theme.theme, theme.label]),
        ...(answer?.suggestions.off_theme ?? []).map((lean) => [lean.theme, lean.label]),
        ...(answer?.suggestions.excluded ?? []).map((focus) => [focus.value, focus.label]),
    ];
    return Object.fromEntries(named.filter(([, label]) => label !== undefined && label !== ""));
}

/**
 * What a deck is measured by
 *
 * @param report its analysis
 * @param settings the reader's settings
 * @param themeLabels theme id to label
 *
 * @returns the dimensions
 */
function dimsOf(report: Diagnostics, settings: AdvisorSettings, themeLabels: Record<string, string>): Array<Dim> {
    const spells = Math.max(0, report.deck_size - report.lands);
    const listed = themeListing(report, settings.themes, themeLabels).listed.map((row) => row.id);
    return deckDims(report, settings.themes, listed, curveCounts(settings.targets, spells));
}

/**
 * The cards the advisor must not argue against: those the reader kept, and those it argued for itself
 *
 * @param settings the reader's settings
 * @param accepted the oracle ids of the cards taken from the advisor
 *
 * @returns their oracle ids, in an order that does not depend on when they were taken
 */
export function protectedCards(settings: AdvisorSettings, accepted: Array<string>): Array<string> {
    return [...new Set([...accepted, ...settings.kept.map((card) => card.oracle_id)])].sort();
}

/**
 * The Deck entries that are played, without sideboard and maybeboard
 *
 * @param cards the deck as it is right now
 *
 * @returns the entries
 */
function played(cards: Array<DeckCardResponse>): Array<DeckCardResponse> {
    return cards.filter((entry) => entry.zone !== "Maybe" && entry.zone !== "Side");
}

/**
 * How many copies of a card a deck plays, whatever their printing
 *
 * @param cards the deck as it is right now
 * @param oracleId the card
 *
 * @returns the number of copies
 */
export function playedCopies(cards: Array<DeckCardResponse>, oracleId: string): number {
    return played(cards)
        .filter((entry) => entry.card?.oracle_id === oracleId)
        .reduce((sum, entry) => sum + entry.quantity, 0);
}

/**
 * The cards taken from the advisor that the deck still plays, so that one taken out again is
 * suggested once more
 *
 * @param taken the cards that were taken, see `AdvisorSession`
 * @param cards the deck as it is right now
 *
 * @returns their oracle ids
 */
export function stillTaken(taken: Array<TakenCard>, cards: Array<DeckCardResponse>): Array<string> {
    return taken.filter(({ card, before }) => playedCopies(cards, card) > before).map(({ card }) => card);
}

/**
 * The combos of a deck without those that lacked a card it holds by now
 *
 * @param combos the combos as they were answered
 * @param cards the deck as it is right now
 *
 * @returns the combos still worth showing
 */
export function openCombos(combos: CombosResponse, cards: Array<DeckCardResponse>): CombosResponse {
    const held = new Set(played(cards).map((entry) => entry.card?.oracle_id));
    const open = combos.one_short.filter((combo) => !held.has(combo.missing_oracle_id ?? undefined));
    return open.length === combos.one_short.length ? combos : { ...combos, one_short: open };
}

/**
 * Tunes a deck for what a game showed: each direction moves the targets, replacing an earlier answer
 * to the same problem
 *
 * @param settings the reader's settings
 * @param report the deck's analysis
 * @param chosen the new directions
 *
 * @returns the new settings, in which nothing is left to ask
 */
export function tuned(settings: AdvisorSettings, report: Diagnostics, chosen: Array<Direction>): AdvisorSettings {
    return chosen.reduce<AdvisorSettings>(
        (held, direction) => {
            const previous = held.directions.find((one) => one.problem === direction.problem);
            const cleared = previous === undefined ? held : untuned(held, report, previous);
            const fix = fixOf(direction);
            return {
                ...cleared,
                targets: fix === undefined ? cleared.targets : shiftTargets(cleared.targets, report, fix.shift, 1),
                directions: [...cleared.directions, direction],
            };
        },
        { ...settings, debrief_at: null },
    );
}

/**
 * Takes a direction back out of the targets
 *
 * @param settings the reader's settings
 * @param report the deck's analysis, `null` leaves the targets as they are
 * @param direction the direction to drop
 *
 * @returns the new settings
 */
export function untuned(settings: AdvisorSettings, report: Diagnostics | null, direction: Direction): AdvisorSettings {
    const fix = fixOf(direction);
    return {
        ...settings,
        targets:
            fix === undefined || report === null
                ? settings.targets
                : shiftTargets(settings.targets, report, fix.shift, -1),
        directions: settings.directions.filter(
            (held) => held.problem !== direction.problem || held.fix !== direction.fix,
        ),
    };
}
