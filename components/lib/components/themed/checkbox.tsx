import type React from "react";
import {
    Checkbox as CatalystCheckbox,
    CheckboxField as CatalystCheckboxField,
    CheckboxGroup as CatalystCheckboxGroup,
    type CheckboxFieldProps,
    type CheckboxProps,
} from "../base/checkbox.tsx";
import {
    Checkbox as AtlantisCheckboxBox,
    CheckboxField as AtlantisCheckboxField,
    CheckboxGroup as AtlantisCheckboxGroup,
} from "../atlantis/checkbox.tsx";
import { themed } from "../../theme/themed.tsx";

export type { CheckboxFieldProps, CheckboxProps };

/**
 * The Atlantis look of {@link Checkbox}: every `color` fills teal, the box draws its own mark
 *
 * @param props the Catalyst properties
 * @returns the console checkbox
 */
function AtlantisCheckbox(props: CheckboxProps) {
    const { color: _color, children: _children, ...other } = props;
    return <AtlantisCheckboxBox {...other} />;
}

/**
 * Stacks several {@link CheckboxField}s, further apart when they carry descriptions
 *
 * @example
 * ```tsx
 * <CheckboxGroup>
 *   <CheckboxField>
 *     <Checkbox name="option" value="a" />
 *     <Label>Option A</Label>
 *     <Description>Description for option A.</Description>
 *   </CheckboxField>
 * </CheckboxGroup>
 * ```
 */
export const CheckboxGroup = themed<React.ComponentPropsWithoutRef<"div">>("CheckboxGroup", {
    catalyst: CatalystCheckboxGroup,
    atlantis: AtlantisCheckboxGroup,
});

/**
 * Lays out a {@link Checkbox} on the left of its `Label`, the `Description` below the label
 */
export const CheckboxField = themed<CheckboxFieldProps>("CheckboxField", {
    catalyst: CatalystCheckboxField,
    atlantis: AtlantisCheckboxField,
});

/**
 * A checkbox; `color` picks the Catalyst fill, the Atlantis look always fills teal
 */
export const Checkbox = themed<CheckboxProps>("Checkbox", { catalyst: CatalystCheckbox, atlantis: AtlantisCheckbox });
