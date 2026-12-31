import {
    ArrowLeftStartOnRectangleIcon,
    ArrowPathIcon,
    ArrowUturnLeftIcon,
    BugAntIcon,
    CameraIcon,
    CommandLineIcon,
    FireIcon,
    GlobeAltIcon,
    HeartIcon,
    QuestionMarkCircleIcon,
    ShieldCheckIcon,
    UserIcon,
} from "@heroicons/react/20/solid";
import { Avatar, Dropdown, DropdownButton, DropdownItem, DropdownLabel, DropdownMenu } from "components";
import { useTranslation } from "react-i18next";
import { Role } from "src/api/generated";
import { UnreadDot } from "src/components/unread-dot";
import { NavEntry } from "src/components/workspace/nav-entry";
import { useNavWidth } from "src/components/workspace/use-nav-width";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { useUnreadReleaseNotes } from "src/utils/use-release-notes";
import { useWatchListAlarms } from "src/utils/use-watch-list-alarms";
import { BLOCKS } from "src/workspace/blocks";
import type { BuildingBlock } from "src/workspace/building-block";

/** The properties for {@link WorkspaceNav} */
export type WorkspaceNavProps = {
    /** Opens the command palette */
    onSearch: () => void;
    /** Opens the shortcut help */
    onHelp: () => void;
    /** Opens the Bug report */
    onReport: () => void;
};

const ENTRIES = BLOCKS.filter((block) => block.navigation !== undefined).sort(
    (a, b) => a.navigation!.order - b.navigation!.order,
);

/**
 * The navigation bar at the outer edge: the building blocks with an entry, the areas that lie over
 * the Workspace, and at the end what is new and the Account
 *
 * @returns the bar
 */
export function WorkspaceNav({ onSearch, onHelp, onReport }: WorkspaceNavProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account, logout } = useWorkspace();
    const tabs = useWorkspaceState((state) => state.arrangement.tabs);
    const focused = useWorkspaceState((state) => state.arrangement.focused);
    const canUndo = useWorkspaceState((state) => state.canUndo);
    const cover = useWorkspaceState((state) => state.cover);
    const { width, labelled, handle } = useNavWidth();
    const alarms = useWatchListAlarms(true, cover ?? "/");
    const unread = useUnreadReleaseNotes();

    const openBlocks = new Set(Object.values(tabs).map((tab) => tab.block));
    const badges: Record<string, { shown: boolean; badge: () => React.ReactNode } | undefined> = {
        "watch-lists": {
            shown: alarms > 0,
            badge: () => (
                <span
                    className={
                        "min-w-4 rounded-full bg-amber-500 px-1 text-center text-[0.625rem]/4 font-medium text-amber-950"
                    }
                >
                    {alarms}
                </span>
            ),
        },
        "whats-new": {
            shown: unread,
            badge: () => <UnreadDot label={t("accessibility.unread-release-notes")} />,
        },
    };

    const entry = (block: BuildingBlock) => (
        <NavEntry
            key={block.id}
            icon={block.icon}
            label={block.title(tg)}
            labelled={labelled}
            open={openBlocks.has(block.id)}
            current={focused !== null && tabs[focused].block === block.id}
            badge={badges[block.id]?.shown === true ? badges[block.id]?.badge() : undefined}
            onClick={() => store.openBlock(block.id)}
        />
    );

    return (
        <nav
            aria-label={t("accessibility.navigation")}
            style={{ width }}
            className={
                "relative flex shrink-0 flex-col gap-1 border-r border-zinc-950/10 bg-(--surface-muted) p-1.5 dark:border-white/10"
            }
        >
            <div className={"-mx-1.5 flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-1.5"}>
                <NavEntry
                    icon={CommandLineIcon}
                    label={t("button.all-commands")}
                    labelled={labelled}
                    onClick={onSearch}
                />
                {ENTRIES.filter((block) => block.navigation?.end !== true).map(entry)}
                <span className={"my-1 h-px shrink-0 bg-zinc-950/10 dark:bg-white/10"} />
                <NavEntry
                    icon={GlobeAltIcon}
                    label={t("label.public-decks")}
                    labelled={labelled}
                    to={"/global/decks"}
                />
                <NavEntry icon={HeartIcon} label={t("label.game-tools")} labelled={labelled} to={"/game-utils"} />
                <NavEntry icon={CameraIcon} label={tg("button.scan")} labelled={labelled} to={"/scan"} />
                <NavEntry icon={FireIcon} label={t("label.dating")} labelled={labelled} to={"/dating"} />
                {account.role === Role.Admin && (
                    <NavEntry icon={ShieldCheckIcon} label={t("label.admin")} labelled={labelled} to={"/admin"} />
                )}
            </div>
            <NavEntry
                icon={ArrowUturnLeftIcon}
                label={t("button.undo-layout")}
                labelled={labelled}
                disabled={!canUndo}
                onClick={() => store.undo()}
            />
            {ENTRIES.filter((block) => block.navigation?.end === true).map(entry)}
            <Dropdown>
                <DropdownButton plain={true} aria-label={t("accessibility.account-menu")}>
                    <Avatar className={"size-6"} initials={account.username.substring(0, 2)} alt={""} />
                    {labelled && <span className={"min-w-0 flex-1 truncate text-left"}>{account.username}</span>}
                </DropdownButton>
                <DropdownMenu anchor={"right end"}>
                    <DropdownItem href={"/profile"}>
                        <UserIcon />
                        <DropdownLabel>{t("label.profile-settings")}</DropdownLabel>
                    </DropdownItem>
                    <DropdownItem onClick={onHelp}>
                        <QuestionMarkCircleIcon />
                        <DropdownLabel>{t("description.shortcut-help")}</DropdownLabel>
                    </DropdownItem>
                    <DropdownItem onClick={() => store.reset()}>
                        <ArrowPathIcon />
                        <DropdownLabel>{t("button.reset-layout")}</DropdownLabel>
                    </DropdownItem>
                    <DropdownItem onClick={onReport}>
                        <BugAntIcon />
                        <DropdownLabel>{tg("button.report-bug")}</DropdownLabel>
                    </DropdownItem>
                    <DropdownItem onClick={logout}>
                        <ArrowLeftStartOnRectangleIcon />
                        <DropdownLabel>{t("button.logout")}</DropdownLabel>
                    </DropdownItem>
                </DropdownMenu>
            </Dropdown>
            <div
                {...handle}
                aria-label={t("accessibility.resize-navigation")}
                title={t("accessibility.resize-navigation")}
                className={
                    "absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none hover:bg-(--color-brand-500)/40 focus-visible:bg-(--color-brand-500)/60 focus-visible:outline-none"
                }
            />
        </nav>
    );
}
