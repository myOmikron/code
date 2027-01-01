import { DocumentDuplicateIcon, ViewColumnsIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { Dialog } from "components";
import { useTranslation } from "react-i18next";
import { CommandList } from "src/components/workspace/command-list";
import { useFrameActions } from "src/components/workspace/use-frame-actions";
import type { FrameAction, FrameDialogs } from "src/components/workspace/use-frame-actions";
import { useOpenCommands } from "src/components/workspace/use-open-commands";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { blockById } from "src/workspace/blocks";
import type { Command } from "src/workspace/commands";

/** How many decks, collections, actions and pages are shown before anything is typed */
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
    const { store } = useWorkspace();
    const { areas, undo, reset, classic, help, report, logout, profile, legal } = useFrameActions(dialogs);
    const { blocks, subjects } = useOpenCommands({}, SHOWN_AT_FIRST);
    const active = useWorkspaceState((state) => state.arrangement.focused);
    const block = active === null ? undefined : store.getState().arrangement.tabs[active]?.block;
    const single = block !== undefined && blockById(block)?.single === true;

    const inTab: Array<Command> =
        active === null
            ? []
            : [
                  ...(single
                      ? []
                      : [
                            {
                                id: "duplicate",
                                group: t("heading.actions"),
                                label: t("button.duplicate-tab"),
                                icon: DocumentDuplicateIcon,
                                run: () => void store.duplicate(active),
                            },
                        ]),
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
        ...subjects,
        ...blocks,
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
    return (
        <CommandList
            commands={useCommands(dialogs)}
            label={t("label.command-query")}
            autoFocus={true}
            onClose={onClose}
            className={"-m-3 max-h-[calc(50vh+3rem)]"}
        />
    );
}
