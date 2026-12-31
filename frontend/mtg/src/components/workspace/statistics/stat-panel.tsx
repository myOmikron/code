import { ChevronRightIcon, InformationCircleIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Dropdown, DropdownButton, DropdownHeader, DropdownMenu } from "components";
import { useId } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useStatPlace } from "src/components/workspace/statistics/stat-sections";

/** The properties for {@link StatPanel} */
export type StatPanelProps = {
    /** What it is about */
    title: string;
    /** What stands above it where nothing folds, for numbers that need no heading; `null` for nothing */
    caption?: string | null;
    /** What is being counted, one button away so that the numbers keep the room */
    hint?: string;
    /** What stands beside the title, e.g. a choice of splits */
    action?: ReactNode;
    /** Whether the numbers are being worked out again */
    busy?: boolean;
    /** The numbers */
    children: ReactNode;
};

/** The properties for {@link StatHint} */
type StatHintProps = Required<Pick<StatPanelProps, "title" | "hint">>;

/**
 * What is being counted, behind a button
 *
 * @returns the button
 */
function StatHint({ title, hint }: StatHintProps) {
    const [t] = useTranslation("workspace");
    return (
        <Dropdown>
            <DropdownButton
                as={"button"}
                type={"button"}
                aria-label={`${title}: ${t("accessibility.statistics-info")}`}
                className={"text-zinc-400 hover:text-lime-700 dark:text-zinc-500 dark:hover:text-lime-300"}
            >
                <InformationCircleIcon className={"size-4"} />
            </DropdownButton>
            <DropdownMenu anchor={"bottom start"} className={"max-w-72"}>
                <DropdownHeader>
                    <p className={"text-xs/5 font-normal text-zinc-500 dark:text-zinc-400"}>{hint}</p>
                </DropdownHeader>
            </DropdownMenu>
        </Dropdown>
    );
}

/**
 * One section of the statistics Tab: a card that fills the height of a flat Tab or its place in a
 * large one, or a part of a narrow one that folds
 *
 * @returns the section
 */
export function StatPanel({ title, caption = title, hint, action, busy, children }: StatPanelProps) {
    const { shape, size, open, toggle } = useStatPlace();
    const body = useId();

    if (toggle !== null) {
        return (
            <section aria-busy={busy}>
                <div className={"flex flex-wrap items-center gap-x-2 pr-3"}>
                    <h3 className={"min-w-0 flex-auto text-xs/6 font-medium text-zinc-950 dark:text-white"}>
                        <button
                            type={"button"}
                            aria-expanded={open}
                            aria-controls={open ? body : undefined}
                            onClick={toggle}
                            className={
                                "flex w-full items-center gap-1.5 py-2 pl-2 text-left hover:text-lime-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:hover:text-lime-300"
                            }
                        >
                            <ChevronRightIcon
                                aria-hidden={true}
                                className={clsx(
                                    "size-4 shrink-0 text-zinc-400 transition-transform motion-reduce:transition-none dark:text-zinc-500",
                                    open && "rotate-90",
                                )}
                            />
                            <span className={"truncate"}>{title}</span>
                        </button>
                    </h3>
                    {open && action}
                    {open && hint !== undefined && <StatHint title={title} hint={hint} />}
                </div>
                {open && (
                    <div id={body} className={"flex flex-col gap-2 px-3 pb-3"}>
                        {children}
                    </div>
                )}
            </section>
        );
    }

    const flat = shape === "flat";
    return (
        <section
            aria-busy={busy}
            aria-label={title}
            className={clsx(
                "flex min-w-0 flex-col gap-2 rounded-lg p-3 ring-1 ring-zinc-950/10 dark:bg-white/3 dark:ring-white/10",
                flat && "h-full shrink-0",
                !flat && size === "band" && "col-span-full",
                !flat && size === "wide" && "col-span-2",
                !flat && size === "big" && "col-span-2 @4xl:row-span-2",
            )}
        >
            {(caption !== null || action !== undefined) && (
                <div
                    className={clsx("flex shrink-0 items-center justify-between gap-x-4 gap-y-1", !flat && "flex-wrap")}
                >
                    <h3
                        className={clsx(
                            "flex min-w-0 items-center gap-1 text-xs/6 font-medium text-zinc-950 dark:text-white",
                            flat && "whitespace-nowrap",
                        )}
                    >
                        <span className={"truncate"}>{caption}</span>
                        {hint !== undefined && <StatHint title={title} hint={hint} />}
                    </h3>
                    {action}
                </div>
            )}
            {flat ? <div className={"flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"}>{children}</div> : children}
        </section>
    );
}
