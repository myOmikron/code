import { ArrowUturnLeftIcon } from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";

/** The pages that are sized to the whole window and have a way out of their own */
const WHOLE_WINDOW = ["/scan/live", "/game-utils/life-tracker", "/auth"];

/**
 * The way back from a Classic page to the Workspace under it. It stands outside the page, so it
 * is there even when the page fails.
 *
 * @returns the bar above the page, or nothing on pages that need the whole window
 */
export function ClassicReturn() {
    const [t] = useTranslation("workspace");
    const { url } = useWorkspace();
    const cover = useWorkspaceState((state) => state.cover);

    if (cover === null || WHOLE_WINDOW.some((prefix) => cover.startsWith(prefix))) return null;
    return (
        <div
            className={
                "flex items-center border-b border-zinc-950/5 bg-(--surface-muted) pt-[max(0.25rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-1 pl-[max(0.75rem,env(safe-area-inset-left))] dark:border-white/10 print:hidden"
            }
        >
            <button
                type={"button"}
                onClick={url.uncover}
                className={
                    "flex items-center gap-2 rounded-(--radius-control) px-2 py-1 text-sm font-medium text-zinc-700 hover:bg-lime-400/15 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                }
            >
                <ArrowUturnLeftIcon className={"size-4"} />
                {t("button.back-to-workspace")}
            </button>
        </div>
    );
}
