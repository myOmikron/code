import { describe, expect, it } from "vitest";
import { oracleTagQuery } from "src/utils/oracle-tags";
import { QUERY_SYNTAX } from "src/utils/scryfall";

describe("oracleTagQuery", () => {
    it("asks for cards that carry every tag", () => {
        expect(oracleTagQuery(["spot-removal", "repeatable-removal"])).toBe(
            "otag:spot-removal otag:repeatable-removal",
        );
    });

    it("reads as query syntax to the card search", () => {
        expect(QUERY_SYNTAX.test(oracleTagQuery(["ramp"]))).toBe(true);
    });
});
