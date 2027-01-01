import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Button, Subheading, Text } from "components";
import { Suspense, lazy, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { OracleTagResponse } from "src/api/generated";
import { useSimilarSearch } from "src/context/similar-search-context";
import { oracleTagQuery } from "src/utils/oracle-tags";

const SimilarCardsDialog = lazy(async () => ({
    default: (await import("src/components/similar-cards-dialog")).SimilarCardsDialog,
}));

/** How many tags show before the rest is asked for */
const SHOWN_AT_FIRST = 8;

/** The properties for {@link SimilarCards} */
export type SimilarCardsProps = {
    /** Scryfall's id of the printing whose card is compared, also the component's key */
    printing: string;
    /** Runs the search elsewhere; left out, a Workspace Tab runs it in another one, and a dialog opens anywhere else */
    onSearch?: (query: string) => void;
    /** Additional CSS classes */
    className?: string;
};

/**
 * What a card does as Oracle tags to pick from, and the search for other cards that do the same.
 * Draws nothing for a card without tags.
 *
 * @returns the section
 */
export function SimilarCards({ printing, onSearch, className }: SimilarCardsProps) {
    const [t] = useTranslation("collection");
    const [tags, setTags] = useState<Array<OracleTagResponse>>([]);
    const [picked, setPicked] = useState<Array<string>>([]);
    const [all, setAll] = useState(false);
    const elsewhere = useSimilarSearch();
    const [query, setQuery] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        void Api.printings
            .oracleTagsQuietly(printing)
            .then((answer) => {
                if (!cancelled) setTags(answer.tags);
            })
            .catch((error: unknown) => console.warn("oracle tags could not be read", error));
        return () => {
            cancelled = true;
        };
    }, [printing]);

    if (tags.length === 0) return null;

    const shown = all ? tags : tags.slice(0, SHOWN_AT_FIRST);
    const search = onSearch ?? elsewhere ?? setQuery;

    return (
        <section className={clsx("flex flex-col gap-3", className)}>
            <div>
                <Subheading level={3}>{t("heading.similar-cards")}</Subheading>
                <Text className={"text-xs"}>{t("description.similar-cards")}</Text>
            </div>
            <div className={"flex flex-wrap gap-2"}>
                {shown.map(({ slug, label, description }) => {
                    const on = picked.includes(slug);
                    return (
                        <button
                            key={slug}
                            type={"button"}
                            aria-pressed={on}
                            title={description ?? undefined}
                            onClick={() => setPicked(on ? picked.filter((other) => other !== slug) : [...picked, slug])}
                            className={clsx(
                                "rounded-(--radius-pill) px-2.5 py-1 text-xs font-medium ring-1 transition ring-inset",
                                on
                                    ? "bg-(--color-brand-600)/10 text-(--color-brand-700) ring-(--color-brand-600)/20 dark:text-(--color-brand-300) dark:ring-(--color-brand-400)/25"
                                    : "text-zinc-600 ring-zinc-950/10 hover:bg-zinc-950/5 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-white/5",
                            )}
                        >
                            {label}
                        </button>
                    );
                })}
                {shown.length < tags.length && (
                    <button
                        type={"button"}
                        onClick={() => setAll(true)}
                        className={
                            "px-1 py-1 text-xs font-medium text-zinc-500 underline underline-offset-2 dark:text-zinc-400"
                        }
                    >
                        {t("button.more-oracle-tags", { count: tags.length - shown.length })}
                    </button>
                )}
            </div>
            <Button
                outline
                className={"self-start"}
                disabled={picked.length === 0}
                onClick={() => search(oracleTagQuery(picked))}
            >
                <MagnifyingGlassIcon />
                {t("button.search-similar")}
            </Button>
            {query !== null && (
                <Suspense>
                    <SimilarCardsDialog query={query} onClose={() => setQuery(null)} />
                </Suspense>
            )}
        </section>
    );
}
