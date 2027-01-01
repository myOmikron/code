import {
    ArrowDownIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowTopRightOnSquareIcon,
    ArrowUpIcon,
    ArrowsPointingInIcon,
    ArrowsPointingOutIcon,
    BookmarkIcon,
    DocumentDuplicateIcon,
    EllipsisHorizontalIcon,
    LinkIcon,
    LinkSlashIcon,
    WindowIcon,
    XCircleIcon,
    XMarkIcon,
} from "@heroicons/react/16/solid";
import { useTranslation } from "react-i18next";
import type { ContextMenuItem, ContextMenuSection } from "src/components/context-menu";
import { useTabTitle } from "src/components/workspace/use-tab-title";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { middleGroup, sameContainer, tabsIn } from "src/workspace/arrangement";
import type { Side } from "src/workspace/arrangement";
import { blockById } from "src/workspace/blocks";

/** The menu of one Tab */
export type TabMenu = {
    /** The title of the Tab */
    title: string;
    /** Its lines */
    sections: Array<ContextMenuSection>;
};

/**
 * What the menu of a Tab offers
 *
 * @param id the Tab, `null` while no menu is open
 * @param onPlaces opens the menu with the places that do not fit in here
 *
 * @returns the menu
 */
export function useTabMenu(id: string | null, onPlaces?: (id: string) => void): TabMenu {
    const [t] = useTranslation("workspace");
    const { store, url } = useWorkspace();
    const tab = useWorkspaceState((state) => (id === null ? undefined : state.arrangement.tabs[id]));
    const title = useTabTitle(tab);
    if (tab === undefined) return { title, sections: [] };

    const { arrangement } = store.getState();
    const at = store.containerOf(tab.id);
    const side = at !== null && "side" in at ? at.side : null;
    const block = blockById(tab.block);
    const binding = block?.subject?.binding;
    const siblings = at === null ? [] : tabsIn(arrangement, at).filter((other) => other !== tab.id);
    const maximized = sameContainer(arrangement.maximized, at);
    const group = at !== null && "group" in at ? at.group : middleGroup(arrangement).id;
    const classic = store.hrefOf(tab.id) ?? block?.classic ?? null;

    const dock = (to: Side, label: string, icon: ContextMenuItem["icon"]): Array<ContextMenuItem> =>
        side === to ? [] : [{ key: to, label, icon, onSelect: () => store.move(tab.id, { side: to }) }];

    const view: Array<ContextMenuItem> = [
        ...(tab.preview
            ? [
                  {
                      key: "keep",
                      label: t("button.keep-tab"),
                      icon: <BookmarkIcon />,
                      onSelect: () => store.keep(tab.id),
                  },
              ]
            : []),
        ...(block?.single === true
            ? []
            : [
                  {
                      key: "duplicate",
                      label: t("button.duplicate-tab"),
                      icon: <DocumentDuplicateIcon />,
                      onSelect: () => void store.duplicate(tab.id),
                  },
              ]),
        ...(binding === "following"
            ? [
                  tab.subject === null
                      ? {
                            key: "bind",
                            label: t("button.bind-tab"),
                            icon: <LinkIcon />,
                            disabled: store.subjectOf(tab.id) === null,
                            onSelect: () => store.bind(tab.id),
                        }
                      : {
                            key: "follow",
                            label: t("button.follow-active"),
                            icon: <LinkSlashIcon />,
                            onSelect: () => store.follow(tab.id),
                        },
              ]
            : []),
        ...(classic === null
            ? []
            : [
                  {
                      key: "classic",
                      label: t("button.open-classic"),
                      icon: <ArrowTopRightOnSquareIcon />,
                      onSelect: () => url.openClassic(classic),
                  },
              ]),
    ];

    const onPhone: Array<ContextMenuItem> =
        side === null
            ? [
                  {
                      key: "fill-screen",
                      label: maximized ? t("button.show-bars") : t("button.fill-screen"),
                      icon: maximized ? <ArrowsPointingInIcon /> : <ArrowsPointingOutIcon />,
                      onSelect: () => store.toggleMaximized(tab.id),
                  },
                  {
                      key: "sheet",
                      label: t("button.to-sheet"),
                      icon: <ArrowDownIcon />,
                      onSelect: () => store.move(tab.id, { side: "bottom" }),
                  },
              ]
            : [
                  {
                      key: "sheet-height",
                      label: maximized ? t("button.sheet-half") : t("button.sheet-full"),
                      icon: maximized ? <ArrowsPointingInIcon /> : <ArrowsPointingOutIcon />,
                      onSelect: () => store.toggleMaximized(tab.id),
                  },
                  {
                      key: "full-view",
                      label: t("button.to-full-view"),
                      icon: <ArrowUpIcon />,
                      onSelect: () => store.move(tab.id, { group }),
                  },
              ];

    const move: Array<ContextMenuItem> = [
        {
            key: "maximize",
            label: maximized ? t("button.restore-group") : t("button.maximize-group"),
            icon: maximized ? <ArrowsPointingInIcon /> : <ArrowsPointingOutIcon />,
            onSelect: () => store.toggleMaximized(tab.id),
        },
        ...dock("left", t("button.move-left"), <ArrowLeftIcon />),
        ...dock("right", t("button.move-right"), <ArrowRightIcon />),
        ...dock("bottom", t("button.move-bottom"), <ArrowDownIcon />),
        ...(side === null
            ? []
            : [
                  {
                      key: "middle",
                      label: t("button.move-middle"),
                      icon: <ArrowUpIcon />,
                      onSelect: () => store.move(tab.id, { group }),
                  },
              ]),
        {
            key: "split-right",
            label: t("button.split-right"),
            icon: <ArrowRightIcon />,
            disabled: side === null && siblings.length === 0,
            onSelect: () => store.move(tab.id, { group, split: "right" }),
        },
        {
            key: "split-below",
            label: t("button.split-below"),
            icon: <ArrowDownIcon />,
            disabled: side === null && siblings.length === 0,
            onSelect: () => store.move(tab.id, { group, split: "bottom" }),
        },
        ...(onPlaces === undefined
            ? []
            : [
                  {
                      key: "places",
                      label: t("button.more-places"),
                      icon: <EllipsisHorizontalIcon />,
                      onSelect: () => onPlaces(tab.id),
                  },
              ]),
    ];

    const close: Array<ContextMenuItem> = [
        {
            key: "close",
            label: t("button.close-tab"),
            icon: <XMarkIcon />,
            onSelect: () => store.close([tab.id]),
        },
        {
            key: "close-others",
            label: t("button.close-others"),
            icon: <XCircleIcon />,
            disabled: siblings.length === 0,
            onSelect: () => store.close(siblings),
        },
    ];

    const all: Array<ContextMenuItem> =
        store.phone || side !== null
            ? []
            : [
                  {
                      key: "reset",
                      label: t("button.reset-tabs"),
                      icon: <WindowIcon />,
                      onSelect: () => store.reset(),
                  },
              ];

    return {
        title,
        sections: [
            { key: "view", items: view },
            { key: "move", items: store.phone ? onPhone : move },
            { key: "close", items: close },
            { key: "all", items: all },
        ],
    };
}
