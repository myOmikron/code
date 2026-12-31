import {
    DocumentDuplicateIcon,
    MagnifyingGlassIcon,
    RectangleStackIcon,
    Square3Stack3DIcon,
    ViewColumnsIcon,
    XMarkIcon,
} from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { Dialog } from "components";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useFrameActions } from "src/components/workspace/use-frame-actions";
import type { FrameAction, FrameDialogs } from "src/components/workspace/use-frame-actions";
import { useKnownDecks } from "src/components/workspace/use-known-decks";
import { useBlockContext, useOpenPlace, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { BLOCKS } from "src/workspace/blocks";
import { isOffered } from "src/workspace/building-block";
import { matchCommands } from "src/workspace/commands";
import type { Command } from "src/workspace/commands";
import { collectionPlace } from "src/workspace/collection/collection-place";
import { collectionsQuery } from "src/workspace/collection/collection-queries";
import { deckPlace } from "src/workspace/deck-place";

/** How many entries are shown at most; typing narrows them down */
const SHOWN = 60;

/** How many entries of each group are shown before anything is typed */
const SHOWN_AT_FIRST = 8;

/** The properties for {@link CommandPalette} */
export type CommandPaletteProps = FrameDialogs & {
    /** Whether it is on screen */
    open: boolean;
    /** Closes it */
    onClose: () => void;
};

/**
 * Finds decks, collections, building blocks and actions by typing
 *
 * @returns the dialog
 */
export function CommandPalette({ open, onClose, ...dialogs }: CommandPaletteProps) {
    return (
        <Dialog open={open} onClose={onClose} size={"xl"}>
            <PaletteContent onClose={onClose} {...dialogs} />
        </Dialog>
    );
}

/**
 * Everything the palette can do, decks first
 *
 * @param dialogs what the frame opens by itself
 *
 * @returns the entries
 */
function useCommands(dialogs: FrameDialogs): Array<Command> {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store } = useWorkspace();
    const { areas, undo, reset, classic, help, report, logout, profile, legal } = useFrameActions(dialogs);
    const openPlace = useOpenPlace();
    const context = useBlockContext();
    const decks = useKnownDecks() ?? [];
    const collections = useQuery(collectionsQuery).data ?? [];
    const active = useWorkspaceState((state) => state.arrangement.focused);

    const inTab: Array<Command> =
        active === null
            ? []
            : [
                  {
                      id: "duplicate",
                      group: t("heading.actions"),
                      label: t("button.duplicate-tab"),
                      icon: DocumentDuplicateIcon,
                      run: () => void store.duplicate(active),
                  },
                  {
                      id: "close",
                      group: t("heading.actions"),
                      label: t("button.close-tab"),
                      icon: XMarkIcon,
                      run: () => store.close([active]),
                  },
              ];
    const action = ({ id, label, icon, keys, run }: FrameAction): Command => ({
        id,
        group: t("heading.actions"),
        label,
        icon,
        keys,
        run,
    });

    return [
        ...decks.map(({ uuid, name, role, owner }): Command => ({
            id: `deck:${uuid}`,
            group: t("heading.decks"),
            label: name,
            hint: owner ?? undefined,
            icon: RectangleStackIcon,
            run: () => openPlace(deckPlace(uuid, role), { info: { name, role } }),
        })),
        ...collections.map(({ collection: { uuid, name } }): Command => ({
            id: `collection:${uuid}`,
            group: t("heading.collections"),
            label: name,
            icon: Square3Stack3DIcon,
            run: () => openPlace(collectionPlace(uuid), { info: { name } }),
        })),
        ...BLOCKS.filter((block) => isOffered(block, context(block))).map((block): Command => ({
            id: `block:${block.id}`,
            group: t("heading.blocks"),
            label: (block.menuTitle ?? block.title)(tg),
            icon: block.icon,
            run: () => void store.openBlock(block.id),
        })),
        ...inTab,
        ...(undo.disabled === true ? [] : [action(undo)]),
        ...(store.phone
            ? []
            : [
                  {
                      id: "left",
                      group: t("heading.actions"),
                      label: t("button.toggle-left"),
                      keys: "Ctrl/⌘ B",
                      icon: ViewColumnsIcon,
                      run: () => store.toggle("left"),
                  },
                  {
                      id: "right",
                      group: t("heading.actions"),
                      label: t("button.toggle-right"),
                      icon: ViewColumnsIcon,
                      run: () => store.toggle("right"),
                  },
              ]),
        {
            id: "bottom",
            group: t("heading.actions"),
            label: t("button.toggle-bottom"),
            icon: ViewColumnsIcon,
            run: () => store.toggle("bottom"),
        },
        ...[reset, classic, help, report, logout].map(action),
        ...[...areas, profile, ...legal].map((page): Command => ({
            ...action(page),
            group: t("heading.classic-pages"),
        })),
    ];
}

