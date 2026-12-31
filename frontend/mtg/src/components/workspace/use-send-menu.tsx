import { ArchiveBoxArrowDownIcon, RectangleStackIcon } from "@heroicons/react/20/solid";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ContextMenuSection } from "src/components/context-menu";
import { SendCardDialog } from "src/components/workspace/send-card-dialog";
import type { SendingCard } from "src/components/workspace/send-card-dialog";
import type { HeldCard } from "src/workspace/card-drop";

/** What {@link useSendMenu} hands back */
export type SendMenu = {
    /** The lines that send a card elsewhere, for its menu */
    section: (card: HeldCard) => ContextMenuSection;
    /** Whether the dialog is open */
    open: boolean;
    /** The dialog the lines open */
    dialog: ReactNode;
};

/**
 * Sends a card to another deck or collection from its menu, which is what a finger does instead of
 * dragging it
 *
 * @returns the lines and their dialog
 */
export function useSendMenu(): SendMenu {
    const [t] = useTranslation("workspace-drag");
    const [sending, setSending] = useState<SendingCard | null>(null);
    return {
        section: (card) => {
            const deck = {
                key: "to-deck",
                label: card.from === "deck" ? t("button.to-other-deck") : t("button.to-deck"),
                icon: <RectangleStackIcon />,
                onSelect: () => setSending({ card, to: "deck" }),
            };
            const collection = {
                key: "to-collection",
                label: card.from === "collection" ? t("button.to-other-collection") : t("button.to-collection"),
                icon: <ArchiveBoxArrowDownIcon />,
                onSelect: () => setSending({ card, to: "collection" }),
            };
            const files = card.from === "search" || (card.from === "collection" && !card.physicalDeck);
            return { key: "send", items: files ? [deck, collection] : [deck] };
        },
        open: sending !== null,
        dialog: <SendCardDialog sending={sending} onClose={() => setSending(null)} />,
    };
}
