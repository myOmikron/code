import "react-toastify/dist/ReactToastify.css";
import { ThemeProvider, ThemeSelect, ToastContainer } from "../lib/main.ts";
import Showcase from "./Showcase.tsx";

/**
 * The showcase app: a bar to switch the theme at runtime above every component of the library
 */
export default function App() {
    return (
        <ThemeProvider>
            <header
                className={
                    "atlantis:border-atl-edge atlantis:bg-atl-void/90 atlantis:lg:ml-0 relative z-50 flex items-center justify-end gap-3 border-b border-zinc-950/5 bg-white/90 px-4 py-2 backdrop-blur-xl lg:sticky lg:top-0 lg:ml-64 dark:border-white/5 dark:bg-zinc-900/90"
                }
            >
                <span
                    className={
                        "atlantis:font-atl atlantis:text-atl-mute atlantis:uppercase text-sm/6 text-zinc-500 dark:text-zinc-400"
                    }
                >
                    Theme
                </span>
                <ThemeSelect aria-label={"Theme"} className={"w-44"} />
            </header>
            <Showcase />
            <ToastContainer />
        </ThemeProvider>
    );
}
