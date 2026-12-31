import { Button, notify } from "components";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutGroup } from "motion/react";
import type { Suggestion } from "src/api/graph-generated";
import { DeckAdvisorCommanderBanner } from "src/components/deck-advisor-commander-banner";
import { DeckAdvisorHeader } from "src/components/deck-advisor-header";
import { dimLabel } from "src/components/deck-advisor-impact-badges";
import { DeckAdvisorMoves } from "src/components/deck-advisor-moves";
import { DeckAdvisorNeeds } from "src/components/deck-advisor-needs";
import { DeckAdvisorOffTheme } from "src/components/deck-advisor-off-theme";
import { DeckAdvisorPlateauDialog } from "src/components/deck-advisor-plateau-dialog";
import { DeckAdvisorRoomDialog } from "src/components/deck-advisor-room-dialog";
import { DeckAdvisorState } from "src/components/deck-advisor-state";
import { DeckAdvisorUpdating } from "src/components/deck-advisor-updating";
import { DeckFillDialog } from "src/components/deck-fill-dialog";
import { AdvisorSwipe } from "src/components/workspace/advisor/advisor-swipe";
import { useAdviceMoves } from "src/components/workspace/advisor/use-advice-moves";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useAdvisorDialogs } from "src/components/workspace/advisor/use-advisor-dialogs";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import {
    useKeepTab,
    useOpenPlace,
    useTabActive,
    useTabId,
    useTabTail,
    useTabView,
} from "src/context/workspace-context";
import { roomFor } from "src/utils/advisor-impact";
import type { Move } from "src/utils/advisor-moves";
import { say, sayWhy } from "src/utils/advisor-phrase";
import { commanderCandidates } from "src/utils/commander";
import { defaultFoil } from "src/utils/default-finish";
import type { Printing } from "src/utils/scryfall";
import { useBracketMarks } from "src/utils/use-bracket-marks";
import { useDeckSwaps } from "src/utils/use-deck-swaps";
import { useEdhrecWarm } from "src/utils/use-edhrec-warm";
import { useSuggestionCards } from "src/utils/use-suggestion-cards";
import { readAdvice } from "src/workspace/deck/advice";
import { daysFromNow } from "src/workspace/deck/advisor-session";
import { catalogCard } from "src/workspace/deck/catalog-card";

/** How long after "play it first" the advisor asks how it went, in days */
const DEBRIEF_AFTER_DAYS = 3;

/** What a Tab's URL carries while cards are swiped */
const SWIPING = "?swipe=true";

/** The properties for {@link AdvisorSuggestions} */
export type AdvisorSuggestionsProps = {
    /** The deck's advisor */
    advisor: Advisor;
};

/**
 * What the advisor would do next: cards to add while the deck is short, to cut while it is over, and
 * to trade once it is full. Following it changes the shared deck, so its other Tabs show it at once.
 *
 * @returns the view
 */
