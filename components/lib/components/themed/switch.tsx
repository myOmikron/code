import type React from "react";
import {
    Switch as CatalystSwitch,
    SwitchField as CatalystSwitchField,
    SwitchGroup as CatalystSwitchGroup,
    type SwitchFieldProps,
    type SwitchProps,
} from "../base/switch.tsx";
import {
    Switch as AtlantisSwitchSlot,
    SwitchField as AtlantisSwitchField,
    SwitchGroup as AtlantisSwitchGroup,
} from "../atlantis/switch.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SwitchFieldProps, SwitchProps };

/**
 * Stacks several {@link SwitchField}s, further apart when they carry descriptions
 */
export const SwitchGroup = themed<React.ComponentPropsWithoutRef<"div">>("SwitchGroup", {
    catalyst: CatalystSwitchGroup,
    atlantis: AtlantisSwitchGroup,
});

/**
 * Lays out a {@link Switch} on the right of its `Label` and `Description`
 *
 * @example
 * ```tsx
 * <SwitchField>
 *   <Label>Enable notifications</Label>
 *   <Switch name="notifications" />
 * </SwitchField>
 * ```
 */
export const SwitchField = themed<SwitchFieldProps>("SwitchField", {
    catalyst: CatalystSwitchField,
    atlantis: AtlantisSwitchField,
});

/**
 * The Atlantis look of {@link Switch}: every `color` lights cyan
 *
 * @param props the Catalyst properties
 * @returns the console switch
 */
function AtlantisSwitch(props: SwitchProps) {
    const { color: _color, ...other } = props;
    return <AtlantisSwitchSlot {...other} />;
}

/**
 * An on/off toggle; `color` picks the Catalyst fill
 */
export const Switch = themed<SwitchProps>("Switch", { catalyst: CatalystSwitch, atlantis: AtlantisSwitch });
