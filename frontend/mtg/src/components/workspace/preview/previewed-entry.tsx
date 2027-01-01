import { useIsFetching, useQuery } from "@tanstack/react-query";
import { Skeleton } from "components";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckTagResponse } from "src/api/generated";
import { conditionLabel, finishLabel } from "src/components/card-attribute-badge";
import { unitPrice } from "src/components/card-view";
import { useDeckLabels } from "src/components/deck-labels";
import { useDeck } from "src/components/workspace/deck/use-open-deck";
import { CardPreviewView, REST } from "src/components/workspace/preview/card-preview-view";
import { usePrinting } from "src/components/workspace/use-printing";
import { useTabShown, useWorkspace } from "src/context/workspace-context";
import { cardLanguageLabel } from "src/utils/card-languages";
import { finishOf, priceOf } from "src/utils/deck-foil";
import { tagsOn } from "src/utils/deck-tags";
import { provisionalPrinting } from "src/utils/provisional-printing";
import type { ListedCard } from "src/utils/provisional-printing";
import type { Printing } from "src/utils/scryfall";
import { useRested } from "src/utils/use-rested";
import type { TouchedEntry } from "src/workspace/card-preview";
import { collectionKey } from "src/workspace/collection/collection-key";
import { tagsQuery } from "src/workspace/collection/collection-queries";
import type { SubjectRef } from "src/workspace/subjects";

/** The properties for {@link PreviewedPrinting} */
export type PreviewedPrintingProps = {
    /** The card */
    printing: Printing;
    /** Whether its list shows its back */
    flipped: boolean;
};

/**
 * A card that is in no deck or collection, such as a search hit
 *
 * @returns the card
 */
export function PreviewedPrinting({ printing, flipped }: PreviewedPrintingProps) {
    return (
        <CardPreviewView
            printing={printing}
            finish={"Nonfoil"}
            price={printing.priceEur ?? printing.priceEurFoil}
            gameChanger={printing.gameChanger === true}
            flipped={flipped}
        />
    );
}

/**
 * A printing in full as soon as its card has shown for a moment, and as its list has it until then
 *
 * @param id the printing
 * @param listed what its list says about it, `null` where that is nothing
 *
 * @returns the printing, `undefined` while it is looked up, `null` where it is not known
 */
function useRestedPrinting(id: string, listed: ListedCard | null): Printing | null | undefined {
    const rested = useRested(id, REST);
    const full = usePrinting(rested ? id : null, listed);
    if (full != null) return full;
    if (listed !== null) return provisionalPrinting(id, listed);
    return rested ? full : undefined;
}

/** The properties for {@link GoneEntry} */
type GoneEntryProps = {
    /** The Deck entry or stack */
    touched: TouchedEntry;
    /** What shows where the card is not known */
    empty: ReactNode;
};

/**
 * The card of a Deck entry or stack that is gone by now
 *
 * @returns the card alone
 */
function GoneEntry({ touched, empty }: GoneEntryProps) {
    const printing = useRestedPrinting(touched.printing, null);
    if (printing === null) return empty;
    if (printing === undefined) return <PreviewLoading />;
    return <PreviewedPrinting printing={printing} flipped={touched.flipped} />;
}

/** @returns what stands in for a card that is being read */
function PreviewLoading() {
    return (
        <div className={"p-3"} aria-busy={true}>
            <Skeleton variant={"card"} />
        </div>
    );
}

/** The properties for {@link PreviewedDeckCard} */
export type PreviewedDeckCardProps = {
    /** The deck */
    subject: SubjectRef;
    /** The Deck entry, `null` for the commander */
    touched: TouchedEntry | null;
    /** What shows where there is no card */
    empty: ReactNode;
};

/**
 * A card of a deck as the deck has it now
 *
 * @returns the card
 */
export function PreviewedDeckCard({ subject, touched, empty }: PreviewedDeckCardProps) {
    const shown = useTabShown();
    const state = useDeck(shown ? subject : null)?.state;
    if (state === undefined || state.status === "loading") return <PreviewLoading />;
    if (state.status === "ready") {
        const wanted = (entry: DeckCardResponse) =>
            touched === null ? entry.zone === "Commander" : entry.uuid === touched.uuid;
        const card = state.cards.find(wanted);
        if (card !== undefined) {
            return <DeckEntry card={card} tags={state.tags} flipped={touched?.flipped ?? false} empty={empty} />;
        }
    }
    return touched === null ? empty : <GoneEntry touched={touched} empty={empty} />;
}

/** The properties for {@link DeckEntry} */
type DeckEntryProps = {
    /** The Deck entry */
    card: DeckCardResponse;
    /** Every tag of the deck */
    tags: Array<DeckTagResponse>;
    /** Whether the list shows its back */
    flipped: boolean;
    /** What shows where the card is not known */
    empty: ReactNode;
};

/**
 * A Deck entry with its count, its zone and its tags
 *
 * @returns the card
 */
function DeckEntry({ card, tags, flipped, empty }: DeckEntryProps) {
    const [tg] = useTranslation();
    const labels = useDeckLabels();
    const printing = useRestedPrinting(card.printing, card.card ?? null);
    if (printing === null) return empty;
    if (printing === undefined) return <PreviewLoading />;
    const finish = finishOf(card);
    const price = priceOf(card);
    return (
        <CardPreviewView
            printing={{ ...printing, manaCost: card.card?.mana_cost ?? printing.manaCost }}
            finish={finish}
            price={price === null ? null : (price * card.quantity) / 100}
            gameChanger={card.card?.game_changer ?? printing.gameChanger === true}
            facts={[
                `${card.quantity}×`,
                labels.zone(card.zone),
                ...(finish === "Nonfoil" ? [] : [finishLabel(tg, finish)]),
            ]}
            tags={tagsOn(card, tags)}
            flipped={flipped}
        />
    );
}

/** The properties for {@link PreviewedStack} */
export type PreviewedStackProps = {
    /** The stack */
    touched: TouchedEntry;
    /** What shows where the card is not known */
    empty: ReactNode;
};

/**
 * A stack of a collection as the collection has it now
 *
 * @returns the card
 */
export function PreviewedStack({ touched, empty }: PreviewedStackProps) {
    const [tg] = useTranslation();
    const { collections } = useWorkspace();
    const tags = useQuery({ ...tagsQuery, enabled: useTabShown() }).data ?? [];
    const store = collections.of(touched.subject.id);
    useSyncExternalStore(store.subscribe, store.getChanges);
    useIsFetching({ queryKey: collectionKey(touched.subject.id, "cards") });
    const entry = store.find(touched.uuid);
    const printing = useRestedPrinting(entry?.printing ?? touched.printing, entry?.card ?? null);
    if (entry === null) return <GoneEntry touched={touched} empty={empty} />;
    if (printing === null) return empty;
    if (printing === undefined) return <PreviewLoading />;
    const price = unitPrice(entry);
    return (
        <CardPreviewView
            printing={printing}
            finish={entry.finish}
            price={price === null ? null : price * entry.quantity}
            lang={entry.card?.lang}
            gameChanger={printing.gameChanger === true}
            facts={[
                `${entry.quantity}×`,
                finishLabel(tg, entry.finish),
                conditionLabel(tg, entry.condition),
                ...(entry.card == null ? [] : [cardLanguageLabel(entry.card.lang)]),
            ]}
            tags={tags.filter((tag) => entry.tags.includes(tag.uuid))}
            flipped={touched.flipped}
        />
    );
}
