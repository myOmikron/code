import React from "react";
import clsx from "clsx";
import { Bars3Icon } from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import { CONTENT_WIDTH, HIDE_FROM, type StackedLayoutProps } from "../base/stacked-layout.tsx";
import { Backdrop } from "./backdrop.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { Sheet } from "./sheet.tsx";
import { FOCUS } from "./shape.ts";

/**
 * The app shell with the navigation on top: a sticky top bar with the navbar over the console's
 * backdrop, the {@link ScreenFrame} around the whole screen below `lg`
 *
 * Below `navCollapseBelow` a button on the left of the top bar opens the sidebar in a {@link Sheet}.
 * `bare` drops the top bar, the frame and the footer.
 */
export function StackedLayout(props: StackedLayoutProps) {
    const { navbar, sidebar, footer, navCollapseBelow = "lg", contentWidth = "default", bare = false } = props;
    const [tg] = useTranslation();
    const [menu, setMenu] = React.useState(false);
    const hideFrom = HIDE_FROM[navCollapseBelow];

    return (
        <div className={"relative isolate flex min-h-dvh w-full flex-col"}>
            <Backdrop />
            {!bare && <ScreenFrame />}

            <Sheet
                open={menu}
                onClose={() => setMenu(false)}
                closeLabel={tg("accessibility.close-navigation", { defaultValue: "Close navigation" })}
            >
                {sidebar}
            </Sheet>

            {!bare && (
                <header
                    className={
                        "border-atl-edge bg-atl-void/95 sticky top-0 z-30 flex items-center gap-2 border-b px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-md lg:px-6 lg:pt-0"
                    }
                >
                    <div className={hideFrom}>
                        <button
                            type={"button"}
                            onClick={() => setMenu(true)}
                            aria-label={tg("accessibility.open-navigation", { defaultValue: "Open navigation" })}
                            aria-haspopup={"dialog"}
                            className={clsx(
                                FOCUS,
                                "text-atl-mute active:text-atl-cyan -ml-2 flex size-11 cursor-pointer items-center justify-center",
                            )}
                        >
                            <Bars3Icon className={"size-5"} />
                        </button>
                    </div>
                    <div className={"min-w-0 flex-1"}>{navbar}</div>
                </header>
            )}

            <main
                className={clsx(
                    "flex flex-1 flex-col",
                    !bare &&
                        "px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] has-data-full-bleed:p-0 sm:px-6 lg:px-8 lg:py-8",
                )}
            >
                <div
                    className={clsx(
                        "mx-auto w-full has-data-full-bleed:flex has-data-full-bleed:max-w-none has-data-full-bleed:flex-1 has-data-full-bleed:flex-col",
                        CONTENT_WIDTH[contentWidth],
                    )}
                >
                    {props.children}
                </div>
            </main>

            {!bare && footer !== undefined && (
                <footer className={"shrink-0 pb-[env(safe-area-inset-bottom)]"}>{footer}</footer>
            )}
        </div>
    );
}
