/** The entries of the command palette and the "+" menu, and how a query narrows them down */

import type { ComponentType } from "react";

/** One entry of the command palette or the "+" menu */
export type Command = {
    /** Identifies the entry */
    id: string;
    /** What it says */
    label: string;
    /** The heading it stands under */
    group: string;
    /** How many of its group are listed before anything is typed, all where left out */
    atFirst?: number;
    /** Further words it is found by, shown behind the label */
    hint?: string;
    /** The keys that do the same */
    keys?: string;
    /** The mark in front of the label */
    icon?: ComponentType<{ className?: string }>;
    /** What it does */
    run: () => void;
};

/**
 * Makes two spellings of a word comparable
 *
 * @param text the text
 *
 * @returns it in lower case, without accents
 */
function plain(text: string): string {
    return text
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase();
}

/**
 * The entries a query leaves, each group in one piece and in its place
 *
 * @param commands every entry
 * @param query what was typed
 *
 * @returns without a query the first of each group, else the entries with every word of it, those
 * starting with it first in their group
 */
export function matchCommands(commands: Array<Command>, query: string): Array<Command> {
    const wanted = plain(query).trim();
    if (wanted === "") {
        const counts = new Map<string, number>();
        return commands.filter(({ group, atFirst = Infinity }) => {
            const count = (counts.get(group) ?? 0) + 1;
            counts.set(group, count);
            return count <= atFirst;
        });
    }
    const words = wanted.split(/\s+/);
    const found = commands.filter((command) => {
        const text = plain(`${command.label} ${command.hint ?? ""}`);
        return words.every((word) => text.includes(word));
    });
    const groups = [...new Set(commands.map((command) => command.group))];
    const rank = (command: Command) => (plain(command.label).startsWith(wanted) ? 0 : 1);
    return found.sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || rank(a) - rank(b));
}
