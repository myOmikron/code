import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { Diagnostics } from "src/api/graph-generated";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useDeckReading } from "src/components/workspace/deck/use-deck-reading";
import type { DeckReading } from "src/components/workspace/deck/use-deck-reading";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useTabId, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { DEFAULT_ADVISOR_SETTINGS, fromResponse } from "src/utils/advisor-settings";
import type { AdvisorSettings } from "src/utils/advisor-settings";
import { bracketSpeed, playedNames } from "src/utils/deck-advisor";
import type { AdvisorDeck } from "src/utils/deck-advisor";
import { commanderColors } from "src/utils/deck-rules";
import type { DeckTargets } from "src/utils/deck-targets";
import type { ThemePrefs } from "src/utils/deck-theme-prefs";
import { useBracketClaim } from "src/utils/use-bracket-claim";
import { useDeckAnalysis } from "src/utils/use-deck-analysis";
import { cedhCockpitApplies } from "src/utils/use-deck-lines";
import type { GraphQuery } from "src/utils/use-graph-query";
import { isShown } from "src/workspace/arrangement";
import { protectedCards } from "src/workspace/deck/advice";
import { advisorSettingsKey } from "src/workspace/deck/advisor-session";
import type { AdvisorSession } from "src/workspace/deck/advisor-session";

/** What the graph is asked about a deck. Equal in all Tabs of the deck, so that they share the answer. */
export type AdvisorQuery = {
    /** The deck as the graph takes it */
    deck: AdvisorDeck;
    /** The names of its cards, for those the graph does not know yet */
    names: Array<string>;
    /** How fast it is meant to be, 0 to 1 */
    speed: number;
    /** The oracle ids of the cards never to offer */
    excluded: Array<string>;
    /** The oracle ids of the cards never to argue against */
    kept: Array<string>;
    /** The themes to argue for and against */
    themes: ThemePrefs;
    /** The restriction on the pool to draw from, `null` for none */
    pool: string | null;
    /** The shape to measure the deck against */
    targets: DeckTargets;
};

/** The advisor of an open deck, as one of its Tabs has it */
export type Advisor = {
    /** The deck */
    open: ReadyDeck;
    /** The deck read against its format */
    reading: DeckReading;
    /** What the deck's advisor Tabs share */
    session: AdvisorSession;
    /** The reader's settings */
    settings: AdvisorSettings;
    /** Whether the settings were read */
    ready: boolean;
    /** The oracle ids of the cards taken from the advisor */
    accepted: Array<string>;
    /** What the deck is asked about right now */
    query: AdvisorQuery;
    /** The same as long as the Tab is on show, then as it was last; `null` until it was on show with settings */
    shown: AdvisorQuery | null;
    /** The analysis of the deck's shape */
    analysis: GraphQuery<Diagnostics>;
    /** Whether it is read as a cEDH deck */
    cedh: boolean;
    /** Its cards minus the size it is built to */
    diff: number;
    /** How many colours it has */
    colors: number;
    /** Replaces the settings */
    save: (next: AdvisorSettings) => void;
};

/**
 * Follows a value as long as it may, then keeps what it was last
 *
 * @param value the value, the same object while nothing changed
 * @param live whether to follow it
 *
 * @returns the value, `null` until it was followed once
 */
function useHeld<T>(value: T, live: boolean): T | null {
    const [held, setHeld] = useState<T | null>(null);
    if (live && held !== value) setHeld(value);
    return live ? value : held;
}

/**
 * The advisor of an open deck: its settings, and the analysis all its Tabs share. A Tab behind
 * another one asks nothing; it catches up once it is on show again.
 *
 * @param open the deck
 *
 * @returns the advisor
 */
export function useAdvisor(open: ReadyDeck): Advisor {
    const { deck, cards } = open;
    const [tg] = useTranslation();
    const { advisors } = useWorkspace();
    const reading = useDeckReading(open);
    const actions = useDeckActions(open);
    const session = advisors.of(open.ref.id);
    const { accepted } = useSyncExternalStore(session.subscribe, session.getState);
    const read = useQuery({
        queryKey: advisorSettingsKey(open.ref.id),
        queryFn: async () => fromResponse(await Api.decks.advisorSettings.get(open.ref.id)),
    });
    const settings = read.data ?? DEFAULT_ADVISOR_SETTINGS;
    const ready = read.data !== undefined;

    const { advisor, legality, target, rules } = reading;
    const speed = bracketSpeed(deck.bracket);
    const query = useMemo(
        () => ({
            deck: advisor,
            names: playedNames(cards),
            speed,
            excluded: settings.ignored.map((card) => card.oracle_id),
            kept: protectedCards(settings, accepted),
            themes: settings.themes,
            pool: settings.pool_query,
            targets: settings.targets,
        }),
        [advisor, cards, speed, settings, accepted],
    );
    const tab = useTabId();
    const visible = useWorkspaceState((state) => state.cover === null && isShown(state.arrangement, tab));
    const known = ready && rules !== undefined && deck.format === "commander";
    const shown = useHeld(query, visible && known);
    const asked = shown ?? query;
    const analysis = useDeckAnalysis(asked.deck, asked.speed, shown !== null, asked.targets);

    useBracketClaim(
        open.ref.id,
        deck.bracket ?? null,
        legality.cards,
        target,
        legality.combos === null || actions === null ? null : reading.detected,
        (bracket) => actions?.setBracket(bracket, tg("toast.bracket-detected", { number: bracket })),
    );

    const colors = useMemo(
        () => (advisor.identity ?? commanderColors(cards.filter((entry) => entry.zone === "Commander"))).length,
        [advisor, cards],
    );
    const save = useCallback((next: AdvisorSettings) => session.change(() => next), [session]);

    return {
        open,
        reading,
        session,
        settings,
        ready,
        accepted,
        query,
        shown,
        analysis,
        cedh: cedhCockpitApplies(speed),
        diff: target === null ? -1 : legality.cards - target,
        colors,
        save,
    };
}
