import React from "react";
import {
    Alert as CatalystAlert,
    AlertActions as CatalystAlertActions,
    AlertBody as CatalystAlertBody,
    AlertDescription as CatalystAlertDescription,
    AlertTitle as CatalystAlertTitle,
    type AlertDescriptionProps,
    type AlertProps,
    type AlertTitleProps,
} from "../base/alert.tsx";
import {
    Dialog as ConsoleDialog,
    DialogActions as ConsoleDialogActions,
    DialogBody as ConsoleDialogBody,
    DialogDescription as ConsoleDialogDescription,
    DialogTitle as ConsoleDialogTitle,
    type DialogProps as ConsoleDialogProps,
} from "../atlantis/dialog.tsx";
import { themed } from "../../theme/themed.tsx";

export type { AlertProps, AlertTitleProps, AlertDescriptionProps };

/** The console dialog's width for each Catalyst alert size */
const SIZES: Record<NonNullable<AlertProps["size"]>, ConsoleDialogProps["size"]> = {
    xs: "sm",
    sm: "sm",
    md: "md",
    lg: "lg",
    xl: "xl",
    "2xl": "2xl",
    "3xl": "2xl",
    "4xl": "2xl",
    "5xl": "2xl",
};

/**
 * The Atlantis look of {@link Alert}: a console dialog in its teal frame
 *
 * @param props the Catalyst properties
 * @returns the dialog
 */
function AtlantisAlert(props: AlertProps) {
    return (
        <ConsoleDialog
            open={props.open ?? false}
            onClose={props.onClose}
            size={SIZES[props.size ?? "md"]}
            className={props.className}
        >
            {props.children}
        </ConsoleDialog>
    );
}

/**
 * A confirmation dialog for important actions; like `Dialog`, create a component for each alert and always render
 * it, never mount it conditionally, so async resources stay loaded inside a Suspense boundary
 *
 * @example
 * ```tsx
 * <Alert open={props.open} onClose={props.onClose}>
 *     <AlertTitle>{t("alert.confirm-delete")}</AlertTitle>
 *     <AlertDescription>{t("alert.confirm-delete-description")}</AlertDescription>
 *     <AlertActions>
 *         <Button plain onClick={props.onClose}>Cancel</Button>
 *         <Button color="red" onClick={props.onConfirm}>Delete</Button>
 *     </AlertActions>
 * </Alert>
 * ```
 */
export const Alert = themed<AlertProps>("Alert", { catalyst: CatalystAlert, atlantis: AtlantisAlert });

/**
 * The Atlantis look of {@link AlertTitle}: a label behind the teal square
 *
 * @param props the Catalyst properties
 * @returns the title
 */
function AtlantisAlertTitle(props: AlertTitleProps) {
    return <ConsoleDialogTitle className={props.className}>{props.children as React.ReactNode}</ConsoleDialogTitle>;
}

/**
 * The title of an {@link Alert}
 */
export const AlertTitle = themed<AlertTitleProps>("AlertTitle", {
    catalyst: CatalystAlertTitle,
    atlantis: AtlantisAlertTitle,
});

/**
 * The Atlantis look of {@link AlertDescription}
 *
 * @param props the Catalyst properties
 * @returns the description
 */
function AtlantisAlertDescription(props: AlertDescriptionProps) {
    return (
        <ConsoleDialogDescription className={props.className}>
            {props.children as React.ReactNode}
        </ConsoleDialogDescription>
    );
}

/**
 * The description text of an {@link Alert}
 */
export const AlertDescription = themed<AlertDescriptionProps>("AlertDescription", {
    catalyst: CatalystAlertDescription,
    atlantis: AtlantisAlertDescription,
});

/**
 * The body content area of an {@link Alert}
 */
export const AlertBody = themed<React.ComponentPropsWithoutRef<"div">>("AlertBody", {
    catalyst: CatalystAlertBody,
    atlantis: ConsoleDialogBody,
});

/**
 * The action buttons area of an {@link Alert}
 */
export const AlertActions = themed<React.ComponentPropsWithoutRef<"div">>("AlertActions", {
    catalyst: CatalystAlertActions,
    atlantis: ConsoleDialogActions,
});
