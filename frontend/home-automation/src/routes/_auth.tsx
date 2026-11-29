import { createFileRoute, Outlet } from "@tanstack/react-router";
import React from "react";
import { AppShell } from "src/components/app-shell";
import { LoginProvider } from "src/context/login";

/**
 * Pathless layout guarding everything below it behind authentication
 *
 * @returns the guarded layout
 */
function AuthLayoutRoute() {
    return (
        <LoginProvider>
            <AppShell>
                <Outlet />
            </AppShell>
        </LoginProvider>
    );
}

export const Route = createFileRoute("/_auth")({
    component: AuthLayoutRoute,
});
