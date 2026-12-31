import { useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";

/** Where the arrow keys lead */
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

/** What a chart says about itself to be pointed into */
export type PointedChart = {
    /** What it shows, for a screen reader */
    label: string;
    /** How many places it has, e.g. months, at least one */
    count: number;
    /** The place that is told about while none is pointed at */
    resting: number;
    /** What is to be said about a place */
    describe: (place: number) => string;
};

/** Where in a drawing area the pointer is */
export type PointerSpot = {
    /** From the left, in pixels */
    x: number;
    /** From the top, in pixels */
    y: number;
    /** The width of the area, in pixels */
    width: number;
    /** The height of the area, in pixels */
    height: number;
};

/**
 * Lets the reader pick a place of a chart whose values are too many to print them all: with the
 * mouse, with a finger, or with the arrow keys, which also read the chart to a screen reader
 *
 * @param chart what the chart is
 * @param chart.label what it shows
 * @param chart.count how many places it has
 * @param chart.resting the place that is told about at rest
 * @param chart.describe what is to be said about a place
 *
 * @returns the place that is pointed at, `null` for none, what makes an element the chart, and what
 * makes one its drawing area, given how to find the place under the pointer
 */
export function usePointedPlace({ label, count, resting, describe }: PointedChart) {
    const { shape } = useStatPlace();
    const [picked, setPicked] = useState<number | null>(null);
    const pointed = picked !== null && picked < count ? picked : null;
    const told = pointed ?? resting;

    const chart = {
        role: "slider",
        tabIndex: 0,
        "aria-label": label,
        "aria-valuemin": 0,
        "aria-valuemax": count - 1,
        "aria-valuenow": told,
        "aria-valuetext": describe(told),
        onBlur: () => setPicked(null),
        onKeyDown: (event: KeyboardEvent) => {
            const step = STEPS[event.key];
            if (step === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            setPicked(Math.min(count - 1, Math.max(0, told + step)));
        },
    };

    const area = (placeAt: (spot: PointerSpot) => number) => {
        const point = (event: PointerEvent) => {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            const place = placeAt({ x: event.clientX - left, y: event.clientY - top, width, height });
            setPicked(Math.min(count - 1, Math.max(0, place)));
        };
        return {
            onPointerMove: point,
            onPointerDown: point,
            onPointerLeave: (event: PointerEvent) => {
                if (event.pointerType === "mouse") setPicked(null);
            },
            style: { touchAction: shape === "flat" ? "pan-x" : "pan-y" },
        };
    };

    return { pointed, chart, area };
}
