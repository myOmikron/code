import { ToastContainer as ToastifyContainer, type ToastContainerProps } from "react-toastify";
import { notify, ToastContainer as CatalystToastContainer } from "../base/toast.tsx";
import { toastClassName } from "../atlantis/toast.ts";
import { themed } from "../../theme/themed.tsx";

export type { ToastContainerProps };
export { notify };

/**
 * The Atlantis look of {@link ToastContainer}: square dark panes framed in teal
 *
 * @param props the properties of react-toastify's `ToastContainer`
 * @returns the container
 */
function AtlantisToastContainer(props: ToastContainerProps) {
    return <ToastifyContainer theme={"dark"} toastClassName={toastClassName} {...props} />;
}

/**
 * Where the toasts of {@link notify} show up, styled in the look of the current theme
 *
 * Render it once near the root, instead of react-toastify's, and import
 * `react-toastify/dist/ReactToastify.css` in the app.
 *
 * @example
 * ```tsx
 * <ToastContainer position={"bottom-right"} closeOnClick={true} />
 * ```
 */
export const ToastContainer = themed<ToastContainerProps>("ToastContainer", {
    catalyst: CatalystToastContainer,
    atlantis: AtlantisToastContainer,
});
