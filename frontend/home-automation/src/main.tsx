import ReactDOM from "react-dom/client";
import "./index.css";
import { ThemeProvider, ToastContainer } from "components";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import "react-toastify/dist/ReactToastify.css";

// Import i18n to initialize it
import "src/i18n";

// Import the generated route tree
import { routeTree } from "./routeTree.gen";

// Create a new router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module "@tanstack/react-router" {
    // eslint-disable-next-line
    interface Register {
        router: typeof router;
    }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
    <ThemeProvider defaultTheme={"atlantis"} themes={["atlantis"]}>
        <ToastContainer closeOnClick={true} />
        <RouterProvider router={router} />
    </ThemeProvider>,
);
