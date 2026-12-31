import { RectangleStackIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useTranslation } from "react-i18next";

/** @returns what a Tab about a deck shows while no deck is active */
export function NoActiveDeck() {
    const [t] = useTranslation("workspace");
    return (
        <EmptyState
            variant={"bare"}
            icon={<RectangleStackIcon />}
            title={t("heading.no-active-deck")}
            description={t("description.no-active-deck")}
        />
    );
}
