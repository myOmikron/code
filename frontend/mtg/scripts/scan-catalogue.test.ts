import { describe, expect, it } from "vitest";
import { defaultFaces, imagePath, imageVersion, languageFace } from "./scan-catalogue";

const url = (id: string, side = "front") => `https://cards.scryfall.io/normal/${side}/a/b/${id}.jpg?1783910776`;

describe("scan catalogue", () => {
    it("reads the image version off the url", () => {
        expect(imageVersion(url("x"))).toBe("1783910776");
        expect(imageVersion("https://cards.scryfall.io/normal/front/a/b/x.jpg")).toBe("");
    });

    it("lists one face per image of a paper printing", () => {
        const single = { id: "s", lang: "en", games: ["paper"], name: "Bolt", image_uris: { normal: url("s") } };
        expect(defaultFaces(single).map((face) => [face.face, face.name, face.image])).toEqual([
            [0, "Bolt", imagePath("s", 0)],
        ]);
        expect(defaultFaces({ ...single, games: ["arena"] })).toEqual([]);

        const transform = {
            id: "t",
            lang: "ja",
            games: ["paper"],
            name: "Front // Back",
            card_faces: [
                { name: "Front", printed_name: "表", image_uris: { normal: url("t") } },
                { name: "Back", printed_name: "裏", image_uris: { normal: url("t", "back") } },
            ],
        };
        expect(defaultFaces(transform).map((face) => [face.face, face.name, face.printedName])).toEqual([
            [0, "Front", "表"],
            [1, "Back", "裏"],
        ]);
    });

    it("adds a foreign printing's front only when it is a real scan", () => {
        const card = {
            id: "j",
            lang: "de",
            name: "Lightning Bolt",
            printed_name: "Blitzschlag",
            image_status: "highres_scan",
            image_uris: { normal: url("j") },
        };
        expect(languageFace(card)).toMatchObject({ face: 0, printedName: "Blitzschlag", imageVersion: "1783910776" });
        expect(languageFace({ ...card, image_status: "placeholder" })).toBeNull();
        expect(languageFace({ ...card, image_status: "missing", image_uris: undefined })).toBeNull();
    });
});
