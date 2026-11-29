/**
 * The outer band of a {@link ConsoleFrame}: 28px chamfers in every corner, and between 30% and 70%
 * of its width the top and bottom edges step in by 10px
 */
export const FRAME_BAND =
    "[clip-path:polygon(28px_0,30%_0,calc(30%_+_14px)_10px,calc(70%_-_14px)_10px,70%_0,calc(100%_-_28px)_0,100%_28px,100%_calc(100%_-_28px),calc(100%_-_28px)_100%,70%_100%,calc(70%_-_14px)_calc(100%_-_10px),calc(30%_+_14px)_calc(100%_-_10px),30%_100%,28px_100%,0_calc(100%_-_28px),0_28px)]";

/**
 * The dark inside of the band, 6px in, see {@link FRAME_BAND}
 */
export const FRAME_FILL =
    "[clip-path:polygon(24px_0,calc(30%_-_2px)_0,calc(30%_+_12px)_10px,calc(70%_-_12px)_10px,calc(70%_+_2px)_0,calc(100%_-_24px)_0,100%_24px,100%_calc(100%_-_24px),calc(100%_-_24px)_100%,calc(70%_+_2px)_100%,calc(70%_-_12px)_calc(100%_-_10px),calc(30%_+_12px)_calc(100%_-_10px),calc(30%_-_2px)_100%,24px_100%,0_calc(100%_-_24px),0_24px)]";

/**
 * The one corner form of the library: a 45° chamfer in the bottom right corner, nothing is rounded off
 *
 * `clip-path` also cuts borders, so a framed surface is two layers, see {@link Cut}.
 */
export const CUT = {
    md: "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_12px),calc(100%_-_12px)_100%,0_100%)]",
    sm: "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_7px),calc(100%_-_7px)_100%,0_100%)]",
};

/**
 * {@link CUT} for the layer one pixel inside the frame
 */
export const CUT_INNER = {
    md: "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_11.6px),calc(100%_-_11.6px)_100%,0_100%)]",
    sm: "[clip-path:polygon(0_0,100%_0,100%_calc(100%_-_6.6px),calc(100%_-_6.6px)_100%,0_100%)]",
};

/**
 * The console's labels: tiny Michroma capitals, tracked wide
 */
export const LABEL = "font-atl-display text-[0.5625rem]/4 tracking-[0.22em] uppercase";

/**
 * The teal square in front of a title
 */
export const MARK = "size-2 shrink-0 bg-atl-frame";

/**
 * Focus ring of every interactive element
 */
export const FOCUS =
    "outline-none data-focus:outline-1 data-focus:outline-offset-2 data-focus:outline-atl-cyan focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-atl-cyan";
