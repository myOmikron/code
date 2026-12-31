import { useCallback, useRef, useState } from "react";

/** The card the pointer rests on, from {@link usePointedCard} */
export type PointedCard = {
    /** The card as it is drawn */
    shown: string | null;
    /** Reads the card at this moment, which a key acts on: a busy page draws it later */
    read: () => string | null;
    /** Tells which card it is */
    point: (uuid: string | null) => void;
};

/**
 * Keeps the card the pointer rests on, both for drawing and for the keys that act on it.
 *
 * @returns the card and what changes it
 */
export function usePointedCard(): PointedCard {
    const [shown, setShown] = useState<string | null>(null);
    const latest = useRef<string | null>(null);
    const point = useCallback((uuid: string | null) => {
        latest.current = uuid;
        setShown(uuid);
    }, []);
    const read = useCallback(() => latest.current, []);
    return { shown, read, point };
}
