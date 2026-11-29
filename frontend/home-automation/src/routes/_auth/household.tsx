import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Household, not built yet
 *
 * @returns the page
 */
function Household() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.household")} />;
}

export const Route = createFileRoute("/_auth/household")({
    component: Household,
});