/** The properties for {@link PaletteContent} */
type PaletteContentProps = FrameDialogs & {
    /** Closes the palette */
    onClose: () => void;
};

/**
 * The field and the entries it leaves, fresh each time the palette opens
 *
 * @returns the content of the dialog
 */
function PaletteContent({ onClose, ...dialogs }: PaletteContentProps) {
    const [t] = useTranslation("workspace");
    const commands = useCommands(dialogs);
    const [query, setQuery] = useState("");
    const [marked, setMarked] = useState(0);
    const list = useId();
    const found = matchCommands(commands, query, SHOWN_AT_FIRST).slice(0, SHOWN);
    const at = Math.min(marked, found.length - 1);

    /**
     * Closes the palette and does what an entry stands for
     *
     * @param command the entry
     */
    function run(command: Command) {
        onClose();
        command.run();
    }

    /**
     * Moves through the entries without leaving the field
     *
     * @param event the key
     */
    function onKeyDown(event: KeyboardEvent) {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step !== undefined && found.length > 0) {
            event.preventDefault();
            const next = (at + step + found.length) % found.length;
            setMarked(next);
            document.getElementById(`${list}-${next}`)?.scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter" && at >= 0) {
            event.preventDefault();
            run(found[at]);
        }
    }

    return (
        <div data-palette className={"-m-3 flex flex-col gap-2"}>
            <label
                className={
                    "flex items-center gap-2 border-b border-zinc-950/10 px-2 pb-3 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                }
            >
                <MagnifyingGlassIcon className={"size-5 shrink-0"} />
                <input
                    autoFocus={true}
                    role={"combobox"}
                    aria-expanded={true}
                    aria-controls={list}
                    aria-activedescendant={at >= 0 ? `${list}-${at}` : undefined}
                    aria-label={t("label.command-query")}
                    placeholder={t("label.command-query")}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setMarked(0);
                    }}
                    onKeyDown={onKeyDown}
                    className={
                        "min-w-0 flex-1 bg-transparent text-base text-zinc-950 outline-none placeholder:text-zinc-500 dark:text-white"
                    }
                />
            </label>
            <ul
                id={list}
                role={"listbox"}
                aria-label={t("heading.commands")}
                className={"max-h-[50vh] overflow-y-auto overscroll-contain"}
            >
                {found.map((command, index) => (
                    <li key={command.id} role={"presentation"}>
                        {command.group !== found[index - 1]?.group && (
                            <p className={"px-2 pt-3 pb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400"}>
                                {command.group}
                            </p>
                        )}
                        <div
                            id={`${list}-${index}`}
                            role={"option"}
                            aria-selected={index === at}
                            onPointerMove={() => setMarked(index)}
                            onClick={() => run(command)}
                            className={clsx(
                                "flex cursor-default items-center gap-3 rounded-(--radius-control) px-2 py-2 text-sm text-zinc-950 dark:text-white",
                                index === at && "bg-lime-400/15",
                            )}
                        >
                            {command.icon !== undefined && (
                                <command.icon className={"size-4 shrink-0 text-zinc-500 dark:text-zinc-400"} />
                            )}
                            <span className={"min-w-0 flex-1 truncate"}>{command.label}</span>
                            {command.hint !== undefined && (
                                <span className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>
                                    {command.hint}
                                </span>
                            )}
                            {command.keys !== undefined && (
                                <kbd className={"font-sans text-xs text-zinc-500 dark:text-zinc-400"}>
                                    {command.keys}
                                </kbd>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            {found.length === 0 && (
                <p className={"px-2 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400"}>
                    {t("label.no-commands")}
                </p>
            )}
        </div>
    );
}
