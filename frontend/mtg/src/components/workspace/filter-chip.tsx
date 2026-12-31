import { FunnelIcon, XMarkIcon } from "@heroicons/react/20/solid";
import type { ReactNode } from "react";

/** The properties for {@link FilterChip} */
export type FilterChipProps = {
    /** What the cards are narrowed to */
    children: ReactNode;
    /** What the button that takes the filter off does */
    clearLabel: string;
    /** Takes the filter off */
    onClear: () => void;
};

/**
 * Says what the cards of a Tab are narrowed to, with one click to show them all again
 *
 * @returns the chip
 */
export function FilterChip({ children, clearLabel, onClear }: FilterChipProps) {
    return (
        <div className={"flex max-w-full min-w-0 items-center gap-2"}>
            <span
                className={
                    "flex min-w-0 items-center gap-1.5 rounded-(--radius-pill) bg-(--color-brand-500)/10 px-2.5 py-1 text-xs font-medium text-(--color-brand-700) ring-1 ring-(--color-brand-600)/20 dark:text-(--color-brand-300) dark:ring-(--color-brand-400)/25"
                }
            >
                <FunnelIcon className={"size-4 shrink-0"} />
                {children}
            </span>
            <button
                type={"button"}
                onClick={onClear}
                aria-label={clearLabel}
                title={clearLabel}
                className={
                    "shrink-0 rounded-(--radius-control) p-1 text-zinc-500 transition hover:bg-lime-400/15 hover:text-lime-700 @sm:p-1.5 dark:text-zinc-400 dark:hover:text-lime-300"
                }
            >
                <XMarkIcon className={"size-5"} />
            </button>
        </div>
    );
}
