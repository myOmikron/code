import { EmptyState, Skeleton } from "components";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CardDetail } from "src/components/card-detail";
import type { CardDetailProps } from "src/components/card-detail";
import { ManaCost } from "src/components/mana-cost";
import { useSearchCards } from "src/components/workspace/use-search-cards";
import type { Printing } from "src/utils/scryfall";

/** The properties for {@link CardDetailsView} */
export type CardDetailsViewProps = Pick<CardDetailProps, "details" | "finish" | "market"> & {
    /** The printing, `undefined` while it is looked up, `null` where it is not known */
    printing: Printing | null | undefined;
    /** What follows the card's facts, e.g. its tags and its other printings */
    children?: ReactNode;
};

/**
 * One card in full, sized by its Tab
 *
 * @returns the card
 */
export function CardDetailsView({ printing, children, ...card }: CardDetailsViewProps) {
    const [t] = useTranslation("workspace-cards");
    const searchCards = useSearchCards();
    const top = useRef<HTMLDivElement>(null);
    const shown = useRef(printing?.name);
    const name = printing?.name;

    useEffect(() => {
        if (name === undefined || name === shown.current) return;
        if (shown.current !== undefined) top.current?.scrollIntoView({ block: "start" });
        shown.current = name;
    }, [name]);

    if (printing === null) {
        return (
            <EmptyState
                variant={"bare"}
                title={t("heading.unknown-card")}
                description={t("description.unknown-card")}
            />
        );
    }
    if (printing === undefined) {
        return (
            <div className={"flex flex-col gap-3 p-4"} aria-busy={true}>
                <Skeleton variant={"text"} width={"60%"} />
                <Skeleton variant={"card"} />
            </div>
        );
    }
    return (
        <div ref={top} data-card-details={printing.name} className={"flex flex-col gap-4 p-4"}>
            <h2 className={"flex items-center gap-3 text-base/6 font-semibold text-zinc-950 dark:text-white"}>
                <span className={"min-w-0 flex-1"}>{printing.name}</span>
                {printing.manaCost !== "" && <ManaCost value={printing.manaCost} />}
            </h2>
            <CardDetail {...card} printing={printing} inTab={true} onSearch={searchCards}>
                {children}
            </CardDetail>
        </div>
    );
}
