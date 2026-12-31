import { describe, expect, it } from "vitest";
import { collectionTail, firstPageTail, parseCollectionTail } from "src/workspace/collection/collection-tab-view";

describe("the URL of a collection's cards Tab", () => {
    it("reads what Classic links carry", () => {
        const tail = "?page=3&view=table&size=xs&sort=name&desc=true&group=set&q=sol%20ring&card=e1";
        expect(parseCollectionTail(tail)).toEqual({
            page: 3,
            view: "table",
            size: "xs",
            sort: "name",
            desc: true,
            group: "set",
            q: "sol ring",
            card: "e1",
        });
    });

    it("reads what Classic wrote as JSON strings", () => {
        expect(parseCollectionTail("?q=%222000%22&card=%2212e4%22")).toMatchObject({ q: "2000", card: "12e4" });
    });

    it("drops what it does not know, and starts on the first page", () => {
        expect(parseCollectionTail("?page=0&view=poster&sort=smell&q=")).toEqual({ page: 1 });
        expect(parseCollectionTail("")).toEqual({ page: 1 });
        expect(parseCollectionTail("?page=2.5")).toEqual({ page: 1 });
    });

    it("writes the same back, so that Classic reads it as well", () => {
        const view = parseCollectionTail("?page=2&sort=name&desc=false&q=bolt");
        expect(collectionTail(view)).toBe("?page=2&sort=name&desc=false&q=bolt");
        expect(collectionTail({ page: 1 })).toBe("");
        expect(parseCollectionTail(collectionTail({ page: 1, q: "2000" }))).toEqual({ page: 1, q: "2000" });
    });

    it("goes back to the first page with everything else as it was", () => {
        expect(firstPageTail("?page=2&sort=name&q=bolt")).toBe("?sort=name&q=bolt");
        expect(firstPageTail("?q=%22bolt%22")).toBe("?q=%22bolt%22");
    });
});
