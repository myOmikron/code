import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { ComingSoon } from "src/components/coming-soon";

/**
 * Sensors, not built yet
 *
 * @returns the page
 */
function Sensors() {
    const [tg] = useTranslation();
    return <ComingSoon heading={tg("heading.sensors")} />;
}

export const Route = createFileRoute("/_auth/sensors")({
    component: Sensors,
});
