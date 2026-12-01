import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import "./index.css";
import App from "./App.tsx";

void i18n.use(initReactI18next).init({
    lng: "en",
    resources: {
        en: {
            translation: {
                accessibility: {
                    "country-code": "Country code",
                    progress: "Progress",
                    "step-error": "Failed",
                },
                label: {
                    "theme-system": "Match system",
                    "theme-light": "Light",
                    "theme-dark": "Dark",
                    "theme-atlantis": "Atlantis",
                    "step-x-of-y": "Step {{current}} of {{total}}",
                    "estimated-crack-time": "Estimated time to crack: {{time}}",
                    english: "English",
                    german: "German",
                    seconds: "seconds",
                    minutes: "minutes",
                    hours: "hours",
                    days: "days",
                    weeks: "weeks",
                    months: "months",
                    years: "years",
                    centuries: "centuries",
                },
            },
        },
    },
});

/**
 * A child route that takes two seconds to load, so the `Outlet` shows its loading state first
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
