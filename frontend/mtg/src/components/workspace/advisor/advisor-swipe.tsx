import { notify } from "components";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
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
type Swiped = {
    /** The cards it added */
    added: Array<AdvisedCard>;
    /** The cards it ruled out */
    ruledOut: Array<IgnoredCard>;
};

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
    const [t] = useTranslation("advisor");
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

    const named = (move: AddMove): IgnoredCard => ({ oracle_id: move.oracle_id, name: move.name });
    const undo = async () => {
        if (last === null) return;
        setLast(null);
        const written = last.added.length === 0 ? undefined : silent.takeBack(last.added, colors);
        if (written === null) {
            notify.error(t("toast.added-not-in-deck"));
            return;
        }
        if (last.ruledOut.length > 0) session.removeFrom("ignored", last.ruledOut);
        await written;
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
                    setLast({ added: [move.suggestion], ruledOut: [] });
                    if (!(await silent.add(move.suggestion, printing, colors))) setLast(null);
                }}
                onNever={(move) => {
                    setLast({ added: [], ruledOut: [named(move)] });
                    session.addTo("ignored", [named(move)]);
                }}
                onAddPackage={async (chosen, left) => {
                    keepTab();
                    const cards = chosen.flatMap(({ name, suggestion }): Array<PackageCard> => {
                        const printing = printings.get(name);
                        return printing === undefined ? [] : [{ suggestion, printing }];
                    });
                    const ruledOut = left.map(named);
                    setLast({ added: cards.map((card) => card.suggestion), ruledOut });
                    session.addTo("ignored", ruledOut);
                    if (cards.length > 0 && !(await silent.addPackage(cards, colors))) setLast({ added: [], ruledOut });
                }}
                onUndo={undo}
                onClose={onClose}
            />
        ),
        document.body,
    );
}
