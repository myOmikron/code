import clsx from "clsx";

/**
 * The properties for {@link Skeleton}
 */
export type SkeletonProps = {
    /** `block` for a surface (the default), `text` for one line of text */
    variant?: "block" | "text";
    /** Size and placement, it is as wide as its container; a `block` needs a height */
    className?: string;
};

/**
 * A square placeholder that breathes while the content loads, it stands still under reduced motion
 */
export function Skeleton(props: SkeletonProps) {
    return (
        <div
            aria-hidden={"true"}
            className={clsx(
                props.variant === "text" && "h-4",
                props.className,
                "bg-atl-wash-high motion-safe:animate-atl-breathe",
            )}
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
                <Skeleton key={index} variant={"text"} className={index === lines - 1 ? "w-3/5" : undefined} />
            ))}
        </div>
    );
}
