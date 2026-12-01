import React from "react";
import clsx from "clsx";
import { Cut } from "./cut.tsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link EmptyState}
 */
export type EmptyStateProps = {
    /** A heroicon or any svg, shown in a small teal frame */
    icon?: React.ReactNode;
    /** What is missing, one short line */
    title: React.ReactNode;
    /** What to do about it */
    description?: React.ReactNode;
    /** The way out, usually a `Button` */
    action?: React.ReactNode;
    /** `card` frames it like a `Panel`, `bare` sits in a surface of its own; `card` by default */
    variant?: "card" | "bare";
    /** Additional classes */
    className?: string;
};

/**
 * What a list, a table or a detail view shows while it has nothing to show
 */
export function EmptyState(props: EmptyStateProps) {
    const { icon, title, description, action, variant = "card", className } = props;

    const content = (
        <div className={"flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"}>
            {icon && (
                <Cut size={"sm"} line={"bg-atl-line"} fill={"bg-atl-void"} className={"mb-1"}>
                    <span
                        aria-hidden={"true"}
                        className={"text-atl-frame flex size-12 items-center justify-center *:size-6"}
                    >
                        {icon}
                    </span>
                </Cut>
            )}
            <h3 className={clsx(LABEL, "text-atl-ink")}>{title}</h3>
            {description && <p className={"text-atl-mute max-w-md text-sm/6"}>{description}</p>}
            {action && <div className={"mt-2"}>{action}</div>}
        </div>
    );

    if (variant === "bare") return <div className={className}>{content}</div>;

    return (
        <Cut line={"bg-atl-edge"} fill={"bg-atl-panel"} className={className}>
            {content}
        </Cut>
    );
}
