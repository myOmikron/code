import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Control, not built yet
 *
 * @returns the page
 */
function Control() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.control")} />;
}

export const Route = createFileRoute("/_auth/control")({
    component: Control,
});
