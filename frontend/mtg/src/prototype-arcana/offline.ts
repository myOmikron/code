// PROTOTYPE — throwaway. Lets the variants run without a backend or a login:
// a loader asks `offline()` first and, if so, skips the reads that would report
// to the error screen and hands back `OFFLINE`; the variants then draw sample data.
import { Api } from "src/api/api";

/** What a loader returns instead of its data; typed as its data so the real page compiles */
export const OFFLINE = { arcanaOffline: true } as never;

/**
 * @param data what a loader returned
 * @returns whether it is the stand-in for no backend
 */
export const isOffline = (data: unknown) => typeof data === "object" && data !== null && "arcanaOffline" in data;

/**
 * Whether a prototype variant is asked for and there is nobody to read real data for
 *
 * @param variant the `?variant=` of the url
 * @returns true for a variant in the dev server with no backend or no login
 */
export async function offline(variant: unknown): Promise<boolean> {
    if (!import.meta.env.DEV || typeof variant !== "string" || variant === "current") return false;
    const me = await Api.accounts.me().catch(() => null);
    return me === null;
}
