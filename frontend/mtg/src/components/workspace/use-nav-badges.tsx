import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { UnreadDot } from "src/components/unread-dot";
import { useWorkspaceState } from "src/context/workspace-context";
import { useUnreadReleaseNotes } from "src/utils/use-release-notes";
import { useWatchListAlarms } from "src/utils/use-watch-list-alarms";

/** @returns what needs attention, by building block; blocks without anything are left out */
export function useNavBadges(): Partial<Record<string, ReactNode>> {
    const [t] = useTranslation("workspace");
    const cover = useWorkspaceState((state) => state.cover);
    const alarms = useWatchListAlarms(true, cover ?? "/");
    const unread = useUnreadReleaseNotes();
    return {
        ...(alarms > 0 && {
            "watch-lists": (
                <span
                    className={
                        "min-w-4 rounded-full bg-amber-500 px-1 text-center text-[0.625rem]/4 font-medium text-amber-950"
                    }
                >
                    {alarms}
                </span>
            ),
        }),
        ...(unread && { "whats-new": <UnreadDot label={t("accessibility.unread-release-notes")} /> }),
    };
}
