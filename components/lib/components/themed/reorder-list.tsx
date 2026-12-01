import { useTranslation } from "react-i18next";
import {
    ReorderItem as CatalystReorderItem,
    ReorderList as CatalystReorderList,
    type ReorderItemProps,
    type ReorderListProps,
} from "../base/reorder-list.tsx";
import { ReorderItem as ConsoleReorderItem, ReorderList as ConsoleReorderList } from "../atlantis/reorder-list.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { ReorderItemProps, ReorderListProps };

/**
 * A list whose {@link ReorderItem}s are sorted by dragging; in the Atlantis look only an item's grip starts a drag,
 * and the arrow keys move a focused grip's item
 */
export function ReorderList<T>(props: ReorderListProps<T>) {
    return useLook() === "atlantis" ? <ConsoleReorderList {...props} /> : <CatalystReorderList {...props} />;
}

/**
 * The Atlantis look of {@link ReorderItem}: a framed row with the grip at its end
 *
 * @param props the Catalyst properties
 * @returns the item
 */
function AtlantisReorderItem<T>(props: ReorderItemProps<T>) {
    const [tg] = useTranslation();
    const { onClick } = props;

    return (
        <ConsoleReorderItem
            value={props.value}
            handleLabel={props.handleLabel ?? tg("accessibility.reorder", { defaultValue: "Move" })}
            onDragEnd={props.onDragEnd}
            onClick={onClick && ((event) => onClick(event.nativeEvent))}
            className={props.className}
        >
            {props.children}
        </ConsoleReorderItem>
    );
}

/**
 * One item of a {@link ReorderList}
 */
export function ReorderItem<T>(props: ReorderItemProps<T>) {
    return useLook() === "atlantis" ? <AtlantisReorderItem {...props} /> : <CatalystReorderItem {...props} />;
}
