import { XMarkIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Button, Text } from "components";
import { useTranslation } from "react-i18next";
import type { TagLayoutProps } from "src/components/workspace/tags/tag-board";

/** The properties for {@link TagFilterBar} */
export type TagFilterBarProps = TagLayoutProps & {
    /** Whether its parts stand below each other, beside the tags */
    upright?: boolean;
};

/**
 * What choosing tags does, or the way to show every card again, and the way to the tag manager
 *
 * @returns the bar
 */
export function TagFilterBar({ groups, filtered, onClear, manage, upright = false }: TagFilterBarProps) {
    const [t] = useTranslation("deck");
    return (
        <div
            className={clsx(
                "flex gap-2",
                upright ? "flex-col items-start" : "min-h-9 flex-wrap items-center justify-between",
            )}
        >
            {filtered ? (
                <Button plain onClick={onClear}>
                    <XMarkIcon />
                    {t("button.clear-tag-filter")}
                </Button>
            ) : (
                <Text className={clsx("text-xs/5!", !upright && "min-w-0 flex-1 basis-40")}>
                    {groups.length === 0 ? t("label.no-tags") : t("description.tag-filter")}
                </Text>
            )}
            {manage}
        </div>
    );
}
