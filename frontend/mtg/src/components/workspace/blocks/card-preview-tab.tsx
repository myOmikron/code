import { EyeIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { PreviewedDeckCard, PreviewedPrinting, PreviewedStack } from "src/components/workspace/preview/previewed-entry";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";

/**
 * The card that was touched last in any Tab, and the commander of the active deck until then
 *
 * @returns the view
 */
export function CardPreviewTab() {
    const [t] = useTranslation("workspace-cards");
    const { preview } = useWorkspace();
    const touched = useSyncExternalStore(preview.subscribe, preview.getTouched);
    const deck = useWorkspaceState(({ actives }) => (actives.last === "deck" ? actives.deck : null));
    const empty = (
        <EmptyState
            variant={"bare"}
            icon={<EyeIcon />}
            title={t("heading.no-preview")}
            description={t("description.card-preview-empty")}
        />
    );
    return (
        <TabScroll>
            {touched?.from === "printing" ? (
                <PreviewedPrinting printing={touched.printing} flipped={touched.flipped} />
            ) : touched?.subject.kind === "collection" ? (
                <PreviewedStack touched={touched} empty={empty} />
            ) : touched !== null ? (
                <PreviewedDeckCard subject={touched.subject} touched={touched} empty={empty} />
            ) : deck !== null ? (
                <PreviewedDeckCard subject={deck} touched={null} empty={empty} />
            ) : (
                empty
            )}
        </TabScroll>
    );
}
