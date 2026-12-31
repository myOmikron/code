import { InformationCircleIcon } from "@heroicons/react/20/solid";
import { Dropdown, DropdownButton, DropdownHeader, DropdownMenu } from "components";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** The properties for {@link StatPanel} */
export type StatPanelProps = {
    /** What it is about */
    title: string;
    /** What is being counted, one button away so that the numbers keep the room */
    hint?: string;
    /** What stands beside the title, e.g. a choice of splits */
    action?: ReactNode;
    /** Whether the numbers are being worked out again */
    busy?: boolean;
    /** The numbers */
    children: ReactNode;
};

/**
 * One group of numbers in the statistics Tab, sized to fit a low strip as well as a narrow column
 *
 * @returns the panel
 */
export function StatPanel({ title, hint, action, busy, children }: StatPanelProps) {
    const [t] = useTranslation("deck");
    return (
        <section
            aria-busy={busy}
            className={
                "flex min-w-0 flex-col gap-2 rounded-lg p-3 ring-1 ring-zinc-950/10 dark:bg-white/3 dark:ring-white/10"
            }
        >
            <div className={"flex flex-wrap items-center justify-between gap-x-3 gap-y-1"}>
                <h3 className={"flex min-w-0 items-center gap-1 text-xs/6 font-medium text-zinc-950 dark:text-white"}>
                    <span className={"truncate"}>{title}</span>
                    {hint !== undefined && (
                        <Dropdown>
                            <DropdownButton
                                as={"button"}
                                type={"button"}
                                aria-label={`${title}: ${t("accessibility.statistics-info")}`}
                                className={
                                    "text-zinc-400 hover:text-lime-700 dark:text-zinc-500 dark:hover:text-lime-300"
                                }
                            >
                                <InformationCircleIcon className={"size-4"} />
                            </DropdownButton>
                            <DropdownMenu anchor={"bottom start"} className={"max-w-72"}>
                                <DropdownHeader>
                                    <p className={"text-xs/5 font-normal text-zinc-500 dark:text-zinc-400"}>{hint}</p>
                                </DropdownHeader>
                            </DropdownMenu>
                        </Dropdown>
                    )}
                </h3>
                {action}
            </div>
            {children}
        </section>
    );
}
