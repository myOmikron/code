import { ArrowLeftIcon } from "@heroicons/react/20/solid";
import { Button, Text } from "components";
import { useTranslation } from "react-i18next";
import { DeckTagsManager } from "src/components/deck-tags-manager";
import type { DeckTagsManagerProps } from "src/components/deck-tags-manager";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { TabSubjectLine } from "src/components/workspace/tab-subject-line";
import { useTabAutoFocus } from "src/context/workspace-context";

/** The properties for {@link TagManager} */
export type TagManagerProps = Omit<DeckTagsManagerProps, "autoFocus"> & {
    /** Goes back to the tags and their cards */
    onClose: () => void;
};

/**
 * The tag manager in the place of the tags of a Tab
 *
 * @returns the manager
 */
export function TagManager({ onClose, ...manager }: TagManagerProps) {
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const autoFocus = useTabAutoFocus();
    return (
        <div data-tag-manager={true} className={"flex h-full flex-col"}>
            <TabSubjectLine />
            <TabScroll name={"manager"} className={"flex-1"}>
                <div className={"flex max-w-2xl flex-col gap-4 p-4"}>
                    <div className={"flex flex-wrap items-center justify-between gap-2"}>
                        <h2 className={"text-base/6 font-semibold text-zinc-950 dark:text-white"}>
                            {tg("button.manage-tags")}
                        </h2>
                        <Button outline={true} onClick={onClose}>
                            <ArrowLeftIcon />
                            {tg("button.back")}
                        </Button>
                    </div>
                    <Text className={"text-xs"}>{t("description.tags")}</Text>
                    <DeckTagsManager {...manager} autoFocus={autoFocus} />
                </div>
            </TabScroll>
        </div>
    );
}
