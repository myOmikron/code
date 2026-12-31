import {
    ArrowLeftStartOnRectangleIcon,
    ArrowPathIcon,
    ArrowsRightLeftIcon,
    ArrowUturnLeftIcon,
    BugAntIcon,
    CameraIcon,
    CommandLineIcon,
    FireIcon,
    GlobeAltIcon,
    HeartIcon,
    LockClosedIcon,
    QuestionMarkCircleIcon,
    ScaleIcon,
    ShieldCheckIcon,
    UserIcon,
} from "@heroicons/react/16/solid";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Role } from "src/api/generated";
import type { ContextMenuSection } from "src/components/context-menu";
import { useNavBadges } from "src/components/workspace/use-nav-badges";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { chooseSurface } from "src/utils/surface";
import { BLOCKS } from "src/workspace/blocks";

const ENTRIES = BLOCKS.filter((block) => block.navigation !== undefined && block.navigation.bar !== true).sort(
    (a, b) => a.navigation!.order - b.navigation!.order,
);

/** What the menu opens that belongs to the frame */
export type AreasMenuOptions = {
    /** Opens the shortcut help */
    onHelp: () => void;
    /** Opens the Bug report */
    onReport: () => void;
};

/**
 * Everything of the navigation that has no place in the bar of a phone
 *
 * @param options what belongs to the frame
 * @param options.onHelp opens the shortcut help
 * @param options.onReport opens the Bug report
 *
 * @returns the lines of the menu
 */
export function useAreasMenu({ onHelp, onReport }: AreasMenuOptions): Array<ContextMenuSection> {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account, logout } = useWorkspace();
    const canUndo = useWorkspaceState((state) => state.canUndo);
    const badges = useNavBadges();
    const navigate = useNavigate();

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
                {
                    key: "public",
                    label: t("label.public-decks"),
                    icon: <GlobeAltIcon />,
                    onSelect: () => void navigate({ to: "/global/decks" }),
                },
                {
                    key: "game-tools",
                    label: t("label.game-tools"),
                    icon: <HeartIcon />,
                    onSelect: () => void navigate({ to: "/game-utils" }),
                },
                {
                    key: "scan",
                    label: tg("button.scan"),
                    icon: <CameraIcon />,
                    onSelect: () => void navigate({ to: "/scan" }),
                },
                {
                    key: "dating",
                    label: t("label.dating"),
                    icon: <FireIcon />,
                    onSelect: () => void navigate({ to: "/dating" }),
                },
                ...(account.role === Role.Admin
                    ? [
                          {
                              key: "admin",
                              label: t("label.admin"),
                              icon: <ShieldCheckIcon />,
                              onSelect: () => void navigate({ to: "/admin" }),
                          },
                      ]
                    : []),
            ],
        },
        {
            key: "layout",
            items: [
                {
                    key: "classic",
                    label: t("button.to-classic-layout"),
                    icon: <ArrowsRightLeftIcon />,
                    onSelect: () => chooseSurface("classic"),
                },
                {
                    key: "undo",
                    label: t("button.undo-layout"),
                    icon: <ArrowUturnLeftIcon />,
                    disabled: !canUndo,
                    onSelect: () => store.undo(),
                },
                {
                    key: "reset",
                    label: t("button.reset-layout"),
                    icon: <ArrowPathIcon />,
                    onSelect: () => store.reset(),
                },
            ],
        },
        {
            key: "account",
            heading: account.username,
            items: [
                {
                    key: "profile",
                    label: t("label.profile-settings"),
                    icon: <UserIcon />,
                    onSelect: () => void navigate({ to: "/profile" }),
                },
                {
                    key: "help",
                    label: t("description.shortcut-help"),
                    icon: <QuestionMarkCircleIcon />,
                    onSelect: onHelp,
                },
                { key: "report", label: tg("button.report-bug"), icon: <BugAntIcon />, onSelect: onReport },
                {
                    key: "imprint",
                    label: tg("button.imprint"),
                    icon: <ScaleIcon />,
                    onSelect: () => void navigate({ to: "/legal" }),
                },
                {
                    key: "privacy",
                    label: tg("button.privacy"),
                    icon: <LockClosedIcon />,
                    onSelect: () => void navigate({ to: "/privacy" }),
                },
                {
                    key: "logout",
                    label: t("button.logout"),
                    icon: <ArrowLeftStartOnRectangleIcon />,
                    onSelect: logout,
                },
            ],
        },
    ];
}
