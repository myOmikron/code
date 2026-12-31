/** How a Tab lays out its content, chosen by the room it has and never by the edge it lies at */

/** The least height a Tab needs to show content below other content, in pixels */
const TALL_FROM = 420;

/** The least width a low Tab needs to lay its content side by side, in pixels */
const FLAT_FROM = 480;

/** The least width a tall Tab needs for an overview in several columns, in pixels */
const LARGE_FROM = 640;

/**
 * The shape of a Tab: `flat` puts everything in one row that scrolls sideways, `narrow` stacks it
 * compactly, `large` is an overview
 */
export type TabShape = "flat" | "narrow" | "large";

/** The room a Tab has */
export type TabRoom = {
    /** The width of the Tab, in pixels */
    width: number;
    /** The height of the Tab, in pixels */
    height: number;
    /** Whether it is on a phone, whose Tabs are read by scrolling down, also when it is held sideways */
    phone: boolean;
};

/**
 * The shape a Tab takes
 *
 * @param room the room it has
 * @param room.width its width
 * @param room.height its height
 * @param room.phone whether it is on a phone
 *
 * @returns the shape
 */
export function tabShapeOf({ width, height, phone }: TabRoom): TabShape {
    if (phone) return "narrow";
    if (height < TALL_FROM) return width < FLAT_FROM ? "narrow" : "flat";
    return width < LARGE_FROM ? "narrow" : "large";
}
