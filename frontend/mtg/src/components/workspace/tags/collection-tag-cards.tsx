import { Skeleton } from "components";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse } from "src/api/generated";
import { conditionLabel } from "src/components/card-attribute-badge";
import { CollectionPager } from "src/components/workspace/collection/collection-pager";
import { CollectionUnreadable } from "src/components/workspace/collection/collection-unreadable";
import { useCollectionPage } from "src/components/workspace/collection/use-open-collection";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import type { TagColumnCards } from "src/components/workspace/tags/tag-board";
import { TagCards } from "src/components/workspace/tags/tag-cards";
import { useInView } from "src/components/workspace/tags/use-in-view";
import { useTabId } from "src/context/workspace-context";

/** How many stacks a column shows at once */
const PAGE_SIZE = 50;

/** The properties for {@link CollectionTagCards} */
export type CollectionTagCardsProps = TagColumnCards & {
    /** The collection */
    open: ReadyCollection;
    /** Every Global tag */
    tags: Array<DeckTagResponse>;
};

/**
 * The cards of a collection in the column of a tag, by name and a page at a time. Only what can be
 * seen is asked for: a column beside the ones on show waits until it is scrolled to.
 *
 * @returns the cards
 */
export function CollectionTagCards({ open, tags, tag, column }: CollectionTagCardsProps) {
    const [tg] = useTranslation();
    const { store, ref, collection } = open;
    const tab = useTabId();
    const area = useRef<HTMLDivElement>(null);
    const inView = useInView(area);
    const [number, setNumber] = useState(1);
    const { page, outdated, failed, reload } = useCollectionPage(
        store,
        { limit: PAGE_SIZE, offset: (number - 1) * PAGE_SIZE, sort: "name", tags: [tag] },
        inView,
    );
    const pages = page === undefined ? undefined : Math.max(1, Math.ceil(page.listed / PAGE_SIZE));
    const beyond = pages !== undefined && !outdated && number > pages;
    useEffect(() => {
        if (beyond) setNumber(pages);
    }, [beyond, pages]);

    return (
        <div ref={area} aria-busy={page === undefined || outdated} className={"flex min-h-0 flex-1 flex-col"}>
            {page === undefined ? (
                failed ? (
                    <CollectionUnreadable onRetry={reload} />
                ) : (
                    <div className={"flex flex-col gap-2 p-2"}>
                        <Skeleton variant={"text"} />
                        <Skeleton variant={"text"} />
                        <Skeleton variant={"text"} />
                    </div>
                )
            ) : (
                <TagCards
                    key={number}
                    subject={ref}
                    name={`${tag}:${number}`}
                    tag={tag}
                    tags={tags}
                    cards={page.entries.map((entry) => ({
                        ...entry,
                        card: entry.card ?? null,
                        note: conditionLabel(tg, entry.condition),
                    }))}
                    heldOf={(uuid) => {
                        const entry = page.entries.find((one) => one.uuid === uuid);
                        if (entry === undefined) return null;
                        const physicalDeck = collection.deck != null;
                        return { from: "collection", collection: ref.id, physicalDeck, entry, tab, column };
                    }}
                    foot={
                        <CollectionPager page={Math.min(number, pages ?? 1)} pages={pages ?? 1} onChange={setNumber} />
                    }
                />
            )}
        </div>
    );
}
