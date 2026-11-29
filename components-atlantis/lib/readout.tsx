import React from "react";
import { Cut } from "./cut.tsx";
import { Stat, type StatProps } from "./stat.tsx";

/**
 * The properties for {@link Readout}
 */
export type ReadoutProps = StatProps & {
    /** Below the value, a {@link Sparkline} of its history */
    children?: React.ReactNode;
};

/**
 * One value in a small panel: a {@link Stat} in a frame with the chamfered corner, its history below
 */
export function Readout(props: ReadoutProps) {
    const { className, children, ...stat } = props;

    return (
        <Cut
            size={"sm"}
            line={"bg-atl-edge"}
            fill={"bg-atl-panel"}
            className={className}
            innerClassName={"gap-2 p-2.5"}
        >
            <Stat {...stat} />
            {children}
        </Cut>
    );
}
