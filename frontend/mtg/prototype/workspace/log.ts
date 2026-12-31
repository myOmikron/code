import { useSyncExternalStore } from "react";

let lines: string[] = [];
const listeners = new Set<() => void>();

export function log(line: string) {
    lines = [...lines.slice(-199), `${new Date().toISOString().slice(11, 23)} ${line}`];
    listeners.forEach((notify) => notify());
}

export function useLog() {
    return useSyncExternalStore(
        (notify) => {
            listeners.add(notify);
            return () => listeners.delete(notify);
        },
        () => lines,
    );
}

// Which events a long press or a drag really produces differs per device, so they are written down.
const NAMES = ["dragstart", "dragend", "drop", "contextmenu", "pointercancel", "touchcancel"];
for (const name of NAMES)
    window.addEventListener(
        name,
        (event) => {
            const target = event.target instanceof Element ? event.target : undefined;
            log(`${name} on "${(target?.textContent ?? "").slice(0, 24)}"`);
        },
        { capture: true },
    );
