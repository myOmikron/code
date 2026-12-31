import {
    Actions,
    BorderNode,
    ContextMenuBuilder,
    DockLocation,
    Layout,
    Model,
    showPopupMenu,
    TabNode,
    TabSetNode,
    useUndo,
} from "flexlayout-react";
import type { Action, IJsonModel, IJsonTabNode, Node } from "flexlayout-react";
import "flexlayout-react/style/combined.css";
import { useEffect, useRef } from "react";
import { initialTabs } from "./docking";
import type { DockProps, TabSpec } from "./docking";
import { log } from "./log";
import { tabHref } from "./tab-routes";

const toJson = (spec: TabSpec): IJsonTabNode => ({
    type: "tab",
    id: spec.id,
    name: spec.name,
    component: "tab",
    enableClose: spec.id !== "explorer",
    config: { href: spec.href, preview: spec.preview },
});
const toSpec = (node: TabNode): TabSpec => ({ id: node.getId(), name: node.getName(), ...node.getConfig() });

const initial: IJsonModel = {
    global: { tabEnableRenderOnDemand: true, tabSetEnableDeleteWhenEmpty: true, borderSize: 260, borderMinSize: 120 },
    borders: [
        { location: "left", selected: 0, children: initialTabs.left.map(toJson) },
        { location: "right", selected: -1, children: initialTabs.right.map(toJson) },
        { location: "bottom", selected: -1, children: initialTabs.bottom.map(toJson) },
    ],
    layout: {
        type: "row",
        children: [
            { type: "tabset", id: "middle", weight: 60, active: true, children: initialTabs.first.map(toJson) },
            { type: "tabset", weight: 40, children: initialTabs.second.map(toJson) },
        ],
    },
};

function tabNode(model: Model, id: string | undefined) {
    const node = id === undefined ? undefined : model.getNodeById(id);
    return node instanceof TabNode ? node : undefined;
}

function tabNodes(model: Model) {
    const tabs: TabNode[] = [];
    model.visitNodes((node) => void (node instanceof TabNode && tabs.push(node)));
    return tabs;
}

/** The Tabs of a collapsed border are not selected */
const isShown = (node: TabNode | undefined) => node?.isSelected() ?? false;

