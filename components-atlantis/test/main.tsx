import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import "./index.css";
import App from "./App.tsx";

/**
 * A child route that takes two seconds to load, so the `Outlet` shows its ring first
 */
const Gate = React.lazy(() => new Promise((resolve) => setTimeout(resolve, 2000)).then(() => import("./Gate.tsx")));

const rootRoute = createRootRoute({ component: App });
const gateRoute = createRoute({ getParentRoute: () => rootRoute, path: "$", component: Gate });
const router = createRouter({ routeTree: rootRoute.addChildren([gateRoute]) });

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>,
);
