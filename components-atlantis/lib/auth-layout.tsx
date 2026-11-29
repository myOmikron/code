import React from "react";
import { Backdrop } from "./backdrop.tsx";
import { ConsoleFrame } from "./console-frame.tsx";

/**
 * The properties for {@link AuthLayout}
 */
export type AuthLayoutProps = {
    /** The code line in the middle of the console frame's header */
    title?: React.ReactNode;
    /** Fixed behind everything instead of the {@link Backdrop}, e.g. an animated scene */
    backdrop?: React.ReactNode;
    /** The login form */
    children?: React.ReactNode;
};

/**
 * One console frame in the middle of the screen, for pages shown before login
 */
export function AuthLayout(props: AuthLayoutProps) {
    return (
        <main className={"flex min-h-dvh flex-col items-center justify-center p-4"}>
            {props.backdrop ?? <Backdrop />}
            <ConsoleFrame title={props.title} className={"w-full max-w-md"} bodyClassName={"px-6 py-8 sm:px-10"}>
                {props.children}
            </ConsoleFrame>
        </main>
    );
}
