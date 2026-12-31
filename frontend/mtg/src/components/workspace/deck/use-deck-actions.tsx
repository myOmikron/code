import { notify } from "components";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckTagResponse, DeckZone } from "src/api/generated";
import { useDeckLabels } from "src/components/deck-labels";
import { useKeepTab } from "src/context/workspace-context";
import { canFoil, onlyFoil } from "src/utils/deck-foil";
import { tagWritable } from "src/utils/deck-rights";
import type { TagColor, TagIconName } from "src/utils/deck-tags";
import type { Printing } from "src/utils/scryfall";
import type { AddOutcome, OpenDeck } from "src/workspace/deck/deck-store";

/** The ways a view changes a deck: they say in a toast what happened, and keep the Tab open */
export type DeckActions = {
    /** Adds one copy of a card */
    add: (printing: Printing, options: { zone: DeckZone; anyPrinting?: boolean }) => Promise<AddOutcome["kind"]>;
    /** Sets the number of copies, none removes the card */
    setQuantity: (card: DeckCardResponse, quantity: number) => void;
    /** Removes a card, with a way back in the toast */
    remove: (card: DeckCardResponse) => void;
    /** Moves a card to another zone */
    moveTo: (card: DeckCardResponse, zone: DeckZone) => void;
    /** Changes the finish, where the printing has both */
    setFoil: (card: DeckCardResponse, foil: boolean) => void;
    /** Changes the printing */
    setPrinting: (card: DeckCardResponse, printing: Printing) => void;
    /** Puts a tag on a card or takes it off, where the reader may */
    toggleTag: (card: DeckCardResponse, tag: DeckTagResponse, on: boolean) => void;
    /** Creates tags */
    createTags: (tags: Array<{ name: string; color: TagColor; icon: TagIconName; global: boolean }>) => void;
    /** Changes a tag */
    updateTag: (
        tag: DeckTagResponse,
        name: string,
        color: TagColor,
        icon: TagIconName,
        global: boolean,
    ) => Promise<void>;
    /** Deletes a tag */
    deleteTag: (tag: DeckTagResponse) => void;
    /** Sets the bracket claim, with a message of its own if wanted */
    setBracket: (bracket: number | null, message?: string) => void;
    /** Runs a write of its own in turn with the others, answers whether it was written */
    write: (work: () => Promise<unknown>) => Promise<boolean>;
    /** Reads the deck again, after a dialog wrote to it */
    refresh: () => Promise<void>;
    /** Undoes the latest Deck change, `undefined` for a reader without the Deck history */
    undo: (() => void) | undefined;
    /** Applies the latest undone Deck change again, `undefined` for a reader without the Deck history */
    redo: (() => void) | undefined;
};

/** The properties for {@link ToastWithAction} */
type ToastWithActionProps = {
    /** What happened */
    message: string;
    /** What the button says */
    action: string;
    /** Called once the button was pressed */
    onAction: () => void;
};

/**
 * What a toast says, with a button that takes it back
 *
 * @returns the content of the toast
 */
function ToastWithAction({ message, action, onAction }: ToastWithActionProps) {
    return (
        <span className={"flex flex-wrap items-center gap-3"}>
            {message}
            <button
                type={"button"}
                className={"font-semibold underline underline-offset-2"}
                onClick={() => {
                    notify.dismiss();
                    onAction();
                }}
            >
                {action}
            </button>
        </span>
    );
}

/**
 * The changes a reader may make to an open deck, for a view to offer
 *
 * @param open the deck
 *
 * @returns the changes, `null` for a reader who may not edit it
 */
export function useDeckActions(open: OpenDeck): DeckActions | null {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const labels = useDeckLabels();
    const keep = useKeepTab();
    const { edit, own, rights } = open;

    return useMemo(() => {
        if (edit === null) return null;
        const actions: DeckActions = {
            add: async (printing, options) => {
                keep();
                const outcome = await edit.add(printing, options);
                if (outcome.kind === "refused") notify.error(t("toast.not-a-commander"));
                if (outcome.kind !== "led") return outcome.kind;
                const { joins, partner, entries } = outcome;
                const { name } = printing;
                notify.success(
                    <ToastWithAction
                        message={
                            joins !== null
                                ? tg("toast.joins-commander", { name, commander: joins })
                                : partner !== null
                                  ? tg("toast.made-commanders", { first: name, second: partner })
                                  : tg("toast.made-commander", { name })
                        }
                        action={t("button.into-main-deck")}
                        onAction={() => {
                            for (const entry of entries) void edit.moveTo(entry, "Main");
                        }}
                    />,
                );
                return outcome.kind;
            },
            setQuantity: (card, quantity) => {
                if (quantity < 1) {
                    actions.remove(card);
                    return;
                }
                keep();
                void edit.setQuantity(card.uuid, quantity);
            },
            remove: async (card) => {
                keep();
                if (!(await edit.remove(card.uuid))) return;
                notify.success(
                    <ToastWithAction
                        message={t("toast.card-removed-name", {
                            name: card.card?.name ?? t("label.unknown-printing"),
                        })}
                        action={tg("button.undo")}
                        onAction={() => void edit.restore(card)}
                    />,
                );
            },
            moveTo: async (card, zone) => {
                keep();
                const outcome = await edit.moveTo(card.uuid, zone);
                if (outcome === "refused" && zone === "Commander") notify.error(t("toast.not-a-commander"));
                if (outcome === "moved") notify.success(t("toast.card-moved", { zone: labels.zone(zone) }));
            },
            setFoil: (card, foil) => {
                if (!canFoil(card) || onlyFoil(card)) return;
                keep();
                void edit.setFoil(card.uuid, foil);
            },
            setPrinting: async (card, printing) => {
                keep();
                if (await edit.setPrinting(card.uuid, printing)) notify.success(t("toast.printing-changed"));
            },
            toggleTag: (card, tag, on) => {
                if (!tagWritable(rights, tag)) return;
                keep();
                void edit.toggleTag(card.uuid, tag.uuid, on);
            },
            createTags: async (tags) => {
                keep();
                if (await edit.createTags(tags)) notify.success(t("toast.tags-created", { count: tags.length }));
            },
            updateTag: async (tag, name, color, icon, global) => {
                keep();
                await edit.updateTag(tag.uuid, { name, color, icon, global });
            },
            deleteTag: async (tag) => {
                keep();
                if (await edit.deleteTag(tag.uuid)) notify.success(t("toast.tag-deleted", { name: tag.name }));
            },
            setBracket: async (bracket, message) => {
                keep();
                if (await edit.setBracket(bracket)) notify.success(message ?? t("toast.bracket-changed"));
            },
            write: async (work) => {
                keep();
                return edit.write(work);
            },
            refresh: async () => {
                await edit.write(async () => undefined);
            },
            undo: own === null ? undefined : () => void own.undo(),
            redo: own === null ? undefined : () => void own.redo(),
        };
        return actions;
    }, [edit, own, rights.edit, rights.owner, keep, t, tg]);
}
