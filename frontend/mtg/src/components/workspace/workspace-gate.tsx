import { RouterProvider } from "@tanstack/react-router";
import { useState } from "react";
import type { MeResponse } from "src/api/generated";
import { WorkspaceSurface } from "src/components/workspace/workspace-surface";
import { AccountProvider, useAccount } from "src/context/account";
import type { AppRouter } from "src/router";
import { useFormFactor } from "src/workspace/form-factor";

/** The properties for {@link WorkspaceGate} */
export type WorkspaceGateProps = {
    /** The router of the Classic pages, for whoever is not logged in */
    router: AppRouter;
};

/**
 * Lets logged-in Accounts into the Workspace and shows everybody else the Classic layout
 *
 * @returns the surface for the current session
 */
export function WorkspaceGate({ router }: WorkspaceGateProps) {
    return (
        <AccountProvider>
            <SessionGate router={router} />
        </AccountProvider>
    );
}

/**
 * Keeps the Workspace of an Account whose session ran out: the login lies over it, and the same
 * Account finds it as it was
 *
 * @returns the surface for the current session
 */
function SessionGate({ router }: WorkspaceGateProps) {
    const { account, loading, interrupted } = useAccount();
    const formFactor = useFormFactor();
    const [held, setHeld] = useState<MeResponse | null>(null);
    if (account !== null && account !== held) setHeld(account);
    const present = account ?? (interrupted ? held : null);

    if (present === null) return loading ? null : <RouterProvider router={router} />;
    return (
        <WorkspaceSurface
            key={`${present.uuid}.${formFactor}`}
            account={present}
            formFactor={formFactor}
            suspended={account === null}
            router={router}
        />
    );
}
