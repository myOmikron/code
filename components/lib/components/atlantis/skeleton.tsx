import React from "react";
import clsx from "clsx";
import type { SkeletonProps as CatalystSkeletonProps, SkeletonVariant } from "../base/skeleton.tsx";

/**
 * The properties for {@link Skeleton}, the Catalyst ones
 */
export type SkeletonProps = CatalystSkeletonProps;

/** The size of each variant; nothing is round on the console, a `circle` is a square */
const VARIANTS: Record<SkeletonVariant, string> = {
    text: "h-4 w-full",
    circle: "",
    card: "h-24 w-full",
    block: "",
};

/**
 * A square placeholder that breathes while the content loads, it stands still under reduced motion
 */
export function Skeleton(props: SkeletonProps) {
    const { variant = "block", width, height, className } = props;
    const style: React.CSSProperties = {};
    if (width !== undefined) style.width = typeof width === "number" ? `${width}px` : width;
    if (height !== undefined) style.height = typeof height === "number" ? `${height}px` : height;

    return (
        <div
            aria-hidden={"true"}
            style={style}
            className={clsx(VARIANTS[variant], className, "bg-atl-wash-high motion-safe:animate-atl-breathe")}
        />
    );
}

/**
 * The properties for {@link SkeletonText}
 */
export type SkeletonTextProps = {
    /** How many lines, `3` by default, the last one is shorter */
    lines?: number;
    /** Additional classes */
    className?: string;
};

/**
 * A paragraph of {@link Skeleton} lines
 */
export function SkeletonText(props: SkeletonTextProps) {
    const lines = props.lines ?? 3;

    return (
        <div aria-hidden={"true"} className={clsx(props.className, "flex flex-col gap-2")}>
            {Array.from({ length: lines }, (_, index) => (
                <Skeleton key={index} variant={"text"} width={index === lines - 1 ? "60%" : undefined} />
            ))}
        </div>
    );
}
