import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MarketPrinting } from "src/components/card-detail";
import { DeckPrintingPicker } from "src/components/deck-printing-picker";
import { CardDetailsView } from "src/components/workspace/card-details-view";
import type { CardDetailsViewProps } from "src/components/workspace/card-details-view";
import { usePrinting } from "src/components/workspace/use-printing";
import type { ListedCard } from "src/utils/provisional-printing";

/** The properties for {@link PrintingDetails} */
export type PrintingDetailsProps = Pick<CardDetailsViewProps, "children" | "details" | "finish"> & {
    /** What the deck or collection already says about the printing, which shows until the full record is there */
    market?: (ListedCard & MarketPrinting) | null;
    /** The printing's Scryfall id */
    printing: string;
};

/**
 * A card to look at: picking another printing shows that one and changes nothing
 *
 * @returns the card, to be keyed by what was picked
 */
export function PrintingDetails({ printing, market, finish, children, ...card }: PrintingDetailsProps) {
    const [t] = useTranslation("workspace-cards");
    const [looked, setLooked] = useState<string | null>(null);
    const id = looked ?? printing;
    const listed = id === printing ? market : null;
    const found = usePrinting(id, listed);
    return (
        <CardDetailsView {...card} printing={found} market={listed} finish={id === printing ? finish : undefined}>
            {children}
            {found != null && (
                <DeckPrintingPicker
                    name={found.name}
                    current={found.id}
                    inTab={true}
                    openLabel={t("button.show-printings")}
                    onPick={(next) => setLooked(next.id)}
                />
            )}
        </CardDetailsView>
    );
}
