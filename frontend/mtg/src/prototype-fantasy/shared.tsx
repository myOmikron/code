// PROTOTYPE — throwaway. The few leaves the variants share: a link that takes a
// plain path, the mana pips, and the floating switcher. No shared layout on purpose.
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { CSSProperties, ReactNode } from "react";

/** A router link by plain path — the variants carry hrefs as data */
export function Go(props: {
    to: string;
    className?: string;
    style?: CSSProperties;
    title?: string;
    /** Marks the entry for the page being looked at */
    on?: boolean;
    children?: ReactNode;
}) {
    return (
        <Link
            to={props.to as "/home"}
            className={props.className}
            style={props.style}
            title={props.title}
            data-on={props.on ? "true" : undefined}
        >
            {props.children}
        </Link>
    );
}

/** A deck's colour identity as mana symbols */
export function Pips({ colors, className = "size-4" }: { colors: Array<string>; className?: string }) {
    return (
        <span className={"inline-flex items-center gap-0.5"}>
            {(colors.length > 0 ? colors : ["C"]).map((color) => (
                <img key={color} src={`/card-symbols/${color}.svg`} alt={color} className={className} />
            ))}
        </span>
    );
}

/** Where the app's sections live; every variant draws its own navigation from it */
export const SECTIONS = [
    { to: "/home", label: "Start", glyph: "⌂" },
    { to: "/decks", label: "Meine Decks", glyph: "⚔" },
    { to: "/collections", label: "Sammlung", glyph: "❖" },
    { to: "/watch-lists", label: "Beobachtungslisten", glyph: "◉" },
    { to: "/global/decks", label: "Decks entdecken", glyph: "✥" },
    { to: "/tournaments", label: "Turniere", glyph: "♛" },
    { to: "/game-utils", label: "Spieltisch", glyph: "♥" },
    { to: "/scan", label: "Scanner", glyph: "✦" },
    { to: "/dating", label: "Dating", glyph: "♨" },
];

export const VARIANTS = [
    { key: "current", name: "Heute" },
    { key: "A", name: "Kartentisch" },
    { key: "B", name: "Heldenbogen" },
    { key: "C", name: "Spielleiterschirm" },
] as const;

export type VariantKey = (typeof VARIANTS)[number]["key"];

/** The bar that flips between variants; deliberately not in any variant's style */
export function PrototypeSwitcher({ current, sample }: { current: VariantKey; sample: boolean }) {
    const navigate = useNavigate();
    const index = VARIANTS.findIndex((variant) => variant.key === current);

    const step = (by: number) => {
        const next = VARIANTS[(index + by + VARIANTS.length) % VARIANTS.length];
        void navigate({ to: "/home", search: { variant: next.key }, replace: true });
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
                <span className={"ml-2 text-white/50"}>{sample ? "Beispieldaten" : "echte Daten"}</span>
            </span>
            <button onClick={() => step(1)} className={"rounded-full px-2 py-1 hover:bg-white/20"} aria-label={"next"}>
                →
            </button>
        </div>
    );
}
