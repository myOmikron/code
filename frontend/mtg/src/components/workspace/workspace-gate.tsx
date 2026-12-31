import type { RouterHistory } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import type { MeResponse } from "src/api/generated";
import { ClassicLayout } from "src/components/classic-layout";
import { WorkspaceSurface } from "src/components/workspace/workspace-surface";
import { AccountProvider, useAccount } from "src/context/account";
import { useFormFactor } from "src/workspace/form-factor";

/** The properties for {@link WorkspaceGate} */
export type WorkspaceGateProps = {
    /** The browser's history */
    history: RouterHistory;
};

/**
 * Lets logged-in Accounts into the Workspace and shows everybody else the Classic layout
 *
 * @returns the surface for the current session
 */
export function WorkspaceGate({ history }: WorkspaceGateProps) {
    return (
        <AccountProvider>
            <SessionGate history={history} />
        </AccountProvider>
    );
}

/**
 * Keeps the Workspace of an Account whose session ran out: the login lies over it, and the same
 * Account finds it as it was. A window that becomes a phone's or stops being one changes over to that
 * arrangement, but not while a Tab holds unsaved input.
 *
 * @returns the surface for the current session
 */
function SessionGate({ history }: WorkspaceGateProps) {
    const { account, loading, interrupted } = useAccount();
    const wanted = useFormFactor();
    const [formFactor, setFormFactor] = useState(wanted);
    const changeOver = useCallback(() => setFormFactor(wanted), [wanted]);
    const [held, setHeld] = useState<MeResponse | null>(null);
    if (account !== null && account !== held) setHeld(account);
    const present = account ?? (interrupted ? held : null);

    if (present === null) return loading ? null : <ClassicLayout history={history} />;
    return (
        <WorkspaceSurface
            key={`${present.uuid}.${formFactor}`}
            account={present}
            formFactor={formFactor}
            onReady={wanted === formFactor ? null : changeOver}
            suspended={account === null}
            history={history}
        />
    );
}
