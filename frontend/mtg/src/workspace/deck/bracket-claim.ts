/** Claims a bracket for a deck that claims none, on the step that makes it full, whatever Tab made it */

import type { ListFormatsResponse } from "src/api/generated";
import { advisorAccepts, advisorDeck, playedNames } from "src/utils/deck-advisor";
import type { AdvisorDeck } from "src/utils/deck-advisor";
import { countBracket, deckCount, deckTarget, detectedBracket } from "src/utils/deck-rules";
import type { DeckStore, OpenDeck } from "src/workspace/deck/deck-store";

/** What {@link claimBrackets} asks and tells */
export type BracketClaimOptions = {
    /** What every format and every bracket asks */
    rules: () => Promise<Pick<ListFormatsResponse, "formats" | "brackets">>;
    /** The complete combos of a deck, each as its card names */
    combos: (deck: AdvisorDeck, names: Array<string>) => Promise<Array<Array<string>>>;
    /** Told the bracket once it is claimed */
    onClaim: (bracket: number) => void;
};

/**
 * Watches a deck and claims the bracket its cards play as when it becomes full.
 *
 * Only the step counts: a deck that was full when it was opened, or whose claim was cleared, is left
 * alone. Where the combos cannot be read, the next change of the full deck asks again.
 *
 * @param store the deck
 * @param options where the rules and the combos come from
 *
 * @returns stops watching
 */
export function claimBrackets(store: Pick<DeckStore, "watch">, options: BracketClaimOptions): () => void {
    let short: number | null = null;
    let latest = 0;

    const read = async ({ deck, cards, edit }: OpenDeck) => {
        const turn = ++latest;
        const { formats, brackets } = await options.rules();
        const rules = formats.find((format) => format.slug === deck.format);
        const target = deckTarget(deck, rules);
        if (edit === null || target === null || rules?.has_brackets !== true) return;

        const held = deckCount(cards);
        if (held < target) {
            short = held;
            return;
        }
        if (deck.bracket != null) short = null;
        if (short === null || short >= target || turn !== latest) return;

        const advisor = advisorDeck(cards, { allowedColorIdentity: deck.allowed_color_identity, targetSize: target });
        const names = playedNames(cards);
        if (!advisorAccepts(advisor, names)) return;
        const combos = await options.combos(advisor, names);
        if (turn !== latest) return;
        const detected = detectedBracket(countBracket(cards, combos), brackets);
        if (detected === null) return;
        short = null;
        if (await edit.setBracket(detected)) options.onClaim(detected);
    };

    return store.watch((open) => void read(open).catch(() => undefined));
}
