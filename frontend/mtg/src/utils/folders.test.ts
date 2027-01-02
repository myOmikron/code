import { describe, expect, it } from "vitest";
import {
    UNFILED,
    buildTree,
    byFolder,
    canDrop,
    flattenTree,
    folderOptions,
    parentOptions,
    searchedTree,
} from "src/utils/folders";

/**
 * A folder of a kind that has no archive
 *
 * @param uuid its id
 * @param parent the folder it lies in
 *
 * @returns the folder
 */
function folder(uuid: string, parent: string | null = null) {
    return { uuid, name: uuid, parent };
}

/**
 * A collection, with only the shelf it stands on
 *
 * @param uuid its id
 * @param inFolder the folder it is filed in, `null` for none
 *
 * @returns the collection
 */
function collection(uuid: string, inFolder: string | null) {
    return { uuid, folder: inFolder };
}

const shelf = folder("shelf");
const box = folder("box", "shelf");
const row = folder("row", "box");
const binder = folder("binder");
const folders = [row, box, shelf, binder];
const archive = { ...folder("archive"), kind: "Archive" };

describe("buildTree", () => {
    it("nests folders and counts what lies below them", () => {
        const entries = [collection("a", "shelf"), collection("b", "row"), collection("c", null)];
        const tree = buildTree(folders, entries, (entry) => entry.folder);

        expect(tree.map((node) => node.folder.uuid)).toEqual(["shelf", "binder"]);
        expect(tree[0]?.entries.map((entry) => entry.uuid)).toEqual(["a"]);
        expect(tree[0]?.allEntries.map((entry) => entry.uuid)).toEqual(["a", "b"]);
        expect(flattenTree(tree).map((node) => node.folder.uuid)).toEqual(["shelf", "box", "row", "binder"]);
        expect(flattenTree(tree)[2]?.path.map((step) => step.uuid)).toEqual(["shelf", "box", "row"]);
    });
});

describe("parentOptions", () => {
    it("offers no place inside the folder being moved", () => {
        expect(parentOptions(folders, box).map((option) => option.folder.uuid)).toEqual(["shelf", "binder"]);
        expect(parentOptions(folders, null)).toHaveLength(4);
    });

    it("does not offer the archive", () => {
        expect(parentOptions([binder, archive], null).map((option) => option.folder.uuid)).toEqual(["binder"]);
    });
});

describe("folderOptions", () => {
    it("names each folder by its path", () => {
        expect(folderOptions(folders, "").map((option) => option.label)).toEqual([
            "shelf",
            "shelf / box",
            "shelf / box / row",
            "binder",
        ]);
    });
});

describe("canDrop", () => {
    const filed = { kind: "collection", uuid: "a", from: "box" } as const;
    const moving = { kind: "folder", uuid: "box", from: "shelf" } as const;

    it("takes a collection into any folder but its own, and out of all folders", () => {
        for (const place of ["shelf", "binder", UNFILED, null]) {
            expect(canDrop("collection", filed, place, folders)).toBe(true);
        }
        expect(canDrop("collection", filed, "box", folders)).toBe(false);
    });

    it("leaves a thing in no folder where it is", () => {
        for (const place of [UNFILED, null]) {
            expect(canDrop("collection", { ...filed, from: null }, place, folders)).toBe(false);
        }
    });

    it("takes things into the archive, but no folders", () => {
        expect(canDrop("collection", filed, "archive", [...folders, archive])).toBe(true);
        expect(canDrop("collection", moving, "archive", [...folders, archive])).toBe(false);
    });

    it("keeps a folder out of itself and what lies below it", () => {
        expect(canDrop("collection", moving, "binder", folders)).toBe(true);
        expect(canDrop("collection", moving, null, folders)).toBe(true);
        for (const place of ["box", "row", "shelf", UNFILED]) {
            expect(canDrop("collection", moving, place, folders)).toBe(false);
        }
    });

    it("takes neither things nor folders of another kind", () => {
        const deck = { kind: "deck", uuid: "d", from: "elsewhere" } as const;
        const foreign = { kind: "folder", uuid: "decks", from: "elsewhere" } as const;
        for (const place of ["shelf", UNFILED, null]) {
            expect(canDrop("collection", deck, place, folders)).toBe(false);
            expect(canDrop("collection", foreign, place, folders)).toBe(false);
        }
        expect(canDrop("collection", filed, "deck-folder", folders)).toBe(false);
        expect(canDrop("collection", moving, "deck-folder", folders)).toBe(false);
    });
});

describe("what a search leaves over", () => {
    const found = [collection("b", "row"), collection("c", null)];
    const folderOf = (entry: { folder: string | null }) => entry.folder;

    it("hides the folders with nothing found in or below them", () => {
        const tree = buildTree(folders, found, folderOf);

        expect(flattenTree(searchedTree(tree, true)).map((node) => node.folder.uuid)).toEqual(["shelf", "box", "row"]);
        expect(flattenTree(searchedTree(tree, false))).toHaveLength(4);
    });

    it("sorts the found onto their folders, those in none last", () => {
        const sections = byFolder(folders, found, folderOf);

        expect(sections.map((section) => section.node?.folder.uuid ?? null)).toEqual(["row", null]);
        expect(sections.flatMap((section) => section.entries)).toEqual(found);
    });
});
