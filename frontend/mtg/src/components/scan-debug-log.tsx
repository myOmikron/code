import { Strong, Text } from "components";
import { useTranslation } from "react-i18next";
import { describeCheck, formatMeasure } from "src/scanner/scan-readout";
import type { FrameReadout } from "src/scanner/scan-readout";

/**
 * The properties for {@link ScanDebugLog}
 */
export type ScanDebugLogProps = {
    /** The recent frames, oldest first */
    log: FrameReadout[];
};

/** Stages of a frame in the order they run, as the readout names them. */
const STAGES = ["detect", "gate", "ocr", "embed", "search", "references", "verify"] as const;

/**
 * The agreement window, counted per key
 *
 * @param agreement the window after the frame
 * @returns e.g. `brb/99 x2 (name) · plst/USG-111 x1`
 */
function windowLine(agreement: NonNullable<FrameReadout["agreement"]>): string {
    const counted = new Map<string, { hits: number; named: boolean }>();
    for (const entry of agreement.entries) {
        const held = counted.get(entry.key);
        if (held) held.hits += 1;
        else counted.set(entry.key, { hits: 1, named: entry.named });
    }
    return [...counted].map(([key, { hits, named }]) => `${key} x${hits}${named ? " (name)" : ""}`).join(" · ");
}

/**
 * One frame of the log
 *
 * @returns the entry
 */
function Entry({ readout }: { readout: FrameReadout }) {
    const { gate, ocr, agreement, verification, timings } = readout;
    return (
        <li className="flex flex-col gap-0.5 py-2">
            <Strong className="font-mono text-xs">
                {`#${readout.sequence} · ${readout.stage} · ${readout.milliseconds.toFixed(0)} ms`}
                {readout.leader ? ` · ${readout.leader}` : ""}
            </Strong>
            <Text className="font-mono text-xs">
                {`detect ${readout.detection.pass} · area ${formatMeasure(readout.detection.areaFraction)}`}
            </Text>
            {gate ? (
                <Text className="font-mono text-xs">
                    {gate.checks.map((check, index) => (
                        <span
                            key={`${check.measure}-${index}`}
                            className={
                                !check.failed
                                    ? undefined
                                    : check.refuses
                                      ? "text-red-600 dark:text-red-400"
                                      : "text-amber-600 dark:text-amber-400"
                            }
                        >
                            {`${index > 0 ? " · " : ""}${describeCheck(check)}`}
                        </span>
                    ))}
                    {gate.elapsed > 0
                        ? ` · raw motion ${formatMeasure(gate.rawMotion)} over ${gate.elapsed.toFixed(0)} ms`
                        : ""}
                </Text>
            ) : null}
            {ocr.skipped ? <Text className="font-mono text-xs">{`ocr ${ocr.skipped}`}</Text> : null}
            {ocr.readings.map((reading) => (
                <Text key={reading.inset} className="font-mono text-xs">
                    {`ocr ${reading.inset} "${reading.text}" -> ${reading.name || "-"} (${reading.kind}${
                        reading.kind === "fuzzy" ? ` ${reading.distance}` : ""
                    })`}
                </Text>
            ))}
            {ocr.late ? <Text className="font-mono text-xs">{`ocr late -> ${ocr.resolved} (${ocr.kind})`}</Text> : null}
            {readout.path !== "none" ? <Text className="font-mono text-xs">{`path ${readout.path}`}</Text> : null}
            {agreement ? (
                <Text className="font-mono text-xs">
                    {`agree ${agreement.agreed ? "yes" : "no"} (${agreement.hits} of ${agreement.window}) · ${windowLine(agreement)}`}
                </Text>
            ) : null}
            {verification ? (
                <Text className="font-mono text-xs">
                    {`${readout.outcome} · `}
                    {verification.candidates
                        .map((candidate) => `${candidate.set}/${candidate.collectorNumber} ${candidate.inliers}`)
                        .join(" · ")}
                    {verification.preferred ? ` · pixels chose ${verification.preferred}` : ""}
                    {` · refs ${verification.references}`}
                </Text>
            ) : null}
            <Text className="font-mono text-xs">
                {STAGES.filter((stage) => timings[stage] > 0)
                    .map((stage) => `${stage} ${timings[stage].toFixed(0)}`)
                    .join(" · ")}
            </Text>
        </li>
    );
}

/**
 * The recent frames, newest first, stage by stage.
 *
 * @returns the log
 */
export function ScanDebugLog({ log }: ScanDebugLogProps) {
    const [t] = useTranslation("scan");
    if (log.length === 0) return <Text>{t("label.debug-log-empty")}</Text>;

    return (
        <div className="flex flex-col gap-2">
            <Text>{t("description.debug-log", { count: log.length })}</Text>
            <ol className="max-h-[60vh] divide-y divide-zinc-950/5 overflow-y-auto dark:divide-white/5">
                {[...log].reverse().map((readout) => (
                    <Entry key={readout.sequence} readout={readout} />
                ))}
            </ol>
        </div>
    );
}
