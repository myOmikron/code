import clsx from "clsx";

/**
 * What react-toastify hands a `toastClassName` function
 */
export type ToastContext = {
    /** The toast's kind: `info`, `success`, `warning`, `error` or `default` */
    type?: string;
    /** react-toastify's own classes, kept for its layout */
    defaultClassName?: string;
};

/**
 * The console look for react-toastify, pass it as `toastClassName` of the `ToastContainer`
 *
 * A dark pane, square, framed in teal; warnings in warm yellow, errors in red. It sets the variables
 * of react-toastify's stylesheet, so the app still imports `react-toastify/dist/ReactToastify.css`
 * and renders the container with `theme="dark"`.
 *
 * @param context what react-toastify knows about the toast
 * @returns the toast's classes
 */
export function toastClassName(context?: ToastContext): string {
    const type = context?.type;

    return clsx(
        context?.defaultClassName,
        "border text-sm/6 [--toastify-font-family:var(--font-atl)] [--toastify-toast-bd-radius:0]",
        "[--toastify-color-dark:var(--color-atl-panel)] [--toastify-text-color-dark:var(--color-atl-ink)]",
        "[--toastify-toast-shadow:0_0_14px_rgb(63_158_163/0.35)] [&>.Toastify__close-button]:text-atl-mute!",
        "[--toastify-icon-color-info:var(--color-atl-frame)] [--toastify-icon-color-success:var(--color-atl-cyan)]",
        "[--toastify-icon-color-warning:var(--color-atl-warm)] [--toastify-icon-color-error:var(--color-atl-alert)]",
        "[--toastify-color-progress-dark:var(--color-atl-frame)] [--toastify-color-progress-info:var(--color-atl-frame)]",
        "[--toastify-color-progress-success:var(--color-atl-cyan)] [--toastify-color-progress-warning:var(--color-atl-warm)]",
        "[--toastify-color-progress-error:var(--color-atl-alert)]",
        type === "error" ? "border-atl-alert" : type === "warning" ? "border-atl-warm" : "border-atl-frame",
    );
}
