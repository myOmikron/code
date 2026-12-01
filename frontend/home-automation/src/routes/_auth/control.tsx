import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { Button, HeadingLayout, Skeleton } from "components";
import { Api } from "src/api/api";
import { GetSwitchesResponse, PressResponse } from "src/api/generated";
import { Press, RoomSwitches } from "src/components/room-switches";

/**
 * Control: the Switches of every room, pressed through Node-RED, and one button to turn everything off
 *
 * @returns the page
 */
function Control() {
    const [t] = useTranslation("control");
    const [tg] = useTranslation();

    const [switches, setSwitches] = React.useState<GetSwitchesResponse>();
    const [pending, setPending] = React.useState<Press>();
    const [allOffPending, setAllOffPending] = React.useState(false);

    React.useEffect(() => {
        Api.switches.all().then(setSwitches);
    }, []);

    /**
     * Report the Switches a press did not reach
     *
     * @param response the outcome of the press
     * @returns whether every Switch took it
     */
    function reportFailed(response: PressResponse): boolean {
        if (response.failed.length === 0) return true;
        toast.error(t("toast.press-failed"));
        return false;
    }

    /**
     * Press one button
     *
     * @param press the Switch and button
     */
    async function press(press: Press) {
        setPending(press);
        try {
            reportFailed(await Api.switches.press(press.id, press.action));
        } finally {
            setPending(undefined);
        }
    }

    /**
     * Press `off` on every Switch
     */
    async function allOff() {
        setAllOffPending(true);
        try {
            if (reportFailed(await Api.switches.allOff())) toast.success(t("toast.all-off"));
        } finally {
            setAllOffPending(false);
        }
    }

    return (
        <HeadingLayout
            heading={tg("heading.control")}
            headingChildren={
                <Button
                    color={"red"}
                    loading={allOffPending}
                    disabled={pending !== undefined}
                    onClick={() => allOff().catch(() => {})}
                >
                    {t("button.all-off")}
                </Button>
            }
        >
            <div className={"grid grid-cols-1 gap-4 md:grid-cols-2"}>
                {switches === undefined ? (
                    <>
                        <Skeleton className={"h-40"} />
                        <Skeleton className={"h-40"} />
                    </>
                ) : (
                    switches.rooms.map((room) => (
                        <RoomSwitches
                            key={room.room}
                            room={room}
                            pending={pending}
                            disabled={pending !== undefined || allOffPending}
                            onPress={(p) => press(p).catch(() => {})}
                        />
                    ))
                )}
            </div>
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_auth/control")({
    component: Control,
});
