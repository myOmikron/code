import type React from "react";
import {
    Dialog as CatalystDialog,
    DialogActions as CatalystDialogActions,
    DialogBody as CatalystDialogBody,
    DialogDescription as CatalystDialogDescription,
    DialogTitle as CatalystDialogTitle,
    type DialogDescriptionProps,
    type DialogProps,
    type DialogTitleProps,
    type RawDialogProps,
} from "../base/dialog.tsx";
import {
    Dialog as ConsoleDialog,
    DialogActions as ConsoleDialogActions,
    DialogBody as ConsoleDialogBody,
    DialogDescription as ConsoleDialogDescription,
    DialogTitle as ConsoleDialogTitle,
    type DialogProps as ConsoleDialogProps,
} from "../atlantis/dialog.tsx";
import { themed } from "../../theme/themed.tsx";

export type { DialogProps, RawDialogProps, DialogTitleProps, DialogDescriptionProps };

/**
 * The console width closest to a Catalyst width: the console stops at `2xl`
 *
 * @param size the Catalyst width
 * @returns the console width
 */
export function consoleDialogSize(size: RawDialogProps["size"]): ConsoleDialogProps["size"] {
    switch (size) {
        case undefined:
            return undefined;
        case "xs":
            return "sm";
        case "sm":
        case "md":
        case "lg":
        case "xl":
        case "2xl":
            return size;
        case "3xl":
        case "4xl":
        case "5xl":
        case "6xl":
            return "2xl";
    }
}

/**
 * The Atlantis look of {@link Dialog}: the chamfered console panel, at most `2xl` wide
 *
 * @param props the Catalyst properties
 * @returns the console dialog
 */
function AtlantisDialog(props: RawDialogProps) {
    const { size, open, ...other } = props;
    return <ConsoleDialog {...other} open={open ?? false} size={consoleDialogSize(size)} />;
}

/**
 * A modal dialog: a centred panel from `sm` on, a bottom sheet that closes with a swipe down on a phone
 *
 * Render it always and control it with `open`, so its translations stay loaded.
 *
 * @example
 * ```tsx
 * <Dialog open={!!project} onClose={close}>
 *     <DialogTitle>Delete project?</DialogTitle>
 *     <DialogActions>
 *         <Button plain onClick={close}>Cancel</Button>
 *         <Button color="red" onClick={remove}>Delete</Button>
 *     </DialogActions>
 * </Dialog>
 * ```
 */
export const Dialog = themed<RawDialogProps>("Dialog", { catalyst: CatalystDialog, atlantis: AtlantisDialog });

/**
 * The title of a {@link Dialog}
 */
export const DialogTitle = themed<DialogTitleProps>("DialogTitle", {
    catalyst: CatalystDialogTitle,
    atlantis: ConsoleDialogTitle as React.ComponentType<DialogTitleProps>,
});

/**
 * The text below a {@link DialogTitle}
 */
export const DialogDescription = themed<DialogDescriptionProps>("DialogDescription", {
    catalyst: CatalystDialogDescription,
    atlantis: ConsoleDialogDescription as React.ComponentType<DialogDescriptionProps>,
});

/**
 * The content of a {@link Dialog}
 */
export const DialogBody = themed<React.ComponentPropsWithoutRef<"div">>("DialogBody", {
    catalyst: CatalystDialogBody,
    atlantis: ConsoleDialogBody,
});

/**
 * The buttons of a {@link Dialog}, the primary one goes last
 */
export const DialogActions = themed<React.ComponentPropsWithoutRef<"div">>("DialogActions", {
    catalyst: CatalystDialogActions,
    atlantis: ConsoleDialogActions,
});
