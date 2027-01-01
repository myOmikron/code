import { createContext, useContext, useMemo } from "react";
import type { Printing } from "src/utils/scryfall";

/** Notes that a card was touched, and whether its back shows */
export type TouchPrinting = (printing: Printing, flipped?: boolean) => void;

const CardTouchContext = createContext<TouchPrinting | null>(null);

/** Tells every card below it where to report that it was touched, see {@link useCardTouch} */
export const CardTouchProvider = CardTouchContext.Provider;

/** How a card that is in no deck or collection reports that it was touched */
export type CardTouch = {
    /** Reports it, e.g. after the card was turned over */
    touch: TouchPrinting;
    /** Makes an element report its card under the pointer and with the focus; nothing while the card is not known */
    touching: (
        printing: Printing | undefined,
        flipped?: boolean,
    ) => { onMouseEnter?: () => void; onFocus?: () => void };
};

/** @returns reports cards to the Card preview of the Workspace, and does nothing in the Classic layout */
export function useCardTouch(): CardTouch {
    const report = useContext(CardTouchContext);
    return useMemo(
        () => ({
            touch: (printing, flipped) => report?.(printing, flipped),
            touching: (printing, flipped) => {
                if (report === null || printing === undefined) return {};
                const touch = () => report(printing, flipped);
                return { onMouseEnter: touch, onFocus: touch };
            },
        }),
        [report],
    );
}
