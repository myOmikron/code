import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link, LinkProps } from "@tanstack/react-router";
import { CUT, CUT_INNER } from "./shape.ts";

/**
 * The properties for {@link Avatar}
 */
export type AvatarProps = {
    /** The image's URL, shown over the initials */
    src?: string | null;
    /** Up to three letters, shown while there is no image */
    initials?: string;
    /** What the avatar shows, read out instead of the initials */
    alt?: string;
    /** A square corner instead of the chamfer */
    square?: boolean;
    /** Additional classes, for the size, `size-10` by default */
    className?: string;
};

/**
 * The frame and fill classes shared by {@link Avatar} and {@link AvatarButton}
 *
 * @param square - whether the bottom right corner stays square
 * @returns the classes of the frame and of its fill
 */
function shape(square: boolean) {
    return {
        frame: clsx(!square && CUT.sm, "inline-grid shrink-0 p-px align-middle"),
        fill: clsx(!square && CUT_INNER.sm, "bg-atl-tile relative grid overflow-hidden *:col-start-1 *:row-start-1"),
    };
}

/**
 * The inside of an {@link Avatar}: the initials, the image above them
 *
 * @param props - the avatar's properties
 * @returns the initials and the image
 */
function Face(props: AvatarProps) {
    const { src, initials, alt = "" } = props;

    return (
        <>
            {initials && (
                <svg
                    viewBox={"0 0 100 100"}
                    aria-hidden={alt ? undefined : "true"}
                    className={
                        "font-atl-display text-atl-cyan size-full fill-current text-[38px] uppercase select-none"
                    }
                >
                    {alt && <title>{alt}</title>}
                    <text x={"50%"} y={"50%"} dominantBaseline={"central"} textAnchor={"middle"} letterSpacing={"2"}>
                        {initials}
                    </text>
                </svg>
            )}
            {src && <img src={src} alt={alt} className={"size-full object-cover"} />}
        </>
    );
}

/**
 * A person or a household as a teal framed cell with the chamfered corner, or a square one
 *
 * Nothing is round: the image fills the cell, the initials stand in Michroma while there is none.
 */
export function Avatar(props: AvatarProps & Omit<React.ComponentPropsWithoutRef<"span">, "className">) {
    const { src, initials, alt, square = false, className, ...other } = props;
    const { frame, fill } = shape(square);

    return (
        <span data-slot={"avatar"} {...other} className={clsx(className ?? "size-10", frame, "bg-atl-line")}>
            <span className={fill}>
                <Face src={src} initials={initials} alt={alt} />
            </span>
        </span>
    );
}

/**
 * An {@link AvatarButton} that leads to a route
 */
export type AvatarLinkProps = {
    /** The route the avatar leads to */
    to: LinkProps["to"];
} & Omit<React.ComponentPropsWithoutRef<"a">, "className" | "children" | "href">;

/**
 * The properties for {@link AvatarButton}
 *
 * With `to` it is a link to that route, without it a button.
 */
export type AvatarButtonProps = AvatarProps & (AvatarLinkProps | Omit<Headless.ButtonProps, "className" | "children">);

/**
 * Whether an {@link AvatarButton} is a link
 *
 * @param props - the properties besides the avatar's
 * @returns `true` when they carry a route
 */
function isLink(
    props: AvatarLinkProps | Omit<Headless.ButtonProps, "className" | "children">,
): props is AvatarLinkProps {
    return "to" in props && props.to !== undefined;
}

/**
 * An {@link Avatar} to tap, a button or a link to a route
 *
 * Its frame lights cyan on hover, focus and while pressed; its touch target is at least 44px below
 * `sm`, however small the avatar is drawn.
 */
export function AvatarButton(props: AvatarButtonProps) {
    const { src, initials, alt, square = false, className, ...other } = props;
    const { frame, fill } = shape(square);

    const classes = clsx(
        className ?? "size-10",
        "group relative inline-grid shrink-0 cursor-pointer outline-none select-none",
        "data-disabled:cursor-default data-disabled:opacity-40",
    );
    const inner = (
        <>
            <span
                aria-hidden={"true"}
                className={"absolute top-1/2 left-1/2 size-[max(100%,2.75rem)] -translate-1/2 sm:hidden"}
            />
            <span
                className={clsx(
                    frame,
                    "bg-atl-frame size-full transition duration-150",
                    "group-hover:bg-atl-cyan group-focus-visible:bg-atl-cyan group-active:bg-atl-cyan group-data-active:bg-atl-cyan group-data-focus:bg-atl-cyan",
                )}
            >
                <span className={clsx(fill, "group-active:brightness-125 group-data-active:brightness-125")}>
                    <Face src={src} initials={initials} alt={alt} />
                </span>
            </span>
        </>
    );

    if (isLink(other)) {
        return (
            <Link {...other} className={classes}>
                {inner}
            </Link>
        );
    }

    return (
        <Headless.Button {...other} className={classes}>
            {inner}
        </Headless.Button>
    );
}
