import type React from "react";
import {
    Combobox as CatalystCombobox,
    ComboboxDescription as CatalystComboboxDescription,
    ComboboxHeading as CatalystComboboxHeading,
    ComboboxLabel as CatalystComboboxLabel,
    ComboboxOption as CatalystComboboxOption,
    type ComboboxHeadingProps,
    type ComboboxOptionProps,
    type ComboboxProps,
} from "../base/combobox.tsx";
import {
    Combobox as AtlantisCombobox,
    ComboboxDescription as AtlantisComboboxDescription,
    ComboboxHeading as AtlantisComboboxHeading,
    ComboboxLabel as AtlantisComboboxLabel,
    ComboboxOption as AtlantisComboboxOption,
} from "../atlantis/combobox.tsx";
import { themed } from "../../theme/themed.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { ComboboxHeadingProps, ComboboxOptionProps, ComboboxProps };

/**
 * A text input that suggests options while typing, generic over the value
 *
 * It filters `options` by their `displayValue` unless `filter` says otherwise; `onQueryChange`
 * hands the query to a server search, `create` offers the typed text as a new value.
 *
 * @example
 * ```tsx
 * <Combobox options={users} displayValue={(user) => user?.name} onChange={setUser}>
 *   {(user) => (
 *     <ComboboxOption value={user}>
 *       <ComboboxLabel>{user.name}</ComboboxLabel>
 *     </ComboboxOption>
 *   )}
 * </Combobox>
 * ```
 *
 * @param props the properties of the combobox
 * @returns the combobox in the current look
 */
export function Combobox<T>(props: ComboboxProps<T>) {
    const look = useLook();
    if (look === "atlantis") {
        const { virtual: _virtual, ...other } = props;
        return <AtlantisCombobox {...other} />;
    }
    return <CatalystCombobox {...props} />;
}

/**
 * One suggestion of a {@link Combobox}
 *
 * @param props the properties of the option
 * @returns the option in the current look
 */
export function ComboboxOption<T>(props: ComboboxOptionProps<T>) {
    return useLook() === "atlantis" ? <AtlantisComboboxOption {...props} /> : <CatalystComboboxOption {...props} />;
}

/**
 * A heading over a group of suggestions of a {@link Combobox}, named by its `optionDisabled`
 *
 * @param props the properties of the heading
 * @returns the heading in the current look
 */
export function ComboboxHeading<T>(props: ComboboxHeadingProps<T>) {
    return useLook() === "atlantis" ? <AtlantisComboboxHeading {...props} /> : <CatalystComboboxHeading {...props} />;
}

/**
 * The name of a {@link ComboboxOption}
 */
export const ComboboxLabel = themed<React.ComponentPropsWithoutRef<"span">>("ComboboxLabel", {
    catalyst: CatalystComboboxLabel,
    atlantis: AtlantisComboboxLabel,
});

/**
 * Detail after a {@link ComboboxLabel}
 */
export const ComboboxDescription = themed<React.ComponentPropsWithoutRef<"span">>("ComboboxDescription", {
    catalyst: CatalystComboboxDescription,
    atlantis: AtlantisComboboxDescription,
});
