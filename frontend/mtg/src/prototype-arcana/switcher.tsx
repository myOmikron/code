// PROTOTYPE — throwaway. The floating bar that flips between variants on any of
// the three pages; deliberately in no variant's style.
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const VARIANTS = [
    { key: "current", name: "Heute" },
    { key: "A", name: "Astrolabium" },
    { key: "B", name: "Grimoire (Buch)" },
    { key: "B1", name: "Grimoire · Hauch" },
    { key: "B2", name: "Grimoire · Tinte" },
    { key: "B3", name: "Grimoire · Bann" },
    { key: "C", name: "Obsidian" },
    { key: "C2", name: "Obsidian · Bilder" },
    { key: "D", name: "Werkstatt" },
] as const;

export type VariantKey = (typeof VARIANTS)[number]["key"];

export const variantOf = (raw: string | undefined): VariantKey =>
    VARIANTS.find((known) => known.key === raw)?.key ?? "current";

export function PrototypeSwitcher({ current, note }: { current: VariantKey; note: string }) {
    const navigate = useNavigate();
    const index = VARIANTS.findIndex((variant) => variant.key === current);

    const step = (by: number) => {
        const next = VARIANTS[(index + by + VARIANTS.length) % VARIANTS.length];
        void navigate({
            to: ".",
            search: ((prev: Record<string, unknown>) => ({ ...prev, variant: next.key })) as never,
            replace: true,
        });
    };

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("input, textarea, select, [contenteditable]")) return;
            if (event.key === "ArrowLeft") step(-1);
            if (event.key === "ArrowRight") step(1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    return (
        <div
            className={
                "fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-black px-2 py-1.5 font-mono text-xs text-white shadow-2xl ring-2 ring-white"
            }
        >
            <button onClick={() => step(-1)} className={"rounded-full px-2 py-1 hover:bg-white/20"} aria-label={"prev"}>
                ←
            </button>
            <span className={"px-2 text-center whitespace-nowrap"}>
                {current === "current" ? "–" : current} ({VARIANTS[index].name})
                <span className={"ml-2 text-white/50"}>{note}</span>
            </span>
            <button onClick={() => step(1)} className={"rounded-full px-2 py-1 hover:bg-white/20"} aria-label={"next"}>
                →
            </button>
        </div>
    );
}
