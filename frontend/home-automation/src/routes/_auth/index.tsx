import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { PageLayout, Panel, Text } from "components-atlantis";
import { LOGIN_CONTEXT } from "src/context/login";

/**
 * Start page of the logged-in area
 *
 * @returns the page
 */
function Dashboard() {
    const [t] = useTranslation("dashboard");
    const { me } = React.useContext(LOGIN_CONTEXT);

    return (
        <PageLayout heading={t("heading.dashboard")}>
            <Panel>
                <Text>
                    {me.email ? t("description.welcome", { email: me.email }) : t("description.welcome-anonymous")}
                </Text>
            </Panel>
        </PageLayout>
    );
}

export const Route = createFileRoute("/_auth/")({
    component: Dashboard,
});
