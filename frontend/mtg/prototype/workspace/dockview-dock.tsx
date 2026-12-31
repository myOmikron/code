import { DockviewDefaultTab, DockviewReact, themeDark, themeLight } from "dockview-react";
import type { DockviewApi, IDockviewPanelHeaderProps, IDockviewPanelProps } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { createContext, useContext, useRef } from "react";
import { initialTabs } from "./docking";
import type { DockProps, TabSpec } from "./docking";
import { log } from "./log";
import { tabHref } from "./tab-routes";

type Params = { spec: TabSpec };
const RenderTab = createContext<DockProps["renderTab"]>(() => null);

function DockTab({ params }: IDockviewPanelProps<Params>) {
    return <div className={"h-full overflow-hidden"}>{useContext(RenderTab)(params.spec)}</div>;
}

function TabHeader(props: IDockviewPanelHeaderProps<Params>) {
    const { spec } = props.params;
    return (
        <DockviewDefaultTab
            {...props}
            hideClose={spec.id === "explorer"}
            className={spec.preview ? "italic" : ""}
            onDoubleClick={() => props.api.updateParameters({ spec: { ...spec, preview: false } })}
        />
    );
}

const components = { tab: DockTab };

// What counts as a change of the arrangement, as in the FlexLayout variant: not which Tab is in
// front, not where it has navigated to and not whether an edge is collapsed
const IGNORED = ["activeGroup", "activeView", "collapsed", "href"];
const arrangement = (json: string) =>
    JSON.stringify(JSON.parse(json), (key, value) => (IGNORED.includes(key) ? undefined : value));

const EDGES = ["left", "right", "bottom"] as const;

function fill(api: DockviewApi) {
    const add = (spec: TabSpec, position?: Parameters<DockviewApi["addPanel"]>[0]["position"], inactive = false) =>
        api.addPanel({ id: spec.id, title: spec.name, component: "tab", params: { spec }, position, inactive });
    initialTabs.first.forEach((spec, i) => add(spec, i ? { referencePanel: initialTabs.first[0].id } : undefined));
    initialTabs.second.forEach((spec) => add(spec, { referencePanel: initialTabs.first[0].id, direction: "right" }));
    for (const edge of EDGES) {
        api.addEdgeGroup(edge, { id: `edge_${edge}`, initialSize: 260, minimumSize: 120 });
        initialTabs[edge].forEach((spec) => add(spec, { referenceGroup: `edge_${edge}` }));
        if (edge !== "left") api.getEdgeGroup(edge)?.collapse();
    }
    api.getPanel(initialTabs.first[0].id)?.api.setActive();
}

export function DockviewDock({ onReady, onActive, onHistory, renderTab }: DockProps) {
    const api = useRef<DockviewApi>(undefined);
    // Undo is an Enterprise feature, so this is what it takes by hand: a snapshot per layout change
    const past = useRef<string[]>([]);
    const future = useRef<string[]>([]);
    const present = useRef("");
    const restoring = useRef(false);

    function snapshot() {
        const json = api.current!.toJSON();
        for (const panel of Object.values(json.panels)) {
            const spec = (panel.params as Params).spec;
            panel.params = { spec: { ...spec, href: tabHref(spec.id) ?? spec.href } };
        }
        return JSON.stringify(json);
    }

    function restore(json: string, reuseExistingPanels = true) {
        restoring.current = true;
        api.current!.fromJSON(JSON.parse(json), { reuseExistingPanels });
        present.current = json;
        // The layout event is sent a microtask late
        setTimeout(() => (restoring.current = false), 50);
        onHistory(past.current.length > 0, future.current.length > 0);
    }

    function step(from: string[], to: string[]) {
        const json = from.pop();
        if (json === undefined) return;
        to.push(snapshot());
        restore(json);
    }

    function start(dockview: DockviewApi) {
        api.current = dockview;
        fill(dockview);
        present.current = snapshot();
        dockview.onDidLayoutChange(() => {
            if (restoring.current) return;
            const next = snapshot();
            const before = present.current;
            present.current = next;
            if (arrangement(next) === arrangement(before)) return;
            past.current.push(before);
            future.current = [];
            onHistory(true, false);
        });
        dockview.onWillDragPanel(({ panel }) => log(`dockview drag starts: ${panel.title}`));
        dockview.onDidMovePanel(({ panel }) => log(`dockview moved: ${panel.title}`));
        let middle = dockview.getPanel(initialTabs.first[0].id)?.group;
        dockview.onDidActivePanelChange((event) => {
            const active = dockview.activePanel?.group;
            if (active?.api.location.type === "grid") middle = active;
            const id = dockview.activePanel?.id;
            if (event && id && id !== "explorer") onActive(id);
        });
        const specOf = (id: string) => (dockview.getPanel(id)?.params as Params | undefined)?.spec;
        const keep = (id: string) => {
            const spec = specOf(id);
            if (spec?.preview) dockview.getPanel(id)?.api.updateParameters({ spec: { ...spec, preview: false } });
        };
        onReady({
            tabs: () => dockview.panels.map((panel) => (panel.params as Params).spec),
            activate: (id) => {
                const panel = dockview.getPanel(id);
                panel?.api.setActive();
                if (panel?.group.api.isCollapsed()) panel.group.api.expand();
            },
            open: (spec) => {
                const old = spec.preview ? dockview.panels.find((panel) => specOf(panel.id)?.preview) : undefined;
                const open = middle && dockview.groups.includes(middle) ? middle : undefined;
                const inGrid = dockview.groups.find((group) => group.api.location.type === "grid");
                const group = old?.group ?? open ?? inGrid;
                dockview.addPanel({
                    id: spec.id,
                    title: spec.name,
                    component: "tab",
                    params: { spec },
                    position: group ? { referenceGroup: group } : { direction: "right" },
                });
                old?.api.close();
            },
            keep,
            undo: () => step(past.current, future.current),
            redo: () => step(future.current, past.current),
            save: snapshot,
            load: (json) => {
                past.current = [];
                future.current = [];
                restore(json, false);
                const id = dockview.activePanel?.id;
                if (id && id !== "explorer") onActive(id);
            },
        });
        onActive(initialTabs.first[0].id);
    }

    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    return (
        <RenderTab value={renderTab}>
            <DockviewReact
                className={"absolute inset-0"}
                theme={dark ? themeDark : themeLight}
                components={components}
                defaultTabComponent={TabHeader}
                defaultRenderer={"always"}
                onReady={(event) => start(event.api)}
                getTabContextMenuItems={({ panel, api: dockview }) => {
                    const spec = (panel.params as Params).spec;
                    return [
                        {
                            label: "Keep open",
                            disabled: !spec.preview,
                            action: () => panel.api.updateParameters({ spec: { ...spec, preview: false } }),
                        },
                        "separator",
                        ...EDGES.map((edge) => ({
                            label: `Move to the ${edge} edge`,
                            action: () => {
                                const group = dockview.groups.find(({ id }) => id === `edge_${edge}`);
                                if (group) panel.api.moveTo({ group });
                            },
                        })),
                        {
                            label: "Split right",
                            action: () => panel.api.moveTo({ group: panel.group, position: "right" }),
                        },
                        "separator",
                        "closeOthers",
                        "close",
                    ];
                }}
            />
        </RenderTab>
    );
}
