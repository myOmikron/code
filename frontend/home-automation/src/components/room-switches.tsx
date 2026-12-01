import React from "react";
import { useTranslation } from "react-i18next";
import { Button, Panel, Subheading } from "components";
import { useRoomNames } from "src/utils/rooms";
import { ActionEffect, RoomSwitches as RoomSwitchesData, SwitchAction, SwitchId } from "src/api/generated";

/**
 * The properties for {@link RoomSwitches}
 */
export type RoomSwitchesProps = {
    /** The room and its Switches */
    room: RoomSwitchesData;
    /** The press in flight, its button shows the gate ring */
    pending?: Press;
    /** Block every button, while a press elsewhere is in flight */
    disabled?: boolean;
    /** Press a button on a Switch */
    onPress: (press: Press) => void;
};

/**
 * One press of a button on a Switch
 */
export type Press = {
    /** The Switch */
    id: SwitchId;
    /** The button */
    action: SwitchAction;
};

/**
 * A room's panel: per Switch a row of its buttons, the main Switch first and the special ones by name
 */
export function RoomSwitches(props: RoomSwitchesProps) {
    const [t] = useTranslation("control");

    const rooms = useRoomNames();
    const special: Partial<Record<SwitchId, string>> = {
        kueche_ab: t("label.switch-kitchen-counter"),
    };
    const effects: Record<ActionEffect, string> = {
        on: t("button.on"),
        off: t("button.off"),
        stay_on: t("button.stay-on"),
        automatic: t("button.automatic"),
        scene_moody: t("button.scene-moody"),
        scene_pen_and_paper: t("button.scene-pen-and-paper"),
    };

    return (
        <Panel title={rooms[props.room.room]} bodyClassName={"flex flex-col gap-4"}>
            {props.room.switches.map((sw) => (
                <div key={sw.id} className={"flex flex-col gap-2"}>
                    {special[sw.id] && <Subheading level={3}>{special[sw.id]}</Subheading>}
                    <div className={"grid grid-cols-2 gap-2"}>
                        {sw.actions.map(({ action, effect }) => (
                            <Button
                                key={action}
                                outline={effect === "off"}
                                color={effect === "off" ? undefined : "blue"}
                                loading={props.pending?.id === sw.id && props.pending.action === action}
                                disabled={props.disabled}
                                onClick={() => props.onPress({ id: sw.id, action })}
                            >
                                {effects[effect]}
                            </Button>
                        ))}
                    </div>
                </div>
            ))}
        </Panel>
    );
}
