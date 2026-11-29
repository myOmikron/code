import React from "react";
import { Backdrop } from "./backdrop.tsx";
import { ConsoleFrame } from "./console-frame.tsx";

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
    /** The top bar on small screens, usually the app's name and a few actions */
    navbar?: React.ReactNode;
    /** The page */
    children?: React.ReactNode;
};

/**
 * The app shell: on wide screens one console frame with the navigation in a framed column, on
 * small screens a slim top bar and the {@link TabBar} at the bottom edge
 */
export function SidebarLayout(props: SidebarLayoutProps) {
    return (
        <div className={"relative isolate flex min-h-dvh w-full flex-col lg:h-dvh lg:p-4"}>
            <Backdrop />

            <header
                className={
                    "border-atl-frame bg-atl-void/95 sticky top-0 z-10 flex min-h-12 items-center gap-2 border-b-[3px] px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden"
                }
            >
                {props.navbar}
            </header>

            <ConsoleFrame
                title={props.title}
                left={props.left}
                right={props.right}
                footer={props.footer}
                wideOnly={true}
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
                        "min-w-0 grow px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:overflow-y-auto lg:p-2"
                    }
                >
                    {props.children}
                </main>
            </ConsoleFrame>

            {props.tabBar}
        </div>
    );
}
