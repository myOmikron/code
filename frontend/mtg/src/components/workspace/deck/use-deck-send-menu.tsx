import { ArrowRightIcon } from "@heroicons/react/20/solid";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckZone } from "src/api/generated";
import type { ContextMenuSection } from "src/components/context-menu";
import { useDeckLabels } from "src/components/deck-labels";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useSendCard } from "src/components/workspace/use-card-drop";
import { useSendMenu } from "src/components/workspace/use-send-menu";
import { useTabId } from "src/context/workspace-context";
import type { HeldCard } from "src/workspace/card-drop";

/** What {@link useDeckSendMenu} hands back */
export type DeckSendMenu = {
    /** A Deck entry as a card that can go elsewhere */
    heldOf: (entry: DeckCardResponse) => HeldCard;
    /** The heading of the zones a whole Deck entry moves to, `undefined` for a single copy */
    zoneHeading: (entry: DeckCardResponse) => string | undefined;
    /** The lines that move one copy to a zone, where there are more, and copy the card to another deck */
    sections: (entry: DeckCardResponse) => Array<ContextMenuSection>;
    /** Whether the dialog is open */
    open: boolean;
    /** The dialog the lines open */
    dialog: ReactNode;
};

/**
 * What the menu of a card says about sending it elsewhere: everything dragging does
 *
 * @param open the deck of the Tab
 * @param zones the zones the card with the open menu may go into
 *
 * @returns the lines and their dialog
 */
export function useDeckSendMenu(open: ReadyDeck, zones: Array<DeckZone>): DeckSendMenu {
    const { ref, deck, rights } = open;
    const [t] = useTranslation("workspace-drag");
    const labels = useDeckLabels();
    const tab = useTabId();
    const menu = useSendMenu();
    const send = useSendCard();

    const heldOf = (entry: DeckCardResponse): HeldCard => ({ from: "deck", deck: ref, entry, tab });
    const moveOne = (entry: DeckCardResponse): ContextMenuSection => ({
        key: "one-to-zone",
        heading: t("label.one-to-zone"),
        items: zones
            .filter((zone) => zone !== entry.zone)
            .map((zone) => ({
                key: zone,
                label: labels.zone(zone),
                icon: <ArrowRightIcon />,
                onSelect: () =>
                    void send(
                        heldOf(entry),
                        { to: "deck", deck: ref, name: deck.name, zone, aimed: true, writable: true },
                        false,
                    ),
            })),
    });
    return {
        heldOf,
        zoneHeading: ({ quantity }) => (quantity > 1 ? t("label.all-to-zone", { copies: quantity }) : undefined),
        sections: (entry) => [
            ...(rights.edit && entry.quantity > 1 ? [moveOne(entry)] : []),
            menu.section(heldOf(entry)),
        ],
        open: menu.open,
        dialog: menu.dialog,
    };
}
