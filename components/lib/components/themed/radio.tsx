import {
    Radio as CatalystRadio,
    RadioField as CatalystRadioField,
    RadioGroup as CatalystRadioGroup,
    type RadioFieldProps,
    type RadioGroupProps,
    type RadioProps,
} from "../base/radio.tsx";
import {
    Radio as AtlantisRadioSlot,
    RadioField as AtlantisRadioField,
    RadioGroup as AtlantisRadioGroup,
} from "../atlantis/radio.tsx";
import { themed } from "../../theme/themed.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { RadioFieldProps, RadioGroupProps, RadioProps };

/**
 * Stacks {@link RadioField}s of which one can be selected, generic over the value
 *
 * @example
 * ```tsx
 * <RadioGroup value={plan} onChange={setPlan}>
 *   <RadioField>
 *     <Radio value="standard" />
 *     <Label>Standard</Label>
 *   </RadioField>
 *   <RadioField>
 *     <Radio value="premium" />
 *     <Label>Premium</Label>
 *   </RadioField>
 * </RadioGroup>
 * ```
 *
 * @param props the properties of the group
 * @returns the group in the current look
 */
export function RadioGroup<T = string>(props: RadioGroupProps<T>) {
    return useLook() === "atlantis" ? <AtlantisRadioGroup {...props} /> : <CatalystRadioGroup {...props} />;
}

/**
 * Lays out a {@link Radio} on the left of its `Label` and `Description`
 */
export const RadioField = themed<RadioFieldProps>("RadioField", {
    catalyst: CatalystRadioField,
    atlantis: AtlantisRadioField,
});

/**
 * The Atlantis look of {@link Radio}: every `color` lights cyan
 *
 * @param props the Catalyst properties
 * @returns the console radio button
 */
function AtlantisRadio(props: RadioProps) {
    const { color: _color, ...other } = props;
    return <AtlantisRadioSlot {...other} />;
}

/**
 * A radio button inside a {@link RadioField}; `color` picks the Catalyst fill
 */
export const Radio = themed<RadioProps>("Radio", { catalyst: CatalystRadio, atlantis: AtlantisRadio });
