import { notify } from "components";
import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { CutCandidate, Suggestion } from "src/api/graph-generated";
import type { CommanderChoice } from "src/components/deck-commander-picker";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useKeepTab } from "src/context/workspace-context";
import type { IgnoredCard } from "src/utils/advisor-settings";
import { suggestionAddQuantity } from "src/utils/deck-advisor";
import type { Printing } from "src/utils/scryfall";
import { adviceMoves } from "src/workspace/deck/advice-moves";
import type { AdvisedCard, AdviceMoves } from "src/workspace/deck/advice-moves";

/** A suggested card with its name */
export type NamedCard = AdvisedCard & Pick<Suggestion, "name">;

/** The ways a view follows the advisor: they say in a toast what happened, and keep the Tab open */
export type AdviceActions = {
    /** The silent ways, for a view that shows by itself what happened */
    silent: AdviceMoves;
    /** Adds a card to the main deck */
    add: (card: NamedCard) => void;
    /** Puts a card into the maybeboard */
    park: (card: NamedCard) => void;
    /** Trades a card for another one */
    swap: (going: CutCandidate, card: NamedCard) => void;
    /** Takes a card out, with a way back in the toast */
    cut: (going: CutCandidate) => void;
    /** Never suggests a card again, with a way back in the toast */
    ignore: (card: IgnoredCard) => void;
    /** Never proposes cutting a card again, with a way back in the toast */
    keep: (card: IgnoredCard) => void;
    /** Moves a card into the command zone */
    lead: (choice: CommanderChoice) => Promise<void>;
};

/**
 * The ways to follow the advisor for a view to offer
 *
 * @param advisor the deck's advisor
 * @param printings the printings of the cards it mentions, by name
 *
 * @returns the ways, the same as long as the Tab shows the deck
 */
export function useAdviceMoves(advisor: Advisor, printings: ReadonlyMap<string, Printing>): AdviceActions {
    const [t] = useTranslation("advisor");
    const [tg] = useTranslation();
    const keepTab = useKeepTab();
    const { session } = advisor;
    const latest = useRef({ advisor, printings });
    latest.current = { advisor, printings };

    return useMemo(() => {
        const silent = adviceMoves(() => latest.current.advisor.open, session);
        const printingOf = (card: NamedCard) => latest.current.printings.get(card.name);
        const told = async (written: Promise<boolean>, message: string, undo?: () => void) => {
            keepTab();
            if (await written) notify.success(message, undo === undefined ? undefined : { onClick: undo });
        };
        const forget = (list: "ignored" | "kept", card: IgnoredCard) =>
            session.change((held) => ({
                ...held,
                [list]: held[list].filter((one) => one.oracle_id !== card.oracle_id),
            }));
        const note = (list: "ignored" | "kept", card: IgnoredCard, message: string) => {
            const { settings } = latest.current.advisor;
            if (settings[list].some((one) => one.oracle_id === card.oracle_id)) return;
            session.change((held) => ({
                ...held,
                [list]: [...held[list], { oracle_id: card.oracle_id, name: card.name }],
            }));
            notify.success(message, { onClick: () => forget(list, card) });
        };

        return {
            silent,
            add: (card) => {
                const printing = printingOf(card);
                if (printing === undefined) return;
                const { colors } = latest.current.advisor;
                const count = suggestionAddQuantity(card.type_line, colors);
                void told(silent.add(card, printing, colors), t("toast.card-added", { name: card.name, count }));
            },
            park: (card) => {
                const printing = printingOf(card);
                if (printing === undefined) return;
                void told(silent.park(card, printing), t("toast.card-maybed", { name: card.name }));
            },
            swap: (going, card) => {
                const printing = printingOf(card);
                if (printing === undefined) return;
                const written = silent.swap(going, card, printing);
                if (written === null) notify.error(t("toast.cut-not-in-deck"));
                else void told(written, t("toast.card-swapped", { out: going.name, in: card.name }));
            },
            cut: (going) => {
                const done = silent.cut(going);
                if (done === null) {
                    notify.error(t("toast.cut-not-in-deck"));
                    return;
                }
                void told(done.written, t("toast.card-cut", { name: going.name }), () => {
                    void told(silent.restore(done.copy), t("toast.card-added", { name: going.name, count: 1 }));
                });
            },
            ignore: (card) => note("ignored", card, t("toast.card-ignored", { name: card.name })),
            keep: (card) => note("kept", card, t("toast.card-kept", { name: card.name })),
            lead: async (choice) => {
                keepTab();
                const outcome = await latest.current.advisor.open.edit?.moveTo(choice.uuid, "Commander");
                if (outcome === "moved") notify.success(tg("toast.made-commander", { name: choice.name }));
            },
        };
    }, [session, keepTab, t, tg]);
}
