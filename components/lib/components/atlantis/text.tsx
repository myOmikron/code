import React from "react";
import clsx from "clsx";
import { LABEL, MARK } from "./shape.ts";

/**
 * The properties for {@link Heading}
 */
export type HeadingProps = {
    /** The heading level, `1` by default */
    level?: 1 | 2 | 3 | 4 | 5 | 6;
} & React.ComponentPropsWithoutRef<"h1" | "h2" | "h3" | "h4" | "h5" | "h6">;

/**
 * A page heading: wide Michroma capitals behind the teal square
 */
export function Heading(props: HeadingProps) {
    const { level = 1, className, children, ...other } = props;
    const Element = `h${level}` as "h1";

    return (
        <Element
            {...other}
            className={clsx(
                className,
                "font-atl-display text-atl-ink flex items-center gap-3 text-sm/7 tracking-[0.18em] uppercase sm:text-base/8",
            )}
        >
            <span aria-hidden={"true"} className={MARK} />
            {children}
        </Element>
    );
}

/**
 * A section heading in the console's tiny label lettering
 */
export function Subheading(props: HeadingProps) {
    const { level = 2, className, ...other } = props;
    const Element = `h${level}` as "h1";

    return <Element {...other} className={clsx(className, LABEL, "text-atl-mute")} />;
}

/**
 * Body text
 */
export function Text(props: React.ComponentPropsWithoutRef<"p">) {
    const { className, ...other } = props;
    return <p data-slot={"text"} {...other} className={clsx(className, "text-atl-mute text-sm/6")} />;
}

/**
 * Emphasis inside {@link Text}
 */
export function Strong(props: React.ComponentPropsWithoutRef<"strong">) {
    const { className, ...other } = props;
    return <strong {...other} className={clsx(className, "text-atl-ink font-normal")} />;
}
