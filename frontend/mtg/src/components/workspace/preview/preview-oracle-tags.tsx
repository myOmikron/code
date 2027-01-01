import { useQuery } from "@tanstack/react-query";
import { Strong } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import { useSimilarSearch } from "src/context/similar-search-context";
import { oracleTagQuery } from "src/utils/oracle-tags";

/** How many tags show before the rest is asked for */
const SHOWN_AT_FIRST = 8;

/** The properties for {@link PreviewOracleTags} */
export type PreviewOracleTagsProps = {
    /** Scryfall's id of the printing, also the component's key */
    printing: string;
    /** Whether they may be asked for; what was read before shows anyway */
    wanted: boolean;
};

/**
 * What a card does as Oracle tags, each of which searches for the other cards that do the same
 *
 * @returns the tags, nothing for a card without any
 */
export function PreviewOracleTags({ printing, wanted }: PreviewOracleTagsProps) {
    const [t] = useTranslation("workspace-cards");
    const search = useSimilarSearch();
    const [all, setAll] = useState(false);
    const { data: tags = [] } = useQuery({
        queryKey: ["oracle-tags", printing],
        queryFn: async () => (await Api.printings.oracleTagsQuietly(printing)).tags,
        enabled: wanted,
        staleTime: Infinity,
        retry: false,
    });
    if (tags.length === 0) return null;
    const shown = all ? tags : tags.slice(0, SHOWN_AT_FIRST);
    return (
        <div data-oracle-tags={true} className={"flex flex-col gap-1.5"}>
            <Strong className={"text-xs"}>{t("label.card-does")}</Strong>
            <div className={"flex flex-wrap gap-1.5"}>
                {shown.map(({ slug, label, description }) => (
                    <button
                        key={slug}
                        type={"button"}
                        title={description ?? undefined}
                        aria-label={t("accessibility.search-same-tag", { label })}
                        onClick={() => search?.(oracleTagQuery([slug]))}
                        className={
                            "rounded-(--radius-pill) px-2 py-0.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-950/10 transition ring-inset hover:bg-lime-400/15 dark:text-zinc-300 dark:ring-white/15"
                        }
                    >
                        {label}
                    </button>
                ))}
                {shown.length < tags.length && (
                    <button
                        type={"button"}
                        onClick={() => setAll(true)}
                        className={
                            "px-1 py-0.5 text-xs font-medium text-zinc-500 underline underline-offset-2 dark:text-zinc-400"
                        }
                    >
                        {t("button.more-oracle-tags", { count: tags.length - shown.length })}
                    </button>
                )}
            </div>
        </div>
    );
}
