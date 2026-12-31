import type { SubjectRef } from "src/workspace/subjects";

/**
 * What tells one deck from another, whichever door it was opened through as a member
 *
 * @param ref the deck
 *
 * @returns the key
 */
export function deckKey(ref: SubjectRef): string {
    const door = ref.area === "own" || ref.area === "collaborating" ? "member" : ref.area;
    return `${door}:${ref.id}`;
}
