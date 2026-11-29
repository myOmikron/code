import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import svgr from "vite-plugin-svgr";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const apiProxyTarget = process.env.API_PROXY_TARGET ?? "http://localhost:8080";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        tanstackRouter(),
        react(),
        svgr(),
        tailwindcss(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["logo.svg"],
            devOptions: { enabled: true },
            manifest: {
                name: "Home Automation",
                short_name: "Home",
                lang: "de",
                display: "standalone",
                start_url: "/",
                theme_color: "#ffffff",
                background_color: "#ffffff",
                icons: [{ src: "logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
            },
            workbox: {
                globPatterns: ["**/*.{js,css,html,svg,png,woff2}", "locales/**/*.json"],
                navigateFallback: undefined,
                runtimeCaching: [
                    {
                        urlPattern: ({ url }) => url.pathname.startsWith("/api/") || url.pathname.startsWith("/docs/"),
                        handler: "NetworkOnly",
                    },
                    {
                        urlPattern: ({ request }) => request.mode === "navigate",
                        handler: "NetworkFirst",
                        options: {
                            cacheName: "app-shell",
                            networkTimeoutSeconds: 3,
                            cacheableResponse: { statuses: [200] },
                            expiration: { maxEntries: 32 },
                            plugins: [
                                {
                                    handlerDidError: async () => caches.match("/index.html", { ignoreSearch: true }),
                                },
                            ],
                        },
                    },
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            src: "/src",
        },
    },
    server: {
        allowedHosts: true,
        proxy: {
            "/api": apiProxyTarget,
            "/docs": apiProxyTarget,
        },
    },
});
