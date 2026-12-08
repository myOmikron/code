// PROTOTYPE — throwaway, not production code.
//
// Question: what should a high-fantasy, cute-but-usable mtg frontend look like?
// Plan: three variants of the home page plus today's, switchable via `?variant=`
// on the existing `/home` route (A Kartentisch, B Heldenbogen, C Spielleiterschirm).
// Round two: the first three (storybook, market square, wizard tower) were too cute;
// the brief is now DnD high fantasy with the feel of a card game on a tavern table.
//
// Prototype constraints, on purpose: German strings hardcoded (no i18n), each
// variant forces its own theme (no dark-mode pair), fonts from Google Fonts, and
// only the home page is drawn — every link leaves into the app as it is today.
import type { ReactNode } from "react";
import { useDeckLabels } from "src/components/deck-labels";
import { useBareChrome } from "src/context/chrome-context";
import "./prototype.css";
import { buildRealm } from "./realm";
import type { HomeData } from "./realm";
import { PrototypeSwitcher, VARIANTS } from "./shared";
import type { VariantKey } from "./shared";
import { VariantSheet } from "./variant-sheet";
import { VariantScreen } from "./variant-screen";
import { VariantTable } from "./variant-table";

export function FantasyHomePrototype(props: { variant: string | undefined; data: HomeData; current: ReactNode }) {
    const labels = useDeckLabels();
    const variant: VariantKey = VARIANTS.find((known) => known.key === props.variant)?.key ?? "current";
    const realm = buildRealm(props.data, labels.format);
    // The variants bring their own navigation, so the app's steps aside for them.
    useBareChrome(variant !== "current");

    return (
        <>
            {variant === "current" && props.current}
            {variant === "A" && <VariantTable realm={realm} />}
            {variant === "B" && <VariantSheet realm={realm} />}
            {variant === "C" && <VariantScreen realm={realm} />}
            <PrototypeSwitcher current={variant} sample={variant !== "current" && realm.sample} />
        </>
    );
}
