/** Putting one tag on a card in place of another one, which the server takes as two writes */

/** What became of it: done, the card has both tags since the old one stayed, or nothing changed */
export type TagReplacement = "replaced" | "added" | "failed";

/**
 * Puts one tag on a card in place of another one: the new one first, so that a write that fails
 * never costs the card a tag
 *
 * @param assign puts a tag on the card or takes it off
 * @param from the tag that goes
 * @param to the tag that comes, which may be on the card already
 *
 * @returns what became of it; rejects where the new tag was not written
 */
export async function replaceTag(
    assign: (tag: string, on: boolean) => Promise<unknown>,
    from: string,
    to: string,
): Promise<Exclude<TagReplacement, "failed">> {
    await assign(to, true);
    try {
        await assign(from, false);
        return "replaced";
    } catch {
        return "added";
    }
}
