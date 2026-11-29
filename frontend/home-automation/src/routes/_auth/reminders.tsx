import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Reminders, not built yet
 *
 * @returns the page
 */
function Reminders() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.reminders")} />;
}

export const Route = createFileRoute("/_auth/reminders")({
    component: Reminders,
});
