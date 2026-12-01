import clsx from "clsx";
import CatalystBrandSurface, { type BrandSurfaceProps } from "../base/brand-surface.tsx";
import { themed } from "../../theme/themed.tsx";

export type { BrandSurfaceProps };

/**
 * The Atlantis look of {@link BrandSurface}: the console's void, a teal glow falling in from the top
 *
 * @param props the Catalyst properties
 * @returns the surface
 */
function AtlantisBrandSurface(props: BrandSurfaceProps) {
    return (
        <div className={clsx(props.className, "bg-atl-void text-atl-ink relative isolate overflow-hidden")}>
            <div
                aria-hidden={"true"}
                className={
                    "absolute inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_110%_-10%,rgb(63_158_163/0.3),transparent_60%)]"
                }
            />
            <div
                aria-hidden={"true"}
                className={
                    "absolute inset-0 -z-10 bg-[linear-gradient(rgb(63_158_163/0.12)_1px,transparent_1px),linear-gradient(90deg,rgb(63_158_163/0.12)_1px,transparent_1px)] mask-[linear-gradient(to_top,black,transparent_60%)] bg-size-[1.5rem_1.5rem]"
                }
            />
            {props.children}
        </div>
    );
}

/**
 * A saturated surface in the app's brand colour, its content set in white; the console's void with a teal glow
 * in the Atlantis look
 */
const BrandSurface = themed<BrandSurfaceProps>("BrandSurface", {
    catalyst: CatalystBrandSurface,
    atlantis: AtlantisBrandSurface,
});

export default BrandSurface;
