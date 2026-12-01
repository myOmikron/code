/**
 * The dark behind the console: deep blue at the top, black below
 *
 * Fixed behind the page, it does not scroll.
 *
 * @returns the backdrop
 */
export function Backdrop() {
    return (
        <div
            aria-hidden={"true"}
            className={
                "pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,#0d1a33,#03050a_70%)]"
            }
        />
    );
}
