import React from "react";

/**
 * The current time, updated every second
 *
 * @returns now
 */
export function useClock(): Date {
    const [now, setNow] = React.useState(() => new Date());
    React.useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(id);
    }, []);
    return now;
}
