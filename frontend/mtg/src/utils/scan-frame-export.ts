//! Saves a live scanner frame with what the scanner made of it, for offline analysis.
import type { ScannerStatus } from "src/scanner/scan-client";
import type { FrameReadout } from "src/scanner/scan-readout";
import { tuningOverrides } from "src/scanner/scanner-tuning";
import type { ScannerTuning } from "src/scanner/scanner-tuning";

/** The JSON saved next to a frame. */
export type ScanFrameReport = {
    /** When the frame was saved, ISO 8601 */
    savedAt: string;
    /** The frame's readout sequence, 0 when no frame was available */
    sequence: number;
    /** The frame's pixel size, which the readout's coordinates refer to */
    frame: { width: number; height: number } | null;
    /** The saved frame's own readout, null when it was still being worked on */
    readout: FrameReadout | null;
    /** The recent frames, oldest first */
    log: FrameReadout[];
    /** Every setting in effect */
    tuning: ScannerTuning;
    /** Only the settings that differ from the defaults */
    changed: ReturnType<typeof tuningOverrides>;
    scanner: Pick<ScannerStatus, "model" | "backend" | "strategy" | "runtime"> | null;
    userAgent: string;
};

/**
 * Assembles the JSON for a saved frame
 *
 * @param input what is known about the frame
 * @param input.sequence the saved frame's readout sequence
 * @param input.frame the saved frame's size, null without one
 * @param input.log the recent readouts, oldest first
 * @param input.tuning the settings in effect
 * @param input.status what the scanner loaded
 * @param input.now when it was saved
 * @returns the report
 */
export function scanFrameReport(input: {
    sequence: number;
    frame: { width: number; height: number } | null;
    log: FrameReadout[];
    tuning: ScannerTuning;
    status: ScannerStatus | null;
    now: Date;
}): ScanFrameReport {
    const { status } = input;
    return {
        savedAt: input.now.toISOString(),
        sequence: input.sequence,
        frame: input.frame,
        readout: input.log.find((entry) => entry.sequence === input.sequence) ?? null,
        log: input.log,
        tuning: input.tuning,
        changed: tuningOverrides(input.tuning),
        scanner: status
            ? { model: status.model, backend: status.backend, strategy: status.strategy, runtime: status.runtime }
            : null,
        userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
    };
}

/**
 * Hands a blob to the browser as a download
 *
 * @param blob the file's content
 * @param name the file name
 */
function download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Downloads a frame as PNG and its report as JSON, under one name
 *
 * @param frame the frame as the worker saw it, null when there is none
 * @param report what the scanner made of it
 */
export async function downloadScanFrame(frame: ImageBitmap | null, report: ScanFrameReport): Promise<void> {
    const name = `scan-${report.savedAt.replace(/[:.]/g, "-")}-${report.sequence}`;
    if (frame) {
        const canvas = document.createElement("canvas");
        canvas.width = frame.width;
        canvas.height = frame.height;
        canvas.getContext("2d")?.drawImage(frame, 0, 0);
        const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (png) download(png, `${name}.png`);
    }
    download(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }), `${name}.json`);
}
