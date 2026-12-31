import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AddCardsPanel } from "src/components/add-cards-panel";
import type { AddCardsPanelProps } from "src/components/add-cards-panel";
import { HitActions } from "src/components/workspace/hit-actions";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useTabActive, useTabView } from "src/context/workspace-context";
import { preferOf } from "src/utils/default-printing";
import { useDefaultPrintingOrder } from "src/utils/use-default-printing-order";

/** The properties for {@link AddCardsView} */
export type AddCardsViewProps = Omit<
    AddCardsPanelProps,
    "autoFocus" | "inTab" | "info" | "initialQuery" | "onQueryChange" | "prefer"
> & {
    /** The mark of the deck or collection */
    icon: ComponentType<{ className?: string }>;
    /** Its name */
    name: string;
    /** How full it is */
    note?: ReactNode;
    /** Picks where in it the cards go, e.g. the zone */
    place?: ReactNode;
};

/**
 * The card search of an "Add cards" Tab, whatever it adds to: where the cards go stays in sight
 * above it, and what was typed outlives a change of the target.
 *
 * @returns the view
 */
export function AddCardsView({ icon: Icon, name, note, place, ...panel }: AddCardsViewProps) {
    const [t] = useTranslation("workspace-cards");
    const { order } = useDefaultPrintingOrder();
    const [query, setQuery] = useTabView("query", "");
    const active = useTabActive();
    const [autoFocus] = useState(active);
    return (
        <div className={"flex h-full flex-col"}>
            <header
                data-add-target={name}
                className={
                    "flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-(--color-brand-600)/20 bg-(--color-brand-500)/10 px-4 py-2.5 dark:border-(--color-brand-400)/25"
                }
            >
                <Icon className={"size-6 shrink-0 text-(--color-brand-700) dark:text-(--color-brand-300)"} />
                <div className={"flex min-w-36 flex-1 flex-col"}>
                    <span className={"text-xs/4 text-zinc-600 dark:text-zinc-400"}>{t("label.cards-go-to")}</span>
                    <span className={"truncate text-sm/5 font-semibold text-zinc-950 dark:text-white"}>{name}</span>
                    {note !== undefined && (
                        <span className={"text-xs/4 text-zinc-600 tabular-nums dark:text-zinc-400"}>{note}</span>
                    )}
                </div>
                {place}
            </header>
            <TabScroll className={"flex-1"}>
                <div className={"px-4 pb-4"}>
                    <HitActions>
                        {(hits) => (
                            <AddCardsPanel
                                {...panel}
                                {...hits}
                                inTab={true}
                                info={t("description.search-syntax")}
                                autoFocus={autoFocus}
                                prefer={preferOf(order)}
                                initialQuery={query}
                                onQueryChange={setQuery}
                            />
                        )}
                    </HitActions>
                </div>
            </TabScroll>
        </div>
    );
}
