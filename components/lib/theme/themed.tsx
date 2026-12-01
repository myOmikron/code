import React from "react";
import { useLook } from "./theme-provider.tsx";
import type { Look } from "./theme.ts";

/**
 * One implementation of a component per {@link Look}, all with the same properties
 */
export type ThemedImplementations<P> = Record<Look, React.ComponentType<P>>;

/**
 * A component that renders the implementation of the current look
 *
 * Every implementation takes the same properties `P`; an implementation whose library has a
 * different API adapts them. A `ref` is a property in React 19 and passes through as well.
 *
 * @param name the component's name, for the React devtools
 * @param implementations the implementation of each look
 * @returns the component
 */
export function themed<P extends object>(name: string, implementations: ThemedImplementations<P>) {
    /**
     * The implementation of the current look
     *
     * @param props the properties, passed on as they are
     * @returns the rendered implementation
     */
    function Themed(props: P) {
        const Implementation = implementations[useLook()];
        return <Implementation {...props} />;
    }
    Themed.displayName = name;
    return Themed;
}
