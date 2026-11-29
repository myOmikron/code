import clsx from "clsx";
import { SCREEN_BAND, SCREEN_OUTSIDE } from "./shape.ts";

/**
 * The console band around the whole screen on phones, fixed between the safe areas
 *
 * It lies on top of the page, so content scrolls underneath it and only shows inside the band;
 * the corners and notches outside it are black. Hidden from the `lg` breakpoint on, where the
 * {@link ConsoleFrame} takes over.
 *
 * @returns the frame layers
 */
export function ScreenFrame() {
    const place = "pointer-events-none fixed inset-x-0 z-40 lg:hidden";
    const between = "top-[env(safe-area-inset-top)] bottom-[env(safe-area-inset-bottom)]";

    return (
        <div aria-hidden={"true"}>
            <div className={clsx(place, "bg-atl-void top-0 h-[env(safe-area-inset-top)]")} />
            <div className={clsx(place, "bg-atl-void bottom-0 h-[env(safe-area-inset-bottom)]")} />
            <div className={clsx(place, between, SCREEN_OUTSIDE, "bg-atl-void")} />
            <div
                className={clsx(
                    place,
                    between,
                    SCREEN_BAND,
                    "from-atl-frame via-atl-frame-deep to-atl-frame bg-linear-to-b",
                )}
            />
        </div>
    );
}
