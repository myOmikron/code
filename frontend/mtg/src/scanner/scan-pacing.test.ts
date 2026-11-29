import { describe, expect, it } from "vitest";
import { MAX_SCAN_DELAY_MS, scanDelay } from "./scan-pacing";
import { DEFAULT_SCANNER_TUNING } from "./scanner-tuning";

describe("live scanner pacing", () => {
    const pacing = DEFAULT_SCANNER_TUNING.pacing;

    it("does not pause while a present card is searched on a fast backend", () => {
        expect(scanDelay({ elapsedMs: 180, searching: true, fast: true }, pacing)).toBe(0);
        expect(scanDelay({ elapsedMs: 1500, searching: true, fast: true }, pacing)).toBe(0);
    });

    it("keeps the idle floor on an empty guide or after a recognised card", () => {
        expect(scanDelay({ elapsedMs: 60, searching: false, fast: true }, pacing)).toBe(250);
    });

    it("keeps the floor on the conservative path even while searching", () => {
        expect(scanDelay({ elapsedMs: 180, searching: true, fast: false }, pacing)).toBe(250);
    });

    it("waits half a slow step when not searching, up to the cap", () => {
        expect(scanDelay({ elapsedMs: 900, searching: true, fast: false }, pacing)).toBe(450);
        expect(scanDelay({ elapsedMs: 9000, searching: false, fast: true }, pacing)).toBe(MAX_SCAN_DELAY_MS);
    });

    it("follows the tuned pauses", () => {
        const tuned = { searchingMs: 40, idleMs: 500 };
        expect(scanDelay({ elapsedMs: 180, searching: true, fast: true }, tuned)).toBe(40);
        expect(scanDelay({ elapsedMs: 180, searching: false, fast: true }, tuned)).toBe(500);
    });
});
