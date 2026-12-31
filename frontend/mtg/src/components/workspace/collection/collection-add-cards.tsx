import { Square3Stack3DIcon } from "@heroicons/react/20/solid";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { AddCardsView } from "src/components/workspace/add-cards-view";
import { useCollectionActions } from "src/components/workspace/collection/use-collection-actions";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { useTabShown } from "src/context/workspace-context";
import type { Printing } from "src/utils/scryfall";
import { collectionsQuery } from "src/workspace/collection/collection-queries";
import { stacksOf } from "src/workspace/collection/collection-store";

/** The properties for {@link CollectionAddCards} */
export type CollectionAddCardsProps = {
    /** The collection */
    open: ReadyCollection;
};

/**
 * The card search that files into a collection. How many copies of a hit are in already is asked for
 * the hits on screen only, since a collection is far too big to be read as a whole.
 *
 * @returns the view
 */
export function CollectionAddCards({ open }: CollectionAddCardsProps) {
    const [tg] = useTranslation();
    const { store, collection } = open;
    const actions = useCollectionActions(open);
    const shown = useTabShown();
    const lists = useQuery({ ...collectionsQuery, enabled: shown }).data;
    const copies = lists?.find((one) => one.collection.uuid === collection.uuid)?.cards;
    const [asked, setAsked] = useState<Array<string>>([]);
    const changes = useSyncExternalStore(store.subscribe, store.getChanges);
    const counts = useQueries({
        queries: asked.map((printing) => ({ ...store.pageQuery(stacksOf(printing)), enabled: shown })),
        combine: (results) => new Map(asked.map((printing, index) => [printing, results[index].data])),
    });
    void changes;

    const countOf = ({ id }: Printing) => {
        const page = counts.get(id);
        return page == null ? 0 : store.shown(page, stacksOf(id)).total_copies;
    };

    return (
        <AddCardsView
            icon={Square3Stack3DIcon}
            name={collection.name}
            note={copies === undefined ? undefined : tg("label.cards", { count: copies, amount: copies })}
            hidesIncluded={false}
            countOf={countOf}
            onAdd={actions.file}
            onRemove={async (printing) => void (await actions.take(printing))}
            onResults={(hits) => {
                const ids = new Set(hits.map((hit) => hit.id));
                setAsked((before) => (before.every((id) => ids.has(id)) ? before : before.filter((id) => ids.has(id))));
            }}
            markOf={(printing) => (
                <OnScreen
                    key={printing.id}
                    onSeen={() =>
                        setAsked((before) => (before.includes(printing.id) ? before : [...before, printing.id]))
                    }
                />
            )}
        />
    );
}

/** The properties for {@link OnScreen} */
type OnScreenProps = {
    /** Called once it comes into sight */
    onSeen: () => void;
};

/**
 * Tells once a hit scrolls into sight
 *
 * @returns the mark, which nobody sees
 */
function OnScreen({ onSeen }: OnScreenProps) {
    const mark = useRef<HTMLSpanElement>(null);
    const tell = useRef(onSeen);
    tell.current = onSeen;
    useEffect(() => {
        if (mark.current === null) return;
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            observer.disconnect();
            tell.current();
        });
        observer.observe(mark.current);
        return () => observer.disconnect();
    }, []);
    return <span ref={mark} aria-hidden={true} className={"pointer-events-none block size-px"} />;
}
