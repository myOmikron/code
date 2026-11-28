import { describe, expect, it } from "vitest";
import type { FrameReadout } from "src/scanner/scan-readout";
import { sanitizeTuning, withSetting } from "src/scanner/scanner-tuning";
import { scanFrameReport } from "./scan-frame-export";

describe("saved scan frame", () => {
    it("carries the saved frame's own readout, the log and the settings in effect", () => {
        const log = [{ sequence: 4 }, { sequence: 5 }] as FrameReadout[];
        const tuning = withSetting(sanitizeTuning({}), { group: "agreement", key: "key" }, "name");
        const report = scanFrameReport({
            sequence: 5,
            frame: { width: 1280, height: 720 },
            log,
            tuning,
            status: null,
            now: new Date("2026-11-28T10:00:00Z"),
        });
        expect(report.readout).toBe(log[1]);
        expect(report.log).toBe(log);
        expect(report.tuning).toBe(tuning);
        expect(report.changed).toEqual({ agreement: { key: "name" } });
        expect(report.savedAt).toBe("2026-11-28T10:00:00.000Z");
        expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    });

    it("has no readout for a frame that was still being worked on", () => {
        const report = scanFrameReport({
            sequence: 6,
            frame: null,
            log: [{ sequence: 5 }] as FrameReadout[],
            tuning: sanitizeTuning({}),
            status: null,
            now: new Date(),
        });
        expect(report.readout).toBeNull();
    });
});
