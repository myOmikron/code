import React from "react";
import {
    List as CatalystList,
    ListActions as CatalystListActions,
    ListContent as CatalystListContent,
    ListDetail as CatalystListDetail,
    ListRow as CatalystListRow,
    ListTitle as CatalystListTitle,
    type ListRowProps,
} from "../base/list.tsx";
import {
    List as ConsoleList,
    ListActions as ConsoleListActions,
    ListContent as ConsoleListContent,
    ListDetail as ConsoleListDetail,
    ListRow as ConsoleListRow,
    ListTitle as ConsoleListTitle,
} from "../atlantis/list.tsx";
import { themed } from "../../theme/themed.tsx";

export type { ListRowProps };

/**
 * Rows of a list divided by thin lines, such as a shopping or a todo list
 *
 * @example
 * ```tsx
 * <List>
 *     <ListRow done={item.bought}>
 *         <Checkbox checked={item.bought} onChange={toggle} />
 *         <ListContent>
 *             <ListTitle>{item.name}</ListTitle>
 *             <ListDetail>{item.amount}</ListDetail>
 *         </ListContent>
 *     </ListRow>
 * </List>
 * ```
 */
export const List = themed<React.ComponentPropsWithoutRef<"ul">>("List", {
    catalyst: CatalystList,
    atlantis: ConsoleList,
});

/**
 * One row of a {@link List}: a leading control, a {@link ListContent} and trailing {@link ListActions}; `done`
 * strikes its title through, `alert` turns it red
 */
export const ListRow = themed<ListRowProps>("ListRow", { catalyst: CatalystListRow, atlantis: ConsoleListRow });

/**
 * The text of a {@link ListRow}, a {@link ListTitle} over a {@link ListDetail}
 */
export const ListContent = themed<React.ComponentPropsWithoutRef<"div">>("ListContent", {
    catalyst: CatalystListContent,
    atlantis: ConsoleListContent,
});

/**
 * The main line of a {@link ListRow}
 */
export const ListTitle = themed<React.ComponentPropsWithoutRef<"p">>("ListTitle", {
    catalyst: CatalystListTitle,
    atlantis: ConsoleListTitle,
});

/**
 * The detail line under a {@link ListTitle}
 */
export const ListDetail = themed<React.ComponentPropsWithoutRef<"p">>("ListDetail", {
    catalyst: CatalystListDetail,
    atlantis: ConsoleListDetail,
});

/**
 * The trailing controls of a {@link ListRow}
 */
export const ListActions = themed<React.ComponentPropsWithoutRef<"div">>("ListActions", {
    catalyst: CatalystListActions,
    atlantis: ConsoleListActions,
});
