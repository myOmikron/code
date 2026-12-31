import * as Headless from "@headlessui/react";
import clsx from "clsx";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { MenuAt } from "src/components/context-menu";
import { CommandList } from "src/components/workspace/command-list";
import { useKeyboardRoom } from "src/components/workspace/use-keyboard-room";
import { useOpenCommands } from "src/components/workspace/use-open-commands";
import { useWorkspace } from "src/context/workspace-context";
import type { Container } from "src/workspace/arrangement";

/** The size of the menu beside a "+", in pixels */
const BOX = { width: 320, height: 480 };

/** The least distance to the edges of the window, in pixels */
const MARGIN = 8;

/** The properties for {@link AddMenu} */
export type AddMenuProps = {
    /** Where the "+" was pressed, `null` while the menu is closed */
    at: MenuAt | null;
    /** The edge or group the "+" belongs to, `default` to open everything where it belongs */
    into: Container | "default";
    /** Closes it */
    onClose: () => void;
};

/**
 * What the "+" of a Tab group opens: the Tabs of the active deck, the active collection and the
 * general ones, and decks and collections by typing. A box at the "+", on a phone a sheet from below.
 *
 * @returns the menu
 */
export function AddMenu({ at, into, onClose }: AddMenuProps) {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const room = useKeyboardRoom();

    /**
     * Keeps the box in the window. It has the room for a full list whatever is typed, so that the
     * field stays where it is.
     *
     * @param point where the "+" was pressed
     *
     * @returns its place
     */
    function placeOf(point: MenuAt): CSSProperties {
        const height = Number(room?.height ?? window.innerHeight);
        const top = Math.max(MARGIN, Math.min(point.y, height - BOX.height - MARGIN));
        return {
            width: BOX.width,
            left: Math.max(MARGIN, Math.min(point.x, window.innerWidth - BOX.width - MARGIN)),
            top,
            maxHeight: Math.min(BOX.height, height - top - MARGIN),
        };
    }

    return (
        <Headless.Dialog open={at !== null} onClose={onClose} aria-label={t("heading.open-block")}>
            <Headless.DialogBackdrop
                className={clsx("fixed inset-0", store.phone && "bg-zinc-950/25 dark:bg-zinc-950/50")}
            />
            <div className={"pointer-events-none fixed inset-0"} style={room}>
                <Headless.DialogPanel
                    data-add-menu
                    style={at === null || store.phone ? undefined : placeOf(at)}
                    className={clsx(
                        "pointer-events-auto absolute flex flex-col bg-(--surface-popover) p-2 shadow-lg ring-1 ring-zinc-950/10 dark:ring-white/10",
                        store.phone
                            ? "inset-x-0 bottom-0 max-h-[85%] rounded-t-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:left-auto sm:w-96"
                            : "rounded-xl",
                    )}
                >
                    <AddMenuContent into={into} onClose={onClose} />
                </Headless.DialogPanel>
            </div>
        </Headless.Dialog>
    );
}

/** The properties for {@link AddMenuContent} */
type AddMenuContentProps = Omit<AddMenuProps, "at">;

/**
 * The field and the entries it leaves, fresh each time the menu opens
 *
 * @returns the content of the menu
 */
function AddMenuContent({ into, onClose }: AddMenuContentProps) {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const { blocks, subjects } = useOpenCommands(into === "default" ? { alone: true } : { at: into }, 0);
    return (
        <CommandList
            commands={[...blocks, ...subjects]}
            label={t("label.add-query")}
            autoFocus={!store.phone}
            onClose={onClose}
        />
    );
}
