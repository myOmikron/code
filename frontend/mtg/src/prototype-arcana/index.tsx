// PROTOTYPE — throwaway, not production code. Round three of the fantasy redesign.
//
// Question: what should a mysterious high-fantasy mtg frontend look like —
// geometric, compass constructions, circles, runes — memorable, not AI slop?
// Plan: three schools, each drawn across three pages, switchable via `?variant=`
// on the existing routes `/home`, `/decks` and `/decks/$deckUuid/cards`:
//   A Astrolabium — night sky and brass, rings that turn, decks as stars
//   B Grimoire    — vellum and iron-gall ink, a geometer's construction lines
//   C Obsidian    — black glass, glowing sigils, monoliths and a ritual circle
// Round four: B1–B3 are the Grimoire as a homepage instead of a book, in three
// strengths, with quill-drawn lines in the background; C2 is Obsidian carrying
// the card images. On the deck pages B1–B3 fall back to the Grimoire's.
// Round five: B1/B2 get their own builders laid out like C's; D "Werkstatt" is
// an editor-like workspace after VS Code — sidebars, panels, tabs, resizable.
// The variant key sticks while you move between the pages, so a school is judged
// as a whole. `current` is the app as it is today.
//
// Prototype constraints, on purpose: German strings hardcoded (no i18n), each
// school forces its own theme (no dark-mode pair), fonts from Google Fonts,
// nothing is written to the backend (the builder edits an in-memory copy and
// searches Scryfall directly). Round two (tavern table) lives in
// `src/prototype-fantasy/` and is no longer wired.
import type { ReactNode } from "react";
import { useDeckLabels } from "src/components/deck-labels";
import { useBareChrome } from "src/context/chrome-context";
import "./arcana.css";
import { AstroBuilder } from "./astrolabium/builder";
import { AstroDecks } from "./astrolabium/decks";
import { AstroHome } from "./astrolabium/home";
import { buildBuild, buildDecks, buildHome } from "./data";
import type { BuildData, DecksData, HomeData } from "./data";
import { GrimoireBuilder } from "./grimoire/builder";
import { GrimoireBuilderHauch, GrimoireBuilderTinte } from "./grimoire/builder-quill";
import { GrimoireDecks } from "./grimoire/decks";
import { GrimoireHome } from "./grimoire/home";
import { GrimoireHomeBann, GrimoireHomeHauch, GrimoireHomeTinte } from "./grimoire/home-quill";
import { ObsidianBuilder } from "./obsidian/builder";
import { ObsidianDecks } from "./obsidian/decks";
import { ObsidianHome } from "./obsidian/home";
import { ObsidianBuilderImages, ObsidianDecksImages, ObsidianHomeImages } from "./obsidian/images";
import { ArcanaVariant } from "./sigil";
import { PrototypeSwitcher, variantOf } from "./switcher";
import { WerkstattBuilder, WerkstattDecks, WerkstattHome } from "./werkstatt";

/** Lifts a variant out of the app's layout, so each school owns the whole screen */
function Stage({ variant, children }: { variant: string; children: ReactNode }) {
    return (
        <ArcanaVariant.Provider value={variant}>
            <div className={"fixed inset-0 z-40 overflow-x-hidden overflow-y-auto"}>{children}</div>
        </ArcanaVariant.Provider>
    );
}

export function ArcanaHomePrototype(props: { variant: string | undefined; data: HomeData; current: ReactNode }) {
    const labels = useDeckLabels();
    const variant = variantOf(props.variant);
    const home = buildHome(props.data, labels.format);
    useBareChrome(variant !== "current");
    return (
        <>
            {variant === "current" ? (
                props.current
            ) : (
                <Stage variant={variant}>
                    {variant === "A" && <AstroHome home={home} />}
                    {variant === "B" && <GrimoireHome home={home} />}
                    {variant === "B1" && <GrimoireHomeHauch home={home} />}
                    {variant === "B2" && <GrimoireHomeTinte home={home} />}
                    {variant === "B3" && <GrimoireHomeBann home={home} />}
                    {variant === "C" && <ObsidianHome home={home} />}
                    {variant === "C2" && <ObsidianHomeImages home={home} />}
                    {variant === "D" && <WerkstattHome home={home} />}
                </Stage>
            )}
            <PrototypeSwitcher current={variant} note={home.sample ? "Beispieldaten" : "echte Daten"} />
        </>
    );
}

export function ArcanaDecksPrototype(props: { variant: string | undefined; data: DecksData; current: ReactNode }) {
    const labels = useDeckLabels();
    const variant = variantOf(props.variant);
    const decks = buildDecks(props.data, labels.format);
    useBareChrome(variant !== "current");
    return (
        <>
            {variant === "current" ? (
                props.current
            ) : (
                <Stage variant={variant}>
                    {variant === "A" && <AstroDecks decks={decks} />}
                    {variant.startsWith("B") && <GrimoireDecks decks={decks} />}
                    {variant === "C" && <ObsidianDecks decks={decks} />}
                    {variant === "C2" && <ObsidianDecksImages decks={decks} />}
                    {variant === "D" && <WerkstattDecks decks={decks} />}
                </Stage>
            )}
            <PrototypeSwitcher current={variant} note={decks.sample ? "Beispieldaten" : "echte Daten"} />
        </>
    );
}

export function ArcanaBuildPrototype(props: {
    variant: string | undefined;
    data: BuildData | null;
    current: ReactNode;
}) {
    const labels = useDeckLabels();
    const variant = variantOf(props.variant);
    const build = buildBuild(props.data, labels.format);
    useBareChrome(variant !== "current");
    return (
        <>
            {variant === "current" ? (
                props.current
            ) : (
                // Keyed by variant: each builder starts from the loaded deck again
                <Stage key={variant} variant={variant}>
                    {variant === "A" && <AstroBuilder build={build} />}
                    {(variant === "B" || variant === "B3") && <GrimoireBuilder build={build} />}
                    {variant === "B1" && <GrimoireBuilderHauch build={build} />}
                    {variant === "B2" && <GrimoireBuilderTinte build={build} />}
                    {variant === "C" && <ObsidianBuilder build={build} />}
                    {variant === "C2" && <ObsidianBuilderImages build={build} />}
                    {variant === "D" && <WerkstattBuilder build={build} />}
                </Stage>
            )}
            <PrototypeSwitcher
                current={variant}
                note={
                    build.sample ? "Beispieldaten · nichts wird gespeichert" : "echte Daten · nichts wird gespeichert"
                }
            />
        </>
    );
}
