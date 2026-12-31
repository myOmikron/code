import { LockClosedIcon, RectangleStackIcon } from "@heroicons/react/16/solid";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogBody, DialogTitle, Input, Skeleton, Text } from "components";
import clsx from "clsx";
import { useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckZone } from "src/api/generated";
import { ZoneChoice } from "src/components/add-cards-dialog";
import { CollectionMarker } from "src/components/collection-marker";
import { ZONE_ORDER } from "src/components/deck-labels";
import { zonesOf } from "src/components/workspace/deck/use-deck-reading";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useSendCard } from "src/components/workspace/use-card-drop";
import { deckRights } from "src/utils/deck-rights";
import { heldCopies, heldName } from "src/workspace/card-drop";
import type { DropPlace, HeldCard } from "src/workspace/card-drop";
import { collectionsQuery } from "src/workspace/collection/collection-queries";
import { deckPlace } from "src/workspace/deck-place";

/** A card that looks for a place, and the kind of place */
export type SendingCard = {
    /** The card */
    card: HeldCard;
    /** Whether it goes into a deck or a collection */
    to: "deck" | "collection";
};

/** The properties for {@link SendCardDialog} */
export type SendCardDialogProps = {
    /** The card, `null` while the dialog is closed */
    sending: SendingCard | null;
    /** Closes the dialog */
    onClose: () => void;
};

/**
 * Picks the deck or the collection a card goes to: what dragging does, for a finger and a keyboard
 *
 * @returns the dialog
 */
export function SendCardDialog({ sending, onClose }: SendCardDialogProps) {
    const [t] = useTranslation("workspace-drag");
    const [last, setLast] = useState(sending);
    if (sending !== null && sending !== last) setLast(sending);
    if (last === null) return null;
    const { card, to } = last;
    const heading = {
        search: { deck: t("heading.to-deck"), collection: t("heading.to-collection") },
        deck: { deck: t("heading.to-other-deck"), collection: t("heading.to-collection") },
        collection: { deck: t("heading.to-deck"), collection: t("heading.to-other-collection") },
    }[card.from][to];
    return (
        <Dialog open={sending !== null} onClose={onClose} size={"md"}>
            <DialogTitle>{heading}</DialogTitle>
            <DialogBody className={"!mt-3"}>
                <Places card={card} to={to} onClose={onClose} />
            </DialogBody>
        </Dialog>
    );
}

/** The properties for {@link Places} */
type PlacesProps = SendingCard & {
    /** Closes the dialog */
    onClose: () => void;
};

/**
 * The places a card can go to, and how many copies of it
 *
 * @returns the content of the dialog
 */
function Places({ card, to, onClose }: PlacesProps) {
    const [t] = useTranslation("workspace-drag");
    const send = useSendCard();
    const [all, setAll] = useState(false);
    const name = heldName(card);
    const copies = heldCopies(card);
    const pick = (place: DropPlace) => {
        onClose();
        void send(card, place, all);
    };
    return (
        <div className={"flex flex-col gap-4"}>
            <div className={"flex flex-col gap-1"}>
                <Text className={"font-medium text-zinc-950! dark:text-white!"}>{name}</Text>
                {card.from === "collection" && to === "deck" && <Text>{t("description.card-kept")}</Text>}
            </div>
            {copies > 1 && (
                <div role={"group"} aria-label={t("label.copies")} className={"grid grid-cols-2 gap-2"}>
                    {[false, true].map((option) => (
                        <button
                            key={String(option)}
                            type={"button"}
                            aria-pressed={all === option}
                            onClick={() => setAll(option)}
                            className={clsx(
                                "rounded-(--radius-control) px-3 py-2 text-sm font-medium transition",
                                all === option
                                    ? "bg-lime-400 text-zinc-950"
                                    : "bg-zinc-950/5 text-zinc-700 hover:bg-lime-400/15 dark:bg-white/10 dark:text-zinc-200",
                            )}
                        >
                            {option ? t("button.all-copies", { copies }) : t("button.one-copy")}
                        </button>
                    ))}
                </div>
            )}
            {to === "deck" ? <Decks card={card} onPick={pick} /> : <Collections card={card} onPick={pick} />}
        </div>
    );
}

