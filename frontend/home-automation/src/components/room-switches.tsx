import React from "react";
import { useTranslation } from "react-i18next";
import { Button, Panel, Subheading } from "components-atlantis";
import { ActionEffect, Room, RoomSwitches as RoomSwitchesData, SwitchAction, SwitchId } from "src/api/generated";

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
    const [tg] = useTranslation();

    const rooms: Record<Room, string> = {
        living_room: tg("label.room-living-room"),
        kitchen: tg("label.room-kitchen"),
        hallway: tg("label.room-hallway"),
        bedroom: tg("label.room-bedroom"),
        bathroom: tg("label.room-bathroom"),
        utility_room: tg("label.room-utility-room"),
    };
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
                                variant={effect === "off" ? "secondary" : "primary"}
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