export function AdvisorSuggestions({ advisor }: AdvisorSuggestionsProps) {
    const { open, reading, session, settings, accepted, query, shown, analysis, cedh, diff } = advisor;
    const { cards } = open;
    const [t] = useTranslation("advisor");
    const tab = useTabId();
    const active = useTabActive();
    const helpOpen = useShortcutHelpOpen();
    const keepTab = useKeepTab();
    const openPlace = useOpenPlace();
    const [tail, setTail] = useTabTail();
    const [filter, setFilter] = useTabView<string | null>(`need:${open.ref.id}`, null);
    const [roomOf, setRoomOf] = useState<Suggestion | null>(null);
    const [filling, setFilling] = useState(false);
    const [settledOpen, setSettledOpen] = useState(false);

    const swiping = active && new URLSearchParams(tail).get("swipe") === "true";
    const goals = useAdvisorDialogs(advisor, swiping);

    const asked = shown ?? query;
    const swaps = useDeckSwaps(
        asked.deck,
        asked.speed,
        asked.excluded,
        asked.themes,
        asked.kept,
        asked.pool,
        asked.targets,
        shown !== null,
    );
    const answer = swaps.data;
    const report = analysis.data;

    const advice = useMemo(
        () =>
            readAdvice({
                report,
                answer,
                settings,
                accepted,
                cards,
                diff,
                cedh,
                filter,
                say: { why: (reason) => sayWhy(t, reason), cut: (reason) => say(t, "cut", reason) },
            }),
        [report, answer, settings, accepted, cards, diff, cedh, filter, t],
    );
    const themeLabels = useMemo(
        () => ({ ...goals.themeLabels, ...advice.themeLabels }),
        [goals.themeLabels, advice.themeLabels],
    );

    const names = useMemo(
        () =>
            answer === null
                ? []
                : [
                      ...new Set([
                          ...answer.suggestions.suggestions.map((card) => card.name),
                          ...answer.cuts.map((cut) => cut.name),
                          ...answer.swaps.map((swap) => swap.cut.name),
                      ]),
                  ].sort(),
        [answer],
    );
    const lookup = useSuggestionCards(names);
    const candidates = useMemo(
        () => [...lookup.cards].map(([name, printing]) => ({ name, printing: printing.id })),
        [lookup.cards],
    );
    const marks = useBracketMarks(reading.legality, reading.claimed, candidates);
    const actions = useAdviceMoves(advisor, lookup.cards);

    const led = cards.some((entry) => entry.zone === "Commander");
    const guess = led ? null : (answer?.suggestions.commander ?? null);
    const choices = useMemo(
        () => commanderCandidates(cards).map((entry) => ({ uuid: entry.uuid, name: entry.card?.name ?? "" })),
        [cards],
    );
    const { commanders } = asked.deck;
    const warming = useMemo(() => {
        if (commanders.length > 0) return commanders;
        const guessed = cards.find((entry) => entry.card?.name === guess)?.card?.oracle_id;
        return guessed == null ? [] : [guessed];
    }, [commanders, cards, guess]);
    useEdhrecWarm(
        warming,
        (answer?.suggestions.notes ?? []).some((note) => note.code === "edhrec-pending"),
    );

    const parked = useMemo(
        () => new Set(cards.filter((entry) => entry.zone === "Maybe").flatMap((entry) => entry.card?.oracle_id ?? [])),
        [cards],
    );
    const roomOptions = useMemo(
        () => (roomOf === null ? [] : roomFor(roomOf, advice.roomCuts, advice.dims)),
        [roomOf, advice.roomCuts, advice.dims],
    );

    const settled = advice.settled && !swaps.stale && !analysis.stale;
    useEffect(() => {
        if (!settled || !active || swiping || goals.busy || settings.debrief_at !== null) return;
        if (session.ask("plateau")) setSettledOpen(true);
    }, [settled, active, swiping, goals.busy, settings.debrief_at, session]);

    const onPrimary = useCallback(
        (move: Move) => {
            if (move.kind === "cut") actions.cut(move.cut);
            else if (diff === 0) setRoomOf(move.suggestion);
            else actions.add(move.suggestion);
        },
        [actions, diff],
    );
    const onIgnore = useCallback((move: Move) => actions.ignore(move), [actions]);
    const onKeep = useCallback((move: Move) => actions.keep(move), [actions]);
    const onMaybe = useCallback(
        (move: Move) => {
            if (move.kind === "add") actions.park(move.suggestion);
        },
        [actions],
    );
    const fill = async (printings: Array<Printing>) => {
        keepTab();
        const copies = printings.map((printing) => ({
            printing: printing.id,
            quantity: 1,
            zone: "Main" as const,
            foil: defaultFoil(printing.finishes),
            card: catalogCard(printing),
        }));
        return (await open.edit?.fill(copies)) ?? false;
    };

    usePageShortcuts([{ keys: "A", description: t("description.shortcut-take") }]);

    const filterDim = advice.dims.find((dim) => dim.key === filter);
    const quiet = "text-sm text-zinc-500 dark:text-zinc-400";
    const empty =
        filterDim !== undefined ? (
            <div className={`flex flex-wrap items-center gap-3 ${quiet}`}>
                {t("description.no-moves-for", { name: dimLabel(t, filterDim, themeLabels) })}
                <Button plain onClick={() => setFilter(null)}>
                    {t("button.show-all")}
                </Button>
            </div>
        ) : diff === 0 ? (
            <div className={`flex flex-wrap items-center gap-3 ${quiet}`}>
                {t("description.no-improvements")}
                <Button outline onClick={goals.openDebrief}>
                    {t("button.how-did-it-play")}
                </Button>
            </div>
        ) : (
            <p className={quiet}>
                {t(answer?.suggestions.commander === null ? "description.no-commander" : "description.no-suggestions")}
            </p>
        );

    return (
        <LayoutGroup id={tab}>
            <DeckAdvisorHeader
                count={reading.legality.cards}
                target={reading.target}
                goals={goals.goals}
                onOpenGoals={goals.openGoals}
                onFill={() => setFilling(true)}
                onSwipe={() => setTail(SWIPING, true)}
            />
            {!led && (
                <DeckAdvisorCommanderBanner
                    guess={guess}
                    choices={choices}
                    onMake={actions.lead}
                    onChoose={() =>
                        openPlace({ block: "deck-cards", subject: open.ref, params: {}, tail: "?zone=Commander" })
                    }
                />
            )}
            {answer === null ? (
                <DeckAdvisorState state={swaps.state} />
            ) : (
                <>
                    <DeckAdvisorOffTheme
                        leans={answer.suggestions.off_theme ?? []}
                        onExclude={(theme) => goals.setThemeLevel(theme, "avoid")}
                    />
                    <div aria-busy={swaps.stale} className={"relative flex flex-col gap-4"}>
                        {swaps.stale && <DeckAdvisorUpdating />}
                        <DeckAdvisorNeeds
                            needs={advice.needs}
                            themeLabels={themeLabels}
                            selected={filter}
                            onSelect={setFilter}
                        />
                        <DeckAdvisorMoves
                            moves={advice.moves}
                            batch={answer.suggestions.suggestions}
                            notes={answer.suggestions.notes ?? []}
                            cards={lookup.cards}
                            cardsState={lookup.state}
                            onRetryCards={lookup.retry}
                            onPrimary={onPrimary}
                            onIgnore={onIgnore}
                            onMaybe={onMaybe}
                            onKeep={onKeep}
                            maybeOracles={parked}
                            busyOracle={null}
                            themeLabels={themeLabels}
                            highlight={filter}
                            marks={marks}
                            bracket={reading.claimed?.number ?? null}
                            shortcuts={
                                active &&
                                !swiping &&
                                !helpOpen &&
                                !goals.busy &&
                                !filling &&
                                !settledOpen &&
                                roomOf === null
                            }
                            empty={empty}
                        />
                    </div>
                </>
            )}

            <DeckAdvisorRoomDialog
                add={roomOf}
                options={roomOptions}
                facts={advice.facts}
                cards={lookup.cards}
                themeLabels={themeLabels}
                busy={false}
                onSwap={(going, coming) => {
                    setRoomOf(null);
                    actions.swap(going, coming);
                }}
                onMaybe={(suggestion) => {
                    setRoomOf(null);
                    actions.park(suggestion);
                }}
                onClose={() => setRoomOf(null)}
            />
            <DeckAdvisorPlateauDialog
                open={settledOpen}
                onPlay={() => {
                    setSettledOpen(false);
                    session.change((held) => ({
                        ...held,
                        debrief_at: daysFromNow(DEBRIEF_AFTER_DAYS, Date.now()),
                    }));
                    notify.success(t("toast.debrief-scheduled", { count: DEBRIEF_AFTER_DAYS }));
                }}
                onClose={() => setSettledOpen(false)}
            />
            <DeckFillDialog
                open={filling}
                onClose={() => setFilling(false)}
                deckUuid={open.ref.id}
                deck={query.deck}
                speed={query.speed}
                excluded={query.excluded}
                themes={query.themes}
                poolQuery={query.pool}
                targets={query.targets}
                onFile={fill}
                onFilled={() => undefined}
                counts={reading.legality}
                claim={reading.claimed}
            />
            {goals.dialogs}
            {swiping && (
                <AdvisorSwipe
                    advisor={advisor}
                    advice={advice}
                    actions={actions}
                    printings={lookup.cards}
                    loading={answer === null || swaps.stale || lookup.state !== "ready"}
                    themeLabels={themeLabels}
                    gate={led ? null : { guess, choices }}
                    onClose={() => setTail("")}
                />
            )}
        </LayoutGroup>
    );
}
