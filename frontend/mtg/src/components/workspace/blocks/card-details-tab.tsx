import { IdentificationIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useTranslation } from "react-i18next";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useTabSubject, useWorkspaceState } from "src/context/workspace-context";
import { subjectKey } from "src/workspace/subjects";

/**
 * The card picked in the active deck or collection. Nothing can be picked yet, so it says how.
 *
 * @returns the view
 */
export function CardDetailsTab() {
    const [t] = useTranslation("workspace");
    const subject = useTabSubject();
    const name = useWorkspaceState((state) =>
        subject === null ? null : (state.subjects[subjectKey(subject)]?.name ?? null),
    );
    return (
        <TabScroll>
            {name !== null && (
                <p
                    className={
                        "truncate border-b border-zinc-950/5 px-4 py-2 text-xs font-medium text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                    }
                >
                    {name}
                </p>
            )}
            <EmptyState
                variant={"bare"}
                icon={<IdentificationIcon />}
                title={t("heading.no-card")}
                description={t("description.card-details-empty")}
            />
        </TabScroll>
    );
}
