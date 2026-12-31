import type { RouterHistory } from "@tanstack/react-router";
import { ClassicLayout } from "src/components/classic-layout";
import { ClassicReturn } from "src/components/workspace/classic-return";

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
    return (
        <>
            {!suspended && <ClassicReturn />}
            <ClassicLayout history={history} />
        </>
    );
}
