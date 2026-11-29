import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Automations, not built yet
 *
 * @returns the page
 */
function Automations() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.automations")} />;
}

export const Route = createFileRoute("/_auth/automations")({
    component: Automations,
});
