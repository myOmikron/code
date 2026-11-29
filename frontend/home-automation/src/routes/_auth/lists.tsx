import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Lists, not built yet
 *
 * @returns the page
 */
function Lists() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.lists")} />;
}

export const Route = createFileRoute("/_auth/lists")({
    component: Lists,
});
