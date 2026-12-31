import { ChevronDownIcon, ChevronUpIcon, EllipsisVerticalIcon, XMarkIcon } from "@heroicons/react/16/solid";
import { useRef } from "react";
import type { PointerEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { TabTitle } from "src/components/workspace/tab-title";
import { useWorkspace } from "src/context/workspace-context";
import type { SheetHeight } from "src/workspace/phone";

/** Pulled below this share of the height the sheet closes */
const CLOSES_BELOW = 0.35;

/** Pulled above this share of the height the sheet takes all of it */
const FILLS_ABOVE = 0.65;

/** How far a finger may move on the head before it pulls, in pixels */
const SLOP = 6;

const BUTTON =
    "flex size-10 items-center justify-center text-zinc-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-400";

/** The properties for {@link PhoneSheetHead} */
export type PhoneSheetHeadProps = {
    /** The Tab in the sheet */
    id: string;
    /** How high the sheet stands */
    height: SheetHeight;
    /** What the sheet lies in */
    area: RefObject<HTMLElement | null>;
    /** Called with the height of the sheet's content while it is pulled, `null` once it was let go */
    onPull: (height: number | null) => void;
    /** Opens the menu of the Tab */
    onMenu: () => void;
};

/**
 * The head of the sheet: pulled up it takes the whole height, pulled down half of it or nothing. The
 * buttons do the same.
 *
 * @returns the head
 */
export function PhoneSheetHead({ id, height, area, onPull, onMenu }: PhoneSheetHeadProps) {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const pull = useRef<{ from: number; bottom: number; head: number; content: number | null } | null>(null);
    const full = height === "full";

    /**
     * Follows the finger
     *
     * @param event where it is
     */
    function move(event: PointerEvent<HTMLElement>) {
        const { current } = pull;
        if (current === null || (current.content === null && Math.abs(event.clientY - current.from) < SLOP)) return;
        if (current.content === null) event.currentTarget.setPointerCapture(event.pointerId);
        const content = current.bottom - event.clientY - current.head / 2;
        current.content = Math.max(0, Math.min((area.current?.clientHeight ?? 0) - current.head, content));
        onPull(current.content);
    }

    /** Settles where the finger let go */
    function settle() {
        const content = pull.current?.content ?? null;
        pull.current = null;
        if (content === null) return;
        onPull(null);
        const share = content / (area.current?.clientHeight ?? 1);
        if (share < CLOSES_BELOW) store.collapse("bottom");
        else if (share > FILLS_ABOVE !== full) store.toggleMaximized(id);
    }

    /** Leaves the sheet as it was */
    function cancel() {
        pull.current = null;
        onPull(null);
    }

    return (
        <header
            data-sheet-head={id}
            onPointerDown={(event) => {
                if (event.target instanceof Element && event.target.closest("button") !== null) return;
                const { bottom = 0 } = area.current?.getBoundingClientRect() ?? {};
                pull.current = {
                    from: event.clientY,
                    bottom,
                    head: event.currentTarget.offsetHeight,
                    content: null,
                };
            }}
            onPointerMove={move}
            onPointerUp={settle}
            onPointerCancel={cancel}
            className={
                "relative z-10 col-start-1 row-start-3 flex h-12 touch-none items-end rounded-t-xl border-t border-zinc-950/10 bg-(--surface-muted) pl-3 shadow-[0_-6px_16px_-8px_rgb(0_0_0/0.35)] select-none dark:border-white/10"
            }
        >
            <span
                aria-hidden={true}
                className={
                    "absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-zinc-400 dark:bg-zinc-500"
                }
            />
            <h2 className={"flex h-10 min-w-0 flex-1 items-center text-sm font-medium *:min-w-0"}>
                <TabTitle id={id} />
            </h2>
            <button
                type={"button"}
                data-tab-menu={id}
                aria-label={t("accessibility.tab-menu")}
                title={t("accessibility.tab-menu")}
                aria-haspopup={"menu"}
                onClick={onMenu}
                className={BUTTON}
            >
                <EllipsisVerticalIcon className={"size-5"} />
            </button>
            <button
                type={"button"}
                aria-label={full ? t("button.sheet-half") : t("button.sheet-full")}
                title={full ? t("button.sheet-half") : t("button.sheet-full")}
                onClick={() => store.toggleMaximized(id)}
                className={BUTTON}
            >
                {full ? <ChevronDownIcon className={"size-5"} /> : <ChevronUpIcon className={"size-5"} />}
            </button>
            <button
                type={"button"}
                aria-label={t("button.sheet-close")}
                title={t("button.sheet-close")}
                onClick={() => store.collapse("bottom")}
                className={BUTTON}
            >
                <XMarkIcon className={"size-5"} />
            </button>
        </header>
    );
}
