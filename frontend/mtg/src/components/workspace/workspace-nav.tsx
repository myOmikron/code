import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon, CommandLineIcon } from "@heroicons/react/20/solid";
import { Avatar, Dropdown, DropdownButton, DropdownItem, DropdownLabel, DropdownMenu } from "components";
import { useTranslation } from "react-i18next";
import { NavEntry } from "src/components/workspace/nav-entry";
import { useFrameActions } from "src/components/workspace/use-frame-actions";
import type { FrameAction, FrameDialogs, FramePage } from "src/components/workspace/use-frame-actions";
import { useNavBadges } from "src/components/workspace/use-nav-badges";
import { useNavWidth } from "src/components/workspace/use-nav-width";
import { useWorkspace } from "src/context/workspace-context";
import { navigationBlocks } from "src/workspace/blocks";
import type { BuildingBlock } from "src/workspace/building-block";

/** The properties for {@link WorkspaceNav} */
export type WorkspaceNavProps = FrameDialogs & {
    /** Opens the command palette */
    onSearch: () => void;
};

const ENTRIES = navigationBlocks();

/**
 * The navigation bar at the outer edge: the building blocks with an entry, the areas that lie over
 * the Workspace, at the end what is new and the Account, and the button that widens the bar
 *
 * @returns the bar
 */
export function WorkspaceNav({ onSearch, ...dialogs }: WorkspaceNavProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account } = useWorkspace();
    const { areas, undo, profile, classic, help, reset, report, legal, logout } = useFrameActions(dialogs);
    const { width, labelled, toggle, handle } = useNavWidth();
    const badges = useNavBadges();

    const entry = (block: BuildingBlock) => (
        <NavEntry
            key={block.id}
            icon={block.icon}
            label={block.title(tg)}
            labelled={labelled}
            badge={badges[block.id]}
            onClick={() => store.openBlock(block.id)}
        />
    );
    const accountEntry = ({ id, icon: Icon, label, run, ...rest }: FrameAction | FramePage) => (
        <DropdownItem key={id} {...("to" in rest ? { href: rest.to } : { onClick: run })}>
            <Icon />
            <DropdownLabel>{label}</DropdownLabel>
        </DropdownItem>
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
                {ENTRIES.filter((block) => block.navigation.end !== true).map(entry)}
                <span className={"my-1 h-px shrink-0 bg-zinc-950/10 dark:bg-white/10"} />
                {areas.map(({ id, icon, label, to }) => (
                    <NavEntry key={id} icon={icon} label={label} labelled={labelled} to={to} />
                ))}
            </div>
            <NavEntry
                icon={undo.icon}
                label={undo.label}
                labelled={labelled}
                disabled={undo.disabled}
                onClick={undo.run}
            />
            {ENTRIES.filter((block) => block.navigation.end === true).map(entry)}
            <Dropdown>
                <DropdownButton plain={true} aria-label={t("accessibility.account-menu")}>
                    <Avatar className={"size-6"} initials={account.username.substring(0, 2)} alt={""} />
                    {labelled && <span className={"min-w-0 flex-1 truncate text-left"}>{account.username}</span>}
                </DropdownButton>
                <DropdownMenu anchor={"right end"}>
                    {[profile, classic, help, reset, report, ...legal, logout].map(accountEntry)}
                </DropdownMenu>
            </Dropdown>
            <NavEntry
                icon={labelled ? ChevronDoubleLeftIcon : ChevronDoubleRightIcon}
                label={labelled ? t("button.collapse-navigation") : t("button.expand-navigation")}
                labelled={labelled}
                onClick={toggle}
            />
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
