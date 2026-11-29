import React from "react";
import clsx from "clsx";
import { Cut } from "./cut.tsx";
import { LABEL } from "./shape.ts";

/**
 * The properties for {@link Tile}
 */
export type TileProps = {
    /** The title, centred in the tile's head */
    title: React.ReactNode;
    /** The plate hanging below the head, set as `|| TAG ||` */
    tag?: React.ReactNode;
    /** Set the plate in red, for something due or failed */
    alert?: boolean;
    /** Additional classes for the tile */
    className?: string;
    /** Additional classes for the content */
    bodyClassName?: string;
    /** The content */
    children?: React.ReactNode;
};

/**
 * A console tile: a head with the title, a plate hanging from it, the content below
 */
export function Tile(props: TileProps) {
    return (
        <Cut
            line={"bg-atl-edge"}
            fill={"bg-atl-tile"}
            className={clsx(props.className, "min-h-28")}
            innerClassName={"grid! grid-rows-[auto_auto_1fr]"}
        >
            <div
                className={clsx(
                    LABEL,
                    "border-atl-edge text-atl-ink border-b px-2.5 pt-3 pb-2 text-center shadow-[inset_0_0_0_1px_rgb(255_255_255/0.03)]",
                )}
            >
                {props.title}
            </div>
            {props.tag ? (
                <div
                    className={clsx(
                        props.alert ? "text-atl-alert" : "text-atl-mute",
                        "border-atl-edge bg-atl-void -mt-px justify-self-center border border-t-0 px-2.5 py-0.5 text-[0.625rem] tracking-widest uppercase",
                    )}
                >
                    || {props.tag} ||
                </div>
            ) : (
                <div />
            )}
            <div className={clsx(props.bodyClassName, "text-atl-mute px-2.5 py-2 text-sm")}>{props.children}</div>
        </Cut>
    );
}
