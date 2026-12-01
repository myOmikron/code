import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link as RouterLink, type LinkProps as RouterLinkProps } from "@tanstack/react-router";
import { FOCUS } from "./shape.ts";

/**
 * The properties for {@link Link}
 */
export type LinkProps = {
    /** The route the link leads to */
    href: RouterLinkProps["to"];
    /** Additional classes */
    className?: string;
    /** The link text */
    children?: React.ReactNode;
} & Omit<RouterLinkProps, "to" | "children" | "className">;

/**
 * A router link inside text: cyan, underlined in teal
 *
 * Below `sm` its touch target reaches 10px above and below the line. It preloads on intent.
 */
export const Link = React.forwardRef(function Link(props: LinkProps, ref: React.ForwardedRef<HTMLAnchorElement>) {
    const { href, className, children, ...other } = props;

    return (
        <Headless.DataInteractive>
            <RouterLink
                preload={"intent"}
                {...other}
                to={href}
                ref={ref}
                className={clsx(
                    className,
                    FOCUS,
                    "text-atl-cyan decoration-atl-line relative underline decoration-1 underline-offset-4 transition duration-150",
                    "data-hover:decoration-atl-cyan data-active:text-atl-ink data-active:decoration-atl-ink",
                    "after:absolute after:-inset-x-1 after:-inset-y-2.5 sm:after:hidden",
                )}
            >
                {children}
            </RouterLink>
        </Headless.DataInteractive>
    );
});
