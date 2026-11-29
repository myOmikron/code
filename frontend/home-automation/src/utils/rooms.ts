import { useTranslation } from "react-i18next";
import { Room } from "src/api/generated";

/**
 * The translated name of every room
 *
 * @returns the names by room
 */
export function useRoomNames(): Record<Room, string> {
    const [tg] = useTranslation();
    return {
        living_room: tg("label.room-living-room"),
        kitchen: tg("label.room-kitchen"),
        hallway: tg("label.room-hallway"),
        bedroom: tg("label.room-bedroom"),
        bathroom: tg("label.room-bathroom"),
        utility_room: tg("label.room-utility-room"),
    };
}
