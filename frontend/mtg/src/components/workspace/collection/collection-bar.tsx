import { ArrowDownTrayIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/20/solid";
import { Button, Input, InputGroup, Text } from "components";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse, EntryGrouping, EntrySort } from "src/api/generated";
import { useCardLabels } from "src/components/card-labels";
import { DeckViewControls } from "src/components/deck-view-controls";
import { PrimaryButton } from "src/components/primary-button";
import { TagFilterChip } from "src/components/workspace/tags/tag-filter-chip";
import type { TagFiltering } from "src/components/workspace/tags/use-tag-filter";
import { COLLECTION_GROUPINGS, COLLECTION_SORTS } from "src/utils/collection-view-settings";
import type { CollectionViewSettings } from "src/utils/collection-view-settings";
import type { DeckView } from "src/utils/deck-view-settings";

/** The properties for {@link CollectionBar} */
export type CollectionBarProps = {
    /** How many copies there are, only those found while something narrows them, `undefined` while it is not known */
    copies: number | undefined;
    /** What is searched */
    query: string;
    /** Changes it */
    onQuery: (query: string) => void;
    /** The search field */
    field: Ref<HTMLInputElement>;
    /** The Global tags */
    tags: Array<DeckTagResponse>;
    /** The tags whose cards show, in all Tabs of the collection */
    filtering: TagFiltering;
    /** How the cards are laid out */
    settings: CollectionViewSettings;
    /** The layouts on offer */
    views: Array<DeckView>;
    /** Changes how they are laid out */
    onArrange: (next: Partial<CollectionViewSettings>) => void;
    /** Opens the import */
    onImport: () => void;
    /** Opens the card search that adds */
    onAdd: () => void;
};

/**
 * The bar of a cards Tab, which stays in sight: the search within the collection, how its cards are
 * laid out, and the ways to put more in
 *
 * @returns the bar, sized by the Tab
 */
export function CollectionBar({
    copies,
    query,
    onQuery,
    field,
    tags,
    filtering,
    settings,
    views,
    onArrange,
    onImport,
    onAdd,
}: CollectionBarProps) {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    const labels = useCardLabels();
    return (
        <div
            data-collection-bar={true}
            className={
                "sticky top-0 z-20 flex flex-wrap items-center gap-2 border-y border-zinc-950/10 bg-zinc-200/90 px-3 py-2 backdrop-blur-xl @xl:px-4 dark:border-white/10 dark:bg-zinc-800/90"
            }
        >
            <div className={"min-w-0 basis-full @4xl:flex-1 @4xl:basis-48"}>
                <InputGroup>
                    <MagnifyingGlassIcon />
                    <Input
                        ref={field}
                        type={"search"}
                        value={query}
                        placeholder={t("label.filter-cards")}
                        aria-label={t("label.filter-cards")}
                        onChange={(event) => onQuery(event.target.value)}
                    />
                </InputGroup>
            </div>
            <span className={"flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 @4xl:flex-none"}>
                <DeckViewControls<EntryGrouping, EntrySort>
                    view={settings.view}
                    views={views}
                    size={settings.size}
                    grouping={settings.group}
                    groupings={{ options: COLLECTION_GROUPINGS, label: labels.grouping }}
                    sort={settings.sort}
                    sorts={{ options: COLLECTION_SORTS, label: labels.sort }}
                    descending={settings.descending}
                    onChangeView={(view) => onArrange({ view })}
                    onChangeSize={(size) => onArrange({ size })}
                    onChangeGrouping={(group) => onArrange({ group })}
                    onChangeSort={(sort) => onArrange({ sort })}
                    onChangeDescending={(descending) => onArrange({ descending })}
                />
                <span className={"flex items-center gap-2"}>
                    {copies !== undefined && (
                        <Text className={"text-xs/5! whitespace-nowrap tabular-nums"} data-copies={copies}>
                            {tg("label.cards", { count: copies, amount: copies })}
                        </Text>
                    )}
                    <Button
                        outline={true}
                        onClick={onImport}
                        aria-label={t("button.import")}
                        title={t("button.import")}
                    >
                        <ArrowDownTrayIcon />
                    </Button>
                    <PrimaryButton onClick={onAdd} aria-label={t("button.add-cards")} title={t("button.add-cards")}>
                        <PlusIcon />
                        <span className={"@max-xl:sr-only"}>{t("button.add-cards")}</span>
                    </PrimaryButton>
                </span>
            </span>
            {filtering.chosen.length > 0 && (
                <div className={"flex min-w-0 basis-full flex-wrap items-center gap-2 empty:hidden"}>
                    <TagFilterChip filtering={filtering} tags={tags} />
                </div>
            )}
        </div>
    );
}
