/**
 * Asks Scryfall for the cards that carry all of some Oracle tags
 *
 * @param slugs the tags
 *
 * @returns the query, in Scryfall's syntax
 */
export function oracleTagQuery(slugs: Array<string>): string {
    return slugs.map((slug) => `otag:${slug}`).join(" ");
}
