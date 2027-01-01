import type { CardQuad } from "src/scanner/card-detect";

/**
 * Format a EUR amount in German locale.
 *
 * @param value
 * @returns the formatted amount
 */
export function formatCurrency(value: number): string {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value);
}

/**
 * Format a number of cards in German locale.
 *
 * @param value
 * @returns the number with its thousands grouped, e.g. `20.140`
 */
export function formatCount(value: number): string {
    return new Intl.NumberFormat("de-DE").format(value);
}

/**
 * Format a file size the way a file manager writes it.
 *
 * Megabytes are the unit that matters here: an image worth printing from is a
 * few of them, and MakePlayingCards' own limit is counted in them too.
 *
 * @param bytes the size, as a file system reports it
 * @returns the size, e.g. `4,2 MB`
 */
export function formatBytes(bytes: number): string {
    const megabytes = bytes / 1_000_000;
    if (megabytes < 1) return `${new Intl.NumberFormat("de-DE").format(Math.round(bytes / 1_000))} kB`;
    return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(megabytes)} MB`;
}

/**
 * Format a EUR amount for a chart axis, where the full form is too wide.
 *
 * @param value
 * @returns the shortened amount, e.g. `1,2 Tsd. €`
 */
export function formatCurrencyCompact(value: number): string {
    return new Intl.NumberFormat("de-DE", {
        style: "currency",
        currency: "EUR",
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);
}

/**
 * Format a `YYYY-MM` month for display.
 *
 * @param month the month, as the collection statistics key it
 * @returns the month and year, e.g. `Mär 2024`
 */
export function formatMonth(month: string): string {
    const [year, index] = month.split("-");
    if (year === undefined || index === undefined) return month;
    return new Intl.DateTimeFormat("de-DE", { month: "short", year: "numeric" }).format(
        new Date(Number(year), Number(index) - 1, 1),
    );
}

/**
 * Format a `YYYY-MM-DD` day for display.
 *
 * The year is left off: everything this renders sits on an axis or in a line of
 * its own where the year is already implied by its neighbours, and repeating it
 * on every tick is what makes an axis unreadable.
 *
 * @param day the day, as the price history keys it
 *
 * @returns the day and month, e.g. `27. Aug`
 */
export function formatDay(day: string): string {
    const parsed = Date.parse(`${day}T00:00:00Z`);
    if (Number.isNaN(parsed)) return day;
    return new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" }).format(parsed);
}

/**
 * Format a `YYYY-MM-DD` day in full, for a line that stands on its own.
 *
 * @param day the day, as the price history keys it
 *
 * @returns the full date, e.g. `27. Aug. 2026`
 */
export function formatFullDay(day: string): string {
    const parsed = Date.parse(`${day}T00:00:00Z`);
    if (Number.isNaN(parsed)) return day;
    return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
}

/**
 * Format a fraction as a signed percentage.
 *
 * Signed on purpose: this only ever renders a change, and a change without its
 * direction is worse than no number.
 *
 * @param fraction the change, where `0.1` is ten percent up
 * @param language the language whose signs it is written with
 *
 * @returns the percentage, e.g. `+10,0 %`
 */
export function formatChange(fraction: number, language = "de-DE"): string {
    return new Intl.NumberFormat(language, {
        style: "percent",
        signDisplay: "exceptZero",
        maximumFractionDigits: 1,
    }).format(fraction);
}

/**
 * A probability as a percentage
 *
 * @param chance the probability, between zero and one
 * @param language the language whose signs it is written with, left out in the Classic layout
 *
 * @returns the percentage, with one decimal below one percent
 */
export function formatChance(chance: number, language?: string): string {
    const digits = chance > 0 && chance < 0.01 ? 1 : 0;
    if (language === undefined) return `${(chance * 100).toFixed(digits)} %`;
    return new Intl.NumberFormat(language, {
        style: "percent",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    }).format(chance);
}

/**
 * A number with a fixed number of decimals
 *
 * @param value the number
 * @param digits how many decimals it has
 * @param language the language whose signs it is written with
 *
 * @returns the number, e.g. `3,60`
 */
export function formatDecimal(value: number, digits: number, language: string): string {
    return new Intl.NumberFormat(language, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
        value,
    );
}

/**
 * A count that need not be whole, as an expected number of cards
 *
 * @param cards how many are expected
 * @param language the language whose signs it is written with
 *
 * @returns the number with one decimal, e.g. `2,8`
 */
export function formatExpected(cards: number, language = "de-DE"): string {
    return formatDecimal(cards, 1, language);
}

/**
 * SVG polygon `points` string for a quad, clockwise from the top-left.
 *
 * @param quad
 * @returns the `points` attribute value
 */
export function quadPoints(quad: CardQuad): string {
    return [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft].map((p) => `${p.x},${p.y}`).join(" ");
}

/**
 * Format a timestamp as a plain date, in German regardless of the browser locale
 *
 * @param iso the ISO timestamp
 *
 * @returns the formatted date
 */
export function formatDate(iso: string): string {
    return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date(iso));
}

/**
 * Format a timestamp for display, in German regardless of the browser locale
 *
 * @param iso the ISO timestamp
 *
 * @returns the formatted date and time
 */
export function formatDateTime(iso: string): string {
    return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/**
 * Format the time of day of a timestamp, in German regardless of the browser locale
 *
 * @param iso the ISO timestamp
 *
 * @returns the formatted time
 */
export function formatTime(iso: string): string {
    return new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(new Date(iso));
}

/**
 * Format a duration in the largest units that keep it readable, in German
 *
 * @param ms the duration in milliseconds
 *
 * @returns the formatted duration
 */
export function formatDuration(ms: number): string {
    if (ms < 1_000) return `${Math.round(ms)} ms`;
    if (ms < 60_000) {
        const seconds = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        return `${seconds.format(Math.floor(ms / 100) / 10)} s`;
    }
    const totalSeconds = Math.floor(ms / 1_000);
    if (totalSeconds < 3_600) return `${Math.floor(totalSeconds / 60)} min ${totalSeconds % 60} s`;
    return `${Math.floor(totalSeconds / 3_600)} h ${Math.floor((totalSeconds % 3_600) / 60)} min`;
}
