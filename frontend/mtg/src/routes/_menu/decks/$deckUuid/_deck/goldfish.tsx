import {
    ArrowPathIcon,
    ArrowsPointingOutIcon,
    ArrowUturnLeftIcon,
    ArrowUturnUpIcon,
    ArrowsRightLeftIcon,
    ArrowsUpDownIcon,
    DocumentPlusIcon,
    EyeIcon,
    FireIcon,
    ForwardIcon,
    FunnelIcon,
    HandRaisedIcon,
    MagnifyingGlassIcon,
    QueueListIcon,
    RectangleStackIcon,
    SparklesIcon,
    XMarkIcon,
} from "@heroicons/react/20/solid";
import { createFileRoute, useLoaderData, useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { Button, ConfirmDialog, EmptyState, Field, Heading, Input, Label, Text } from "components";
import { PrimaryButton } from "src/components/primary-button";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import { CardZoomDialog } from "src/components/card-zoom-dialog";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { GoldfishCard as TableCard } from "src/components/goldfish-card";
import type { ScreenPoint } from "src/components/goldfish-card";
import { GoldfishCardMenu } from "src/components/goldfish-card-menu";
import { CAST_DURATION, GoldfishCastStage } from "src/components/goldfish-cast-stage";
import { GoldfishCounterDialog } from "src/components/goldfish-counter-dialog";
import { GoldfishDrawDialog } from "src/components/goldfish-draw-dialog";
import { useGoldfishZoneLabel } from "src/components/goldfish-labels";
import { GoldfishLife } from "src/components/goldfish-life";
import { GoldfishPile } from "src/components/goldfish-pile";
import { GoldfishPreview } from "src/components/goldfish-preview";
import { GoldfishRotateNotice } from "src/components/goldfish-rotate-notice";
import { GoldfishTokenDialog } from "src/components/goldfish-token-dialog";
import { GoldfishZoneOverlay } from "src/components/goldfish-zone-overlay";
import { QuietButton } from "src/components/quiet-button";
import type {
    DeckToken,
    FaceUpTop,
    GoldfishCard as GoldfishCard,
    GoldfishGame,
    GoldfishZone,
    LibraryEnd,
    TokenSource,
    TopLook,
} from "src/utils/goldfish";
import {
    PUT_AWAY,
    TOP_LOOKS,
    attachCard,
    attachmentsOf,
    cardToSend,
    changeCounter,
    detachCard,
    changeLife,
    copyCard,
    createToken,
    draw,
    faceUpAfterMove,
    inZone,
    isLand,
    loadGame,
    moveCard,
    moveZone,
    mulligan,
    newGame,
    nextTurn,
    reorderLibraryTop,
    saveGame,
    shuffleIntoLibrary,
    shuffleLibrary,
    startingLifeFor,
    toggleFlipped,
    toggleTapped,
    untapAll,
} from "src/utils/goldfish";
import type { Printing } from "src/utils/scryfall";
import { relatedTokens, resolvePrintings } from "src/utils/scryfall";
import type { CardRecord } from "src/types";
import { usePointerCard } from "src/utils/use-pointer-card";
import { useShortcuts } from "src/utils/use-shortcuts";
import { useBareChrome } from "src/context/chrome-context";
import { usePageShortcuts } from "src/context/shortcut-help-context";
import { useFullscreen } from "src/utils/use-fullscreen";
import { useMediaQuery } from "src/utils/use-media-query";
import { useTableOrientation } from "src/utils/use-table-orientation";
import { useWakeLock } from "src/utils/use-wake-lock";

/** The sizes cards can be drawn at, smallest first */
const SIZES = ["s", "m", "l"] as const;

/** One of the card sizes */
type CardSize = (typeof SIZES)[number];

/** How wide a card on the battlefield is drawn, per size */
const TABLE_CARD: Record<CardSize, string> = {
    s: "w-20 sm:w-24",
    m: "w-24 sm:w-28 lg:w-32",
    l: "w-28 sm:w-36 lg:w-40",
};

/** How many moves can be taken back */
const HISTORY_LIMIT = 100;

/** What a move takes back: the game, and the top cards lying face up */
type Snapshot = {
    /** The game before the move */
    game: GoldfishGame;
    /** The top cards of the library that lay face up, `null` for none */
    looking: FaceUpTop | null;
};

/** How wide a card in hand is drawn, per size */
const HAND_CARD: Record<CardSize, string> = {
    s: "w-16 sm:w-20",
    m: "w-20 sm:w-24 lg:w-28",
    l: "w-24 sm:w-32",
};

/** Where the chosen size is kept */
const SIZE_KEY = "mtg.goldfish.size";

/**
 * The size cards were last drawn at
 *
 * @returns the size, medium when none was chosen
 */
function loadSize(): CardSize {
    try {
        const stored = window.localStorage.getItem(SIZE_KEY);
        return SIZES.find((size) => size === stored) ?? "m";
    } catch {
        return "m";
    }
}

/**
 * A table card as the zoom viewer wants it
 *
 * @param card the card
 *
 * @returns the record, or `null` when the card has no scan
 */
function recordOf(card: GoldfishCard | null): CardRecord | null {
    if (card === null) return null;
    const image = card.flipped ? card.backImage : card.image;
    if (image === null) return null;
    return {
        id: card.id,
        name: card.name,
        setName: "",
        setCode: "",
        collectorNumber: "",
        manaCost: card.manaCost,
        typeLine: card.typeLine,
        colors: [],
        imageUrl: image,
        priceEur: null,
    };
}

export const Route = createFileRoute("/_menu/decks/$deckUuid/_deck/goldfish")({
    loader: async ({ params }) => {
        const { cards } = await Api.decks.cards.list(params.deckUuid);
        const missing = [...new Set(cards.filter((card) => card.card == null).map((card) => card.printing))];
        const printings = missing.length > 0 ? await resolvePrintings(missing) : new Map<string, Printing>();
        return { cards, printings };
    },
    component: RouteComponent,
});

/**
 * Playing the deck against nobody.
 *
 * @returns the page
 */
function RouteComponent() {
    const { cards, printings } = Route.useLoaderData();
    const { deck } = useLoaderData({ from: "/_menu/decks/$deckUuid/_deck" });
    const [t] = useTranslation("goldfish");
    const [tg] = useTranslation();
    const zoneLabel = useGoldfishZoneLabel();
    const navigate = useNavigate();

    const [game, setGame] = useState<GoldfishGame | null>(() => loadGame(deck.uuid));
    const [startingLife, setStartingLife] = useState(() => String(startingLifeFor(deck.format)));
    const [deckTokens, setDeckTokens] = useState<Array<DeckToken> | null>(null);
    const [tokensOpen, setTokensOpen] = useState(false);
    const [countersOn, setCountersOn] = useState<GoldfishCard | null>(null);
    const [zoneOpen, setZoneOpen] = useState<GoldfishZone | null>(null);
    const [zoomed, setZoomed] = useState<GoldfishCard | null>(null);
    const [hovered, setHovered] = useState<string | null>(null);
    const [size, setSize] = useState<CardSize>(loadSize);
    const menu = useContextMenu<GoldfishCard>();
    const [libraryMenuAt, setLibraryMenuAt] = useState<MenuAt | null>(null);
    const [graveyardMenuAt, setGraveyardMenuAt] = useState<MenuAt | null>(null);
    const [drawing, setDrawing] = useState(false);
    const [choosingLook, setChoosingLook] = useState<TopLook | null>(null);
    const [looking, setLooking] = useState<FaceUpTop | null>(null);
    const [over, setOver] = useState<GoldfishZone | null>(null);
    const [shakes, setShakes] = useState(0);
    const [history, setHistory] = useState<Array<Snapshot>>([]);
    const [casting, setCasting] = useState<GoldfishCard | null>(null);
    const [attaching, setAttaching] = useState<GoldfishCard | null>(null);
    const [confirming, setConfirming] = useState<"restart" | "end" | null>(null);
    const latest = useRef(game);
    latest.current = game;
    const lookingNow = useRef(looking);
    lookingNow.current = looking;
    const mobile = useMediaQuery("(max-width: 1023px), (pointer: coarse) and (max-height: 600px)");
    const orientation = useTableOrientation();
    const fullscreen = useFullscreen(true);
    const playing = game !== null;
    useBareChrome(mobile && playing);
    useWakeLock();
    const tokensAsked = useRef(false);

    usePointerCard(setHovered);

    useEffect(() => saveGame(deck.uuid, game), [deck.uuid, game]);

    useEffect(() => {
        if (!tokensOpen || tokensAsked.current) return;
        tokensAsked.current = true;
        const ids = cards
            .filter((card) => card.zone === "Main" || card.zone === "Commander")
            .map((card) => card.printing);
        void relatedTokens(ids).then(setDeckTokens);
    }, [tokensOpen, cards]);

    const playable = cards.some((card) => card.zone === "Main");

    /**
     * Applies a move to the game in progress
     *
     * @param step the move
     */
    function apply(step: (game: GoldfishGame) => GoldfishGame) {
        const current = latest.current;
        if (current === null) return;
        const next = step(current);
        if (next === current) return;
        latest.current = next;
        const snapshot = { game: current, looking: lookingNow.current };
        setHistory((past) => [...past.slice(-(HISTORY_LIMIT - 1)), snapshot]);
        setGame(next);
    }

    /**
     * Brings a commander onto the table with the ceremony it deserves
     *
     * @param card the card, from the command zone
     */
    function cast(card: GoldfishCard) {
        if (casting !== null) return;
        setCasting(card);
        window.setTimeout(() => {
            apply((current) => moveCard(current, card.id, "battlefield"));
            setCasting(null);
        }, CAST_DURATION);
    }

    /**
     * Takes the last move back
     */
    function undo() {
        const past = history[history.length - 1];
        if (past === undefined) return;
        setHistory((entries) => entries.slice(0, -1));
        latest.current = past.game;
        setGame(past.game);
        setLooking(past.looking);
    }

    /**
     * Starts over from a given game, forgetting every move so far
     *
     * @param next the game, `null` for none
     */
    function reset(next: GoldfishGame | null) {
        setHistory([]);
        latest.current = next;
        setGame(next);
    }

    /**
     * Draws the cards at another size, and remembers it
     *
     * @param next the size
     */
    function changeSize(next: CardSize) {
        setSize(next);
        try {
            window.localStorage.setItem(SIZE_KEY, next);
        } catch {
            return;
        }
    }

    /**
     * Deals a fresh game
     */
    function start() {
        const life = Math.max(1, Math.min(999, Number(startingLife) || startingLifeFor(deck.format)));
        reset(newGame(cards, printings, life));
        if (mobile && fullscreen.supported) fullscreen.enter();
    }

    /**
     * Sends a card somewhere
     *
     * @param card the card
     * @param zone where to
     * @param end which end of the library
     */
    function move(card: GoldfishCard, zone: GoldfishZone, end?: LibraryEnd) {
        const before = latest.current;
        if (before === null) return;
        apply((current) => moveCard(current, card.id, zone, end));
        if (zoneOpen === "hand") setZoneOpen(null);
        setLooking(faceUpAfterMove(before, looking, card.id, zone, end));
    }

    /**
     * Puts a face-up top card where scry or surveil puts what does not stay on top
     *
     * @param card the card
     */
    function putAway(card: GoldfishCard) {
        const away = looking === null ? null : PUT_AWAY[looking.reason];
        if (away !== null) move(card, away.zone, away.end);
    }

    /**
     * Mixes the library, visibly
     */
    function shuffle() {
        apply((current) => shuffleLibrary(current));
        setShakes((count) => count + 1);
        setLooking(null);
    }

    /**
     * Turns the top cards of the library face up, to be put back in any order
     *
     * @param count how many
     * @param reason what for
     */
    function lookAtTop(count: number, reason: TopLook) {
        const current = latest.current;
        if (current === null) return;
        setZoneOpen(null);
        setLooking({ count: Math.min(count, inZone(current, "library").length), reason });
    }

    /**
     * The zone under a point on the screen
     *
     * @param at the point
     *
     * @returns the zone and, for the library, which end of it
     */
    function zoneAt(at: ScreenPoint): { zone: GoldfishZone; end?: LibraryEnd } | null {
        const target = document.elementFromPoint(at.x, at.y)?.closest<HTMLElement>("[data-drop-zone]");
        if (target == null) return null;
        const zone = target.dataset.dropZone as GoldfishZone;
        const end = target.dataset.dropEnd as LibraryEnd | undefined;
        return { zone, end };
    }

    /**
     * Lights up the zone a dragged card is over
     *
     * @param at where the card is, `null` once it was let go
     */
    function dragMove(at: ScreenPoint | null) {
        setOver(at === null ? null : (zoneAt(at)?.zone ?? null));
    }

    /**
     * Sends a dropped card where it was dropped
     *
     * @param card the card
     * @param at where it landed
     */
    function drop(card: GoldfishCard, at: ScreenPoint) {
        setOver(null);
        const target = zoneAt(at);
        if (target === null) return;
        const hostId = document
            .elementFromPoint(at.x, at.y)
            ?.closest("[data-pointer-card]")
            ?.getAttribute("data-pointer-card");
        const host = hostId == null ? null : (latest.current?.cards.find((entry) => entry.id === hostId) ?? null);
        if (target.zone === "battlefield" && host !== null && host.zone === "battlefield" && host.id !== card.id) {
            if (card.zone === "command") return;
            apply((current) =>
                attachCard(
                    card.zone === "battlefield" ? current : moveCard(current, card.id, "battlefield"),
                    card.id,
                    host.id,
                ),
            );
            return;
        }
        if (target.zone === "battlefield" && card.attachedTo !== null) {
            apply((current) => detachCard(current, card.id));
            return;
        }
        if (target.zone === card.zone && target.zone !== "library") return;
        if (card.zone === "command" && target.zone === "battlefield") {
            cast(card);
            return;
        }
        move(card, target.zone, target.end);
    }

    /**
     * Finishes attaching: the card picked earlier goes onto this one
     *
     * @param host what it goes on
     */
    function attachTo(host: GoldfishCard) {
        if (attaching === null) return;
        const card = attaching;
        setAttaching(null);
        if (host.id === card.id) return;
        apply((current) => attachCard(current, card.id, host.id));
    }

    /**
     * Puts tokens onto the battlefield
     *
     * @param token what they are
     * @param count how many
     */
    function make(token: TokenSource, count: number) {
        apply((current) => createToken(current, token, count));
    }

    const focused = hovered === null ? null : (game?.cards.find((card) => card.id === hovered) ?? null);

    /**
     * Sends the card a key means somewhere, mostly the one under the pointer
     *
     * @param zone where to
     * @param end which end of the library
     *
     * @returns the handler
     */
    function focusedTo(zone: GoldfishZone, end?: LibraryEnd): () => void {
        return () => {
            if (game === null) return;
            const target = cardToSend(game, looking, focused, zone, end);
            if (target !== null) move(target, zone, end);
        };
    }

    useShortcuts(
        {
            d: () => apply((current) => draw(current, 1)),
            n: () => apply(nextTurn),
            u: () => apply(untapAll),
            s: shuffle,
            t: () => setTokensOpen(true),
            M: () => apply((current) => (current.turn === 1 ? mulligan(current) : current)),
            m: () => {
                const top = game === null ? undefined : inZone(game, "library")[0];
                if (top !== undefined) move(top, "graveyard");
            },
            y: () => setChoosingLook("scry"),
            Y: () => setChoosingLook("surveil"),
            Z: () => setZoomed(game === null ? null : (inZone(game, "library")[0] ?? null)),
            l: () => setZoneOpen("library"),
            D: () => setDrawing(true),
            G: () => setZoneOpen("graveyard"),
            X: () => setZoneOpen("exile"),
            "+": () => apply((current) => changeLife(current, 1)),
            "=": () => apply((current) => changeLife(current, 1)),
            "-": () => apply((current) => changeLife(current, -1)),
            "mod+z": undo,
            " ": () => {
                if (focused?.zone === "battlefield") apply((current) => toggleTapped(current, focused.id));
            },
            p: () => {
                if (focused === null) return;
                if (focused.zone === "command") cast(focused);
                else move(focused, "battlefield");
            },
            escape: () => {
                setZoneOpen(null);
                setLooking(null);
                setAttaching(null);
            },
            a: () => {
                if (focused?.zone === "battlefield") setAttaching(focused);
            },
            h: focusedTo("hand"),
            g: focusedTo("graveyard"),
            x: focusedTo("exile"),
            o: focusedTo("library", "top"),
            b: focusedTo("library", "bottom"),
            k: focusedTo("command"),
            c: () => {
                if (focused?.zone === "battlefield") setCountersOn(focused);
            },
            "1": () => {
                if (focused?.zone === "battlefield") apply((current) => changeCounter(current, focused.id, "+1/+1", 1));
            },
            "!": () => {
                if (focused?.zone === "battlefield")
                    apply((current) => changeCounter(current, focused.id, "+1/+1", -1));
            },
            f: () => {
                if (focused !== null) apply((current) => toggleFlipped(current, focused.id));
            },
            v: () => {
                if (focused?.zone === "battlefield") apply((current) => copyCard(current, focused.id));
            },
            z: () => setZoomed(focused),
        },
        game !== null,
    );

    const shortcutRows = [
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
        { keys: "⇧ G", description: t("description.shortcut-open", { zone: zoneLabel("graveyard") }) },
        { keys: "⇧ X", description: t("description.shortcut-open", { zone: zoneLabel("exile") }) },
        { keys: "+ −", description: t("description.shortcut-life") },
        { keys: "Ctrl/⌘ Z", description: t("button.undo") },
        { keys: "Leertaste", description: t("description.shortcut-tap") },
        { keys: "P", description: t("description.shortcut-card", { action: t("button.to-battlefield") }) },
        { keys: "H", description: t("description.shortcut-card", { action: t("button.to-hand") }) },
        { keys: "G", description: t("description.shortcut-card", { action: t("button.to-graveyard") }) },
        { keys: "X", description: t("description.shortcut-card", { action: t("button.to-exile") }) },
        { keys: "O", description: t("description.shortcut-card", { action: t("button.to-library-top") }) },
        { keys: "B", description: t("description.shortcut-card", { action: t("button.to-library-bottom") }) },
        { keys: "K", description: t("description.shortcut-card", { action: t("button.to-command") }) },
        { keys: "C", description: t("description.shortcut-card", { action: t("button.counters") }) },
        { keys: "A", description: t("description.shortcut-card", { action: t("button.attach") }) },
        { keys: "1 / ⇧1", description: t("description.shortcut-card", { action: t("description.plus-counter") }) },
        { keys: "F", description: t("description.shortcut-card", { action: t("button.flip") }) },
        { keys: "V", description: t("description.shortcut-card", { action: t("button.copy") }) },
        { keys: "Z", description: t("description.shortcut-card", { action: t("button.zoom") }) },
        { keys: "Esc", description: t("description.shortcut-close-zone") },
        { keys: "?", description: t("button.shortcuts") },
    ];
    usePageShortcuts(shortcutRows);

    if (game === null) {
        if (!playable) {
            return <EmptyState title={t("heading.no-cards")} description={t("description.no-cards")} />;
        }
        return (
            <div className={"flex flex-col gap-6"}>
                <div className={"flex flex-col gap-2"}>
                    <Heading>{t("heading.start")}</Heading>
                    <Text>{t("description.start")}</Text>
                </div>
                <div className={"flex flex-col gap-4 sm:flex-row sm:items-end"}>
                    <Field className={"sm:w-40"}>
                        <Label>{t("label.starting-life")}</Label>
                        <Input
                            type={"number"}
                            inputMode={"numeric"}
                            min={1}
                            max={999}
                            value={startingLife}
                            onChange={(event) => setStartingLife(event.target.value)}
                        />
                    </Field>
                    <PrimaryButton onClick={start}>{t("button.start")}</PrimaryButton>
                </div>
                <Text>{t("description.shortcuts")}</Text>
            </div>
        );
    }

    const library = inZone(game, "library");
    const hand = inZone(game, "hand");
    const battlefield = inZone(game, "battlefield");
    const graveyard = inZone(game, "graveyard").reverse();
    const exile = inZone(game, "exile").reverse();
    const command = inZone(game, "command");
    const standing = battlefield.filter((card) => card.attachedTo === null);
    const lands = standing.filter(isLand);
    const tableCard = mobile ? "w-14" : TABLE_CARD[size];
    const handCard = mobile ? "w-12" : HAND_CARD[size];
    const spells = standing.filter((card) => !isLand(card));
    const previewedId = menu.open?.item.id ?? hovered;
    const previewed = previewedId === null ? null : (game.cards.find((card) => card.id === previewedId) ?? null);

    const table = game;

    /**
     * One permanent on the table, ready to be attached to while attaching
     *
     * @param card the permanent
     *
     * @returns the card
     */
    function permanent(card: GoldfishCard) {
        const target = attaching !== null && attaching.id !== card.id;
        return (
            <TableCard
                card={card}
                className={clsx(
                    "w-full",
                    target && "ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0f2a20]",
                    attaching?.id === card.id && "opacity-60",
                )}
                hint={target ? t("button.attach-here") : card.tapped ? t("button.untap") : t("button.tap")}
                onClick={() =>
                    attaching !== null ? attachTo(card) : apply((current) => toggleTapped(current, card.id))
                }
                onOpenMenu={(at) => menu.openAt(card, at)}
                onHover={(hovering) => setHovered(hovering ? card.id : null)}
                onDragMove={dragMove}
                onDrop={drop}
                onCounter={(kind, amount) => apply((current) => changeCounter(current, card.id, kind, amount))}
            />
        );
    }

    /**
     * A row of permanents, each with what is attached to it peeking out above
     *
     * @param entries the permanents standing on their own
     * @param empty what to say when there are none
     *
     * @returns the row
     */
    function row(entries: Array<GoldfishCard>, empty: string) {
        return (
            <div className={clsx("flex flex-wrap items-start", mobile ? "min-h-14 gap-2 p-2" : "min-h-24 gap-5 p-4")}>
                {entries.length === 0 && (
                    <div
                        className={clsx(
                            "w-full self-center text-center text-white/40",
                            mobile ? "py-1 text-xs" : "py-2 text-sm",
                        )}
                    >
                        {empty}
                    </div>
                )}
                <AnimatePresence mode={"popLayout"}>
                    {entries.map((host) => {
                        const attached = attachmentsOf(table, host.id);
                        return (
                            <motion.div
                                key={host.id}
                                layout={true}
                                className={clsx("relative", tableCard)}
                                style={{ paddingTop: attached.length * (mobile ? 14 : 22) }}
                            >
                                {attached.map((card, index) => (
                                    <div
                                        key={card.id}
                                        className={"absolute inset-x-0 bottom-0"}
                                        style={{
                                            transform: `translateY(${-(index + 1) * (mobile ? 14 : 22)}px)`,
                                            zIndex: attached.length - index,
                                        }}
                                    >
                                        {permanent(card)}
                                    </div>
                                ))}
                                <div className={"relative"} style={{ zIndex: attached.length + 1 }}>
                                    {permanent(host)}
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        );
    }

    const lookedAt = looking === null ? [] : library.slice(0, looking.count);

    const zoneCards =
        zoneOpen === null
            ? []
            : zoneOpen === "library"
              ? library
              : zoneOpen === "graveyard"
                ? graveyard
                : zoneOpen === "exile"
                  ? exile
                  : inZone(game, zoneOpen);

    /**
     * Shows a zone over the table, or the table again for the zone already shown
     *
     * @param zone the zone
     */
    function showZone(zone: GoldfishZone) {
        setLooking(null);
        setZoneOpen((current) => (current === zone ? null : zone));
    }

    /**
     * An icon button of the action cluster
     *
     * @param icon the mark
     * @param label what it does
     * @param keys the key that does the same
     * @param onClick what it does
     * @param disabled whether it cannot be used right now
     *
     * @returns the button
     */
    function action(icon: ReactNode, label: string, keys: string, onClick: () => void, disabled = false) {
        return (
            <Button
                outline={true}
                size={mobile ? "sm" : "md"}
                disabled={disabled}
                aria-label={label}
                title={keys === "" ? label : `${label} · ${keys}`}
                onClick={onClick}
                className={mobile ? "justify-center" : "justify-start"}
            >
                {icon}
                {!mobile && label}
            </Button>
        );
    }

    const core = (
        <>
            {action(<DocumentPlusIcon />, t("button.draw"), "D", () => apply((current) => draw(current, 1)))}
            {action(<ForwardIcon />, t("button.next-turn"), "N", () => apply(nextTurn))}
            {action(<ArrowUturnUpIcon />, t("button.untap-all"), "U", () => apply(untapAll))}
            {action(<SparklesIcon />, t("button.token"), "T", () => setTokensOpen(true))}
            {game.turn === 1
                ? action(<ArrowPathIcon />, t("button.mulligan"), "⇧ M", () => apply((current) => mulligan(current)))
                : action(<MagnifyingGlassIcon />, t("button.look-library"), "L", () => showZone("library"))}
            {action(<ArrowUturnLeftIcon />, t("button.undo"), "Ctrl/⌘ Z", undo, history.length === 0)}
        </>
    );

    const actions = mobile ? (
        <div className={"grid shrink-0 grid-cols-3 gap-1"}>{core}</div>
    ) : (
        <div className={"grid shrink-0 grid-cols-2 gap-1.5 sm:w-max"}>{core}</div>
    );

    if (mobile && orientation === "portrait") {
        return (
            <GoldfishRotateNotice
                onBack={() => void navigate({ to: "/decks/$deckUuid/cards", params: { deckUuid: deck.uuid } })}
            />
        );
    }

    return (
        <MotionConfig reducedMotion={"user"}>
            <LayoutGroup>
                <div className={clsx("flex flex-col", mobile ? "h-svh gap-1.5 p-1.5" : "gap-3")}>
                    {!mobile && (
                        <div className={"flex items-center justify-end gap-2"}>
                            <input
                                type={"range"}
                                min={0}
                                max={SIZES.length - 1}
                                step={1}
                                value={SIZES.indexOf(size)}
                                aria-label={t("label.card-size")}
                                title={t("label.card-size")}
                                onChange={(event) => changeSize(SIZES[Number(event.target.value)] ?? "m")}
                                className={clsx(
                                    "mr-auto h-1 w-20 cursor-pointer accent-(--color-accent)",
                                    mobile && "hidden",
                                )}
                            />
                            {mobile && fullscreen.supported && !fullscreen.active && (
                                <QuietButton onClick={fullscreen.enter}>
                                    <ArrowsPointingOutIcon className={"size-3.5"} />
                                    {t("button.fullscreen")}
                                </QuietButton>
                            )}
                            <QuietButton onClick={() => setConfirming("restart")}>
                                <ArrowPathIcon className={"size-3.5"} />
                                {t("button.restart")}
                            </QuietButton>
                            <QuietButton onClick={() => setConfirming("end")}>{t("button.end")}</QuietButton>
                        </div>
                    )}
                    <div className={clsx("flex items-start gap-6", mobile && "min-h-0 flex-1")}>
                        <aside className={"sticky top-6 hidden w-72 shrink-0 flex-col gap-3 xl:flex 2xl:w-80"}>
                            <GoldfishLife
                                life={game.life}
                                turn={game.turn}
                                mulligans={game.mulligans}
                                onChange={(amount) => apply((current) => changeLife(current, amount))}
                            />
                            <GoldfishPreview
                                card={previewed}
                                host={
                                    previewed?.attachedTo == null
                                        ? null
                                        : (game.cards.find((card) => card.id === previewed.attachedTo) ?? null)
                                }
                                attachments={previewed === null ? 0 : attachmentsOf(game, previewed.id).length}
                            />
                        </aside>
                        <div
                            className={clsx(
                                "flex min-w-0 flex-1 flex-col",
                                mobile ? "h-full min-h-0 gap-1.5" : "gap-3",
                            )}
                        >
                            <div
                                className={clsx(
                                    "relative flex flex-col rounded-3xl bg-[radial-gradient(ellipse_at_50%_-20%,#2d6a4f_0%,#1b4332_45%,#0b2a1e_100%)] shadow-[inset_0_2px_24px_rgba(0,0,0,0.55),0_20px_50px_-30px_rgba(0,0,0,0.9)] ring-1 ring-black/40",
                                    mobile ? "min-h-0 flex-1 p-2.5" : "p-2 sm:p-3",
                                )}
                            >
                                <div
                                    className={
                                        "pointer-events-none absolute inset-0 rounded-3xl bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22120%22%20height=%22120%22><filter%20id=%22n%22><feTurbulence%20type=%22fractalNoise%22%20baseFrequency=%220.9%22%20numOctaves=%222%22/></filter><rect%20width=%22120%22%20height=%22120%22%20filter=%22url(%23n)%22%20opacity=%220.35%22/></svg>')] opacity-[0.12] mix-blend-overlay"
                                    }
                                />
                                <div
                                    className={clsx(
                                        "pointer-events-none absolute rounded-2xl border border-white/10 [box-shadow:inset_0_0_0_1px_rgba(0,0,0,0.25)]",
                                        mobile ? "inset-1.5" : "inset-3",
                                    )}
                                />
                                <div
                                    className={clsx(
                                        "relative flex",
                                        mobile ? "min-h-0 flex-1 gap-1.5" : "min-h-[26rem] gap-2 sm:gap-3",
                                    )}
                                >
                                    {command.length > 0 && (
                                        <div
                                            data-drop-zone={"command"}
                                            title={zoneLabel("command")}
                                            className={clsx(
                                                "flex shrink-0 flex-col items-center rounded-2xl border border-dashed border-amber-200/25 bg-black/10 transition",
                                                mobile ? "gap-1 self-start p-1.5" : "gap-2 p-2",
                                                over === "command" && "bg-blue-500/10 ring-2 ring-blue-400",
                                            )}
                                        >
                                            <span
                                                className={clsx(
                                                    "font-semibold tracking-[0.2em] text-amber-100/70 uppercase",
                                                    mobile ? "text-[8px]/3" : "text-[10px]/4",
                                                )}
                                            >
                                                {zoneLabel("command")}
                                            </span>
                                            <div className={clsx("flex", mobile ? "flex-row gap-1" : "flex-col gap-2")}>
                                                <AnimatePresence mode={"popLayout"}>
                                                    {command
                                                        .filter((card) => card.id !== casting?.id)
                                                        .map((card) => (
                                                            <TableCard
                                                                key={card.id}
                                                                card={card}
                                                                className={handCard}
                                                                hint={t("button.to-battlefield")}
                                                                onClick={() => cast(card)}
                                                                onOpenMenu={(at) => menu.openAt(card, at)}
                                                                onHover={(hovering) =>
                                                                    setHovered(hovering ? card.id : null)
                                                                }
                                                                onDragMove={dragMove}
                                                                onDrop={drop}
                                                            />
                                                        ))}
                                                </AnimatePresence>
                                            </div>
                                        </div>
                                    )}
                                    <div
                                        data-drop-zone={"battlefield"}
                                        className={clsx(
                                            "flex min-w-0 grow flex-col divide-y divide-white/10 rounded-2xl transition",
                                            mobile && "min-h-0 overflow-y-auto",
                                            over === "battlefield" && "bg-blue-500/10 ring-2 ring-blue-400",
                                        )}
                                    >
                                        <div className={"grow"}>{row(spells, t("description.empty-battlefield"))}</div>
                                        <div>
                                            <div
                                                className={clsx(
                                                    "font-semibold tracking-[0.2em] text-white/40 uppercase",
                                                    mobile ? "px-2 pt-1 text-[8px]/3" : "px-3 pt-2 text-[10px]/4",
                                                )}
                                            >
                                                {t("label.lands")}
                                            </div>
                                            {row(lands, t("description.empty-lands"))}
                                        </div>
                                    </div>
                                    <div
                                        className={clsx(
                                            "flex shrink-0 flex-col items-center",
                                            mobile ? "justify-start gap-1 self-start" : "justify-between gap-2",
                                        )}
                                    >
                                        <div className={clsx("flex flex-col", mobile ? "gap-1" : "gap-2")}>
                                            <GoldfishPile
                                                zone={"exile"}
                                                over={over === "exile"}
                                                label={zoneLabel("exile")}
                                                cards={exile}
                                                hint={t("description.open-zone")}
                                                onClick={() => showZone("exile")}
                                                className={mobile ? "w-10" : undefined}
                                                compact={mobile}
                                            />
                                            <GoldfishPile
                                                zone={"graveyard"}
                                                over={over === "graveyard"}
                                                label={zoneLabel("graveyard")}
                                                cards={graveyard}
                                                hint={t("description.open-zone")}
                                                onClick={() => showZone("graveyard")}
                                                onOpenMenu={setGraveyardMenuAt}
                                                className={mobile ? "w-10" : undefined}
                                                compact={mobile}
                                            />
                                        </div>
                                        <GoldfishPile
                                            zone={"library"}
                                            over={over === "library"}
                                            shakes={shakes}
                                            label={zoneLabel("library")}
                                            cards={library}
                                            faceDown={true}
                                            hint={t("description.draw-hint")}
                                            onClick={() => apply((current) => draw(current, 1))}
                                            onOpenMenu={setLibraryMenuAt}
                                            className={mobile ? "w-10" : undefined}
                                            compact={mobile}
                                        />
                                    </div>
                                </div>
                                <AnimatePresence>
                                    {zoneOpen !== null && (
                                        <GoldfishZoneOverlay
                                            key={zoneOpen}
                                            zone={zoneOpen}
                                            cards={zoneCards}
                                            menued={menu.open?.item.id ?? null}
                                            onZoom={setZoomed}
                                            onPick={
                                                zoneOpen === "hand" ? (card) => move(card, "battlefield") : undefined
                                            }
                                            hint={zoneOpen === "hand" ? t("description.pick-hand") : undefined}
                                            onOpenMenu={menu.openAt}
                                            onHover={(card) => setHovered(card?.id ?? null)}
                                            onShuffle={shuffle}
                                            onClose={() => setZoneOpen(null)}
                                            fullscreen={mobile && zoneOpen === "hand"}
                                        />
                                    )}
                                    {looking !== null && (
                                        <GoldfishZoneOverlay
                                            key={"look"}
                                            zone={"library"}
                                            cards={lookedAt}
                                            menued={menu.open?.item.id ?? null}
                                            onZoom={setZoomed}
                                            onOpenMenu={menu.openAt}
                                            onHover={(card) => setHovered(card?.id ?? null)}
                                            onShuffle={shuffle}
                                            onReorder={(ids) => apply((current) => reorderLibraryTop(current, ids))}
                                            reason={looking.reason}
                                            onPutAway={putAway}
                                            onClose={() => setLooking(null)}
                                        />
                                    )}
                                </AnimatePresence>
                                <AnimatePresence>
                                    {casting !== null && <GoldfishCastStage card={casting} />}
                                </AnimatePresence>
                                <AnimatePresence>
                                    {attaching !== null && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -8 }}
                                            className={
                                                "absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 rounded-xl bg-sky-500/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
                                            }
                                        >
                                            <span>{t("description.attach-hint", { name: attaching.name })}</span>
                                            <button
                                                type={"button"}
                                                onClick={() => setAttaching(null)}
                                                className={
                                                    "rounded-full px-2 py-0.5 ring-1 ring-white/40 hover:bg-lime-400/15"
                                                }
                                            >
                                                {tg("button.cancel")} · Esc
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className={clsx("flex flex-wrap items-start", mobile ? "shrink-0 gap-1.5" : "gap-3")}>
                                <div className={"flex items-stretch gap-1.5 xl:hidden"}>
                                    {mobile && (
                                        <div className={"flex flex-col gap-1"}>
                                            <button
                                                type={"button"}
                                                onClick={() => setConfirming("restart")}
                                                aria-label={t("button.restart")}
                                                title={t("button.restart")}
                                                className={
                                                    "flex size-8 items-center justify-center rounded-lg bg-zinc-950/5 text-zinc-600 ring-1 ring-zinc-950/10 transition hover:bg-lime-400/15 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-lime-400/15"
                                                }
                                            >
                                                <ArrowPathIcon className={"size-4"} />
                                            </button>
                                            <button
                                                type={"button"}
                                                onClick={() => setConfirming("end")}
                                                aria-label={t("button.end")}
                                                title={t("button.end")}
                                                className={
                                                    "flex size-8 items-center justify-center rounded-lg bg-zinc-950/5 text-zinc-600 ring-1 ring-zinc-950/10 transition hover:bg-lime-400/15 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-lime-400/15"
                                                }
                                            >
                                                <XMarkIcon className={"size-4"} />
                                            </button>
                                        </div>
                                    )}
                                    <GoldfishLife
                                        life={game.life}
                                        turn={game.turn}
                                        mulligans={game.mulligans}
                                        compact={mobile}
                                        onChange={(amount) => apply((current) => changeLife(current, amount))}
                                    />
                                    {mobile && (
                                        <button
                                            type={"button"}
                                            onClick={() => showZone("hand")}
                                            aria-label={t("button.show-hand")}
                                            title={t("button.show-hand")}
                                            className={clsx(
                                                "flex w-10 flex-col items-center justify-center gap-0.5 rounded-xl ring-1 ring-zinc-950/10 transition dark:ring-white/15",
                                                zoneOpen === "hand"
                                                    ? "bg-blue-500/15 text-blue-600 dark:text-blue-300"
                                                    : "bg-zinc-950/5 text-zinc-600 hover:bg-lime-400/15 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-lime-400/15",
                                            )}
                                        >
                                            <HandRaisedIcon className={"size-5"} />
                                            <span className={"text-[10px]/3 font-semibold tabular-nums"}>
                                                {hand.length}
                                            </span>
                                        </button>
                                    )}
                                </div>
                                <div
                                    data-drop-zone={"hand"}
                                    className={clsx(
                                        "flex min-w-0 flex-1 rounded-2xl bg-zinc-950/5 transition dark:bg-white/5",
                                        mobile
                                            ? "min-h-16 overflow-x-auto overscroll-x-contain p-1"
                                            : "min-h-28 flex-wrap p-2 pt-3",
                                        over === "hand" && "bg-blue-500/10 ring-2 ring-blue-400",
                                    )}
                                >
                                    {hand.length === 0 && (
                                        <div
                                            className={
                                                "w-full self-center py-3 text-center text-sm text-zinc-500 dark:text-zinc-400"
                                            }
                                        >
                                            {t("description.empty-hand")}
                                        </div>
                                    )}
                                    <div
                                        className={clsx(
                                            "flex items-start",
                                            mobile ? "w-max gap-1" : "w-full flex-wrap gap-2",
                                        )}
                                    >
                                        <AnimatePresence mode={"popLayout"}>
                                            {hand.map((card) => (
                                                <TableCard
                                                    key={card.id}
                                                    card={card}
                                                    className={clsx(handCard, "hover:z-10")}
                                                    hint={t("button.to-battlefield")}
                                                    onClick={() => move(card, "battlefield")}
                                                    onOpenMenu={(at) => menu.openAt(card, at)}
                                                    onHover={(hovering) => setHovered(hovering ? card.id : null)}
                                                    onDragMove={mobile ? undefined : dragMove}
                                                    onDrop={mobile ? undefined : drop}
                                                />
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                </div>
                                {actions}
                            </div>
                        </div>
                    </div>

                    <ContextMenu
                        title={zoneLabel("library")}
                        at={libraryMenuAt}
                        sections={[
                            {
                                key: "library",
                                items: [
                                    {
                                        key: "draw",
                                        label: t("button.draw"),
                                        icon: <DocumentPlusIcon />,
                                        shortcut: "D",
                                        keepOpen: true,
                                        disabled: library.length === 0,
                                        onSelect: () => apply((current) => draw(current, 1)),
                                    },
                                    {
                                        key: "draw-many",
                                        label: t("button.draw-many"),
                                        icon: <RectangleStackIcon />,
                                        shortcut: "⇧ D",
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            setDrawing(true);
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "peek",
                                        label: t("button.peek-top"),
                                        icon: <EyeIcon />,
                                        shortcut: "⇧ Z",
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            setZoomed(library[0] ?? null);
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "look-top",
                                        label: t("button.look-top"),
                                        icon: <QueueListIcon />,
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            setChoosingLook("look");
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "scry",
                                        label: t("button.scry"),
                                        icon: <ArrowsUpDownIcon />,
                                        shortcut: "Y",
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            setChoosingLook("scry");
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "surveil",
                                        label: t("button.surveil"),
                                        icon: <FunnelIcon />,
                                        shortcut: "⇧ Y",
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            setChoosingLook("surveil");
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "mill",
                                        label: t("button.mill-top"),
                                        icon: <FireIcon />,
                                        shortcut: "M",
                                        keepOpen: true,
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            const top = library[0];
                                            if (top !== undefined) move(top, "graveyard");
                                        },
                                    },
                                    {
                                        key: "exile-top",
                                        label: t("button.exile-top"),
                                        icon: <SparklesIcon />,
                                        keepOpen: true,
                                        disabled: library.length === 0,
                                        onSelect: () => {
                                            const top = library[0];
                                            if (top !== undefined) move(top, "exile");
                                        },
                                    },
                                    {
                                        key: "search",
                                        label: t("button.look-library"),
                                        icon: <MagnifyingGlassIcon />,
                                        shortcut: "L",
                                        onSelect: () => {
                                            setZoneOpen("library");
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "shuffle",
                                        label: t("button.shuffle"),
                                        icon: <ArrowsRightLeftIcon />,
                                        shortcut: "S",
                                        onSelect: () => {
                                            shuffle();
                                            setLibraryMenuAt(null);
                                        },
                                    },
                                ],
                            },
                        ]}
                        onClose={() => setLibraryMenuAt(null)}
                    />
                    <ContextMenu
                        title={zoneLabel("graveyard")}
                        at={graveyardMenuAt}
                        sections={[
                            {
                                key: "graveyard",
                                items: [
                                    {
                                        key: "exile-all",
                                        label: t("button.exile-all"),
                                        icon: <SparklesIcon />,
                                        disabled: graveyard.length === 0,
                                        onSelect: () => {
                                            apply((current) => moveZone(current, "graveyard", "exile"));
                                            setGraveyardMenuAt(null);
                                        },
                                    },
                                    {
                                        key: "shuffle-into-library",
                                        label: t("button.shuffle-into-library"),
                                        icon: <ArrowsRightLeftIcon />,
                                        disabled: graveyard.length === 0,
                                        onSelect: () => {
                                            apply((current) => shuffleIntoLibrary(current, "graveyard"));
                                            setShakes((count) => count + 1);
                                            setLooking(null);
                                            setGraveyardMenuAt(null);
                                        },
                                    },
                                ],
                            },
                        ]}
                        onClose={() => setGraveyardMenuAt(null)}
                    />
                    <GoldfishCardMenu
                        control={menu}
                        onMove={(card, zone, end) => {
                            if (card.zone === "command" && zone === "battlefield") cast(card);
                            else move(card, zone, end);
                        }}
                        onTap={(card) => apply((current) => toggleTapped(current, card.id))}
                        onFlip={(card) => apply((current) => toggleFlipped(current, card.id))}
                        onCounters={setCountersOn}
                        onCopy={(card) => apply((current) => copyCard(current, card.id))}
                        onZoom={setZoomed}
                        onAttach={setAttaching}
                        onDetach={(card) => apply((current) => detachCard(current, card.id))}
                    />
                    <CardZoomDialog card={recordOf(zoomed)} onClose={() => setZoomed(null)} />
                    <ConfirmDialog
                        open={confirming !== null}
                        onClose={() => setConfirming(null)}
                        title={confirming === "end" ? t("heading.confirm-end") : t("heading.confirm-restart")}
                        description={
                            confirming === "end" ? t("description.confirm-end") : t("description.confirm-restart")
                        }
                        confirmLabel={confirming === "end" ? t("button.end") : t("button.restart")}
                        cancelLabel={tg("button.cancel")}
                        size={"sm"}
                        onConfirm={() => {
                            if (confirming === "end") reset(null);
                            else reset(newGame(cards, printings, game.startingLife));
                            setConfirming(null);
                        }}
                    />
                    <GoldfishCounterDialog
                        card={
                            countersOn === null ? null : (game.cards.find((card) => card.id === countersOn.id) ?? null)
                        }
                        onChange={(card, kind, amount) =>
                            apply((current) => changeCounter(current, card.id, kind, amount))
                        }
                        onClose={() => setCountersOn(null)}
                    />
                    <GoldfishTokenDialog
                        open={tokensOpen}
                        deckTokens={deckTokens}
                        onCreate={make}
                        onClose={() => setTokensOpen(false)}
                    />
                    <GoldfishDrawDialog
                        open={drawing}
                        available={library.length}
                        onChoose={(count) => apply((current) => draw(current, count))}
                        onClose={() => setDrawing(false)}
                    />
                    {TOP_LOOKS.map((reason) => (
                        <GoldfishDrawDialog
                            key={reason}
                            open={choosingLook === reason}
                            purpose={reason}
                            available={library.length}
                            onChoose={(count) => lookAtTop(count, reason)}
                            onClose={() => setChoosingLook(null)}
                        />
                    ))}
                </div>
            </LayoutGroup>
        </MotionConfig>
    );
}
