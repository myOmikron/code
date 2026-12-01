import React from "react";
import clsx from "clsx";

/**
 * The properties for {@link Panel}
 */
export type PanelProps = {
    /** The title in the top left */
    title?: React.ReactNode;
    /** Controls on the right of the title */
    actions?: React.ReactNode;
    /** Ring the panel in the brand colour, for the panel that currently matters */
    lit?: boolean;
    /** Additional classes for the panel, for its size and placement */
    className?: string;
    /** Additional classes for the content */
    bodyClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * A card that groups content under an optional title, with actions next to the title
 *
 * @example
 * ```tsx
 * <Panel title={"Network"} actions={<Button plain>Refresh</Button>} bodyClassName={"flex flex-col gap-2"}>
 *     ...
 * </Panel>
 * ```
 */
export function Panel(props: PanelProps) {
    const { title, actions, lit } = props;

    return (
        <section
            className={clsx(
                props.className,
                "flex flex-col rounded-(--radius-card) bg-(--surface-card) shadow-(--shadow-card-sm)",
                lit ? "ring-2 ring-(--color-brand-500)" : "ring-1 ring-zinc-950/5 dark:ring-white/10",
            )}
        >
            {(title || actions) && (
                <header className={"flex items-center justify-between gap-3 px-5 pt-4"}>
                    {title && (
                        <h2 className={"text-base/7 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white"}>
                            {title}
                        </h2>
                    )}
                    {actions && <div className={"flex items-center gap-2"}>{actions}</div>}
                </header>
            )}
            <div className={clsx(props.bodyClassName, "grow p-5")}>{props.children}</div>
        </section>
    );
}
