import React from "react";
import clsx from "clsx";
import { Backdrop } from "./backdrop.tsx";
import { ConsoleFrame } from "./console-frame.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link SidebarLayout}
 */
export type SidebarLayoutProps = {
    /** The {@link Sidebar}, a framed column inside the console frame from the `lg` breakpoint on */
    sidebar: React.ReactNode;
    /** The {@link TabBar}, the navigation below the `lg` breakpoint */
    tabBar: React.ReactNode;
    /** The code line in the middle of the console frame's header */
    title?: React.ReactNode;
    /** The label on the left of the console frame's header */
    left?: React.ReactNode;
    /** The label on the right of the console frame's header */
    right?: React.ReactNode;
    /** The console frame's footer line */
    footer?: React.ReactNode;
    /** The middle of the top bar on small screens, under the frame's notch, usually the app's name */
    navbar?: React.ReactNode;
    /** Fixed behind everything instead of the {@link Backdrop}, e.g. an animated scene */
    backdrop?: React.ReactNode;
    /** The page */
    children?: React.ReactNode;
};

/**
 * The app shell: on wide screens one console frame with the navigation in a framed column, on
 * small screens the {@link ScreenFrame} around the whole screen, a top bar under its notch and the
 * {@link TabBar} above its bottom edge
 */
export function SidebarLayout(props: SidebarLayoutProps) {
    return (
        <div className={"relative isolate flex min-h-dvh w-full flex-col lg:h-dvh lg:p-4"}>
            {props.backdrop ?? <Backdrop />}

            <ScreenFrame />

            <header
                className={clsx(
                    LABEL,
                    "border-atl-edge bg-atl-void/95 sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b px-5 pt-[calc(env(safe-area-inset-top)+1.125rem)] pb-2.5 backdrop-blur-md lg:hidden",
                )}
            >
                <span className={"text-atl-mute truncate"}>{props.left}</span>
                <span className={"text-atl-ink"}>{props.navbar}</span>
                <span className={"text-atl-mute truncate text-right"}>{props.right}</span>
            </header>

            <ConsoleFrame
                title={props.title}
                left={props.left}
                right={props.right}
                footer={props.footer}
                wideOnly={true}
                translucent={true}
                className={"min-h-0 grow"}
                bodyClassName={"lg:flex-row! lg:gap-5 lg:px-4 lg:py-4"}
            >
                <aside
                    className={
                        "border-atl-line before:bg-atl-frame relative w-60 shrink-0 border-2 p-2.5 before:absolute before:top-[30%] before:-left-2 before:h-14 before:w-1.5 max-lg:hidden"
                    }
                >
                    {props.sidebar}
                </aside>
                <main
                    className={
                        "min-w-0 grow px-5 pt-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:overflow-y-auto lg:p-2"
                    }
                >
                    {props.children}
                </main>
            </ConsoleFrame>

            {props.tabBar}
        </div>
    );
}
