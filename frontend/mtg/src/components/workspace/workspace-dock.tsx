import {
    ArrowsPointingInIcon,
    ArrowsPointingOutIcon,
    EllipsisHorizontalIcon,
    EllipsisVerticalIcon,
    XMarkIcon,
} from "@heroicons/react/16/solid";
import { Actions, BorderNode, I18nLabel, Layout, TabNode, TabSetNode } from "flexlayout-react";
import type { Action, IIcons, Model, Node } from "flexlayout-react";
import "flexlayout-react/style/light.css";
import { EmptyState } from "components";
import { useEffect, useRef, useState } from "react";
import type { FocusEvent, MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import { AddMenu } from "src/components/workspace/add-menu";
import { AddTabButton } from "src/components/workspace/add-tab-button";
import { TabFrame } from "src/components/workspace/tab-frame";
import { TabLabel } from "src/components/workspace/tab-label";
import { useTabMenu } from "src/components/workspace/use-tab-menu";
import { usePlacesMenu } from "src/components/workspace/use-places-menu";
import { useTitleOf } from "src/components/workspace/use-tab-title";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { sameContainer, SIDES } from "src/workspace/arrangement";
import type { Container, Side } from "src/workspace/arrangement";
import { DockModel } from "src/workspace/dock-model";
import { containerOfTabSet } from "src/workspace/docking-json";
import { connectTouchDrag } from "src/workspace/touch-drag";

/** The docking library's colours and sizes in the app's own, which follow light and dark */
const THEME = [
    "[--flexlayout-color-background:var(--surface-page)]",
    "[--flexlayout-color-text:var(--color-zinc-950)] dark:[--flexlayout-color-text:var(--color-white)]",
    "[--flexlayout-color-tabset-background:var(--surface-muted)]",
    "[--flexlayout-color-border-background:var(--surface-muted)]",
    "[--flexlayout-color-tab-content:var(--surface-card)]",
    "[--flexlayout-color-border-tab-content:var(--surface-card)]",
    "[--flexlayout-color-tab-selected-background:var(--surface-card)]",
    "[--flexlayout-color-border-tab-selected-background:var(--surface-card)]",
    "[--flexlayout-color-border-tab-unselected-background:transparent]",
    "[--flexlayout-color-tab-unselected:var(--color-zinc-600)] dark:[--flexlayout-color-tab-unselected:var(--color-zinc-400)]",
    "[--flexlayout-color-border-tab-unselected:var(--color-zinc-600)] dark:[--flexlayout-color-border-tab-unselected:var(--color-zinc-400)]",
    "[--flexlayout-color-tabset-divider-line:var(--color-zinc-200)] dark:[--flexlayout-color-tabset-divider-line:var(--color-zinc-800)]",
    "[--flexlayout-color-border-divider-line:var(--color-zinc-200)] dark:[--flexlayout-color-border-divider-line:var(--color-zinc-800)]",
    "[--flexlayout-color-splitter:var(--color-zinc-200)] dark:[--flexlayout-color-splitter:var(--color-zinc-800)]",
    "[--flexlayout-color-splitter-hover:var(--color-brand-500)]",
    "[--flexlayout-color-splitter-drag:var(--color-brand-500)]",
    "[--flexlayout-color-icon:var(--color-zinc-500)] dark:[--flexlayout-color-icon:var(--color-zinc-400)]",
    "[--flexlayout-color-overflow:var(--color-zinc-500)] dark:[--flexlayout-color-overflow:var(--color-zinc-400)]",
    "[--flexlayout-color-toolbar-button-hover:var(--color-zinc-200)] dark:[--flexlayout-color-toolbar-button-hover:var(--color-zinc-700)]",
    "[--flexlayout-color-focus:var(--color-brand-500)]",
    "[--flexlayout-color-drag1:var(--color-brand-500)] [--flexlayout-color-drag2:var(--color-brand-500)]",
    "[--flexlayout-color-drag1-background:--alpha(var(--color-lime-500)/15%)]",
    "[--flexlayout-color-drag2-background:--alpha(var(--color-lime-500)/15%)]",
    "[--flexlayout-color-drag-rect-background:var(--surface-popover)]",
    "[--flexlayout-color-popup-unselected-background:var(--surface-popover)]",
    "[--flexlayout-color-popup-selected-background:var(--surface-muted)]",
    "[--flexlayout-color-popup-border:var(--color-zinc-300)] dark:[--flexlayout-color-popup-border:var(--color-zinc-700)]",
    "[--flexlayout-font-size:0.8125rem] [--flexlayout-font-family:var(--font-sans)]",
    "[--flexlayout-splitter-size:1px] [--flexlayout-splitter-active-size:9px]",
    String.raw`[&_.flexlayout\_\_border\_inner\_tab\_container\_bottom]:static! [&_.flexlayout\_\_border\_inner\_tab\_container\_bottom]:shrink-0`,
    String.raw`[&_:is(.flexlayout\_\_border\_inner\_left,.flexlayout\_\_border\_inner\_right)]:flex-col`,
    String.raw`[&_:is(.flexlayout\_\_border\_inner\_left,.flexlayout\_\_border\_inner\_right)>.flexlayout\_\_tab\_toolbar\_sticky\_buttons\_container]:mt-(--tabs-length)`,
    String.raw`[&_:is(.flexlayout\_\_border\_inner\_left,.flexlayout\_\_border\_inner\_right)>.flexlayout\_\_tab\_toolbar\_sticky\_buttons\_container]:pl-0!`,
    String.raw`[&_[role=tab]]:select-none [&_[role=tab]]:[-webkit-touch-callout:none]`,
    String.raw`[@media_not_((hover:hover)_and_(pointer:fine))]:[&_.flexlayout\_\_tab\_toolbar]:pr-4!`,
].join(" ");

const ICON = "size-4";

const ICONS: IIcons = {
    close: <XMarkIcon className={ICON} />,
    more: <EllipsisHorizontalIcon className={ICON} />,
};

const BUTTON =
    "flex size-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-200 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white";

/**
 * The edge or group a node of the docking library stands for
 *
 * @param node the node
 *
 * @returns the edge or group, `null` for any other node
 */
function containerFor(node: Node): Container | null {
    if (node instanceof TabSetNode) return containerOfTabSet(node.getId());
    if (!(node instanceof BorderNode)) return null;
    const side = SIDES.find((entry) => entry === node.getLocation().getName());
    return side === undefined ? null : { side };
}

/**
 * The Tabs of the Workspace, where the user put them
 *
 * @returns the edges and the middle with their Tab groups
 */
export function WorkspaceDock() {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const arrangement = useWorkspaceState((state) => state.arrangement);
    const titleOf = useTitleOf();
    const [dock] = useState(() => new DockModel());
    const adding = useContextMenu<Container>();
    const [full, setFull] = useState<Partial<Record<Side, boolean>>>({});
    const touching = useContextMenu<string>();
    const placing = useContextMenu<string>();
    const places = usePlacesMenu(placing.open?.item ?? null);
    const tabMenu = useTabMenu(touching.open?.item ?? null, (id) =>
        placing.openAt(id, touching.open?.at ?? { x: 0, y: 0 }),
    );
    const area = useRef<HTMLDivElement>(null);
    const { openAt } = touching;

    useEffect(() => {
        const element = area.current;
        if (element === null) return;
        return connectTouchDrag(element, {
            layout: () => element.querySelector<HTMLElement>(".flexlayout__layout"),
            tabAt: (target) => (target.closest("button") === null ? target.closest<HTMLElement>("[role=tab]") : null),
            onHold: (tab, at) => {
                const id = tab.querySelector<HTMLElement>("[data-tab-label]")?.dataset.tabLabel;
                if (id !== undefined) openAt(id, at);
            },
        });
    }, [openAt]);

    const labels: Record<string, string> = {
        [I18nLabel.Close_Tab]: t("button.close-tab"),
        [I18nLabel.Overflow_Menu_Tooltip]: t("button.more-tabs"),
        [I18nLabel.Error_rendering_component]: t("error.tab-failed"),
    };

    const below = (event: MouseEvent<HTMLElement>) => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect();
        return { x: left, y: bottom + 4 };
    };

    /**
     * Leaves closing to the Workspace, which may have to ask first
     *
     * @param action what the docking library is about to do
     *
     * @returns the action, or nothing where the Workspace does it
     */
    function intercept(action: Action): Action | undefined {
        if (action.type !== Actions.DELETE_TAB) return action;
        store.close([(action.data as { node: string }).node]);
        return undefined;
    }

    /**
     * Takes over what the user did by hand
     *
     * @param _model the model, which the dock has already
     * @param action what they did
     */
    function adopt(_model: Model, action: Action) {
        const change = dock.read(action, store.getState().arrangement);
        store.adopt(change.arrangement, change);
    }

    /**
     * Makes a Tab the active one when its button or the strip beside it is clicked, also where it
     * was on show already, which is no change to the docking library. A double click beside the
     * Tabs maximizes their group or ends that.
     *
     * @param event the click
     */
    function focusStrip(event: MouseEvent<HTMLElement>) {
        const { target } = event;
        if (!(target instanceof Element) || target.closest("button") !== null) return;
        const strip = target.closest(".flexlayout__tabset_tabbar_outer");
        const tab = target.closest("[role=tab]") ?? strip?.querySelector("[role=tab][aria-selected=true]");
        const shown = strip === null ? undefined : tab?.querySelector<HTMLElement>("[data-tab-label]");
        if (shown?.dataset.tabLabel !== undefined) {
            store.focus(shown.dataset.tabLabel);
            if (event.detail === 2 && target.closest("[role=tab]") === null) {
                store.toggleMaximized(shown.dataset.tabLabel);
            }
        }
    }

    /**
     * Leaves the keyboard to the page when the pointer, not a key, put the focus on a Tab's label,
     * so that its shortcuts work right away. It does so once the pointer is let go, because giving
     * up the focus while it is held ends a drag.
     *
     * @param event the focus that arrived
     */
    function leaveKeys(event: FocusEvent<HTMLElement>) {
        const { target } = event;
        if (target.role !== "tab" || target.matches(":focus-visible")) return;
        const released = new AbortController();
        for (const end of ["mouseup", "dragend"]) {
            window.addEventListener(end, () => (released.abort(), target.blur()), { signal: released.signal });
        }
    }

    return (
        <div ref={area} className={`relative min-w-0 flex-1 ${THEME}`} onClick={focusStrip} onFocus={leaveKeys}>
            <Layout
                model={dock.modelFor(arrangement, titleOf)}
                factory={(node) => <TabFrame key={node.getId()} id={node.getId()} />}
                icons={ICONS}
                i18nTranslator={(key) => labels[key]}
                realtimeResize={true}
                onAction={intercept}
                onModelChange={adopt}
                onAuxMouseClick={(node, event) => {
                    if (event.button === 1 && node instanceof TabNode) store.close([node.getId()]);
                }}
                onContextMenu={(node, event) => {
                    const id =
                        node instanceof TabNode
                            ? node.getId()
                            : node instanceof TabSetNode || node instanceof BorderNode
                              ? node.getSelectedNode()?.getId()
                              : undefined;
                    if (id === undefined) return;
                    event.preventDefault();
                    event.stopPropagation();
                    touching.openAt(id, { x: event.clientX, y: event.clientY });
                }}
                onRenderTab={(node, values) => {
                    values.content = <TabLabel id={node.getId()} />;
                }}
                onRenderTabSet={(node, values) => {
                    const container = containerFor(node);
                    if (container === null) return;
                    const selected = node.getSelectedNode()?.getId();
                    const { stickyButtons, buttons } = values;
                    const side = "side" in container ? container.side : null;
                    const apart = side !== null && full[side] === true;
                    (apart ? buttons : stickyButtons).push(
                        <AddTabButton
                            key={"add"}
                            container={container}
                            className={BUTTON}
                            apart={apart}
                            onApart={(now) => {
                                if (side !== null && now !== apart) setFull((sides) => ({ ...sides, [side]: now }));
                            }}
                            onClick={(event) => adding.openAt(container, below(event))}
                        />,
                    );
                    if (selected === undefined) return;
                    const maximized = sameContainer(arrangement.maximized, container);
                    const sizing = maximized ? t("button.restore-group") : t("button.maximize-group");
                    buttons.push(
                        <button
                            key={"menu"}
                            type={"button"}
                            data-tab-menu={selected}
                            className={BUTTON}
                            title={t("accessibility.tab-menu")}
                            aria-label={t("accessibility.tab-menu")}
                            aria-haspopup={"menu"}
                            onClick={(event) => touching.openAt(selected, below(event))}
                        >
                            <EllipsisVerticalIcon className={ICON} />
                        </button>,
                        <button
                            key={"maximize"}
                            type={"button"}
                            className={BUTTON}
                            title={sizing}
                            aria-label={sizing}
                            onClick={() => store.toggleMaximized(selected)}
                        >
                            {maximized ? (
                                <ArrowsPointingInIcon className={ICON} />
                            ) : (
                                <ArrowsPointingOutIcon className={ICON} />
                            )}
                        </button>,
                    );
                }}
                onTabSetPlaceHolder={() => (
                    <div className={"grid h-full w-full place-items-center"}>
                        <EmptyState
                            variant={"bare"}
                            title={t("heading.no-tabs")}
                            description={t("description.no-tabs")}
                        />
                    </div>
                )}
            />
            <AddMenu at={adding.open?.at ?? null} into={adding.open?.item ?? "default"} onClose={adding.close} />
            <ContextMenu
                title={tabMenu.title}
                at={touching.open?.at ?? null}
                sections={tabMenu.sections}
                onClose={touching.close}
            />
            <ContextMenu
                title={t("heading.more-places")}
                at={placing.open?.at ?? null}
                sections={places}
                onClose={placing.close}
            />
        </div>
    );
}
