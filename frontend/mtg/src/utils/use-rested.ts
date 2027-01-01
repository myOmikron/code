import { useEffect, useState } from "react";

/**
 * Waits until a value has not changed for a moment, e.g. before the server is asked about it
 *
 * @param value the value
 * @param pause how long it has to stay the same, in ms
 *
 * @returns whether it has
 */
export function useRested(value: string, pause: number): boolean {
    const [rested, setRested] = useState<string | null>(null);
    useEffect(() => {
        const timer = setTimeout(() => setRested(value), pause);
        return () => clearTimeout(timer);
    }, [value, pause]);
    return rested === value;
}
