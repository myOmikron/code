import { Sheet as CatalystSheet, type SheetProps } from "../base/sheet.tsx";
import { Sheet as ConsoleSheet } from "../atlantis/sheet.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SheetProps };

/**
 * A sheet that slides up from the bottom edge: grab handle, title, scrolling content; swiping it
 * down or tapping a `SidebarItem` in it closes it
 *
 * @example
 * ```tsx
 * <Sheet open={more} onClose={() => setMore(false)} title={"More"} closeLabel={"Close menu"}>
 *     <SidebarItem href={"/profile"}>
 *         <SidebarLabel>Profile</SidebarLabel>
 *     </SidebarItem>
 * </Sheet>
 * ```
 */
export const Sheet = themed<SheetProps>("Sheet", { catalyst: CatalystSheet, atlantis: ConsoleSheet });
