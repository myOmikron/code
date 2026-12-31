import { CommandLineIcon } from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import type { ContextMenuItem, ContextMenuSection } from "src/components/context-menu";
import { useFrameActions } from "src/components/workspace/use-frame-actions";
import type { FrameAction, FrameDialogs } from "src/components/workspace/use-frame-actions";
import { useNavBadges } from "src/components/workspace/use-nav-badges";
import { useWorkspace } from "src/context/workspace-context";
import { navigationBlocks } from "src/workspace/blocks";

const ENTRIES = navigationBlocks().filter((block) => block.navigation.bar !== true);

/**
 * Everything of the navigation that has no place in the bar of a phone
 *
 * @param dialogs what the frame opens by itself
 *
 * @returns the lines of the menu
 */
export function useAreasMenu(dialogs: FrameDialogs): Array<ContextMenuSection> {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account } = useWorkspace();
    const badges = useNavBadges();
    const { areas, classic, undo, reset, profile, help, report, legal, logout } = useFrameActions(dialogs);

    const line = ({ id, label, icon: Icon, disabled, run }: FrameAction): ContextMenuItem => ({
        key: id,
        label,
        icon: <Icon />,
        disabled,
        onSelect: run,
    });

    return [
        {
            key: "search",
            items: [
                {
                    key: "search",
                    label: t("button.all-commands"),
                    icon: <CommandLineIcon />,
                    keepOpen: true,
                    onSelect: () => store.setOverlay("search"),
                },
            ],
        },
        {
            key: "areas",
            items: [
                ...ENTRIES.map((block) => ({
                    key: block.id,
                    label: (
                        <span className={"flex items-center gap-2"}>
                            {block.title(tg)}
                            {badges[block.id]}
                        </span>
                    ),
                    icon: <block.icon />,
                    onSelect: () => void store.openBlock(block.id, { alone: true }),
                })),
                ...areas.map(line),
            ],
        },
        { key: "layout", items: [classic, undo, reset].map(line) },
        {
            key: "account",
            heading: account.username,
            items: [profile, help, report, ...legal, logout].map(line),
        },
    ];
}