/** The properties for {@link Decks} and {@link Collections} */
type ChoiceProps = {
    /** The card */
    card: HeldCard;
    /** Told where it goes */
    onPick: (place: DropPlace) => void;
};

/**
 * The decks a card can go into, and the zone
 *
 * @returns the list
 */
function Decks({ card, onPick }: ChoiceProps) {
    const [t] = useTranslation("workspace-drag");
    const decks = useKnownDecks();
    const [query, setQuery] = useState("");
    const [zone, setZone] = useState<DeckZone>("Main");
    if (decks === null) return <Skeleton variant={"card"} />;

    const others = decks.filter((deck) => card.from !== "deck" || deck.uuid !== card.deck.id);
    const wanted = query.trim().toLowerCase();
    if (!others.some((deck) => deckRights(deck.role).edit)) return <Text>{t("description.no-writable-deck")}</Text>;
    return (
        <>
            <ZoneChoice zone={zone} zones={ZONE_ORDER} onChange={setZone} />
            <Input
                type={"search"}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={t("label.search-decks")}
                placeholder={t("label.search-decks")}
            />
            <List>
                {others
                    .filter((deck) => deck.name.toLowerCase().includes(wanted))
                    .map((deck) => {
                        const writable = deckRights(deck.role).edit;
                        const fits = zonesOf(deck.overview.deck.format).includes(zone);
                        const { subject } = deckPlace(deck.uuid, deck.role);
                        return (
                            <Choice
                                key={deck.uuid}
                                disabled={!writable || !fits}
                                onPick={() =>
                                    onPick({ to: "deck", deck: subject!, name: deck.name, zone, aimed: true, writable })
                                }
                            >
                                <RectangleStackIcon className={"size-4 shrink-0 opacity-60"} />
                                <span className={"min-w-0 flex-1 truncate"}>{deck.name}</span>
                                {!writable && (
                                    <span className={"flex shrink-0 items-center gap-1 text-xs"}>
                                        <LockClosedIcon className={"size-3.5"} />
                                        {t("label.read-only")}
                                    </span>
                                )}
                            </Choice>
                        );
                    })}
            </List>
        </>
    );
}

/**
 * The collections a card can go into
 *
 * @returns the list
 */
function Collections({ card, onPick }: ChoiceProps) {
    const [t] = useTranslation("workspace-drag");
    const collections = useQuery(collectionsQuery).data;
    if (collections === undefined) return <Skeleton variant={"card"} />;
    const others = collections.filter(
        ({ collection }) => card.from !== "collection" || collection.uuid !== card.collection,
    );
    if (others.length === 0) return <Text>{t("description.no-other-collection")}</Text>;
    return (
        <List>
            {others.map(({ collection: { uuid, name, color, icon, deck } }) => (
                <Choice
                    key={uuid}
                    onPick={() => onPick({ to: "collection", collection: uuid, name, physicalDeck: deck != null })}
                >
                    <CollectionMarker color={color} icon={icon} size={"md"} />
                    <span className={"min-w-0 flex-1 truncate"}>{name}</span>
                </Choice>
            ))}
        </List>
    );
}

/** The properties for {@link List} */
type ListProps = {
    /** The places */
    children: ReactNode;
};

/**
 * Lists places, and scrolls when there are many
 *
 * @returns the list
 */
function List({ children }: ListProps) {
    return <ul className={"-mx-2 flex max-h-72 flex-col gap-0.5 overflow-y-auto overscroll-contain"}>{children}</ul>;
}

/** The properties for {@link Choice} */
type ChoiceRowProps = {
    /** Whether the card cannot go there */
    disabled?: boolean;
    /** Sends the card there */
    onPick: () => void;
    /** What the place is called */
    children: ReactNode;
};

/**
 * One place, big enough for a finger
 *
 * @returns the row
 */
function Choice({ disabled = false, onPick, children }: ChoiceRowProps) {
    return (
        <li>
            <button
                type={"button"}
                disabled={disabled}
                onClick={onPick}
                className={
                    "flex w-full items-center gap-2.5 rounded-(--radius-control) px-2 py-2.5 text-left text-sm text-zinc-950 transition not-disabled:hover:bg-lime-400/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) disabled:opacity-40 dark:text-white"
                }
            >
                {children}
            </button>
        </li>
    );
}
