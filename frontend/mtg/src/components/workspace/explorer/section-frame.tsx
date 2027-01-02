import { ChevronRightIcon, PlusIcon } from "@heroicons/react/20/solid";
import { Button, Skeleton } from "components";
import clsx from "clsx";
import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SectionIdProvider, useExplorer, useRowMark } from "src/components/workspace/explorer/explorer-context";
import type { SectionKeys } from "src/components/workspace/explorer/explorer-context";
import { SectionButton } from "src/components/workspace/explorer/section-button";
import type { DropTarget } from "src/utils/folder-drag";
import { sectionKey } from "src/workspace/explorer/section";

/** The part of a query a section waits for */
export type SectionRead = {
    /** What was read, `undefined` until then */
    data: unknown;
    /** Whether the last try failed */
    isError: boolean;
    /** Reads it again */
    refetch: () => unknown;
};

/** The properties for {@link SectionFrame} */
export type SectionFrameProps = {
    /** The section, as it is declared in `src/workspace/explorer/sections/` */
    id: string;
    /** What its heading says */
    label: string;
    /** A figure beside the heading, e.g. a total value */
    info?: ReactNode;
    /** Makes a new one, offered by the heading, by an empty section and by the key A */
    create: {
        /** What it is called */
        label: string;
        /** Whether that is not possible right now */
        disabled?: boolean;
        /** Asks for it */
        run: () => void;
    };
    /** Further {@link SectionButton}s of the heading, in front of the one for a new one */
    buttons?: ReactNode;
    /** The queries it needs; its rows show once all of them have data */
    reads: Array<SectionRead>;
    /** How many things the search leaves, and while there is none how many there are; folders do not count */
    hits: number;
    /** What an empty section says */
    hint: string;
    /** What the keys do with a row */
    actionsOf: SectionKeys["actionsOf"];
    /** Whether one of its menus or dialogs is open */
    busy: boolean;
    /** Takes what is dropped anywhere in the section */
    target?: DropTarget;
    /** What stays in view at its lower end */
    footer?: ReactNode;
    /** Its rows, as list items */
    children: ReactNode;
};

/**
 * What every section of the Explorer has in common: a heading that stays in view and folds it shut,
 * what stands in for its rows while they are read, where they cannot be and where there are none, and
 * the way for the search and the keys of the Explorer to reach it
 *
 * @returns the section, nothing while a search leaves none of it
 */
export function SectionFrame({
    id,
    label,
    info,
    create,
    buttons,
    reads,
    hits,
    hint,
    actionsOf,
    busy,
    target,
    footer,
    children,
}: SectionFrameProps) {
    const { search, report, connect } = useExplorer();
    const missing = reads.filter((read) => read.data === undefined);
    const state = missing.length === 0 ? "ready" : missing.some((read) => read.isError) ? "failed" : "loading";
    const possible = state === "ready" && create.disabled !== true;

    useLayoutEffect(() => {
        if (state !== "loading") return report(id, state === "ready" ? hits : null);
    }, [report, id, state, hits]);
    useLayoutEffect(() => connect(id, { create: possible ? create.run : undefined, actionsOf, busy }));

    if (state === "ready" && search.active && hits === 0) return null;
    return (
        <SectionIdProvider value={id}>
            <section {...target} data-section={id} aria-label={label} className={"pb-3"}>
                <SectionHeading id={id} label={label} info={info}>
                    {state === "ready" && buttons}
                    <SectionButton icon={PlusIcon} label={create.label} disabled={!possible} onClick={create.run} />
                </SectionHeading>
                <SectionBody id={id}>
                    {state === "loading" && (
                        <div className={"flex flex-col gap-2.5 px-3 py-2"} aria-busy={true}>
                            <Skeleton variant={"text"} />
                            <Skeleton variant={"text"} width={"70%"} />
                            <Skeleton variant={"text"} width={"85%"} />
                        </div>
                    )}
                    {state === "failed" && (
                        <Unreadable
                            onRetry={() => {
                                for (const read of missing) void read.refetch();
                            }}
                        />
                    )}
                    {state === "ready" && <ul className={"flex flex-col px-1"}>{children}</ul>}
                    {state === "ready" && hits === 0 && (
                        <div className={"flex flex-col items-start gap-2 px-3 py-2"}>
                            <p className={"text-sm text-zinc-500 dark:text-zinc-400"}>{hint}</p>
                            <Button outline={true} disabled={!possible} onClick={create.run}>
                                <PlusIcon />
                                {create.label}
                            </Button>
                        </div>
                    )}
                </SectionBody>
                {footer != null && <div className={"sticky bottom-0 z-10 bg-(--surface-card)"}>{footer}</div>}
            </section>
        </SectionIdProvider>
    );
}

/** The properties for {@link SectionHeading} */
type SectionHeadingProps = Pick<SectionFrameProps, "id" | "label" | "info"> & {
    /** Its buttons */
    children: ReactNode;
};

/**
 * The heading of a section, in view for as long as the section is
 *
 * @returns the heading
 */
function SectionHeading({ id, label, info, children }: SectionHeadingProps) {
    const { isOpen, toggle } = useExplorer();
    const key = sectionKey(id);
    const open = isOpen(key);
    const { marked, handlers } = useRowMark(key);
    return (
        <header
            {...handlers}
            className={
                "sticky top-0 z-10 flex items-center gap-0.5 border-b border-zinc-950/10 bg-(--surface-card) px-1 py-0.5 dark:border-white/10"
            }
        >
            <h2 className={"min-w-0 flex-1"}>
                <button
                    type={"button"}
                    aria-expanded={open}
                    onClick={() => toggle(key)}
                    className={clsx(
                        "flex w-full items-center gap-1 rounded-(--radius-control) py-1 pr-2 pl-0.5 text-left text-sm font-semibold text-zinc-950 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:text-white",
                        marked && "bg-lime-400/15",
                    )}
                >
                    <ChevronRightIcon className={clsx("size-5 shrink-0 transition-transform", open && "rotate-90")} />
                    <span className={"min-w-0 flex-1 truncate"}>{label}</span>
                    {info != null && (
                        <span className={"text-xs font-normal text-zinc-500 tabular-nums dark:text-zinc-400"}>
                            {info}
                        </span>
                    )}
                </button>
            </h2>
            {children}
        </header>
    );
}

/** The properties for {@link SectionBody} */
type SectionBodyProps = {
    /** The section */
    id: string;
    /** What lies below its heading */
    children: ReactNode;
};

/**
 * What lies below the heading of a section
 *
 * @returns it, nothing while the section is folded shut
 */
function SectionBody({ id, children }: SectionBodyProps) {
    const { isOpen } = useExplorer();
    return isOpen(sectionKey(id)) ? <div className={"pt-1"}>{children}</div> : null;
}

/** The properties for {@link Unreadable} */
type UnreadableProps = {
    /** Reads it again */
    onRetry: () => void;
};

/**
 * What stands in for the rows of a section that could not be read
 *
 * @returns the message with another try
 */
function Unreadable({ onRetry }: UnreadableProps) {
    const [t] = useTranslation("workspace-explorer");
    const [tg] = useTranslation();
    return (
        <div role={"alert"} className={"flex flex-col items-start gap-2 px-3 py-2"}>
            <p className={"text-sm text-zinc-500 dark:text-zinc-400"}>{t("description.section-unreadable")}</p>
            <Button outline={true} onClick={onRetry}>
                {tg("button.try-again")}
            </Button>
        </div>
    );
}
