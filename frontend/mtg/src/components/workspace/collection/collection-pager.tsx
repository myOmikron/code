import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Button, Text } from "components";
import { useTranslation } from "react-i18next";
import { pageWindow } from "src/utils/pagination";

/** The properties for {@link CollectionPager} */
export type CollectionPagerProps = {
    /** The page on show, counted from one */
    page: number;
    /** How many there are */
    pages: number;
    /** Goes to a page */
    onChange: (page: number) => void;
};

/**
 * Turns the pages of a collection
 *
 * @returns the pager, sized by the Tab; nothing where one page holds everything
 */
export function CollectionPager({ page, pages, onChange }: CollectionPagerProps) {
    const [t] = useTranslation("collection");
    if (pages < 2) return null;
    return (
        <nav
            aria-label={t("label.page-of", { page, pages })}
            className={"flex items-center justify-between gap-2 px-3 pb-4 @xl:px-4"}
        >
            <Button
                plain={true}
                disabled={page <= 1}
                aria-label={t("button.previous-page")}
                onClick={() => onChange(page - 1)}
            >
                <ChevronLeftIcon />
                <span className={"@max-lg:sr-only"}>{t("button.previous-page")}</span>
            </Button>
            <Text className={"text-xs/5! tabular-nums @2xl:hidden"}>{t("label.page-of", { page, pages })}</Text>
            <span className={"hidden items-center gap-1 @2xl:flex"}>
                {pageWindow(page, pages).map((entry, index) =>
                    entry === null ? (
                        <span
                            key={`gap-${index}`}
                            className={"w-6 text-center text-zinc-500 select-none dark:text-zinc-400"}
                        >
                            &hellip;
                        </span>
                    ) : (
                        <Button
                            key={entry}
                            plain={true}
                            aria-current={entry === page ? "page" : undefined}
                            className={clsx("min-w-9 tabular-nums", entry === page && "bg-zinc-950/5 dark:bg-white/10")}
                            onClick={() => onChange(entry)}
                        >
                            {String(entry)}
                        </Button>
                    ),
                )}
            </span>
            <Button
                plain={true}
                disabled={page >= pages}
                aria-label={t("button.next-page")}
                onClick={() => onChange(page + 1)}
            >
                <span className={"@max-lg:sr-only"}>{t("button.next-page")}</span>
                <ChevronRightIcon />
            </Button>
        </nav>
    );
}
