import { describe, expect, it } from "vitest";
import type { DeckFolderResponse, DeckOverviewResponse } from "src/api/generated";
import {
    UNFILED,
    byFolder,
    canDrop,
    flattenTree,
    folderLabel,
    folderOptions,
    folderTree,
    parentOptions,
} from "src/utils/deck-folders";

/**
 * A folder, with only what the sorting reads
 *
 * @param uuid its id
 * @param name what it is called
 * @param kind whether it is the archive
 * @param parent the folder it lies in
 *
 * @returns the folder
 */
function folder(uuid: string, name: string, kind: "Custom" | "Archive" = "Custom", parent: string | null = null) {
    return { uuid, name, kind, parent, created_at: "2026-01-01T00:00:00Z" } as unknown as DeckFolderResponse;
}

/**
 * A deck, with only the shelf it stands on
 *
 * @param uuid its id
 * @param inFolder the folder it is filed in, `null` for none
 *
 * @returns the overview
 */
function deck(uuid: string, inFolder: string | null) {
    return { deck: { uuid, folder: inFolder } } as unknown as DeckOverviewResponse;
}

const commander = folder("commander", "Commander");
const casual = folder("casual", "Casual", "Custom", "commander");
const budget = folder("budget", "Budget", "Custom", "casual");
const modern = folder("modern", "Modern");
const archive = folder("archive-id", "Archived", "Archive");
const folders = [budget, casual, commander, modern, archive];

describe("folderTree", () => {
    it("nests folders and counts the decks below them", () => {
        const tree = folderTree(folders, [deck("a", "commander"), deck("b", "budget"), deck("c", null)]);

        expect(tree.map((node) => node.folder.uuid)).toEqual(["commander", "modern", "archive-id"]);
        expect(tree[0]?.decks).toHaveLength(1);
        expect(tree[0]?.allDecks.map((overview) => overview.deck.uuid)).toEqual(["a", "b"]);
        expect(tree[0]?.children[0]?.children[0]?.path.map((step) => step.uuid)).toEqual([
            "commander",
            "casual",
            "budget",
        ]);
    });

    it("puts a folder whose parent is unknown at the top", () => {
        const tree = folderTree([folder("lost", "Lost", "Custom", "gone")], []);

        expect(tree.map((node) => node.folder.uuid)).toEqual(["lost"]);
    });

    it("holds every folder exactly once", () => {
        expect(flattenTree(folderTree(folders, [])).map((node) => node.folder.uuid)).toEqual([
            "commander",
            "casual",
            "budget",
            "modern",
            "archive-id",
        ]);
    });
});

describe("folderOptions", () => {
    it("names each folder by its path", () => {
        expect(folderOptions(folders, "Archiv").map((option) => option.label)).toEqual([
            "Commander",
            "Commander / Casual",
            "Commander / Casual / Budget",
            "Modern",
            "Archiv",
        ]);
    });
});

describe("parentOptions", () => {
    it("offers neither the archive nor a place inside the folder being moved", () => {
        expect(parentOptions(folders, casual).map((option) => option.folder.uuid)).toEqual(["commander", "modern"]);
        expect(parentOptions(folders, null)).toHaveLength(4);
    });
});

describe("canDrop", () => {
    it("takes a deck anywhere but where it already lies", () => {
        const filed = { kind: "deck", uuid: "a", from: "casual" } as const;
        for (const place of ["commander", "archive-id", UNFILED, null]) {
            expect(canDrop(filed, place, folders)).toBe(true);
        }
        expect(canDrop(filed, "casual", folders)).toBe(false);
        expect(canDrop({ ...filed, from: null }, UNFILED, folders)).toBe(false);
        expect(canDrop({ ...filed, from: null }, null, folders)).toBe(false);
    });

    it("keeps a folder out of itself, the archive and the unfiled decks", () => {
        const moving = { kind: "folder", uuid: "casual", from: "commander" } as const;
        expect(canDrop(moving, "modern", folders)).toBe(true);
        expect(canDrop(moving, null, folders)).toBe(true);
        for (const place of ["casual", "budget", "commander", "archive-id", UNFILED]) {
            expect(canDrop(moving, place, folders)).toBe(false);
        }
    });
});

describe("byFolder", () => {
    it("closes the list with the archive, the unfiled decks above it", () => {
        const decks = [deck("a", "budget"), deck("b", null), deck("c", "archive-id"), deck("d", "modern")];
        const sections = byFolder(decks, folders);

        expect(sections.map((section) => section.node?.folder.uuid ?? null)).toEqual([
            "budget",
            "modern",
            null,
            "archive-id",
        ]);
        expect(sections.flatMap((section) => section.decks)).toHaveLength(4);
    });
});

describe("folderLabel", () => {
    it("calls the archive what the app calls it", () => {
        expect(folderLabel(folder("archive-id", "Archived", "Archive"), "Archiv")).toBe("Archiv");
        expect(folderLabel(folder("planned", "Planned"), "Archiv")).toBe("Planned");
    });
});
