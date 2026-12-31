import { fileURLToPath } from "node:url";
import type { ServerResponse } from "node:http";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";
import type { Connect, Plugin } from "vite";

// A request that really runs for a while, to see whether moving or hiding a Tab aborts it.
function slowEndpoint(): Plugin {
    const answerLate = (req: Connect.IncomingMessage, res: ServerResponse) => {
        const ms = Number(new URL(req.url ?? "/", "http://x").searchParams.get("ms") ?? 10_000);
        const timer = setTimeout(() => res.end(JSON.stringify({ ms })), ms);
        res.on("close", () => clearTimeout(timer));
    };
    return {
        name: "slow-endpoint",
        configureServer: (server) => void server.middlewares.use("/api/slow", answerLate),
        configurePreviewServer: (server) => void server.middlewares.use("/api/slow", answerLate),
    };
}

export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    plugins: [react(), tailwindcss(), slowEndpoint()],
    server: { port: 5199, strictPort: true, allowedHosts: true },
    preview: { port: 5199, strictPort: true, allowedHosts: true },
});
