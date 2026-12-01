/**
 * The outer band of a {@link ConsoleFrame}, cut out as a ring 6px thick: 28px chamfers in every
 * corner, and between 30% and 70% of its width the top and bottom edges step in by 10px
 */
export const FRAME_BAND =
    "[clip-path:polygon(evenodd,28px_0,30%_0,calc(30%_+_14px)_10px,calc(70%_-_14px)_10px,70%_0,calc(100%_-_28px)_0,100%_28px,100%_calc(100%_-_28px),calc(100%_-_28px)_100%,70%_100%,calc(70%_-_14px)_calc(100%_-_10px),calc(30%_+_14px)_calc(100%_-_10px),30%_100%,28px_100%,0_calc(100%_-_28px),0_28px,28px_0,30px_6px,calc(30%_+_0.4px)_6px,calc(30%_+_14.4px)_16px,calc(70%_-_14.4px)_16px,calc(70%_-_0.4px)_6px,calc(100%_-_30px)_6px,calc(100%_-_6px)_30px,calc(100%_-_6px)_calc(100%_-_30px),calc(100%_-_30px)_calc(100%_-_6px),calc(70%_-_0.4px)_calc(100%_-_6px),calc(70%_-_14.4px)_calc(100%_-_16px),calc(30%_+_14.4px)_calc(100%_-_16px),calc(30%_+_0.4px)_calc(100%_-_6px),30px_calc(100%_-_6px),6px_calc(100%_-_30px),6px_30px,30px_6px)]";

/**
 * The dark inside of the band, 6px in, see {@link FRAME_BAND}
 */
export const FRAME_FILL =
    "[clip-path:polygon(24px_0,calc(30%_-_2px)_0,calc(30%_+_12px)_10px,calc(70%_-_12px)_10px,calc(70%_+_2px)_0,calc(100%_-_24px)_0,100%_24px,100%_calc(100%_-_24px),calc(100%_-_24px)_100%,calc(70%_+_2px)_100%,calc(70%_-_12px)_calc(100%_-_10px),calc(30%_+_12px)_calc(100%_-_10px),calc(30%_-_2px)_100%,24px_100%,0_calc(100%_-_24px),0_24px)]";

/**
 * The band around the whole screen on phones, cut out as a ring: 20px chamfers, 5px thick, the top
 * and bottom edges stepping in by 8px between 32% and 68% of the width, see {@link ScreenFrame}
 */
export const SCREEN_BAND =
    "[clip-path:polygon(evenodd,20px_0,32%_0,calc(32%_+_8px)_8px,calc(68%_-_8px)_8px,68%_0,calc(100%_-_20px)_0,100%_20px,100%_calc(100%_-_20px),calc(100%_-_20px)_100%,68%_100%,calc(68%_-_8px)_calc(100%_-_8px),calc(32%_+_8px)_calc(100%_-_8px),32%_100%,20px_100%,0_calc(100%_-_20px),0_20px,20px_0,22px_5px,calc(32%_-_2px)_5px,calc(32%_+_6px)_13px,calc(68%_-_6px)_13px,calc(68%_+_2px)_5px,calc(100%_-_22px)_5px,calc(100%_-_5px)_22px,calc(100%_-_5px)_calc(100%_-_22px),calc(100%_-_22px)_calc(100%_-_5px),calc(68%_+_2px)_calc(100%_-_5px),calc(68%_-_6px)_calc(100%_-_13px),calc(32%_+_6px)_calc(100%_-_13px),calc(32%_-_2px)_calc(100%_-_5px),22px_calc(100%_-_5px),5px_calc(100%_-_22px),5px_22px,22px_5px)]";

/**
 * Everything outside {@link SCREEN_BAND}: the corners its chamfers leave and the steps of its notches
 */
export const SCREEN_OUTSIDE =
    "[clip-path:polygon(evenodd,0_0,100%_0,100%_100%,0_100%,0_0,20px_0,32%_0,calc(32%_+_8px)_8px,calc(68%_-_8px)_8px,68%_0,calc(100%_-_20px)_0,100%_20px,100%_calc(100%_-_20px),calc(100%_-_20px)_100%,68%_100%,calc(68%_-_8px)_calc(100%_-_8px),calc(32%_+_8px)_calc(100%_-_8px),32%_100%,20px_100%,0_calc(100%_-_20px),0_20px,20px_0)]";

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
 * {@link CUT} reduced to its one pixel frame, the inside cut out, so a fill below may be translucent
 */
export const CUT_RING = {
    md: "[clip-path:polygon(evenodd,0_0,100%_0,100%_calc(100%_-_12px),calc(100%_-_12px)_100%,0_100%,0_0,1px_1px,calc(100%_-_1px)_1px,calc(100%_-_1px)_calc(100%_-_12.4px),calc(100%_-_12.4px)_calc(100%_-_1px),1px_calc(100%_-_1px),1px_1px)]",
    sm: "[clip-path:polygon(evenodd,0_0,100%_0,100%_calc(100%_-_7px),calc(100%_-_7px)_100%,0_100%,0_0,1px_1px,calc(100%_-_1px)_1px,calc(100%_-_1px)_calc(100%_-_7.4px),calc(100%_-_7.4px)_calc(100%_-_1px),1px_calc(100%_-_1px),1px_1px)]",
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
