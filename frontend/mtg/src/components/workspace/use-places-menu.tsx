import {
    ArrowDownIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    Square2StackIcon,
} from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import type { ContextMenuItem, ContextMenuSection } from "src/components/context-menu";
import { useTitleOf } from "src/components/workspace/use-tab-title";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { groupsOf, middleGroup, tabsIn } from "src/workspace/arrangement";
import type { SplitSide } from "src/workspace/arrangement";

/**
 * The places of a Tab that its own menu has no room for. With them a Tab gets everywhere it can be
 * dragged to, for keyboards and for touch screens where dragging does not work.
 *
 * @param id the Tab, `null` while no menu is open
 *
 * @returns the lines of the menu
 */
export function usePlacesMenu(id: string | null): Array<ContextMenuSection> {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const arrangement = useWorkspaceState((state) => state.arrangement);
    const titleOf = useTitleOf();
    const at = id === null ? null : store.containerOf(id);
    if (id === null || at === null) return [];

    const own = tabsIn(arrangement, at);
    const index = own.indexOf(id);
    const groups = groupsOf(arrangement);
    const inMiddle = "group" in at;
    const beside = inMiddle ? at.group : middleGroup(arrangement).id;
    const single = inMiddle && own.length === 1;

    const split = (side: SplitSide, label: string, icon: ContextMenuItem["icon"]): ContextMenuItem => ({
        key: `split-${side}`,
        label,
        icon,
        disabled: single,
        onSelect: () => store.move(id, { group: beside, split: side }),
    });
    const outer = (side: SplitSide, label: string, icon: ContextMenuItem["icon"]): ContextMenuItem => ({
        key: `outer-${side}`,
        label,
        icon,
        onSelect: () => store.move(id, { outer: side }),
    });

    return [
        {
            key: "order",
            items: [
                {
                    key: "earlier",
                    label: t("button.move-earlier"),
                    icon: <ChevronLeftIcon />,
                    disabled: index === 0,
                    onSelect: () => store.shift(id, -1),
                },
                {
                    key: "later",
                    label: t("button.move-later"),
                    icon: <ChevronRightIcon />,
                    disabled: index === own.length - 1,
                    onSelect: () => store.shift(id, 1),
                },
            ],
        },
        {
            key: "split",
            items: [
                split("left", t("button.split-left"), <ArrowLeftIcon />),
                split("top", t("button.split-above"), <ArrowUpIcon />),
            ],
        },
        {
            key: "groups",
            items: groups
                .filter((group) => group.id !== beside && group.selected !== null)
                .map((group) => ({
                    key: group.id,
                    label: t("button.move-beside", { name: titleOf(arrangement.tabs[group.selected!]) }),
                    icon: <Square2StackIcon />,
                    onSelect: () => store.move(id, { group: group.id }),
                })),
        },
        {
            key: "outer",
            items:
                groups.length < 2
                    ? []
                    : [
                          outer("left", t("button.outer-left"), <ArrowLeftIcon />),
                          outer("right", t("button.outer-right"), <ArrowRightIcon />),
                          outer("top", t("button.outer-top"), <ArrowUpIcon />),
                          outer("bottom", t("button.outer-bottom"), <ArrowDownIcon />),
                      ],
        },
    ];
}
