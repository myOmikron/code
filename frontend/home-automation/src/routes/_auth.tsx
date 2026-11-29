import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "components-atlantis";
import { AppShell } from "src/components/app-shell";
import { LoginProvider } from "src/context/login";

/**
 * Pathless layout guarding everything below it behind authentication
 *
 * @returns the guarded layout
 */
function AuthLayoutRoute() {
    const [tg] = useTranslation();

    return (
        <LoginProvider>
            <AppShell>
                <Outlet label={tg("accessibility.loading")} />
            </AppShell>
        </LoginProvider>
    );
}

export const Route = createFileRoute("/_auth")({
    component: AuthLayoutRoute,
});
