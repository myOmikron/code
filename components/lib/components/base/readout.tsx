import React from "react";
import clsx from "clsx";
import { Stat, type StatProps } from "./stat.tsx";

/**
 * The properties for {@link Readout}
 */
export type ReadoutProps = Omit<StatProps, "card"> & {
    /** Below the value, a chart of its history */
    children?: React.ReactNode;
};

/**
 * One value in a small card: a {@link Stat} with its history below
 */
export function Readout(props: ReadoutProps) {
    const { className, children, ...stat } = props;

    return (
        <div
            className={clsx(
                className,
                "flex flex-col gap-2 rounded-(--radius-card) bg-(--surface-card) p-3 ring-1 ring-zinc-950/5 dark:ring-white/10",
            )}
        >
            <Stat {...stat} card={false} />
            {children}
        </div>
    );
}
