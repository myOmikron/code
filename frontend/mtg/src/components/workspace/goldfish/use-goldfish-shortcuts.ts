import { useTranslation } from "react-i18next";
import { useGoldfishZoneLabel } from "src/components/goldfish-labels";
import { usePageShortcuts } from "src/context/shortcut-help-context";
import { useTabShortcuts } from "src/context/workspace-context";
import {
    cardToSend,
    changeCounter,
    changeLife,
    copyCard,
    draw,
    inZone,
    mulligan,
    nextTurn,
    toggleFlipped,
    toggleTapped,
    untapAll,
} from "src/utils/goldfish";
import type { FaceUpTop, GoldfishCard, GoldfishGame, GoldfishZone, LibraryEnd, TopLook } from "src/utils/goldfish";

/** What the keys act on */
export type GoldfishKeys = {
    /** The running game */
    game: GoldfishGame;
    /** The top cards of the library lying face up, `null` for none */
    looking: FaceUpTop | null;
    /** The card under the pointer, `null` for none */
    pointed: GoldfishCard | null;
    /** Makes a move */
    apply: (step: (game: GoldfishGame) => GoldfishGame) => void;
    /** Sends a card somewhere */
    move: (card: GoldfishCard, zone: GoldfishZone, end?: LibraryEnd) => void;
    /** Shuffles the library */
    shuffle: () => void;
    /** Takes the last move back */
    undo: () => void;
    /** Spreads a zone out over the table */
    showZone: (zone: GoldfishZone) => void;
    /** Shows a card large, `null` for none */
    zoom: (card: GoldfishCard | null) => void;
    /** Opens a dialog */
    ask: (dialog: "tokens" | "draw" | TopLook) => void;
    /** Starts attaching a permanent to another */
    attach: (card: GoldfishCard) => void;
    /** Opens the counters of a permanent */
    editCounters: (card: GoldfishCard) => void;
    /** Closes what lies over the table */
    dismiss: () => void;
};

/**
 * The keys of a test game, live while its Tab is the active one, and listed in the shortcut help
 *
 * @param keys what they act on
 * @param enabled whether they are live, e.g. `false` while a dialog is open
 */
export function useGoldfishShortcuts(keys: GoldfishKeys, enabled: boolean): void {
    const { game, looking, pointed, apply, move } = keys;
    const [t] = useTranslation("goldfish");
    const zoneLabel = useGoldfishZoneLabel();
    const permanent = pointed?.zone === "battlefield" ? pointed : null;
    const top = inZone(game, "library")[0];

    const send = (zone: GoldfishZone, end?: LibraryEnd) => () => {
        const target = cardToSend(game, looking, pointed, zone, end);
        if (target !== null) move(target, zone, end);
    };
    const onPermanent = (act: (card: GoldfishCard) => void) => () => permanent !== null && act(permanent);
    const count = (amount: number) =>
        onPermanent((card) => apply((current) => changeCounter(current, card.id, "+1/+1", amount)));
    const heal = (amount: number) => () => apply((current) => changeLife(current, amount));

    useTabShortcuts(
        {
            d: () => apply((current) => draw(current, 1)),
            D: () => keys.ask("draw"),
            n: () => apply(nextTurn),
            u: () => apply(untapAll),
            s: keys.shuffle,
            t: () => keys.ask("tokens"),
            m: () => top !== undefined && move(top, "graveyard"),
            M: () => game.turn === 1 && apply((current) => mulligan(current)),
            Z: () => keys.zoom(top ?? null),
            y: () => keys.ask("scry"),
            Y: () => keys.ask("surveil"),
            l: () => keys.showZone("library"),
            G: () => keys.showZone("graveyard"),
            X: () => keys.showZone("exile"),
            "+": heal(1),
            "=": heal(1),
            "-": heal(-1),
            "mod+z": keys.undo,
            escape: keys.dismiss,
            " ": onPermanent((card) => apply((current) => toggleTapped(current, card.id))),
            p: send("battlefield"),
            h: send("hand"),
            g: send("graveyard"),
            x: send("exile"),
            o: send("library", "top"),
            b: send("library", "bottom"),
            k: send("command"),
            a: onPermanent(keys.attach),
            c: onPermanent(keys.editCounters),
            "1": count(1),
            "!": count(-1),
            f: () => pointed !== null && apply((current) => toggleFlipped(current, pointed.id)),
            v: onPermanent((card) => apply((current) => copyCard(current, card.id))),
            z: () => keys.zoom(pointed),
        },
        enabled,
    );

    const zone = (name: GoldfishZone) => t("description.shortcut-open", { zone: zoneLabel(name) });
    const card = (action: string) => t("description.shortcut-card", { action });
    usePageShortcuts([
        { keys: "D", description: t("button.draw") },
        { keys: "⇧ D", description: t("button.draw-many") },
        { keys: "N", description: t("button.next-turn") },
        { keys: "U", description: t("button.untap-all") },
        { keys: "S", description: t("button.shuffle") },
        { keys: "T", description: t("button.token") },
        { keys: "M", description: t("button.mill-top") },
        { keys: "⇧ Z", description: t("button.peek-top") },
        { keys: "Y", description: t("button.scry") },
        { keys: "⇧ Y", description: t("button.surveil") },
        { keys: "⇧ M", description: t("button.mulligan") },
        { keys: "L", description: t("button.look-library") },
        { keys: "⇧ G", description: zone("graveyard") },
        { keys: "⇧ X", description: zone("exile") },
        { keys: "+ −", description: t("description.shortcut-life") },
        { keys: "Ctrl/⌘ Z", description: t("button.undo") },
        { keys: "␣", description: t("description.shortcut-tap") },
        { keys: "P", description: card(t("button.to-battlefield")) },
        { keys: "H", description: card(t("button.to-hand")) },
        { keys: "G", description: card(t("button.to-graveyard")) },
        { keys: "X", description: card(t("button.to-exile")) },
        { keys: "O", description: card(t("button.to-library-top")) },
        { keys: "B", description: card(t("button.to-library-bottom")) },
        { keys: "K", description: card(t("button.to-command")) },
        { keys: "C", description: card(t("button.counters")) },
        { keys: "A", description: card(t("button.attach")) },
        { keys: "1 / ⇧ 1", description: card(t("description.plus-counter")) },
        { keys: "F", description: card(t("button.flip")) },
        { keys: "V", description: card(t("button.copy")) },
        { keys: "Z", description: card(t("button.zoom")) },
        { keys: "Esc", description: t("description.shortcut-close-zone") },
    ]);
}
