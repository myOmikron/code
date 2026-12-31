import clsx from "clsx";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { StatPanel } from "src/components/workspace/statistics/stat-panel";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";
import { useFittingRows } from "src/components/workspace/statistics/use-fitting-rows";
import { useTabSubjectName } from "src/components/workspace/tab-subject-line";
import type { TabShape } from "src/workspace/tab-shape";

/** How the numbers lie in each shape */
const LAYOUTS: Record<TabShape, string> = {
    flat: "min-h-0 flex-1 grid-flow-col content-start gap-x-6 gap-y-3",
    narrow: "grid-cols-2 gap-3",
    large: "grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-6 gap-y-3",
};

/** The height of a number with its label and the gap below it, in pixels */
const ROW = 56;

/** One headline number */
export type StatFigure = {
    /** What it says */
    label: string;
    /** The number as printed */
    value: string | number;
};

/** The properties for {@link StatFigures} */
export type StatFiguresProps = {
    /** The numbers, the most telling one first */
    figures: Array<StatFigure>;
    /** What has to be known about them */
    note?: string;
};

/**
 * The headline numbers. In a flat Tab, which has no line for it, they stand under the name of the
 * deck or collection.
 *
 * @returns the section
 */
export function StatFigures({ figures, note }: StatFiguresProps) {
    const [tg] = useTranslation();
    const { shape } = useStatPlace();
    const name = useTabSubjectName();
    const area = useRef<HTMLDListElement>(null);
    const rows = Math.min(2, useFittingRows(area, ROW, -12));
    return (
        <StatPanel title={tg("heading.key-figures")} caption={shape === "flat" ? name : null}>
            <dl
                ref={area}
                className={clsx("grid", LAYOUTS[shape])}
                style={shape === "flat" ? { gridTemplateRows: `repeat(${rows}, auto)` } : undefined}
            >
                {figures.map(({ label, value }) => (
                    <div key={label} className={"min-w-0"}>
                        <dt className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>{label}</dt>
                        <dd
                            className={clsx(
                                "font-semibold whitespace-nowrap text-zinc-950 dark:text-white",
                                shape === "large" ? "text-2xl/8" : "text-lg/7",
                            )}
                        >
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
            {note !== undefined && <p className={"text-xs text-zinc-500 dark:text-zinc-400"}>{note}</p>}
        </StatPanel>
    );
}
