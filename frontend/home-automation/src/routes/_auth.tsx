import { createFileRoute, Outlet } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { HomeIcon, UserCircleIcon } from "@heroicons/react/20/solid";
import {
    Navbar,
    Sidebar,
    SidebarBody,
    SidebarHeader,
    SidebarItem,
    SidebarLabel,
    SidebarLayout,
    SidebarSection,
} from "components";
import Logo from "src/assets/logo.svg?react";
import { LoginProvider } from "src/context/login";

/**
 * Navigation shell of the logged-in area
 *
 * @returns the layout around the current page
 */
function Menu() {
    const [tg] = useTranslation();

    return (
        <SidebarLayout
            sidebar={
                <Sidebar>
                    <SidebarHeader>
                        <div className={"flex items-center gap-3 px-2"}>
                            <Logo className={"size-8"} />
                            <SidebarLabel>{tg("heading.app")}</SidebarLabel>
                        </div>
                    </SidebarHeader>
                    <SidebarBody>
                        <SidebarSection>
                            <SidebarItem href="/">
                                <HomeIcon />
                                <SidebarLabel>{tg("button.dashboard")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href="/profile">
                                <UserCircleIcon />
                                <SidebarLabel>{tg("button.profile")}</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                    </SidebarBody>
                </Sidebar>
            }
            navbar={<Navbar></Navbar>}
        >
            <Outlet />
        </SidebarLayout>
    );
}

/**
 * Pathless layout guarding everything below it behind authentication
 *
 * @returns the guarded layout
 */
function AuthLayoutRoute() {
    return (
        <LoginProvider>
            <Menu />
        </LoginProvider>
    );
}

export const Route = createFileRoute("/_auth")({
    component: AuthLayoutRoute,
});
