import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { CUT, CUT_INNER, LABEL } from "./shape.ts";

/**
 * A grid of {@link CheckboxTile}s, two columns on phones
 *
 * @example
 * ```tsx
 * <CheckboxTileGroup>
 *   <CheckboxTile checked={lights} onChange={setLights} icon={<LightBulbIcon />} label={"Lights"} />
 *   <CheckboxTile checked={blinds} onChange={setBlinds} icon={<WindowIcon />} label={"Blinds"} />
 * </CheckboxTileGroup>
 * ```
 */
export function CheckboxTileGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;
    return (
        <div
            data-slot={"control"}
            role={"group"}
            {...other}
            className={clsx(className, "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]")}
        />
    );
}

/**
 * The properties for {@link CheckboxTile}
 */
export type CheckboxTileProps = {
    /** Whether the tile is checked */
    checked: boolean;
    /** Called with the new state when the tile is toggled */
    onChange: (checked: boolean) => void;
    /** What the tile stands for */
    label: React.ReactNode;
    /** An icon drawn in the current text colour, 28px; without one the tile shows only its label */
    icon?: React.ReactNode;
    /** The tile can't be toggled right now */
    disabled?: boolean;
};

/**
 * A large checkbox with the chamfered corner, an icon above its label; checked it fills teal
 *
 * Several tiles of a {@link CheckboxTileGroup} can be checked. Focus lights the frame cyan, an
 * outline would be cut off by the chamfer.
 */
export function CheckboxTile(props: CheckboxTileProps) {
    return (
        <Headless.Field disabled={props.disabled}>
            <Headless.Checkbox
                checked={props.checked}
                onChange={props.onChange}
                className={clsx(
                    CUT.md,
                    "group bg-atl-edge flex h-full w-full cursor-pointer p-px outline-none",
                    "data-hover:bg-atl-frame data-checked:bg-atl-frame data-focus:bg-atl-cyan",
                    "data-disabled:cursor-default data-disabled:opacity-40",
                )}
            >
                <span
                    className={clsx(
                        CUT_INNER.md,
                        "bg-atl-tile text-atl-mute flex min-h-24 grow flex-col items-center justify-center gap-2.5 px-3 pt-4 pb-3 text-center transition-colors duration-150",
                        "group-data-hover:text-atl-ink group-data-active:bg-atl-wash-high group-data-active:text-atl-ink",
                        "group-data-checked:bg-atl-frame group-data-checked:text-atl-on group-data-checked:group-data-active:bg-atl-cyan",
                    )}
                >
                    {props.icon && (
                        <span aria-hidden={"true"} className={"flex size-7 items-center justify-center *:size-7"}>
                            {props.icon}
                        </span>
                    )}
                    <Headless.Label passive={true} className={clsx(LABEL, "text-balance")}>
                        {props.label}
                    </Headless.Label>
                </span>
            </Headless.Checkbox>
        </Headless.Field>
    );
}
