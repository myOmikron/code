"use client";

import * as Headless from "@headlessui/react";
import clsx from "clsx";
import React, { useState } from "react";
import { NavbarItem } from "./navbar";

/**
 * Hamburger menu icon
 *
 * @returns The menu icon SVG
 */
function OpenMenuIcon() {
    return (
        <svg data-slot="icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 6.75C2 6.33579 2.33579 6 2.75 6H17.25C17.6642 6 18 6.33579 18 6.75C18 7.16421 17.6642 7.5 17.25 7.5H2.75C2.33579 7.5 2 7.16421 2 6.75ZM2 13.25C2 12.8358 2.33579 12.5 2.75 12.5H17.25C17.6642 12.5 18 12.8358 18 13.25C18 13.6642 17.6642 14 17.25 14H2.75C2.33579 14 2 13.6642 2 13.25Z" />
        </svg>
    );
}

/**
 * Close icon for the mobile sidebar
 *
 * @returns The close icon SVG
 */
function CloseMenuIcon() {
    return (
        <svg data-slot="icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
        </svg>
    );
}

/**
 * The properties for {@link MobileSidebar}
 */
type MobileSidebarProps = React.PropsWithChildren<{
    /** Whether the sidebar is open */
    open: boolean;
    /** Callback to close the sidebar */
    close: () => void;
}>;

/**
 * A mobile slide-out sidebar dialog
 */
function MobileSidebar(props: MobileSidebarProps) {
    const { open, close, children } = props;
    return (
        <Headless.Dialog open={open} onClose={close} className="lg:hidden">
            <Headless.DialogBackdrop
                transition
                className="fixed inset-0 bg-black/30 transition data-closed:opacity-0 data-enter:duration-300 data-enter:ease-out data-leave:duration-200 data-leave:ease-in"
            />
            <Headless.DialogPanel
                transition
                className="fixed inset-y-0 w-full max-w-80 p-2 transition duration-300 ease-in-out data-closed:-translate-x-full"
            >
                <div className="flex h-full flex-col rounded-lg bg-white shadow-xs ring-1 ring-zinc-950/5 dark:bg-zinc-900 dark:ring-white/10">
                    <div className="-mb-3 px-4 pt-3">
                        <Headless.CloseButton as={NavbarItem} aria-label="Close navigation">
                            <CloseMenuIcon />
                        </Headless.CloseButton>
                    </div>
                    {children}
                </div>
            </Headless.DialogPanel>
        </Headless.Dialog>
    );
}

/**
 * The properties for {@link SidebarLayout}
 */
export type SidebarLayoutProps = React.PropsWithChildren<{
    /** The top bar's content below `lg`, usually the app's name */
    navbar: React.ReactNode;
    /** The {@link Sidebar}: a fixed column from `lg` on, below it the slide-out behind the hamburger unless there is a `tabBar` */
    sidebar: React.ReactNode;
    /** Content below the page; the Atlantis look writes it into the console frame's footer line */
    footer?: React.ReactNode;
    /**
     * The `TabBar`, the navigation below `lg` in place of the hamburger and its slide-out: three
     * to five destinations at the bottom edge, the rest behind a `TabBarButton` and a `Sheet`
     */
    tabBar?: React.ReactNode;
    /** The code line in the middle of the console frame's header, only the Atlantis look draws it */
    title?: React.ReactNode;
    /** The label on the left of the console frame's header, only the Atlantis look draws it */
    left?: React.ReactNode;
    /** The label on the right of the console frame's header, only the Atlantis look draws it */
    right?: React.ReactNode;
    /** Fixed behind everything, e.g. an animated scene; the look's `Backdrop` by default */
    backdrop?: React.ReactNode;
}>;

/**
 * A layout with a fixed sidebar on desktop; below `lg` a top bar with the navbar and either the
 * hamburger with the slide-out sidebar or, with a `tabBar`, the tab bar at the bottom edge
 *
 * @example
 * ```tsx
 * <SidebarLayout navbar={<Navbar />} sidebar={<Sidebar />}>
 *   <main>Page content</main>
 * </SidebarLayout>
 * ```
 *
 * @see https://catalyst.tailwindui.com/docs/sidebar-layout
 */
export function SidebarLayout(props: SidebarLayoutProps) {
    const { navbar, sidebar, children, footer, tabBar, backdrop } = props;
    const [showSidebar, setShowSidebar] = useState(false);

    return (
        <div className="relative isolate flex min-h-svh w-full bg-white max-lg:flex-col lg:bg-zinc-100 dark:bg-zinc-900 dark:lg:bg-zinc-950">
            {backdrop}

            <div className="fixed inset-y-0 left-0 w-64 max-lg:hidden">{sidebar}</div>

            {tabBar === undefined && (
                <MobileSidebar open={showSidebar} close={() => setShowSidebar(false)}>
                    {sidebar}
                </MobileSidebar>
            )}

            <header
                className={clsx(
                    "flex items-center px-4 lg:hidden",
                    tabBar !== undefined &&
                        "sticky top-0 z-20 min-h-14 border-b border-zinc-950/5 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:border-white/5 dark:bg-zinc-900/90",
                )}
            >
                {tabBar === undefined && (
                    <div className="py-2.5">
                        <NavbarItem onClick={() => setShowSidebar(true)} aria-label="Open navigation">
                            <OpenMenuIcon />
                        </NavbarItem>
                    </div>
                )}
                <div className="min-w-0 flex-1">{navbar}</div>
            </header>

            <main
                className={clsx(
                    "flex flex-1 flex-col pb-2 lg:min-w-0 lg:pt-2 lg:pr-2 lg:pl-64",
                    tabBar !== undefined && "max-lg:pb-[calc(5.5rem+env(safe-area-inset-bottom))]",
                )}
            >
                <div className="flex grow flex-col p-6 has-data-full-bleed:overflow-hidden has-data-full-bleed:p-0 lg:rounded-lg lg:bg-white lg:p-10 lg:shadow-xs lg:ring-1 lg:ring-zinc-950/5 lg:has-data-full-bleed:p-0 dark:lg:bg-zinc-900 dark:lg:ring-white/10">
                    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col has-data-full-bleed:max-w-none">
                        {children}
                    </div>
                </div>
                {footer}
            </main>

            {tabBar}
        </div>
    );
}