export function FlexLayoutDock({ onReady, onActive, onHistory, renderTab }: DockProps) {
    const { model, setModel, undo, redo, canUndo, canRedo } = useUndo(() => Model.fromJson(initial), {
        // Bringing a Tab to the front is not a change of the arrangement
        ignoreActionTypes: [Actions.SET_ACTIVE_TABSET, Actions.SELECT_TAB],
    });
    const current = useRef(model!);
    current.current = model!;
    const focused = useRef<string>(undefined);

    function focus(id: string | undefined) {
        if (id === undefined || id === "explorer" || focused.current === id) return;
        focused.current = id;
        onActive(id);
    }

    // FlexLayout's active tabset never is a border, so the focused Tab has to be tracked here
    function trackFocus(action?: Action) {
        const m = current.current;
        const type = action?.type;
        const data: Record<string, any> = action?.data ?? {}; // eslint-disable-line @typescript-eslint/no-explicit-any
        const touched =
            type === Actions.SELECT_TAB
                ? data.tabNode
                : type === Actions.MOVE_NODE
                  ? data.fromNode
                  : type === Actions.ADD_TAB
                    ? data.json.id
                    : undefined;
        if (isShown(tabNode(m, touched))) return focus(touched);
        const active = m.getActiveTabset()?.getSelectedNode()?.getId();
        if (type === Actions.SET_ACTIVE_TABSET || !isShown(tabNode(m, focused.current))) focus(active);
    }

    useEffect(() => onHistory(canUndo, canRedo), [canUndo, canRedo, onHistory]);
    useEffect(() => trackFocus(), [model]); // eslint-disable-line react-hooks/exhaustive-deps

    function keep(id: string) {
        const node = tabNode(current.current, id);
        if (node?.getConfig()?.preview)
            node.getModel().doAction(
                Actions.updateNodeAttributes(id, { config: { ...node.getConfig(), preview: false } }),
            );
    }

    useEffect(() => {
        onReady({
            tabs: () => tabNodes(current.current).map(toSpec),
            activate: (id) => {
                const node = tabNode(current.current, id);
                // Selecting the shown Tab of a border would collapse it
                if (node && !(node.getParent() instanceof BorderNode && node.isSelected()))
                    node.getModel().doAction(Actions.selectTab(id));
                focus(id);
            },
            open: (spec) => {
                const m = current.current;
                const old = spec.preview ? tabNodes(m).find((node) => node.getConfig()?.preview) : undefined;
                const target = (old?.getParent() ?? m.getActiveTabset() ?? m.getFirstTabSet())!;
                const index = old ? target.getChildren().indexOf(old) : -1;
                const add = Actions.addTab(toJson(spec), target.getId(), DockLocation.CENTER, index, true);
                m.doAction(old ? Actions.group([add, Actions.deleteTab(old.getId())]) : add);
                focus(spec.id);
            },
            keep,
            undo,
            redo,
            save: () => JSON.stringify(current.current.toJson()),
            load: (json) => {
                focused.current = undefined;
                setModel(Model.fromJson(JSON.parse(json)));
            },
        });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    function showMenu(node: Node, anchor: { x: number; y: number }) {
        const tab = node instanceof TabNode ? node : (node as TabSetNode | BorderNode).getSelectedNode();
        const container = tab instanceof TabNode ? tab.getLayoutRef() : undefined;
        if (!(tab instanceof TabNode) || !container) return;
        const id = tab.getId();
        const move = (label: string, to: string, location: DockLocation) => ({
            key: label,
            label,
            onSelect: () => tab.getModel().doAction(Actions.moveNode(id, to, location, -1, true)),
        });
        const parent = tab.getParent()!;
        showPopupMenu({
            anchor,
            container,
            onClose: () => {},
            items: new ContextMenuBuilder(tab)
                .addCustom({
                    key: "keep",
                    label: "Keep open",
                    disabled: !tab.getConfig()?.preview,
                    onSelect: () => keep(id),
                })
                .addDivider()
                .addCustom(move("Move to the left edge", "border_left", DockLocation.CENTER))
                .addCustom(move("Move to the right edge", "border_right", DockLocation.CENTER))
                .addCustom(move("Move to the bottom edge", "border_bottom", DockLocation.CENTER))
                .addCustom(
                    move(
                        "Split right",
                        parent instanceof TabSetNode ? parent.getId() : current.current.getFirstTabSet()!.getId(),
                        DockLocation.RIGHT,
                    ),
                )
                .addDivider()
                .add("closeOthers")
                .add("close")
                .build(),
        });
    }

    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    return (
        <div className={`absolute inset-0 flexlayout__theme_alpha_${dark ? "dark" : "light"}`}>
            <Layout
                model={model!}
                factory={(node) => <FlexTab node={node} onFocus={focus} renderTab={renderTab} />}
                onModelChange={(_, action) => {
                    log(`flexlayout ${action.type}`);
                    trackFocus(action);
                }}
                onContextMenu={(node, event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    showMenu(node, { x: event.clientX, y: event.clientY });
                }}
                onRenderTab={(node, values) => {
                    if (node.getConfig()?.preview)
                        values.content = (
                            <i data-preview onDoubleClick={() => keep(node.getId())}>
                                {node.getName()}
                            </i>
                        );
                }}
                onRenderTabSet={(node, values) => {
                    // iPadOS never sends contextmenu, so the menu needs a button too
                    values.buttons.push(
                        <button
                            key={"menu"}
                            aria-label={"Tab menu"}
                            className={"px-2"}
                            onClick={(event) => showMenu(node, { x: event.clientX, y: event.clientY })}
                        >
                            ⋮
                        </button>,
                    );
                }}
            />
        </div>
    );
}

type FlexTabProps = { node: TabNode; onFocus: (id: string) => void; renderTab: DockProps["renderTab"] };

function FlexTab({ node, onFocus, renderTab }: FlexTabProps) {
    useEffect(() => {
        // Called before every serialization, undo snapshots included
        node.setEventListener("save", () => {
            const href = tabHref(node.getId());
            if (href !== undefined) node.getConfig().href = href;
        });
        return () => node.removeEventListener("save");
    }, [node]);
    const id = node.getId();
    return (
        <div className={"h-full"} onPointerDownCapture={() => onFocus(id)} onFocusCapture={() => onFocus(id)}>
            {renderTab(toSpec(node))}
        </div>
    );
}
