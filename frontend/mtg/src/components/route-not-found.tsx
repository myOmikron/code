import { MapIcon } from "@heroicons/react/20/solid";
import { EmptyState } from "components";
import { useTranslation } from "react-i18next";
import { PrimaryButton } from "src/components/primary-button";

/**
 * What the Classic layout shows on a URL it has no page for
 *
 * @returns the page, with a way on
 */
export function RouteNotFound() {
    const [tg] = useTranslation();
    return (
        <main className={"grid min-h-svh place-items-center px-5"}>
            <EmptyState
                variant={"bare"}
                icon={<MapIcon />}
                title={tg("heading.page-not-found")}
                description={tg("description.page-not-found")}
                action={<PrimaryButton href={"/home"}>{tg("button.to-home")}</PrimaryButton>}
            />
        </main>
    );
}
