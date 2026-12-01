import type React from "react";
import { Textarea as CatalystTextarea, type TextareaProps } from "../base/textarea.tsx";
import { Textarea as AtlantisTextarea } from "../atlantis/textarea.tsx";
import { themed } from "../../theme/themed.tsx";

export type { TextareaProps };

/**
 * A multi-line text input
 *
 * Unless `resizable` is set, the Catalyst look lets the user drag its height and the Atlantis look
 * does not: its grip would sit in the chamfered corner.
 *
 * @example
 * ```tsx
 * <Field>
 *   <Label>Notes</Label>
 *   <Textarea name="notes" autoGrow={true} />
 * </Field>
 * ```
 */
export const Textarea = themed<TextareaProps & React.RefAttributes<HTMLTextAreaElement>>("Textarea", {
    catalyst: CatalystTextarea,
    atlantis: AtlantisTextarea,
});
