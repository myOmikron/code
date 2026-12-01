import clsx from "clsx";
import { Divider as CatalystDivider, type DividerProps } from "../base/divider.tsx";
import { Divider as ConsoleDivider } from "../atlantis/divider.tsx";
import { themed } from "../../theme/themed.tsx";

export type { DividerProps };

/**
 * The Atlantis look of {@link Divider}: teal bars, `soft` ones dimmed
 *
 * @param props the properties of the divider
 * @returns the divider
 */
function AtlantisDivider(props: DividerProps) {
    return <ConsoleDivider className={clsx(props.className, props.soft && "opacity-50")} />;
}

/**
 * A horizontal divider line
 *
 * @example
 * ```tsx
 * <Divider />
 * <Divider soft />
 * ```
 */
export const Divider = themed<DividerProps>("Divider", { catalyst: CatalystDivider, atlantis: AtlantisDivider });
