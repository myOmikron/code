import { ArrowTopRightOnSquareIcon } from "@heroicons/react/16/solid";
import { Button, EmptyState } from "components";
import { useTranslation } from "react-i18next";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useTabBlock, useWorkspace } from "src/context/workspace-context";

/**
 * Stands in for an area the Workspace does not have yet and links to its Classic page
 *
 * @returns the view
 */
export function MissingAreaTab() {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { url } = useWorkspace();
    const block = useTabBlock();
    const classic = block?.classic;
    if (block === undefined) return null;
    return (
        <TabScroll>
            <EmptyState
                variant={"bare"}
                icon={<block.icon />}
                title={block.title(tg)}
                description={
                    block.id === "card-search" ? t("description.missing-card-search") : t("description.missing-area")
                }
                action={
                    classic !== undefined && (
                        <Button outline={true} onClick={() => url.openClassic(classic)}>
                            <ArrowTopRightOnSquareIcon />
                            {t("button.open-classic")}
                        </Button>
                    )
                }
            />
        </TabScroll>
    );
}
