import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { UnreadDot } from "src/components/unread-dot";
import { AlarmBadge } from "src/components/workspace/alarm-badge";
import { useUnreadReleaseNotes } from "src/utils/use-release-notes";
import { unreadAlarmsQuery } from "src/workspace/queries";

/** @returns what needs attention, by building block; blocks without anything are left out */
export function useNavBadges(): Partial<Record<string, ReactNode>> {
    const [t] = useTranslation("workspace");
    const alarms = useQuery(unreadAlarmsQuery).data ?? 0;
    const unread = useUnreadReleaseNotes();
    return {
        ...(alarms > 0 && {
            explorer: <AlarmBadge count={alarms} label={t("accessibility.unread-alarms", { count: alarms })} />,
        }),
        ...(unread && { "whats-new": <UnreadDot label={t("accessibility.unread-release-notes")} /> }),
    };
}
