import React from "react";
import clsx from "clsx";
import { LABEL } from "./shape.ts";

/**
 * Pairs of a {@link DescriptionTerm} and its {@link DescriptionDetails}
 *
 * On phones the term stands above its detail; from `sm` on they share a line, the terms in a
 * column of their own. Teal hairlines separate the pairs.
 */
export function DescriptionList(props: React.ComponentPropsWithoutRef<"dl">) {
    const { className, ...other } = props;

    return (
        <dl
            {...other}
            className={clsx(
                className,
                "grid grid-cols-1 text-base/6 sm:grid-cols-[min(40%,--spacing(64))_auto] sm:text-sm/6",
            )}
        />
    );
}

/**
 * What a {@link DescriptionDetails} is: a label in Michroma capitals
 */
export function DescriptionTerm(props: React.ComponentPropsWithoutRef<"dt">) {
    const { className, ...other } = props;

    return (
        <dt
            {...other}
            className={clsx(
                className,
                LABEL,
                "border-atl-edge text-atl-mute col-start-1 border-t pt-3 first:border-none sm:py-3 sm:leading-6",
            )}
        />
    );
}

/**
 * The value of the {@link DescriptionTerm} before it
 */
export function DescriptionDetails(props: React.ComponentPropsWithoutRef<"dd">) {
    const { className, ...other } = props;

    return (
        <dd
            {...other}
            className={clsx(
                className,
                "border-atl-edge text-atl-ink pt-1 pb-3 sm:border-t sm:py-3 sm:nth-2:border-none",
            )}
        />
    );
}
