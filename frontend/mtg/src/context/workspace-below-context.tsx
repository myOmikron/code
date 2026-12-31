import { createContext, useContext } from "react";

/** The Workspace as a Classic page over it reaches it */
export type WorkspaceBelow = {
    /** What the way back to it is called */
    label: string;
    /** Closes the page, which shows the Workspace again */
    uncover: () => void;
    /** Logs out, asking first where that would lose unsaved input in the Workspace */
    logout: () => void;
};

const WorkspaceBelowContext = createContext<WorkspaceBelow | null>(null);

/** Tells the Classic pages in it which Workspace they lie over */
export const WorkspaceBelowProvider = WorkspaceBelowContext.Provider;

/** @returns the Workspace under the page, `null` for a page that stands alone, as all do in the Classic layout */
export function useWorkspaceBelow(): WorkspaceBelow | null {
    return useContext(WorkspaceBelowContext);
}
