import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DeckAdvisorSwipe } from "src/components/deck-advisor-swipe";
import { DeckAdvisorSwipeGate } from "src/components/deck-advisor-swipe-gate";
import type { DeckAdvisorSwipeGateProps } from "src/components/deck-advisor-swipe-gate";
import type { AdviceActions } from "src/components/workspace/advisor/use-advice-moves";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useKeepTab } from "src/context/workspace-context";
import type { AddMove } from "src/utils/advisor-packages";
import type { IgnoredCard } from "src/utils/advisor-settings";
import type { Printing } from "src/utils/scryfall";
import type { Advice } from "src/workspace/deck/advice";
import type { AdvisedCard, PackageCard } from "src/workspace/deck/advice-moves";

/** The last swipe, as it is taken back */
type Swiped =
    | { kind: "add"; card: AdvisedCard }
    | { kind: "never"; card: IgnoredCard }
    | { kind: "package"; cards: Array<PackageCard>; left: Array<IgnoredCard> };

/** The properties for {@link AdvisorSwipe} */
export type AdvisorSwipeProps = {
    /** The deck's advisor */
    advisor: Advisor;
    /** What it has to say */
    advice: Advice;
    /** The ways to follow it */
    actions: AdviceActions;
    /** The printings by name */
    printings: Map<string, Printing>;
    /** Whether the advisor is still working out what to suggest */
    loading: boolean;
    /** Theme id to label */
    themeLabels: Record<string, string>;
    /** What stands in front of it while the deck has no commander, `null` with one */
    gate: Pick<DeckAdvisorSwipeGateProps, "guess" | "choices"> | null;
    /** Back to the Tab */
    onClose: () => void;
};

/**
 * Card swiping over the whole window, like a dialog of its Tab
 *
 * @returns the overlay
 */
export function AdvisorSwipe(props: AdvisorSwipeProps) {
    const { advisor, advice, actions, printings, loading, themeLabels, gate, onClose } = props;
    const { reading, session, colors } = advisor;
    const { silent } = actions;
    const keepTab = useKeepTab();
    const [anyway, setAnyway] = useState(false);
    const [last, setLast] = useState<Swiped | null>(null);
    const target = reading.target;

    useEffect(() => {
        const { overflow } = document.body.style;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = overflow;
        };
    }, []);

    const never = (cards: Array<IgnoredCard>) =>
        session.change((held) => {
            const fresh = cards.filter((card) => !held.ignored.some((one) => one.oracle_id === card.oracle_id));
            return fresh.length === 0 ? held : { ...held, ignored: [...held.ignored, ...fresh] };
        });
    const again = (cards: Array<IgnoredCard>) => {
        const ids = new Set(cards.map((card) => card.oracle_id));
        session.change((held) => ({ ...held, ignored: held.ignored.filter((one) => !ids.has(one.oracle_id)) }));
    };
    const named = (move: AddMove): IgnoredCard => ({ oracle_id: move.oracle_id, name: move.name });
    const undo = async () => {
        if (last === null) return;
        setLast(null);
        if (last.kind === "never") again([last.card]);
        if (last.kind === "add") await silent.takeBack(last.card, colors);
        if (last.kind === "package") {
            if (last.left.length > 0) again(last.left);
            if (last.cards.length > 0) await silent.takeBackPackage(last.cards, colors);
        }
    };

    if (target === null) return null;
    return createPortal(
        gate !== null && !anyway ? (
            <DeckAdvisorSwipeGate
                guess={gate.guess}
                choices={gate.choices}
                onMake={actions.lead}
                onAnyway={() => setAnyway(true)}
                onClose={onClose}
            />
        ) : (
            <DeckAdvisorSwipe
                moves={advice.swipeMoves}
                groups={advice.groups}
                cards={printings}
                count={reading.legality.cards}
                target={target}
                colors={colors}
                themeLabels={themeLabels}
                loading={loading}
                canUndo={last !== null}
                onAdd={async (move) => {
                    const printing = printings.get(move.name);
                    if (printing === undefined) return;
                    keepTab();
                    setLast({ kind: "add", card: move.suggestion });
                    if (!(await silent.add(move.suggestion, printing, colors))) setLast(null);
                }}
                onNever={(move) => {
                    setLast({ kind: "never", card: named(move) });
                    never([named(move)]);
                }}
                onAddPackage={async (chosen, left) => {
                    keepTab();
                    const cards = chosen.flatMap(({ name, suggestion }) => {
                        const printing = printings.get(name);
                        return printing === undefined ? [] : [{ suggestion, printing }];
                    });
                    setLast({ kind: "package", cards, left: left.map(named) });
                    never(left.map(named));
                    if (cards.length > 0 && !(await silent.addPackage(cards, colors)))
                        setLast({ kind: "package", cards: [], left: left.map(named) });
                }}
                onUndo={undo}
                onClose={onClose}
            />
        ),
        document.body,
    );
}
