import { FolderMinusIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { Dragged } from "src/utils/deck-folders";

/** The properties for {@link DeckTreeTop} */
export type DeckTreeTopProps = {
    /** What is being dragged */
    kind: Dragged["kind"];
    /** Whether letting go takes it out of its folder */
    over: boolean;
};

/**
 * Where a deck or a folder is dropped that should lie in no folder, on screen during such a drag
 *
 * @returns the place, the tree around it takes the drop
 */
export function DeckTreeTop({ kind, over }: DeckTreeTopProps) {
    const [t] = useTranslation("deck");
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
            {kind === "folder" ? t("label.folder-top") : t("label.folder-none")}
        </p>
    );
}
