import { notify } from "components";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import { isMatchTransportFailure, setOfflineMatchAccount } from "src/utils/offline-match-scope";
import { SESSION_STORE } from "src/api/session";
import type { MeResponse } from "src/api/generated";

/**
 * Who is logged in, if anyone.
 *
 * Not a guard: the chrome needs to tell "not logged in" apart from "still checking".
 * Routes that require an account use {@link RequireAccount}.
 */
export type AccountContextValue = {
    /** The logged-in account, or `null` when nobody is */
    account: MeResponse | null;
    /** True while the initial session check is still running */
    loading: boolean;
    /** The session could not be checked because transport is unavailable. */
    unavailable: boolean;
    /** The session ended by itself while somebody was logged in, and nobody has logged in since */
    interrupted: boolean;
    /**
     * Re-read the session from the server — call after a successful login
     *
     * Returns the account it found, so a caller can use it without waiting for a re-render.
     */
    refresh: () => Promise<MeResponse | null>;
    /** Drop the session, server-side and here */
    logout: () => Promise<void>;
};

/**
 * How long the session read may take before the app gives up on it.
 *
 * The chrome renders neither the avatar nor the login button while the check is
 * running, so a request that never answers — a stack that is still starting, a
 * gateway routing to nothing — would leave the app with no way in at all. On a
 * deadline the answer becomes "nobody is logged in", which is wrong at worst
 * for as long as the backend is unreachable and shows the login button either
 * way.
 */
const SESSION_DEADLINE_MS = 8_000;

const ACCOUNT_CONTEXT = createContext<AccountContextValue | null>(null);

/**
 * The properties for {@link AccountProvider}
 */
export type AccountProviderProps = {
    children: ReactNode;
};

/**
 * Reads the session once at startup and shares it with the whole app
 *
 * Inside another provider it hands on that one's session: the Workspace reads it for the
 * Classic pages lying over it.
 *
 * @returns the provider
 */
export function AccountProvider({ children }: AccountProviderProps) {
    const outer = useContext(ACCOUNT_CONTEXT);
    return outer === null ? <SessionProvider>{children}</SessionProvider> : children;
}

/**
 * The properties for {@link SessionProvider}
 */
type SessionProviderProps = AccountProviderProps;

function SessionProvider({ children }: SessionProviderProps) {
    const [tg] = useTranslation();
    const [account, setAccount] = useState<MeResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [unavailable, setUnavailable] = useState(false);
    const [interrupted, setInterrupted] = useState(false);

    const refresh = useCallback(async () => {
        let current: MeResponse | null;
        try {
            current = await Api.accounts.me(AbortSignal.timeout(SESSION_DEADLINE_MS));
            setUnavailable(false);
            setOfflineMatchAccount(current?.uuid ?? null);
        } catch (error) {
            // A 401 is the normal answer for a visitor, not an error worth reporting.
            // Anything else means the backend did not answer, which is worth a line
            // in the console — the page itself looks the same as for a visitor.
            if (error instanceof DOMException) console.error("session check gave up", error);
            current = null;
            setUnavailable(isMatchTransportFailure(error));
            if (!isMatchTransportFailure(error)) setOfflineMatchAccount(null);
        }
        setAccount(current);
        if (current !== null) setInterrupted(false);
        setLoading(false);
        return current;
    }, []);

    // Toasts here rather than at the button, so every caller gets the confirmation.
    const logout = useCallback(async () => {
        setOfflineMatchAccount(null);
        setAccount(null);
        setInterrupted(false);
        setUnavailable(false);
        await Api.auth.logout();
        setAccount(null);
        notify.success(tg("toast.logged-out"));
    }, [tg]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const accountRef = useRef<MeResponse | null>(null);
    accountRef.current = account;

    useEffect(() => {
        SESSION_STORE.subscribe((end) => {
            const wasLoggedIn = accountRef.current !== null;
            setOfflineMatchAccount(null);
            setUnavailable(false);
            setAccount(null);
            setInterrupted((before) => end === "expired" && (before || wasLoggedIn));
            setLoading(false);
            if (end === "locked") {
                notify.error(tg("toast.account-locked"));
            } else if (wasLoggedIn) {
                Api.accounts.me().catch(() => notify.error(tg("toast.session-expired")));
            }
        });
    }, [tg]);

    const value = useMemo(
        () => ({ account, loading, unavailable, interrupted, refresh, logout }),
        [account, loading, unavailable, interrupted, refresh, logout],
    );
    return <ACCOUNT_CONTEXT value={value}>{children}</ACCOUNT_CONTEXT>;
}

/**
 * Access the current session
 *
 * @returns who is logged in, plus refresh and logout
 */
export function useAccount(): AccountContextValue {
    const value = useContext(ACCOUNT_CONTEXT);
    if (!value) throw new Error("useAccount must be used inside an AccountProvider");
    return value;
}
