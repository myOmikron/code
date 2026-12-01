import React from "react";
import clsx from "clsx";
import { Cut } from "./cut.tsx";
import { LABEL, MARK } from "./shape.ts";

/**
 * The properties for {@link Panel}
 */
export type PanelProps = {
    /** The title in the top left, behind the teal square */
    title?: React.ReactNode;
    /** Controls on the right of the title */
    actions?: React.ReactNode;
    /** Frame the panel in teal, for the panel that currently matters */
    lit?: boolean;
    /** Additional classes for the panel, for its size and placement */
    className?: string;
    /** Additional classes for the content */
    bodyClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * A console panel: a dark pane in a thin frame, titled by a label behind the teal square
 */
export function Panel(props: PanelProps) {
    const { title, actions, lit } = props;

    return (
        <section
            className={clsx(props.className, lit && "drop-shadow-[0_0_10px_rgb(63_158_163/0.55)]", "flex flex-col")}
        >
            <Cut
                line={lit ? "bg-atl-frame" : "bg-atl-edge"}
                fill={"bg-atl-panel/90"}
                translucent={true}
                className={"grow"}
            >
                {(title || actions) && (
                    <header className={"flex items-center justify-between gap-3 px-4 pt-3"}>
                        {title && (
                            <h2 className={clsx(LABEL, "text-atl-ink flex items-center gap-2")}>
                                <span aria-hidden={"true"} className={MARK} />
                                {title}
                            </h2>
                        )}
                        {actions && <div className={"flex items-center gap-2"}>{actions}</div>}
                    </header>
                )}
                <div className={clsx(props.bodyClassName, "grow p-4")}>{props.children}</div>
            </Cut>
        </section>
    );
}
