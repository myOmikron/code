import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { HeadingLayout, Panel, Skeleton, Stat, Text, TextLink } from "components";
import { Api } from "src/api/api";
import { GetSwitchesResponse, Room } from "src/api/generated";
import { LOGIN_CONTEXT } from "src/context/login";
import { useClock } from "src/utils/clock";
import { useRoomNames } from "src/utils/rooms";

const OrbitalGlobeScene = React.lazy(() => import("src/components/orbital-globe-scene"));

/**
 * Start page of the logged-in area: the rooms as satellites around a globe, the selected one
 * beside it
 *
 * @returns the page
 */
function Dashboard() {
    const [t] = useTranslation("dashboard");
    const { me } = React.useContext(LOGIN_CONTEXT);
    const names = useRoomNames();
    const now = useClock();
    const still = React.useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

    const [switches, setSwitches] = React.useState<GetSwitchesResponse>();
    const [selected, setSelected] = React.useState<Room>();

    React.useEffect(() => {
        Api.switches.all().then(setSwitches);
    }, []);

    const rooms = (switches?.rooms ?? []).map((r) => ({ room: r.room, name: names[r.room], switches: r.switches }));
    const target = rooms.find((r) => r.room === selected);

    return (
        <HeadingLayout
            heading={t("heading.dashboard")}
            headingDescription={
                me.email ? t("description.welcome", { email: me.email }) : t("description.welcome-anonymous")
            }
        >
            <div className={"grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]"}>
                <div
                    role={"img"}
                    aria-label={t("accessibility.globe")}
                    className={
                        "border-atl-edge relative aspect-square w-full overflow-hidden border bg-black lg:aspect-auto lg:h-[70vh]"
                    }
                >
                    {switches === undefined ? (
                        <Skeleton className={"size-full"} />
                    ) : (
                        <React.Suspense fallback={<Skeleton className={"size-full"} />}>
                            <OrbitalGlobeScene rooms={rooms} selected={selected} onSelect={setSelected} still={still} />
                        </React.Suspense>
                    )}
                    <span
                        className={
                            "font-atl-display text-atl-cyan pointer-events-none absolute top-3 left-4 text-[0.625rem] tracking-[0.3em] uppercase"
                        }
                    >
                        {t("label.orbital-view")}
                    </span>
                </div>

                <div className={"flex flex-col gap-4"}>
                    <Panel title={t("label.local-time")}>
                        <span
                            className={
                                "font-atl-display text-atl-cyan text-3xl tabular-nums drop-shadow-[0_0_10px_#3ce8ff]"
                            }
                        >
                            {now.toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                            })}
                        </span>
                    </Panel>

                    <Panel
                        title={t("label.target-lock")}
                        lit={target !== undefined}
                        bodyClassName={"flex flex-col gap-3"}
                    >
                        {target ? (
                            <>
                                <Stat
                                    label={target.name}
                                    value={target.switches.length}
                                    card={false}
                                    sub={t("label.switches", { count: target.switches.length })}
                                />
                                <TextLink href={"/control"}>{t("button.control-room")}</TextLink>
                            </>
                        ) : (
                            <Text>{t("description.select-room")}</Text>
                        )}
                    </Panel>

                    <Panel title={t("label.network")} bodyClassName={"flex flex-col gap-1"}>
                        {switches === undefined ? (
                            <Skeleton className={"h-24"} />
                        ) : (
                            rooms.map((r) => (
                                <button
                                    key={r.room}
                                    aria-pressed={r.room === selected}
                                    onClick={() => setSelected(r.room === selected ? undefined : r.room)}
                                    className={clsx(
                                        "flex justify-between gap-3 py-0.5 text-left text-sm transition-colors",
                                        r.room === selected ? "text-atl-warm" : "text-atl-ink hover:text-atl-cyan",
                                    )}
                                >
                                    <span>{r.name}</span>
                                    <span className={"text-atl-mute tabular-nums"}>
                                        {t("label.switches", { count: r.switches.length })}
                                    </span>
                                </button>
                            ))
                        )}
                    </Panel>
                </div>
            </div>
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_auth/")({
    component: Dashboard,
});
