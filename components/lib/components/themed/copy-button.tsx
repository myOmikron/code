import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CheckIcon, ClipboardIcon } from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import { CopyButton as CatalystCopyButton, type CopyButtonProps } from "../base/copy-button.tsx";
import { notify } from "../base/toast.tsx";
import { FOCUS } from "../atlantis/shape.ts";
import { themed } from "../../theme/themed.tsx";

export type { CopyButtonProps };

/**
 * The Atlantis look of {@link CopyButton}: a square icon button, cyan while pressed and after copying
 *
 * @param props the Catalyst properties
 * @returns the button
 */
function AtlantisCopyButton(props: CopyButtonProps) {
    const { value, label, className, size = "md" } = props;
    const [tg] = useTranslation();
    const [copied, setCopied] = React.useState(false);

    /** Copies the value to the clipboard and shows a success or error toast */
    const onClick = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            notify.success(tg("notice.copied", { defaultValue: "Copied to clipboard" }));
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            notify.error(tg("notice.copy-failed", { defaultValue: "Could not copy to clipboard" }));
        }
    };
    const icon = size === "sm" ? "size-3.5" : "size-4";

    return (
        <Headless.Button
            type={"button"}
            onClick={onClick}
            aria-label={label ?? tg("notice.copy", { defaultValue: "Copy" })}
            className={clsx(
                className,
                FOCUS,
                size === "sm" ? "size-7" : "size-8",
                "text-atl-mute inline-flex cursor-pointer items-center justify-center transition-colors duration-150",
                "data-hover:bg-atl-wash data-hover:text-atl-ink data-active:bg-atl-wash-high data-active:text-atl-cyan",
            )}
        >
            {copied ? <CheckIcon className={clsx(icon, "text-atl-cyan")} /> : <ClipboardIcon className={icon} />}
        </Headless.Button>
    );
}

/**
 * An icon button that copies a value to the clipboard and shows a success toast
 *
 * @example
 * ```tsx
 * <CopyButton value={apiKey} />
 * ```
 */
export const CopyButton = themed<CopyButtonProps>("CopyButton", {
    catalyst: CatalystCopyButton,
    atlantis: AtlantisCopyButton,
});
