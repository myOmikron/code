import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import "./index.css";
import App from "./App.tsx";

const router = createRouter({ routeTree: createRootRoute({ component: App }) });

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>,
);
