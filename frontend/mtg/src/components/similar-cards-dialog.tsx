import { Dialog, DialogBody, DialogTitle } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CardDetailDialog } from "src/components/card-detail-dialog";
import { CardSearchPanel } from "src/components/card-search-panel";
import { preferOf } from "src/utils/default-printing";
import type { Printing } from "src/utils/scryfall";
import { useDefaultPrintingOrder } from "src/utils/use-default-printing-order";

/** The properties for {@link SimilarCardsDialog} */
export type SimilarCardsDialogProps = {
    /** What the search starts with, in Scryfall's syntax */
    query: string;
    /** Called when the dialog should close */
    onClose: () => void;
};

/**
 * The search for cards like another one. A hit opens its details, and a search from there goes on in
 * the same dialog.
 *
 * @returns the dialog
 */
export function SimilarCardsDialog({ query, onClose }: SimilarCardsDialogProps) {
    const [t] = useTranslation("collection");
    const { order } = useDefaultPrintingOrder();
    const [asked, setAsked] = useState({ query, search: 0 });
    const [opened, setOpened] = useState<Printing | null>(null);

    return (
        <Dialog open={true} onClose={onClose} size={"3xl"}>
            <DialogTitle>{t("heading.similar-cards")}</DialogTitle>
            <DialogBody>
                <CardSearchPanel
                    key={asked.search}
                    initialQuery={asked.query}
                    unique={"cards"}
                    prefer={preferOf(order)}
                    autoFocus={false}
                    stickySearch={true}
                    hideInfo={true}
                    onPick={setOpened}
                    pickLabel={(printing) => t("accessibility.show-card-details", { name: printing.name })}
                />
            </DialogBody>
            <CardDetailDialog
                printing={opened}
                onClose={() => setOpened(null)}
                onSearch={(next) => {
                    setOpened(null);
                    setAsked({ query: next, search: asked.search + 1 });
                }}
            />
        </Dialog>
    );
}
