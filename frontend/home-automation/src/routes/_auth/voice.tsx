import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Voice, not built yet
 *
 * @returns the page
 */
function Voice() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.voice")} />;
}

export const Route = createFileRoute("/_auth/voice")({
    component: Voice,
});
