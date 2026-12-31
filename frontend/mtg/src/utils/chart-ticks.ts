/** Round numbers for the axis of a chart */

/** What a step may be, times a power of ten, and which of them are whole below ten */
const STEPS = [1, 2, 2.5, 5, 10];

/**
 * The marks of an axis from zero to the first round number that covers the highest value
 *
 * @param highest the highest value of the chart
 * @param steps how many steps the axis has room for
 * @param whole whether only whole numbers make sense, as for cards
 *
 * @returns the marks, the last one being the end of the axis
 */
export function ticksUpTo(highest: number, steps: number, whole = false): Array<number> {
    if (highest <= 0) return [0, 1];
    const least = highest / steps;
    const power = 10 ** Math.floor(Math.log10(least));
    const fitting = STEPS.map((step) => step * power).filter((step) => step >= least);
    const step = whole ? (fitting.find(Number.isInteger) ?? 1) : (fitting[0] ?? least);
    return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, index) => Number((index * step).toPrecision(6)));
}
