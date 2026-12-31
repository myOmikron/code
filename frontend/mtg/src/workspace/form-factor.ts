import type { FormFactor } from "src/workspace/saved-workspace";

/**
 * The kind of window the Workspace runs in, each with an arrangement of its own
 *
 * @returns always the desktop until the phone gets its own arrangement with #778
 */
export function useFormFactor(): FormFactor {
    return "desktop";
}
