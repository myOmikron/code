import React, { useEffect } from "react";

/**
 * Function which should trigger in case of error
 */
type ErrorListener = (error: unknown) => void;

/**
 * Handler for errors and has to be a singleton
 */
class ErrorStore {
    private listeners: Array<ErrorListener> = [];

    /**
     * Register a new ErrorListener, which takes over from the one before it until it lets go
     *
     * @param listener ErrorListener
     *
     * @returns the way to let go
     */
    subscribe(listener: ErrorListener): () => void {
        this.listeners = [...this.listeners, listener];
        return () => {
            this.listeners = this.listeners.filter((entry) => entry !== listener);
        };
    }

    /**
     * Triggers the ErrorListener registered last
     *
     * @param error error
     */
    report(error: unknown) {
        this.listeners.at(-1)?.(error);
    }
}

export const ERROR_STORE = new ErrorStore();

/**
 * The properties for {@link ErrorContext}
 */
export type ErrorContextProps = {};

/**
 * Error Container which stays in the root and has to be a singleton
 *
 * Rethrows into the router's `errorComponent`, so an API error surfaces on the same
 * screen as an error thrown by a route.
 */
export function ErrorContext(props: ErrorContextProps) {
    const [error, setError] = React.useState<unknown>(null);

    useEffect(() => ERROR_STORE.subscribe(setError), []);

    if (error) {
        throw error;
    }

    return undefined;
}
