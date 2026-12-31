import { useState } from "react";
import { useLog } from "./log";

const CHECKS = [
    "Drag a Tab by touch into the other Tab group",
    "Drag a Tab by touch to split a Tab group",
    "Drag a Tab by touch onto the left, right and bottom edge",
    "Swipe the tab strip: it scrolls, no Tab moves",
    "Swipe the card list: it scrolls, no Tab moves",
    "Tapping Tabs, buttons and cards works",
    "Long press on a Tab opens its menu, and dragging still works",
    "Drag a splitter by touch, in the middle and at an edge",
    "Tap to collapse and expand the left, right and bottom edge",
    "After dragging a Tab: note, filter, scroll position, taps and an 8 s request are all kept",
    "Behind another Tab and in a collapsed edge for a while: the same five are kept",
    "Tapping between Tabs and cards changes the URL at the top, and the back button returns",
    "One tap on a deck in the explorer opens a preview, the next deck replaces it, a double tap keeps it",
    "Undo and redo bring moved and closed Tabs back",
    "Save, reload the page, Load: Tabs, splits and sizes are back",
    "After rotating the device everything is still reachable",
];

export function Checklist({ library }: { library: string }) {
    const [results, setResults] = useState<Record<string, string>>({});
    const lines = useLog();
    const report = [
        `### ${library}`,
        "",
        navigator.userAgent,
        `${innerWidth} x ${innerHeight}, ${navigator.maxTouchPoints} touch points`,
        "",
        ...CHECKS.map((check) => `- ${results[check] ?? "not tried"}: ${check}`),
        "",
        "```",
        ...lines.slice(-60),
        "```",
    ].join("\n");
    return (
        <div className={"absolute inset-0 z-50 overflow-auto bg-white p-3 text-sm dark:bg-zinc-900"}>
            <h2 className={"mb-2 font-bold"}>Try on the device, then copy the text at the end into #770</h2>
            {CHECKS.map((check) => (
                <div
                    key={check}
                    className={"flex items-center gap-2 border-b border-zinc-300 py-1 dark:border-zinc-700"}
                >
                    <span className={"flex-1"}>{check}</span>
                    {["works", "fails"].map((result) => (
                        <button
                            key={result}
                            className={`rounded px-3 py-2 ${results[check] === result ? "bg-lime-500" : "bg-zinc-200 dark:bg-zinc-700"}`}
                            onClick={() => setResults({ ...results, [check]: result })}
                        >
                            {result}
                        </button>
                    ))}
                </div>
            ))}
            <textarea
                readOnly
                className={"mt-3 h-64 w-full border border-zinc-400 p-2 font-mono text-xs dark:border-zinc-600"}
                value={report}
                onFocus={(event) => event.target.select()}
            />
        </div>
    );
}
