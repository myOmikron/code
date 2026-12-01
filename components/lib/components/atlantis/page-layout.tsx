import React from "react";
import clsx from "clsx";
import { Heading } from "./text.tsx";

/**
 * The properties for {@link PageLayout}
 */
export type PageLayoutProps = {
    /** The page heading */
    heading: React.ReactNode;
    /** Text below the heading */
    description?: React.ReactNode;
    /** Buttons on the right of the heading */
    actions?: React.ReactNode;
    /** Additional classes for the content */
    className?: string;
    /** The page content */
    children?: React.ReactNode;
};

/**
 * A page inside {@link SidebarLayout}: the heading behind the teal square, an optional
 * description and actions, then the content
 */
export function PageLayout(props: PageLayoutProps) {
    return (
        <div className={"mx-auto flex w-full max-w-6xl flex-col gap-5"}>
            <header className={"flex flex-wrap items-end justify-between gap-4"}>
                <div className={"flex flex-col gap-1"}>
                    <Heading>{props.heading}</Heading>
                    {props.description && <p className={"text-atl-mute pl-5 text-sm/6"}>{props.description}</p>}
                </div>
                {props.actions && <div className={"flex items-center gap-2"}>{props.actions}</div>}
            </header>
            <div className={clsx(props.className, "flex flex-col gap-4")}>{props.children}</div>
        </div>
    );
}
