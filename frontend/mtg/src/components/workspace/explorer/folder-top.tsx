import { FolderMinusIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { FiledKind } from "src/workspace/explorer/hold-open";

/** The properties for {@link FolderTop} */
export type FolderTopProps = {
    /** What is being dragged */
    kind: FiledKind | "folder";
    /** Whether letting go takes it out of its folder */
    over: boolean;
};

/**
 * Where something is dropped that should lie in no folder, on screen during such a drag
 *
 * @returns the place, the section around it takes the drop
 */
export function FolderTop({ kind, over }: FolderTopProps) {
    const [tg] = useTranslation();
    return (
        <p
            className={clsx(
                "m-2 flex shrink-0 items-center justify-center gap-1.5 rounded-(--radius-control) border border-dashed py-2 text-sm",
                over
                    ? "border-lime-500 bg-lime-400 text-zinc-950"
                    : "border-zinc-950/20 text-zinc-500 dark:border-white/20 dark:text-zinc-400",
            )}
        >
            <FolderMinusIcon className={"size-4 shrink-0"} />
            {kind === "folder" ? tg("label.folder-top") : tg("label.folder-none")}
        </p>
    );
}
