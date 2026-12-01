import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useRouterState } from "@tanstack/react-router";
import {
    AdjustmentsHorizontalIcon,
    BellIcon,
    ClockIcon,
    EllipsisHorizontalIcon,
    HomeIcon,
    ListBulletIcon,
    MicrophoneIcon,
    SignalIcon,
    UserCircleIcon,
    UserGroupIcon,
} from "@heroicons/react/20/solid";
import {
    Sheet,
    Sidebar,
    SidebarBody,
    SidebarFooter,
    SidebarHeader,
    SidebarHeading,
    SidebarItem,
    SidebarLabel,
    SidebarLayout,
    SidebarSection,
    TabBar,
    TabBarButton,
    TabBarGate,
    TabBarItem,
} from "components";
import Logo from "src/assets/logo.svg?react";
import { GridBackdrop } from "src/components/grid-backdrop";

/**
 * The routes behind the "More" tab on phones
 */
const MORE_ROUTES = ["/reminders", "/sensors", "/automations", "/household", "/profile"];

/**
 * The properties for {@link AppShell}
 */
export type AppShellProps = {
    /** The current page */
    children?: React.ReactNode;
};

/**
 * Navigation of the logged-in area: a grouped sidebar on wide screens, on phones a tab bar with the
 * gate for speaking in the middle and everything else behind "More"
 */
export function AppShell(props: AppShellProps) {
    const [tg] = useTranslation();
    const [more, setMore] = React.useState(false);
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const inMore = MORE_ROUTES.some((route) => pathname.startsWith(route));

    return (
        <SidebarLayout
            backdrop={<GridBackdrop />}
            title={tg("heading.app")}
            navbar={
                <span className={"font-atl-display text-atl-ink text-[0.625rem] tracking-[0.22em] uppercase"}>
                    {tg("heading.app")}
                </span>
            }
            tabBar={
                <TabBar>
                    <TabBarItem href={"/"} exact={true} icon={<HomeIcon data-slot={"icon"} />}>
                        {tg("button.dashboard")}
                    </TabBarItem>
                    <TabBarItem href={"/control"} icon={<AdjustmentsHorizontalIcon data-slot={"icon"} />}>
                        {tg("button.control")}
                    </TabBarItem>
                    <TabBarGate href={"/voice"} icon={<MicrophoneIcon data-slot={"icon"} />}>
                        {tg("button.voice")}
                    </TabBarGate>
                    <TabBarItem href={"/lists"} icon={<ListBulletIcon data-slot={"icon"} />}>
                        {tg("button.lists")}
                    </TabBarItem>
                    <TabBarButton
                        onClick={() => setMore(true)}
                        current={more || inMore}
                        icon={<EllipsisHorizontalIcon data-slot={"icon"} />}
                    >
                        {tg("button.more")}
                    </TabBarButton>
                </TabBar>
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
                            <SidebarHeading>{tg("label.group-home")}</SidebarHeading>
                            <SidebarItem href={"/"} activeOptions={{ exact: true }}>
                                <HomeIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.dashboard")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/control"}>
                                <AdjustmentsHorizontalIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.control")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/voice"}>
                                <MicrophoneIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.voice")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/sensors"}>
                                <SignalIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.sensors")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/automations"}>
                                <ClockIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.automations")}</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                        <SidebarSection>
                            <SidebarHeading>{tg("label.group-everyday")}</SidebarHeading>
                            <SidebarItem href={"/lists"}>
                                <ListBulletIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.lists")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/reminders"}>
                                <BellIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.reminders")}</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                    </SidebarBody>
                    <SidebarFooter>
                        <SidebarSection>
                            <SidebarHeading>{tg("label.group-account")}</SidebarHeading>
                            <SidebarItem href={"/household"}>
                                <UserGroupIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.household")}</SidebarLabel>
                            </SidebarItem>
                            <SidebarItem href={"/profile"}>
                                <UserCircleIcon data-slot={"icon"} />
                                <SidebarLabel>{tg("button.profile")}</SidebarLabel>
                            </SidebarItem>
                        </SidebarSection>
                    </SidebarFooter>
                </Sidebar>
            }
        >
            {props.children}

            <Sheet
                open={more}
                onClose={() => setMore(false)}
                title={tg("heading.more")}
                closeLabel={tg("accessibility.close-menu")}
            >
                <div className={"flex flex-col gap-1.5"}>
                    <SidebarItem href={"/reminders"}>
                        <BellIcon data-slot={"icon"} />
                        <SidebarLabel>{tg("button.reminders")}</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem href={"/sensors"}>
                        <SignalIcon data-slot={"icon"} />
                        <SidebarLabel>{tg("button.sensors")}</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem href={"/automations"}>
                        <ClockIcon data-slot={"icon"} />
                        <SidebarLabel>{tg("button.automations")}</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem href={"/household"}>
                        <UserGroupIcon data-slot={"icon"} />
                        <SidebarLabel>{tg("button.household")}</SidebarLabel>
                    </SidebarItem>
                    <SidebarItem href={"/profile"}>
                        <UserCircleIcon data-slot={"icon"} />
                        <SidebarLabel>{tg("button.profile")}</SidebarLabel>
                    </SidebarItem>
                </div>
            </Sheet>
        </SidebarLayout>
    );
}
