import { CheckIcon, Squares2X2Icon, ViewColumnsIcon } from "@heroicons/react/20/solid";
import { Badge, Strong, Text } from "components";
import type { ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CardSearchPanel } from "src/components/card-search-panel";
import type { CardSearchPanelProps, SearchConstraint } from "src/components/card-search-panel";
import type { Printing } from "src/utils/scryfall";

/** How many of the cards just added are named back */
const RECENT_LIMIT = 12;

/** What a card search adds to: how many copies it holds, and the ways to add one and take it back out */
export type AddCardsTarget = {
    /** How many copies of a hit it holds, where a picked card goes */
    countOf: (printing: Printing) => number;
    /**
     * Whether it holds a hit anywhere, e.g. in another zone, for the filter that hides what is
     * already in; `countOf` decides where it is left out
     */
    includedOf?: (printing: Printing) => boolean;
    /** Adds a copy, and answers once it is in; `false` where it was refused */
    onAdd: (printing: Printing) => Promise<boolean | void>;
    /** Takes a copy back out, and answers once it is gone */
    onRemove: (printing: Printing) => Promise<void>;
};

/** The properties for {@link AddCardsPanel} */
export type AddCardsPanelProps = AddCardsTarget &
    Pick<
        CardSearchPanelProps,
        | "autoFocus"
        | "clearNameSearches"
        | "graph"
        | "graphIdentity"
        | "inTab"
        | "info"
        | "initialQuery"
        | "markOf"
        | "onDragHit"
        | "onHitMenu"
        | "onQueryChange"
        | "onResults"
        | "prefer"
        | "unique"
    > & {
        /** What the search is held to, e.g. the deck's format */
        constraints?: Array<SearchConstraint>;
        /** Whether what is in already is hidden while a name is looked up, `true` unless said otherwise */
        hidesIncluded?: boolean;
        /** The controls that begin the line below the search field */
        lead?: ReactNode;
        /** Whether the hits lie in two columns */
        twoColumns?: boolean;
        /** Switches between two columns and as many as fit, left out to offer no switch */
        onChangeTwoColumns?: (twoColumns: boolean) => void;
    };

/**
 * A card search that adds: it stays open on a hit, counts up what went in and names the last few.
 *
 * What is in already is hidden while a name is looked up, except for the card touched last, so that
 * its minus stays in reach.
 *
 * @returns the search
 */
export function AddCardsPanel({
    countOf,
    includedOf,
    onAdd,
    onRemove,
    constraints = [],
    hidesIncluded = true,
    lead,
    twoColumns = false,
    onChangeTwoColumns,
    ...search
}: AddCardsPanelProps) {
    const [t] = useTranslation("deck");
    const [added, setAdded] = useState<Array<string>>([]);

    const included = includedOf ?? ((printing: Printing) => countOf(printing) > 0);
    const held: Array<SearchConstraint> = [
        ...constraints,
        ...(hidesIncluded
            ? [
                  {
                      key: "owned",
                      label: t("label.constraint-owned"),
                      exclude: (printing: Printing) => included(printing) && printing.name !== added[0],
                      nameSearchOnly: true,
                  },
              ]
            : []),
    ];

    /**
     * Files a hit and remembers that it went in
     *
     * @param printing the card that was picked
     */
    async function add(printing: Printing) {
        if ((await onAdd(printing)) === false) return;
        setAdded((previous) => [printing.name, ...previous]);
    }

    /**
     * Takes a copy back out and forgets one adding of it. A card that was in before is not counted.
     *
     * @param printing the card that was picked
     */
    async function remove(printing: Printing) {
        await onRemove(printing);
        setAdded((previous) => {
            const at = previous.indexOf(printing.name);
            return at < 0 ? previous : [...previous.slice(0, at), ...previous.slice(at + 1)];
        });
    }

    return (
        <div className={"flex flex-col gap-4"}>
            <CardSearchPanel
                {...search}
                twoColumns={twoColumns}
                stickySearch={true}
                hideInfoOnMobile={true}
                toolbar={
                    <div className={"flex flex-wrap items-center gap-3 empty:hidden"}>
                        {lead}
                        {added.length > 0 && (
                            <Badge color={"green"}>
                                <CheckIcon className={"size-3"} />
                                {t("label.added-count", { count: added.length })}
                            </Badge>
                        )}
                        {onChangeTwoColumns !== undefined && (
                            <span
                                className={
                                    "ml-auto flex items-center rounded-(--radius-control) bg-zinc-950/5 p-0.5 ring-1 ring-zinc-950/5 dark:bg-white/10 dark:ring-white/10"
                                }
                            >
                                {[false, true].map((option) => (
                                    <button
                                        key={String(option)}
                                        type={"button"}
                                        aria-pressed={twoColumns === option}
                                        aria-label={t(option ? "label.columns-two" : "label.columns-one")}
                                        title={t(option ? "label.columns-two" : "label.columns-one")}
                                        onClick={() => onChangeTwoColumns(option)}
                                        className={
                                            twoColumns === option
                                                ? "rounded-[calc(var(--radius-control)-0.125rem)] bg-(--surface-card) p-1.5 text-zinc-950 shadow-(--shadow-card-sm) dark:text-white"
                                                : "rounded-[calc(var(--radius-control)-0.125rem)] p-1.5 text-zinc-500 transition hover:text-lime-700 dark:text-zinc-400 dark:hover:text-lime-300"
                                        }
                                    >
                                        {option ? (
                                            <ViewColumnsIcon className={"size-4"} />
                                        ) : (
                                            <Squares2X2Icon className={"size-4"} />
                                        )}
                                    </button>
                                ))}
                            </span>
                        )}
                    </div>
                }
                constraints={held}
                countOf={countOf}
                onAdd={(printing) => void add(printing)}
                onRemove={(printing) => void remove(printing)}
            />

            {added.length > 0 && (
                <div className={"flex flex-col gap-1 border-t border-zinc-950/10 pt-3 dark:border-white/10"}>
                    <Strong className={"text-xs"}>{t("label.added-just-now")}</Strong>
                    <Text className={"text-xs"}>
                        {added.slice(0, RECENT_LIMIT).join(", ")}
                        {added.length > RECENT_LIMIT && " …"}
                    </Text>
                </div>
            )}
        </div>
    );
}
