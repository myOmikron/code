import React from "react";
import clsx from "clsx";
import { Bars3Icon } from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import type { SidebarLayoutProps } from "../base/sidebar-layout.tsx";
import { Backdrop } from "./backdrop.tsx";
import { ConsoleFrame } from "./console-frame.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { Sheet } from "./sheet.tsx";
import { FOCUS, LABEL } from "./shape.ts";

/**
 * The properties for {@link MenuButton}
 */
type MenuButtonProps = {
    /** Open the sidebar */
    onClick: () => void;
    /** Read out by assistive technology */
    label: string;
};

/**
 * The button in the top bar that opens the sidebar in a sheet, when there is no tab bar
 */
function MenuButton(props: MenuButtonProps) {
    return (
        <button
            type={"button"}
            onClick={props.onClick}
            aria-label={props.label}
            aria-haspopup={"dialog"}
            className={clsx(
                FOCUS,
                "text-atl-mute active:text-atl-cyan -my-2 -ml-2 flex size-11 cursor-pointer items-center justify-center",
            )}
        >
            <Bars3Icon className={"size-5"} />
        </button>
    );
}

/**
 * The app shell: on wide screens one console frame with the navigation in a framed column, on
 * small screens the {@link ScreenFrame} around the whole screen, a top bar under its notch and the
 * `TabBar` above its bottom edge
 *
 * Without a `tabBar` a button on the left of the top bar opens the sidebar in a {@link Sheet}.
 */
export function SidebarLayout(props: SidebarLayoutProps) {
    const [tg] = useTranslation();
    const [menu, setMenu] = React.useState(false);
    const tabs = props.tabBar !== undefined;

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
                <span className={"text-atl-mute flex min-w-0 items-center gap-2"}>
                    {!tabs && (
                        <MenuButton
                            onClick={() => setMenu(true)}
                            label={tg("accessibility.open-navigation", { defaultValue: "Open navigation" })}
                        />
                    )}
                    <span className={"truncate"}>{props.left}</span>
                </span>
                <span className={"text-atl-ink min-w-0"}>{props.navbar}</span>
                <span className={"text-atl-mute truncate text-right"}>{props.right}</span>
            </header>

            {!tabs && (
                <Sheet
                    open={menu}
                    onClose={() => setMenu(false)}
                    closeLabel={tg("accessibility.close-navigation", { defaultValue: "Close navigation" })}
                >
                    {props.sidebar}
                </Sheet>
            )}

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
                    className={clsx(
                        "min-w-0 grow px-5 pt-4 sm:px-6 lg:overflow-y-auto lg:p-2",
                        tabs
                            ? "pb-[calc(7.5rem+env(safe-area-inset-bottom))]"
                            : "pb-[calc(2rem+env(safe-area-inset-bottom))]",
                    )}
                >
                    {props.children}
                </main>
            </ConsoleFrame>

            {props.tabBar}
        </div>
    );
}
