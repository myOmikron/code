import {
    ArrowLeftStartOnRectangleIcon,
    ArrowsRightLeftIcon,
    ArrowUturnLeftIcon,
    BugAntIcon,
    CameraIcon,
    FireIcon,
    GlobeAltIcon,
    HeartIcon,
    LockClosedIcon,
    QuestionMarkCircleIcon,
    ScaleIcon,
    ShieldCheckIcon,
    UserIcon,
    WindowIcon,
} from "@heroicons/react/20/solid";
import { useNavigate } from "@tanstack/react-router";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Role } from "src/api/generated";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { chooseSurface } from "src/utils/surface";

/** What the frame opens by itself, for {@link useFrameActions} */
export type FrameDialogs = {
    /** Opens the shortcut help */
    onHelp: () => void;
    /** Opens the Bug report */
    onReport: () => void;
};

/** The pages that have no building block and lie over the Workspace */
type PagePath = "/global/decks" | "/game-utils" | "/scan" | "/dating" | "/admin" | "/profile" | "/legal" | "/privacy";

/** An entry of the navigation that is no building block */
export type FrameAction = {
    /** Identifies the entry */
    id: string;
    /** What it says */
    label: string;
    /** The mark in front of the label */
    icon: ComponentType<{ className?: string }>;
    /** The keys that do the same */
    keys?: string;
    /** Whether it cannot be used right now */
    disabled?: boolean;
    /** What it does */
    run: () => void;
};

/** An entry that leads to a page, which a link can do as well */
export type FramePage = FrameAction & {
    /** The page */
    to: PagePath;
};

/** Everything in the navigation besides the building blocks */
export type FrameActions = {
    /** The areas without a building block, those the Account may open */
    areas: Array<FramePage>;
    /** The Account's own page */
    profile: FramePage;
    /** The pages the law asks for */
    legal: Array<FramePage>;
    /** Switches to the Classic layout */
    classic: FrameAction;
    /** Takes back closing or moving a Tab */
    undo: FrameAction;
    /** Replaces all Tabs with the first arrangement */
    reset: FrameAction;
    /** Shows the shortcuts */
    help: FrameAction;
    /** Reports a bug */
    report: FrameAction;
    /** Logs out */
    logout: FrameAction;
};

/**
 * Everything in the navigation besides the building blocks, for the bar, the menu of a phone and the
 * command palette
 *
 * @param dialogs what the frame opens by itself
 * @param dialogs.onHelp opens the shortcut help
 * @param dialogs.onReport opens the Bug report
 *
 * @returns the entries
 */
export function useFrameActions({ onHelp, onReport }: FrameDialogs): FrameActions {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const { store, account, logout } = useWorkspace();
    const canUndo = useWorkspaceState((state) => state.canUndo);
    const navigate = useNavigate();

    const page = (to: PagePath, label: string, icon: FrameAction["icon"]): FramePage => ({
        id: to,
        to,
        label,
        icon,
        run: () => void navigate({ to }),
    });

    return {
        areas: [
            page("/global/decks", t("button.public-decks"), GlobeAltIcon),
            page("/game-utils", t("button.game-tools"), HeartIcon),
            page("/scan", tg("button.scan"), CameraIcon),
            page("/dating", t("button.dating"), FireIcon),
            ...(account.role === Role.Admin ? [page("/admin", t("button.admin"), ShieldCheckIcon)] : []),
        ],
        profile: page("/profile", t("button.profile-settings"), UserIcon),
        legal: [
            page("/legal", tg("button.imprint"), ScaleIcon),
            page("/privacy", tg("button.privacy"), LockClosedIcon),
        ],
        classic: {
            id: "classic",
            label: t("button.to-classic-layout"),
            icon: ArrowsRightLeftIcon,
            run: () => chooseSurface("classic"),
        },
        undo: {
            id: "undo",
            label: t("button.undo-layout"),
            icon: ArrowUturnLeftIcon,
            disabled: !canUndo,
            run: () => store.undo(),
        },
        reset: { id: "reset", label: t("button.reset-tabs"), icon: WindowIcon, run: () => store.reset() },
        help: { id: "help", label: t("button.shortcut-help"), icon: QuestionMarkCircleIcon, keys: "?", run: onHelp },
        report: { id: "report", label: tg("button.report-bug"), icon: BugAntIcon, run: onReport },
        logout: { id: "logout", label: t("button.logout"), icon: ArrowLeftStartOnRectangleIcon, run: logout },
    };
}
