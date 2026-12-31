import type { RouterHistory } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ClassicLayout } from "src/components/classic-layout";
import { ClassicReturn } from "src/components/workspace/classic-return";
import { WorkspaceBelowProvider } from "src/context/workspace-below-context";
import { useWorkspace } from "src/context/workspace-context";

/** The properties for {@link ClassicCover} */
export type ClassicCoverProps = {
    /** The history the Classic pages over the Workspace work on */
    history: RouterHistory;
    /** Whether the session ran out, which leaves no way back before logging in */
    suspended: boolean;
};

/**
 * A Classic page over the Workspace, which stays as it is underneath.
 *
 * @returns the page
 */
export function ClassicCover({ history, suspended }: ClassicCoverProps) {
    const [t] = useTranslation("workspace");
    const { url, logout } = useWorkspace();
    const below = useMemo(
        () => (suspended ? null : { label: t("button.back-to-workspace"), uncover: url.uncover, logout }),
        [suspended, t, url, logout],
    );
    return (
        <WorkspaceBelowProvider value={below}>
            {!suspended && <ClassicReturn />}
            <ClassicLayout history={history} />
        </WorkspaceBelowProvider>
    );
}
