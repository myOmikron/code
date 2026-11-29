import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { HomeIcon, UserCircleIcon } from "@heroicons/react/20/solid";
import {
    Sidebar,
    SidebarBody,
    SidebarFooter,
    SidebarHeader,
    SidebarItem,
    SidebarLabel,
    SidebarLayout,
    SidebarSection,
    TabBar,
    TabBarItem,
} from "components-atlantis";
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
            title={tg("heading.app")}
            tabBar={
                <TabBar>
                    <TabBarItem to={"/"} exact={true}>
                        <HomeIcon data-slot={"icon"} />
                        {tg("button.dashboard")}
                    </TabBarItem>
                    <TabBarItem to={"/profile"}>
                        <UserCircleIcon data-slot={"icon"} />
                        {tg("button.profile")}
                    </TabBarItem>
                </TabBar>
            }
            navbar={
                <span className={"font-atl-display text-atl-ink text-[0.625rem] tracking-[0.22em] uppercase"}>
                    {tg("heading.app")}
                </span>
            }
            sidebar={
                <Sidebar>
                    <SidebarHeader>
                        <Link
                            to={"/"}
                            activeOptions={{ exact: true }}
                            className={
                                "font-atl-display text-atl-ink flex items-center gap-3 text-[0.625rem] tracking-[0.2em] uppercase"
                            }
                        >
                            <Logo className={"size-9"} />
                            {tg("heading.app")}
                        </Link>
                    </SidebarHeader>
                    <SidebarBody>
                        <SidebarSection>
                            <SidebarItem to={"/"} exact={true}>
                                <HomeIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.dashboard")}</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                    </SidebarBody>
                    <SidebarFooter>
                        <SidebarItem to={"/profile"}>
                            <UserCircleIcon data-slot={"icon"} />
                            <SidebarLabel>{tg("button.profile")}</SidebarLabel>
                        </SidebarItem>
                    </SidebarFooter>
                </Sidebar>
            }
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
