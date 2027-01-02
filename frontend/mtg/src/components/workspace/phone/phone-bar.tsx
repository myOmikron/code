import { EllipsisHorizontalIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { UnreadDot } from "src/components/unread-dot";
import { useNavBadges } from "src/components/workspace/use-nav-badges";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { navigationBlocks } from "src/workspace/blocks";
import { layersOf } from "src/workspace/phone";

const ENTRIES = navigationBlocks().filter((block) => block.navigation.bar === true);

const IN_BAR = new Set(ENTRIES.map((block) => block.id));

/**
 * The bar at the bottom of a phone: the areas used most, everything else behind one entry, and the
 * Tab switcher with the number of open Tabs
 *
 * @returns the bar
 */
export function PhoneBar() {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store } = useWorkspace();
    const arrangement = useWorkspaceState((state) => state.arrangement);
    const overlay = useWorkspaceState((state) => state.overlay);
    const badges = useNavBadges();
    const { base } = layersOf({ arrangement, overlay });
    const shown = base === null ? null : arrangement.tabs[base].block;
    const count = Object.keys(arrangement.tabs).length;

    const entry = (key: string, label: string, icon: ReactNode, current: boolean, onClick: () => void) => (
        <button
            key={key}
            type={"button"}
            data-bar={key}
            aria-current={current ? "page" : undefined}
            onClick={onClick}
            className={clsx(
                "relative flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[0.625rem]/4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) landscape:h-10",
                current ? "font-medium text-(--color-accent)" : "text-zinc-600 dark:text-zinc-400",
            )}
        >
            {icon}
            <span className={"max-w-full truncate landscape:sr-only"}>{label}</span>
        </button>
    );

    return (
        <nav
            aria-label={t("accessibility.navigation")}
            className={
                "flex shrink-0 border-t border-zinc-950/10 bg-(--surface-muted) pb-[env(safe-area-inset-bottom)] dark:border-white/10"
            }
        >
            {ENTRIES.map((block) =>
                entry(
                    block.id,
                    block.id === "card-search" ? t("button.bar-search") : block.title(tg),
                    <span className={"relative"}>
                        <block.icon className={"size-5"} />
                        {badges[block.id] !== undefined && (
                            <span className={"absolute -top-1 left-3 flex"}>{badges[block.id]}</span>
                        )}
                    </span>,
                    shown === block.id && overlay === null,
                    () => {
                        store.setOverlay(null);
                        store.openBlock(block.id, { alone: true });
                    },
                ),
            )}
            {entry(
                "tabs",
                t("button.bar-tabs"),
                <span
                    className={
                        "flex size-5 items-center justify-center rounded-md border-2 border-current text-[0.625rem]/3 font-semibold tabular-nums"
                    }
                >
                    {count}
                </span>,
                overlay === "switcher",
                () => store.setOverlay(overlay === "switcher" ? null : "switcher"),
            )}
            {entry(
                "areas",
                t("button.bar-more"),
                <span className={"relative"}>
                    <EllipsisHorizontalIcon className={"size-5"} />
                    {Object.keys(badges).some((block) => !IN_BAR.has(block)) && (
                        <span className={"absolute -top-1 -right-2"}>
                            <UnreadDot label={t("accessibility.more-news")} />
                        </span>
                    )}
                </span>,
                overlay === "areas",
                () => store.setOverlay("areas"),
            )}
        </nav>
    );
}
