/** Keeps the docking library's model in step with the arrangement */

import { Actions, Model, TabNode } from "flexlayout-react";
import type { Action } from "flexlayout-react";
import type { Arrangement, Tab } from "src/workspace/arrangement";
import { fromDocking, toDocking } from "src/workspace/docking-json";

/** What the user did to the arrangement by hand */
export type DockChange = {
    /** The arrangement afterwards */
    arrangement: Arrangement;
    /** The Tab they touched, if any */
    focus: string | null;
    /** Whether Tabs moved */
    moved: boolean;
};

/**
 * The model of the docking library, made anew only where the arrangement was changed by somebody
 * else than the library itself. A new model takes over the views of the one before.
 */
export class DockModel {
    private model: Model | undefined;
    private shown: Pick<Arrangement, "edges" | "middle" | "maximized"> | null = null;
    private names = "";

    /**
     * The model that shows an arrangement
     *
     * @param arrangement the arrangement
     * @param nameOf what a Tab is called
     *
     * @returns the model, the same one while nothing it shows has changed
     */
    modelFor(arrangement: Arrangement, nameOf: (tab: Tab) => string): Model {
        const names = JSON.stringify(Object.values(arrangement.tabs).map((tab) => [tab.id, nameOf(tab)]));
        const { shown } = this;
        if (
            this.model === undefined ||
            names !== this.names ||
            shown?.edges !== arrangement.edges ||
            shown.middle !== arrangement.middle ||
            shown.maximized !== arrangement.maximized
        ) {
            this.model = Model.fromJson(toDocking(arrangement, nameOf), this.model);
            this.names = names;
            this.shown = arrangement;
        }
        return this.model;
    }

    /**
     * Reads what the user did
     *
     * @param action the library's own account of it
     * @param before the arrangement it was done to
     *
     * @returns the change
     */
    read(action: Action, before: Arrangement): DockChange {
        const model = this.model!;
        const arrangement = fromDocking(model.toJson(), before);
        this.shown = arrangement;
        return { arrangement, focus: this.touched(action, model), moved: action.type === Actions.MOVE_NODE };
    }

    /**
     * The Tab an action was about
     *
     * @param action the action
     * @param model the model after it
     *
     * @returns the Tab's id, `null` for an action about none
     */
    private touched(action: Action, model: Model): string | null {
        const data = action.data as Record<string, unknown>;
        const about: Record<string, unknown> = {
            [Actions.SELECT_TAB]: data.tabNode,
            [Actions.MOVE_NODE]: data.fromNode,
        };
        const id = about[action.type];
        const node = typeof id === "string" ? model.getNodeById(id) : undefined;
        return node instanceof TabNode ? node.getId() : null;
    }
}
