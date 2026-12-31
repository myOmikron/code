import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useTabShape } from "src/components/workspace/tab-shaped";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { useTabView } from "src/context/workspace-context";
import type { TabShape } from "src/workspace/tab-shape";

/** How many sections of a narrow Tab are open until the reader folds or opens some */
const OPEN_AT_FIRST = 4;

/** How the sections lie in each shape */
const LAYOUTS: Record<TabShape, string> = {
    flat: "flex h-full gap-3 p-3",
    narrow: "flex flex-col divide-y divide-zinc-950/5 dark:divide-white/10",
    large: "grid grid-cols-2 gap-3 p-3 @4xl:grid-cols-3 @4xl:gap-4 @4xl:p-4 @7xl:grid-cols-4",
};

/**
 * The room a section takes in a large Tab: one place, two side by side for a long list, the whole
 * width, or several places for the chart that matters most
 */
export type StatSectionSize = "normal" | "wide" | "band" | "big";

/** One section of the statistics */
export type StatSection = {
    /** Tells it apart, also in what the Tab remembers */
    id: string;
    /** The room it takes in a large Tab, one place by default */
    size?: StatSectionSize;
    /** A `StatPanel`, or what renders one or nothing */
    content: ReactNode;
};

/** What a section knows about where it lies */
export type StatPlace = {
    /** The shape of the Tab */
    shape: TabShape;
    /** The room it takes in a large Tab */
    size: StatSectionSize;
    /** Whether its content shows */
    open: boolean;
    /** Folds or opens it, `null` in a shape that has no folding */
    toggle: (() => void) | null;
};

const StatPlaceContext = createContext<StatPlace | null>(null);

/** @returns where the section around the component lies */
export function useStatPlace(): StatPlace {
    const place = useContext(StatPlaceContext);
    if (place === null) throw new Error("useStatPlace must be used inside a section of StatSections");
    return place;
}

/** The properties for {@link StatSections} */
export type StatSectionsProps = {
    /** What the statistics are about: what is folded is remembered for each */
    name: string;
    /** The sections, the most telling ones first, `false` for one with nothing to show */
    sections: Array<StatSection | false>;
};

/**
 * Lays out statistics in the shape of their Tab: one row that fills the height, a stack of sections
 * that fold, or an overview. The Tab has to be a `TabShaped`.
 *
 * @returns the sections
 */
export function StatSections({ name, sections }: StatSectionsProps) {
    const shape = useTabShape();
    const shown = sections.filter((section) => section !== false);

    return (
        <div className={"flex h-full flex-col"}>
            {shape !== "flat" && <TabSubjectLine />}
            <TabScroll key={shape} name={shape} sideways={shape === "flat"} className={"flex-1"}>
                <div className={LAYOUTS[shape]}>
                    {shown.map((section, index) => (
                        <PlacedSection
                            key={section.id}
                            section={section}
                            memory={`section:${name}:${section.id}`}
                            openAtFirst={index < OPEN_AT_FIRST}
                        />
                    ))}
                </div>
            </TabScroll>
        </div>
    );
}

/** The properties for {@link PlacedSection} */
type PlacedSectionProps = {
    /** The section */
    section: StatSection;
    /** What the Tab remembers under whether it is folded */
    memory: string;
    /** Whether it is open until the reader folds it */
    openAtFirst: boolean;
};

/**
 * Tells a section where it lies, and remembers whether it is folded
 *
 * @returns the section
 */
function PlacedSection({ section, memory, openAtFirst }: PlacedSectionProps) {
    const shape = useTabShape();
    const [unfolded, setUnfolded] = useTabView(memory, openAtFirst);
    const folds = shape === "narrow";
    const place: StatPlace = {
        shape,
        size: section.size ?? "normal",
        open: !folds || unfolded,
        toggle: folds ? () => setUnfolded(!unfolded) : null,
    };
    return <StatPlaceContext.Provider value={place}>{section.content}</StatPlaceContext.Provider>;
}
