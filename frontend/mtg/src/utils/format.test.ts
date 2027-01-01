import { describe, expect, it } from "vitest";
import {
    formatChance,
    formatChange,
    formatCount,
    formatDecimal,
    formatDuration,
    formatExpected,
} from "src/utils/format";

describe("formatDuration", () => {
    it("shows short runs in milliseconds", () => {
        expect(formatDuration(0)).toBe("0 ms");
        expect(formatDuration(850)).toBe("850 ms");
    });

    it("shows runs under a minute in seconds with one decimal", () => {
        expect(formatDuration(1_000)).toBe("1,0 s");
        expect(formatDuration(42_340)).toBe("42,3 s");
    });

    it("shows longer runs in minutes and seconds", () => {
        expect(formatDuration(60_000)).toBe("1 min 0 s");
        expect(formatDuration(754_900)).toBe("12 min 34 s");
    });

    it("shows runs of an hour or more in hours and minutes", () => {
        expect(formatDuration(3_600_000)).toBe("1 h 0 min");
        expect(formatDuration(5_520_000)).toBe("1 h 32 min");
    });
});

describe("formatCount", () => {
    it("groups the thousands of a large collection", () => {
        expect(formatCount(812)).toBe("812");
        expect(formatCount(20_140)).toBe("20.140");
    });
});

describe("numbers in the language of the app", () => {
    const inBoth = (format: (language: string) => string) => ["de", "en"].map(format);

    it("writes percentages with the decimal sign of the language", () => {
        expect(inBoth((language) => formatChance(0.002, language))).toEqual(["0,2\u00a0%", "0.2%"]);
        expect(inBoth((language) => formatChance(0.4249, language))).toEqual(["42\u00a0%", "42%"]);
        expect(inBoth((language) => formatChance(0, language))).toEqual(["0\u00a0%", "0%"]);
        expect(inBoth((language) => formatChange(0.125, language))).toEqual(["+12,5\u00a0%", "+12.5%"]);
    });

    it("writes decimals the same way", () => {
        expect(inBoth((language) => formatDecimal(3.6, 2, language))).toEqual(["3,60", "3.60"]);
        expect(inBoth((language) => formatExpected(2.84, language))).toEqual(["2,8", "2.8"]);
    });

    it("leaves the Classic layout as it is where no language is named", () => {
        expect([formatChance(0.002), formatChance(0.4249), formatChange(0.125), formatExpected(2.84)]).toEqual([
            "0.2 %",
            "42 %",
            "+12,5\u00a0%",
            "2,8",
        ]);
    });
});
