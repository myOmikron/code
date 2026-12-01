import type React from "react";
import { Select as CatalystSelect, type SelectProps } from "../base/select.tsx";
import { Select as AtlantisSelect } from "../atlantis/select.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SelectProps };

/**
 * A native select, its value a string; prefer a `Listbox`, which is generic over its value
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Country</Label>
 *   <Select name="country">
 *     <option>Canada</option>
 *     <option>United States</option>
 *   </Select>
 * </Field>
 * ```
 */
export const Select = themed<SelectProps & React.RefAttributes<HTMLSelectElement>>("Select", {
    catalyst: CatalystSelect,
    atlantis: AtlantisSelect,
});
