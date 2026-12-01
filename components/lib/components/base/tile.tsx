import React from "react";
import clsx from "clsx";

/**
 * The properties for {@link Tile}
 */
export type TileProps = {
    /** The title, centred in the tile's head */
    title: React.ReactNode;
    /** A small tag below the head */
    tag?: React.ReactNode;
    /** Set the tag in red, for something due or failed */
    alert?: boolean;
    /** Additional classes for the tile */
    className?: string;
    /** Additional classes for the content */
    bodyClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * A small card: a head with the centred title, a tag below it, the content below that
 */
export function Tile(props: TileProps) {
    return (
        <div
            className={clsx(
                props.className,
                "grid min-h-28 grid-rows-[auto_auto_1fr] rounded-(--radius-card) bg-(--surface-card) ring-1 ring-zinc-950/5 dark:ring-white/10",
            )}
        >
            <div
                className={
                    "border-b border-zinc-950/5 px-3 pt-3 pb-2 text-center text-sm/6 font-semibold text-zinc-950 dark:border-white/5 dark:text-white"
                }
            >
                {props.title}
            </div>
            {props.tag ? (
                <span
                    className={clsx(
                        "-mt-2.5 justify-self-center rounded-md px-1.5 text-xs/5 font-medium",
                        props.alert
                            ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
                    )}
                >
                    {props.tag}
                </span>
            ) : (
                <div />
            )}
            <div className={clsx(props.bodyClassName, "px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400")}>
                {props.children}
            </div>
        </div>
    );
}
