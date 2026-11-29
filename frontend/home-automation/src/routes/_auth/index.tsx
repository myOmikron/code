import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { HeadingLayout, Text } from "components";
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
        <HeadingLayout heading={t("heading.dashboard")}>
            <Text>{me.email ? t("description.welcome", { email: me.email }) : t("description.welcome-anonymous")}</Text>
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_auth/")({
    component: Dashboard,
});
