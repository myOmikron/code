/**
 * The page background behind a layout, fixed so it does not scroll: white on phones, the zinc of
 * the frame around the content from `lg` on
 *
 * A layout draws it when the app passes no backdrop of its own.
 *
 * @returns the backdrop
 */
export function Backdrop() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 bg-white lg:bg-zinc-100 dark:bg-zinc-900 dark:lg:bg-zinc-950"
        />
    );
}
