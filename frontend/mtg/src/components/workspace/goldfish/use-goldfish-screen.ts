import { useEffect } from "react";
import { useTabId, useTabShown, useTabView, useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { useFullscreen } from "src/utils/use-fullscreen";
import { useTableOrientation } from "src/utils/use-table-orientation";
import { fillsScreen } from "src/workspace/phone";

/** How the table lies on the screen of a phone */
export type GoldfishScreen = {
    /** Whether this is a phone at all; nothing else applies where it is not */
    phone: boolean;
    /** Whether to ask for the phone to be turned */
    askToTurn: boolean;
    /** Plays on with the phone held upright */
    stayUpright: () => void;
    /** Whether the table fills the screen, without the bars around the Tab */
    filling: boolean;
    /** Gives the table the whole screen; the browser's own bars only go right out of a tap */
    fill: () => void;
    /** Gives the bars back */
    leave: () => void;
    /** Whether the hand is spread out over the table */
    handOpen: boolean;
    /** Spreads the hand out or puts it back, which the back button does as well */
    showHand: (open: boolean) => void;
};

/**
 * The whole screen of a phone for a test game: held sideways, with every bar out of the way
 *
 * @returns the state of the screen and the ways to change it
 */
export function useGoldfishScreen(): GoldfishScreen {
    const { store } = useWorkspace();
    const id = useTabId();
    const { phone } = store;
    const shown = useTabShown();
    const orientation = useTableOrientation();
    const [upright, setUpright] = useTabView("upright", false);
    const filling = useWorkspaceState(({ arrangement }) => fillsScreen(arrangement)) && shown;
    const handOpen = useWorkspaceState(
        ({ overlay }) =>
            typeof overlay === "object" && overlay !== null && "within" in overlay && overlay.within === id,
    );
    const { supported, active, enter, toggle } = useFullscreen(phone);

    useEffect(() => {
        if (phone && active && !shown) toggle();
    }, [phone, active, shown]);

    return {
        phone,
        askToTurn: phone && orientation === "portrait" && !upright,
        stayUpright: () => setUpright(true),
        filling,
        fill: () => {
            if (!phone) return;
            const at = store.containerOf(id);
            if (at === null || !("group" in at)) return;
            if (supported) enter();
            if (!fillsScreen(store.getState().arrangement)) store.toggleMaximized(id);
        },
        leave: () => {
            if (!phone) return;
            if (active) toggle();
            if (filling) store.toggleMaximized(id);
        },
        handOpen,
        showHand: (open) => store.setOverlay(open ? { within: id } : null),
    };
}
