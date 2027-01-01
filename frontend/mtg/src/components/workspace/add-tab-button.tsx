import { PlusIcon } from "@heroicons/react/16/solid";
import { useLayoutEffect, useRef } from "react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Container } from "src/workspace/arrangement";

/** The gap between the buttons at a strip's far end, in px */
const GAP = 4;

/** The properties for {@link AddTabButton} */
export type AddTabButtonProps = {
    /** The edge or group whose "+" it is */
    container: Container;
    /** The look it shares with the other buttons of the strip */
    className: string;
    /** Whether it lies at the strip's far end, as the Tabs leave no room behind them */
    apart: boolean;
    /** Called when the room behind the Tabs of a side edge gives out or comes back */
    onApart: (apart: boolean) => void;
    /** Called to open the menu */
    onClick: (event: MouseEvent<HTMLElement>) => void;
};

/**
 * The "+" behind the last Tab of an edge or group
 *
 * The docking library turns the Tabs of the left and right edge with a transform, so they take no
 * room in the page's flow. Their length is measured here for the "+" to stand behind them.
 *
 * @returns the button
 */
export function AddTabButton({ container, className, apart, onApart, onClick }: AddTabButtonProps) {
    const [t] = useTranslation("workspace");
    const button = useRef<HTMLButtonElement>(null);
    const settle = useRef(onApart);
    const upright = "side" in container && container.side !== "bottom";

    useLayoutEffect(() => {
        settle.current = onApart;
    });

    useLayoutEffect(() => {
        const element = button.current;
        const strip = element?.closest(".flexlayout__border")?.querySelector<HTMLElement>(".flexlayout__border_inner");
        const tabs = strip?.querySelector<HTMLElement>(".flexlayout__border_inner_tab_container");
        if (!upright || !element || !strip || !tabs) return;
        const measure = () => {
            const length = tabs.offsetWidth;
            const own = element.offsetHeight + GAP;
            strip.style.setProperty("--tabs-length", `${length}px`);
            settle.current(length + own > strip.clientHeight + (apart ? own : 0));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(strip);
        observer.observe(tabs);
        return () => observer.disconnect();
    }, [upright, apart]);

    return (
        <button
            ref={button}
            type={"button"}
            data-add={"side" in container ? container.side : container.group}
            className={className}
            title={t("button.add-tab")}
            aria-label={t("button.add-tab")}
            aria-haspopup={"dialog"}
            onClick={onClick}
        >
            <PlusIcon className={"size-4"} />
        </button>
    );
}
