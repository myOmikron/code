import { notify } from "components";
import { useCallback, useState, useSyncExternalStore } from "react";
import type { DragEvent } from "react";
import { useTranslation } from "react-i18next";
import type { CollectionResponse } from "src/api/generated";
import { useDeckLabels } from "src/components/deck-labels";
import { useLedToast } from "src/components/workspace/deck/use-led-toast";
import { useWorkspace } from "src/context/workspace-context";
import { parseCardUrl, resolveCardUrl } from "src/utils/scryfall";
import { cardDrag } from "src/workspace/card-drag";
import { dropCard, effectOf, effectOfHit, heldName } from "src/workspace/card-drop";
import type { DropEffect, DropPlace, HeldCard } from "src/workspace/card-drop";

/** @returns the card being dragged, `null` while none is */
export function useHeldCard(): HeldCard | null {
    return useSyncExternalStore(cardDrag.subscribe, cardDrag.shown);
}

/**
 * Sends a card to a place, for a drop as well as for a menu, and says in a toast what happened
 *
 * @returns sends the card, one copy or all of them
 */
export function useSendCard(): (card: HeldCard, place: DropPlace, all: boolean) => Promise<void> {
    const [t] = useTranslation("workspace-drag");
    const labels = useDeckLabels();
    const tellLed = useLedToast();
    const { store, decks, collections } = useWorkspace();

    return useCallback(
        async (card, place, all) => {
            const effect = effectOf(card, place);
            if (effect === null) return;
            const changes = place.to === "tag" || effect === "move";
            if (card.from !== "search" && changes) store.keep(card.tab);
            const result = await dropCard({ decks, collections }, card, place, all);

            const name = heldName(card) ?? "?";
            const zone = place.to === "deck" ? labels.zone(place.zone) : "";
            const about = { name, zone, place: place.name };
            const before = card.from === "search" ? undefined : card.column?.name;
            const refused = () => notify.error(t("toast.zone-refused", about));
            const done = (copies: number) => {
                if (place.to === "collection")
                    notify.success(
                        effect === "move"
                            ? t("toast.moved-to-collection", { ...about, copies })
                            : t("toast.put-into-collection", about),
                    );
                else
                    notify.success(
                        effect === "move"
                            ? t("toast.moved-to-zone", { ...about, copies })
                            : t("toast.put-into-deck", { ...about, copies }),
                    );
            };
            switch (result.kind) {
                case "done":
                    return done(result.copies);
                case "tagged":
                    return void notify.success(t("toast.tag-added", { name, tag: place.name }));
                case "tag-replaced":
                    return void notify.success(t("toast.tag-replaced", { name, before, tag: place.name }));
                case "tag-doubled":
                    return void notify.error(t("toast.tag-doubled", { name, before, tag: place.name }));
                case "tag-taken-off":
                    return void notify.success(t("toast.tag-taken-off", { name, before }));
                case "refused":
                    return void refused();
                case "doubled":
                    return void notify.error(t("toast.copies-doubled", about));
                case "unreadable":
                    return void notify.error(t("toast.deck-unreadable", about));
                case "failed":
                    return;
                case "added": {
                    const { outcome } = result;
                    if (outcome.kind === "refused") refused();
                    if (outcome.kind === "filed") done(1);
                    if (outcome.kind !== "led" || place.to !== "deck") return;
                    const state = decks.of(place.deck).getState();
                    if (state.status === "ready" && state.edit !== null) tellLed(state.edit, name, outcome);
                }
            }
        },
        [store, decks, collections, tellLed, t],
    );
}

/** What takes a card away from where it was picked up */
const MOVES: Array<DropEffect> = ["move", "replace-tag", "take-off-tag"];

/**
 * Whether what is dragged is a link from outside, which may lead to a card
 *
 * @param event the drag
 *
 * @returns whether it is one
 */
export function holdsCardLink(event: DragEvent<HTMLElement>): boolean {
    return event.dataTransfer.types.includes("text/uri-list");
}

/** A card, or the link to one, held over a place that takes it */
export type HoveringCard = {
    /** The place */
    place: DropPlace;
    /** What letting go does */
    effect: DropEffect;
    /** Whether every copy goes */
    all: boolean;
};

/** A place cards can be dropped at */
export type CardTarget = {
    /** What is held over it, `null` for nothing it takes */
    over: HoveringCard | null;
    /** What to spread onto the element */
    handlers: {
        onDragOver: (event: DragEvent<HTMLElement>) => void;
        onDragLeave: (event: DragEvent<HTMLElement>) => void;
        onDrop: (event: DragEvent<HTMLElement>) => void;
    };
};

/**
 * Lets cards be dropped on an element: those of the Workspace, and links to Scryfall from outside.
 * Shift takes every copy.
 *
 * @param placeOf where a card held at this point would go, `null` for nowhere
 * @param onDropped told the place once something was dropped
 *
 * @returns the target
 */
export function useCardTarget(
    placeOf: (event: DragEvent<HTMLElement>) => DropPlace | null,
    onDropped?: () => void,
): CardTarget {
    const [t] = useTranslation("workspace-drag");
    const send = useSendCard();
    const [over, setOver] = useState<HoveringCard | null>(null);

    const read = (event: DragEvent<HTMLElement>): (HoveringCard & { card: HeldCard | null }) | null => {
        const card = cardDrag.held();
        const place = placeOf(event);
        if (place === null) return null;
        if (card === null) {
            const effect = holdsCardLink(event) ? effectOfHit(place) : null;
            return effect === null ? null : { card, place, effect, all: false };
        }
        const effect = effectOf(card, place);
        const all = event.shiftKey && card.from !== "search" && place.to !== "tag";
        return effect === null ? null : { card, place, effect, all };
    };
    const dropLink = async (link: string, place: DropPlace) => {
        const coordinate = parseCardUrl(link.split("\n")[0] ?? "");
        if (coordinate === null) {
            notify.error(t("toast.not-a-card-link"));
            return;
        }
        const printing = await resolveCardUrl(coordinate);
        if (printing === null) notify.error(t("toast.unknown-card-link"));
        else await send({ from: "search", printing }, place, false);
    };

    return {
        over,
        handlers: {
            onDragOver: (event) => {
                const next = read(event);
                if (next === null) {
                    setOver(null);
                    return;
                }
                event.preventDefault();
                const { card, place, effect, all } = next;
                event.dataTransfer.dropEffect =
                    card !== null && (MOVES.includes(effect) || event.shiftKey) ? "move" : "copy";
                setOver((before) =>
                    before !== null &&
                    before.all === all &&
                    before.effect === effect &&
                    JSON.stringify(before.place) === JSON.stringify(place)
                        ? before
                        : { place, effect, all },
                );
            },
            onDragLeave: (event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && event.currentTarget.contains(next)) return;
                setOver(null);
            },
            onDrop: (event) => {
                setOver(null);
                const next = read(event);
                if (next === null) return;
                event.preventDefault();
                onDropped?.();
                const { card, place, all } = next;
                if (card !== null) void send(card, place, all);
                else void dropLink(event.dataTransfer.getData("text/uri-list"), place);
            },
        },
    };
}

/**
 * Lets cards be dropped on a collection, wherever it is listed
 *
 * @param collection the collection
 *
 * @returns the target
 */
export function useCollectionTarget(collection: CollectionResponse): CardTarget {
    const { uuid, name, deck } = collection;
    return useCardTarget(() => ({ to: "collection", collection: uuid, name, physicalDeck: deck != null }));
}
