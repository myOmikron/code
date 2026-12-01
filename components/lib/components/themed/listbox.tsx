import type React from "react";
import {
    Listbox as CatalystListbox,
    ListboxDescription as CatalystListboxDescription,
    ListboxLabel as CatalystListboxLabel,
    ListboxOption as CatalystListboxOption,
    type ListboxOptionProps,
    type ListboxProps,
} from "../base/listbox.tsx";
import {
    Listbox as AtlantisListbox,
    ListboxDescription as AtlantisListboxDescription,
    ListboxLabel as AtlantisListboxLabel,
    ListboxOption as AtlantisListboxOption,
} from "../atlantis/listbox.tsx";
import { themed } from "../../theme/themed.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { ListboxOptionProps, ListboxProps };

/**
 * Pick one value out of a list, generic over the value
 *
 * @example
 * ```tsx
 * <Listbox name="status" value={status} onChange={setStatus}>
 *   <ListboxOption value="active">
 *     <ListboxLabel>Active</ListboxLabel>
 *   </ListboxOption>
 *   <ListboxOption value="paused">
 *     <ListboxLabel>Paused</ListboxLabel>
 *   </ListboxOption>
 * </Listbox>
 * ```
 *
 * @param props the properties of the listbox
 * @returns the listbox in the current look
 */
export function Listbox<T>(props: ListboxProps<T>) {
    return useLook() === "atlantis" ? <AtlantisListbox {...props} /> : <CatalystListbox {...props} />;
}

/**
 * One choice of a {@link Listbox}
 *
 * @param props the properties of the option
 * @returns the option in the current look
 */
export function ListboxOption<T>(props: ListboxOptionProps<T>) {
    return useLook() === "atlantis" ? <AtlantisListboxOption {...props} /> : <CatalystListboxOption {...props} />;
}

/**
 * The name of a {@link ListboxOption}
 */
export const ListboxLabel = themed<React.ComponentPropsWithoutRef<"span">>("ListboxLabel", {
    catalyst: CatalystListboxLabel,
    atlantis: AtlantisListboxLabel,
});

/**
 * Detail after a {@link ListboxLabel}, left out of the button
 */
export const ListboxDescription = themed<React.ComponentPropsWithoutRef<"span">>("ListboxDescription", {
    catalyst: CatalystListboxDescription,
    atlantis: AtlantisListboxDescription,
});
