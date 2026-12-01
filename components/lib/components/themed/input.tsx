import type React from "react";
import { Input as CatalystInput, InputGroup as CatalystInputGroup, type InputProps } from "../base/input.tsx";
import { Input as AtlantisInput, InputGroup as AtlantisInputGroup } from "../atlantis/input.tsx";
import { themed } from "../../theme/themed.tsx";

export type { InputProps };

/**
 * A single-line text input
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Email</Label>
 *   <Input name="email" type="email" />
 * </Field>
 * ```
 */
export const Input = themed<InputProps & React.RefAttributes<HTMLInputElement>>("Input", {
    catalyst: CatalystInput,
    atlantis: AtlantisInput,
});

/**
 * Wraps an {@link Input} with an icon before or after it, each carrying `data-slot="icon"`
 */
export const InputGroup = themed<React.ComponentPropsWithoutRef<"span">>("InputGroup", {
    catalyst: CatalystInputGroup,
    atlantis: AtlantisInputGroup,
});
