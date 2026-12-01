import { Slider as CatalystSlider, type SliderProps } from "../base/slider.tsx";
import { Slider as AtlantisSlider } from "../atlantis/slider.tsx";
import { themed } from "../../theme/themed.tsx";

export type { SliderProps };

/**
 * Set a level, a dimmer or a thermostat, a native range input underneath
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Brightness</Label>
 *   <Slider value={level} onChange={setLevel} aria-valuetext={`${level} %`} />
 * </Field>
 * ```
 */
export const Slider = themed<SliderProps>("Slider", { catalyst: CatalystSlider, atlantis: AtlantisSlider });
