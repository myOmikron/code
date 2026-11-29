import { createRootRoute, ErrorComponentProps, Outlet } from "@tanstack/react-router";
import React from "react";
import { ErrorContext } from "src/context/error-context";
import { Button, Heading, Panel, Text } from "components-atlantis";

/**
 * The root error component
 */
function ErrorComponent(props: ErrorComponentProps) {
    return (
        <div className={"flex min-h-dvh w-full items-center justify-center p-4"}>
            <Panel lit={true} className={"w-full max-w-lg"} bodyClassName={"flex flex-col gap-6"}>
                <Heading>{String(props.error)}</Heading>
                <Text className={"whitespace-pre-wrap"}>{props.info?.componentStack}</Text>

                <Button variant={"primary"} className={"w-full"} onClick={() => props.reset()}>
                    Try again
                </Button>

                <Button className={"w-full"} onClick={() => history.back()}>
                    Back
                </Button>
            </Panel>
        </div>
    );
}

export const Route = createRootRoute({
    component: () => (
        <>
            <ErrorContext />
            <Outlet />
        </>
    ),

    errorComponent: (err) => <ErrorComponent {...err} />,
});
