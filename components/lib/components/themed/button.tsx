import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import {
    BackButton as CatalystBackButton,
    Button as CatalystButton,
    PrimaryButton as CatalystPrimaryButton,
    type BackButtonProps,
    type ButtonProps,
    type PrimaryButtonProps,
} from "../base/button.tsx";
import { Link } from "../base/link.tsx";
import {
    Button as ConsoleButton,
    buttonFillClasses,
    buttonFrameClasses,
    type ButtonVariant,
} from "../atlantis/button.tsx";
import { Ring } from "../atlantis/ring.tsx";
import { themed } from "../../theme/themed.tsx";
import { ChevronLeftIcon } from "@heroicons/react/20/solid";

/** Catalyst colours that read as a quiet, neutral button */
const NEUTRAL_COLORS = new Set(["light", "white", "zinc"]);

/** Catalyst colours that read as destroying or ending something */
const DANGER_COLORS = new Set(["red", "rose", "orange"]);

/**
 * The console variant that matches a Catalyst button's style
 *
 * @param props the Catalyst properties
 * @returns the variant
 */
function variantOf(props: Pick<ButtonProps, "color" | "outline" | "plain">): ButtonVariant {
    if (props.plain) return "plain";
    if (props.outline) return "secondary";
    if (props.color && DANGER_COLORS.has(props.color)) return "danger";
    if (props.color && NEUTRAL_COLORS.has(props.color)) return "secondary";
    return "primary";
}

/**
 * The Atlantis look of {@link Button}: solid colours become the filled teal button, neutral ones
 * and `outline` the framed one, red ones `danger`; a link keeps the button's look
 */
const AtlantisButton = React.forwardRef(function AtlantisButton(
    props: ButtonProps,
    ref: React.ForwardedRef<HTMLElement>,
) {
    const { color, outline, plain, className, children, size: _size, loading, ...rest } = props;
    const variant = variantOf({ color, outline, plain } as ButtonProps);
    const frame = clsx(className, buttonFrameClasses(variant));
    const content = (
        <span className={buttonFillClasses(variant)}>
            {loading && <Ring spinning={true} className={"size-4"} />}
            {children}
        </span>
    );

    if ("href" in rest) {
        if ("external" in rest) {
            const { external: _external, ...other } = rest;
            return (
                <Headless.DataInteractive>
                    <a {...other} className={frame} ref={ref as React.ForwardedRef<HTMLAnchorElement>}>
                        {content}
                    </a>
                </Headless.DataInteractive>
            );
        }
        return (
            <Link {...rest} className={frame} ref={ref as React.ForwardedRef<HTMLAnchorElement>}>
                {content}
            </Link>
        );
    }

    return (
        <ConsoleButton
            {...(rest as Headless.ButtonProps)}
            ref={ref as React.Ref<HTMLButtonElement>}
            variant={variant}
            loading={loading}
            className={className}
        >
            {children}
        </ConsoleButton>
    );
});

/**
 * A button, a router link or an external link that looks like a button
 *
 * @example
 * ```tsx
 * <Button>Save changes</Button>
 * <Button color="red">Delete</Button>
 * <Button outline>Cancel</Button>
 * <Button plain>Skip</Button>
 * <Button href="/get-started">As link</Button>
 * ```
 */
export const Button = themed<ButtonProps>("Button", { catalyst: CatalystButton, atlantis: AtlantisButton });

/**
 * The Atlantis look of {@link PrimaryButton}
 *
 * @param props the properties of the button
 * @returns the filled teal button
 */
function AtlantisPrimaryButton(props: PrimaryButtonProps) {
    return <AtlantisButton color={"blue"} {...props} />;
}

/**
 * The one action a view is about
 */
export const PrimaryButton = themed<PrimaryButtonProps>("PrimaryButton", {
    catalyst: CatalystPrimaryButton,
    atlantis: AtlantisPrimaryButton,
});

/**
 * The Atlantis look of {@link BackButton}
 *
 * @param props the properties of the button
 * @returns a plain button with the back chevron
 */
function AtlantisBackButton(props: BackButtonProps) {
    const { children, ...other } = props;
    return (
        <AtlantisButton plain={true} {...other}>
            <ChevronLeftIcon data-slot={"icon"} />
            {children}
        </AtlantisButton>
    );
}

/**
 * A plain button with a back chevron
 */
export const BackButton = themed<BackButtonProps>("BackButton", {
    catalyst: CatalystBackButton,
    atlantis: AtlantisBackButton,
});
