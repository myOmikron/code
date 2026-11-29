import React from "react";
import * as Headless from "@headlessui/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/20/solid";
import { Backdrop } from "./backdrop.tsx";
import { Button } from "./button.tsx";
import { ConsoleFrame } from "./console-frame.tsx";
import { SIDEBAR_CLOSE } from "./sidebar.tsx";

/**
 * The properties for {@link SidebarLayout}
 */
export type SidebarLayoutProps = {
    /** The {@link Sidebar}: a framed column inside the console frame on wide screens, a drawer on small ones */
    sidebar: React.ReactNode;
    /** The code line in the middle of the console frame's header */
    title?: React.ReactNode;
    /** The label on the left of the console frame's header */
    left?: React.ReactNode;
    /** The label on the right of the console frame's header */
    right?: React.ReactNode;
    /** The console frame's footer line */
    footer?: React.ReactNode;
    /** The top bar on small screens, right of the menu button */
    navbar?: React.ReactNode;
    /** Label of the menu button for assistive technology */
    openLabel: string;
    /** Label of the drawer's close button for assistive technology */
    closeLabel: string;
    /** The page */
    children?: React.ReactNode;
};

/**
 * The app shell: on wide screens one console frame with the navigation in a framed column, on
 * small screens a top bar with a drawer
 */
export function SidebarLayout(props: SidebarLayoutProps) {
    const [open, setOpen] = React.useState(false);
    const close = React.useCallback(() => setOpen(false), []);

    return (
        <div className={"relative isolate flex min-h-dvh w-full flex-col lg:h-dvh lg:p-4"}>
            <Backdrop />

            <Headless.Dialog open={open} onClose={close} className={"lg:hidden"}>
                <Headless.DialogBackdrop
                    transition={true}
                    className={"bg-atl-void/80 fixed inset-0 transition data-closed:opacity-0"}
                />
                <Headless.DialogPanel
                    transition={true}
                    className={
                        "border-atl-frame bg-atl-void fixed inset-y-0 left-0 flex w-full max-w-72 flex-col gap-3 border-r-[6px] p-3 transition duration-200 ease-out data-closed:-translate-x-full"
                    }
                >
                    <div className={"flex justify-end"}>
                        <Headless.CloseButton as={Button} variant={"plain"} aria-label={props.closeLabel}>
                            <XMarkIcon data-slot={"icon"} />
                        </Headless.CloseButton>
                    </div>
                    <SIDEBAR_CLOSE.Provider value={close}>{props.sidebar}</SIDEBAR_CLOSE.Provider>
                </Headless.DialogPanel>
            </Headless.Dialog>

            <header
                className={
                    "border-atl-frame bg-atl-void/95 sticky top-0 z-10 flex items-center gap-2 border-b-[6px] px-3 py-2 lg:hidden"
                }
            >
                <Button variant={"plain"} onClick={() => setOpen(true)} aria-label={props.openLabel}>
                    <Bars3Icon data-slot={"icon"} />
                </Button>
                <div className={"min-w-0 flex-1"}>{props.navbar}</div>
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
                <main className={"min-w-0 grow p-4 sm:p-6 lg:overflow-y-auto lg:p-2"}>{props.children}</main>
            </ConsoleFrame>
        </div>
    );
}
