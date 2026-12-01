import React from "react";
import clsx from "clsx";
import {
    StackedList as CatalystStackedList,
    StackedListDescription as CatalystStackedListDescription,
    StackedListFlexRow,
    StackedListGridRow,
    StackedListItem,
    StackedListTitle as CatalystStackedListTitle,
    type StackedListGridRowProps,
} from "../base/stacked-list.tsx";
import { themed } from "../../theme/themed.tsx";

export type { StackedListGridRowProps };
export { StackedListFlexRow, StackedListGridRow, StackedListItem };

/**
 * The Atlantis look of {@link StackedList}: rows divided by teal hairlines
 *
 * @param props the properties of the list
 * @returns the list
 */
function AtlantisStackedList(props: React.ComponentPropsWithoutRef<"ul">) {
    const { className, ...other } = props;
    return <ul role={"list"} {...other} className={clsx(className, "divide-atl-edge divide-y")} />;
}

/**
 * A vertically stacked list with dividers between its rows, each a `StackedListFlexRow` or `StackedListGridRow`
 *
 * @example
 * ```tsx
 * <StackedList>
 *     <StackedListFlexRow>
 *         <StackedListItem>
 *             <StackedListTitle>Item title</StackedListTitle>
 *             <StackedListDescription>Supporting text</StackedListDescription>
 *         </StackedListItem>
 *         <Button>Action</Button>
 *     </StackedListFlexRow>
 * </StackedList>
 * ```
 */
export const StackedList = themed<React.ComponentPropsWithoutRef<"ul">>("StackedList", {
    catalyst: CatalystStackedList,
    atlantis: AtlantisStackedList,
});

/**
 * The Atlantis look of {@link StackedListTitle}
 *
 * @param props the properties of the paragraph
 * @returns the title
 */
function AtlantisStackedListTitle(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return <p {...other} className={clsx(className, "text-atl-ink text-sm/6")} />;
}

/**
 * The title line of a `StackedListItem`
 */
export const StackedListTitle = themed<React.ComponentPropsWithoutRef<"p">>("StackedListTitle", {
    catalyst: CatalystStackedListTitle,
    atlantis: AtlantisStackedListTitle,
});

/**
 * The Atlantis look of {@link StackedListDescription}
 *
 * @param props the properties of the paragraph
 * @returns the description
 */
function AtlantisStackedListDescription(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return (
        <div className={"mt-1 flex items-center gap-x-2"}>
            <p {...other} className={clsx(className, "text-atl-mute truncate text-xs/5")} />
        </div>
    );
}

/**
 * The secondary description line of a `StackedListItem`
 */
export const StackedListDescription = themed<React.ComponentPropsWithoutRef<"p">>("StackedListDescription", {
    catalyst: CatalystStackedListDescription,
    atlantis: AtlantisStackedListDescription,
});
