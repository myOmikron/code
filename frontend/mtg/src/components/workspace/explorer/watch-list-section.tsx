import { ArrowTopRightOnSquareIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/20/solid";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { WatchListOverviewResponse } from "src/api/generated";
import { CollectionMarker } from "src/components/collection-marker";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import type { ContextMenuSection } from "src/components/context-menu";
import { WatchListDeleteDialog } from "src/components/watch-list-delete-dialog";
import { WatchListDialog } from "src/components/watch-list-dialog";
import { AlarmBadge } from "src/components/workspace/alarm-badge";
import { useExplorer } from "src/components/workspace/explorer/explorer-context";
import { ExplorerRow } from "src/components/workspace/explorer/explorer-row";
import { SectionFrame } from "src/components/workspace/explorer/section-frame";
import { useWorkspace } from "src/context/workspace-context";
import { foundWatchLists } from "src/workspace/explorer/watch-lists";
import { refreshWorkspace, watchListsQuery } from "src/workspace/queries";

/** The dialogs about a Watch list, `create` for one that does not exist yet */
type WatchListDialogKind = "create" | "edit" | "delete";

/** What stands in for the lists before they are read */
const NONE: Array<WatchListOverviewResponse> = [];

/**
 * The Classic page of a Watch list
 *
 * @param uuid the list
 *
 * @returns its URL below the origin
 */
function pageOf(uuid: string): string {
    return `/watch-lists/${uuid}`;
}

/**
 * The Watch lists in the Explorer. They are managed here, what is on one opens in the Classic layout.
 *
 * @returns the section
 */
export function WatchListSection() {
    const [t] = useTranslation("watch-list");
    const [tg] = useTranslation();
    const client = useQueryClient();
    const { url } = useWorkspace();
    const { search } = useExplorer();
    const read = useQuery(watchListsQuery);
    const lists = read.data ?? NONE;
    const found = useMemo(() => foundWatchLists(lists, search), [lists, search]);

    const [dialog, setDialog] = useState<WatchListDialogKind | null>(null);
    const [subject, setSubject] = useState<string | null>(null);
    const menu = useContextMenu<WatchListOverviewResponse>();
    const chosen = lists.find(({ list }) => list.uuid === subject)?.list ?? null;

    const open = (uuid: string) => url.openClassic(pageOf(uuid));
    const close = () => setDialog(null);
    const ask = (kind: WatchListDialogKind, uuid: string | null) => {
        setSubject(uuid);
        setDialog(kind);
    };
    const refresh = () => refreshWorkspace(client);

    const actionsOf = (uuid: string) => ({
        open: () => open(uuid),
        edit: () => ask("edit", uuid),
        remove: () => ask("delete", uuid),
    });
    const sectionsFor = (uuid: string): Array<ContextMenuSection> => [
        {
            key: "watch-list",
            items: [
                {
                    key: "open",
                    label: tg("button.open-watch-list"),
                    icon: <ArrowTopRightOnSquareIcon />,
                    onSelect: () => open(uuid),
                },
                {
                    key: "edit",
                    label: tg("button.edit-watch-list"),
                    icon: <PencilSquareIcon />,
                    onSelect: () => ask("edit", uuid),
                },
            ],
        },
        {
            key: "end",
            items: [
                {
                    key: "delete",
                    label: tg("button.delete-watch-list"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => ask("delete", uuid),
                },
            ],
        },
    ];

    return (
        <>
            <SectionFrame
                id={"watch-lists"}
                label={t("heading.watch-lists")}
                create={{ label: tg("button.create-watch-list"), run: () => ask("create", null) }}
                reads={[read]}
                hits={found.length}
                hint={t("heading.no-lists")}
                actionsOf={actionsOf}
                busy={dialog !== null || menu.open !== null}
            >
                {found.map((overview) => {
                    const { list, entries, unread } = overview;
                    return (
                        <ExplorerRow
                            key={list.uuid}
                            id={list.uuid}
                            name={list.name}
                            title={list.name}
                            icon={
                                <CollectionMarker
                                    color={list.color}
                                    icon={list.icon}
                                    size={"sm"}
                                    className={"-mx-0.5"}
                                />
                            }
                            href={pageOf(list.uuid)}
                            onOpen={() => open(list.uuid)}
                            onMenu={(at) => menu.openAt(overview, at)}
                            menuLabel={t("button.watch-list-actions")}
                            marks={<AlarmBadge count={unread} label={t("label.unread-alarms", { count: unread })} />}
                            count={entries}
                        />
                    );
                })}
            </SectionFrame>
            <ContextMenu
                title={menu.open?.item.list.name}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : sectionsFor(menu.open.item.list.uuid)}
                onClose={menu.close}
            />
            <WatchListDialog
                open={dialog === "create" || (dialog === "edit" && chosen !== null)}
                list={chosen}
                onClose={close}
                onSaved={(created) => {
                    close();
                    notify.success(created === null ? t("toast.list-saved") : t("toast.list-created"));
                    void refresh();
                }}
            />
            <WatchListDeleteDialog list={dialog === "delete" ? chosen : null} onClose={close} onDeleted={refresh} />
        </>
    );
}
