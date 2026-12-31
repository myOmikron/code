import { ChevronRightIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import type { ComponentType, ReactNode } from "react";

/** How far each level of a tree is set in, in rem */
export const TREE_INDENT = 0.875;

/** The properties for {@link DeckTreeFolder} */
export type DeckTreeFolderProps = {
    /** What it is called */
    label: string;
    /** The mark in front of the label */
    icon: ComponentType<{ className?: string }>;
    /** How many decks lie in it and below it */
    count: number;
    /** How deep it lies */
    depth: number;
    /** Whether it shows what lies in it */
    open: boolean;
    /** Folds it shut, or opens it */
    onToggle: () => void;
    /** What lies in it */
    children: ReactNode;
};

/**
 * One folder of the deck tree with what lies in it
 *
 * @returns the folder
 */
export function DeckTreeFolder({ label, icon: Icon, count, depth, open, onToggle, children }: DeckTreeFolderProps) {
    return (
        <li>
            <button
                type={"button"}
                aria-expanded={open}
                onClick={onToggle}
                style={{ paddingLeft: `${0.25 + depth * TREE_INDENT}rem` }}
                className={
                    "flex w-full items-center gap-1.5 rounded-(--radius-control) py-1 pr-2 text-left text-sm text-zinc-700 hover:bg-lime-400/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-300"
                }
            >
                <ChevronRightIcon className={clsx("size-4 shrink-0 transition-transform", open && "rotate-90")} />
                <Icon className={"size-4 shrink-0 text-zinc-500 dark:text-zinc-400"} />
                <span className={"min-w-0 flex-1 truncate font-medium"}>{label}</span>
                <span className={"text-xs text-zinc-500 tabular-nums dark:text-zinc-400"}>{count}</span>
            </button>
            {open && <ul>{children}</ul>}
        </li>
    );
}
