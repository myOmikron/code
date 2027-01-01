import {
    ArrowPathIcon,
    ArrowUturnLeftIcon,
    ArrowUturnUpIcon,
    ArrowsPointingInIcon,
    ArrowsPointingOutIcon,
    DocumentPlusIcon,
    ForwardIcon,
    HandRaisedIcon,
    MagnifyingGlassIcon,
    SparklesIcon,
    XMarkIcon,
} from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { Button, ConfirmDialog } from "components";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse } from "src/api/generated";
import { CardZoomDialog } from "src/components/card-zoom-dialog";
import { useContextMenu } from "src/components/context-menu";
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
import { GoldfishTokenDialog } from "src/components/goldfish-token-dialog";
import { GoldfishZoneOverlay } from "src/components/goldfish-zone-overlay";
import { QuietButton } from "src/components/quiet-button";
import { GoldfishBattlefield } from "src/components/workspace/goldfish/goldfish-battlefield";
import { GoldfishGraveyardMenu, GoldfishLibraryMenu } from "src/components/workspace/goldfish/goldfish-pile-menus";
import { useGoldfishShortcuts } from "src/components/workspace/goldfish/use-goldfish-shortcuts";
import { GOLDFISH_SIZES, useGoldfishSize } from "src/components/workspace/goldfish/use-goldfish-size";
import type { GoldfishScreen } from "src/components/workspace/goldfish/use-goldfish-screen";
import { useLittleRoom } from "src/components/workspace/goldfish/use-little-room";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useShortcutHelpOpen } from "src/context/shortcut-help-context";
import { useKeepTab, useTabActive, useTabId } from "src/context/workspace-context";
import type { CardRecord } from "src/types";
import {
    PUT_AWAY,
    TOP_LOOKS,
    attachCard,
    attachmentsOf,
    changeCounter,
    changeLife,
    copyCard,
    createToken,
    detachCard,
    draw,
    faceUpAfterMove,
    inZone,
    moveCard,
    moveZone,
    mulligan,
    nextTurn,
    reorderLibraryTop,
    shuffleIntoLibrary,
    shuffleLibrary,
    toggleFlipped,
    toggleTapped,
    untapAll,
} from "src/utils/goldfish";
import type { FaceUpTop, GoldfishCard, GoldfishGame, GoldfishZone, LibraryEnd, TopLook } from "src/utils/goldfish";
import { relatedTokens } from "src/utils/scryfall";
import { usePointerCard } from "src/utils/use-pointer-card";
import { useWakeLock } from "src/utils/use-wake-lock";
import type { GoldfishTable } from "src/workspace/deck/goldfish-table";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

/** How many cards of a spread-out zone lie side by side */
const ZONE_COLUMNS = "grid-cols-3 @lg:grid-cols-4 @3xl:grid-cols-5 @5xl:grid-cols-6 @7xl:grid-cols-7";

/** What asks for an answer before the game goes on */
type Asking = "restart" | "end" | "tokens" | "draw" | TopLook;

/**
 * A table card as the zoom viewer wants it
 *
 * @param card the card
 *
 * @returns the record, or `null` when the card has no scan
 */
function recordOf(card: GoldfishCard | null): CardRecord | null {
    const image = card === null ? null : card.flipped ? card.backImage : card.image;
    if (card === null || image === null) return null;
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

/** Keeps the screen on while it is there */
function KeepAwake() {
    useWakeLock();
    return null;
}

/** The properties for {@link GoldfishGameView} */
export type GoldfishGameViewProps = {
    /** The deck's cards, for the tokens they make */
    cards: Array<DeckCardResponse>;
    /** What the deck is called */
    name: string;
    /** The table */
    table: GoldfishTable;
    /** The running game */
    game: GoldfishGame;
    /** The top cards of the library lying face up, `null` for none */
    looking: FaceUpTop | null;
    /** Whether there is a move to take back */
    undoable: boolean;
    /** Whether the Tab stayed with the deck because of the game */
    held: boolean;
    /** How the table lies on the screen of a phone */
    screen: GoldfishScreen;
    /** Deals a fresh game at a starting life */
    onRestart: (startingLife: number) => void;
};

/**
 * A running test game, laid out for the size of its Tab
 *
 * @returns the table with everything around it
 */
export function GoldfishGameView({
    cards,
    name,
    table,
    game,
    looking,
    undoable,
    held,
    screen,
    onRestart,
}: GoldfishGameViewProps) {
    const [t] = useTranslation("goldfish");
    const [tg] = useTranslation();
    const zoneLabel = useGoldfishZoneLabel();
    const tabId = useTabId();
    const active = useTabActive();
    const keep = useKeepTab();
    const helpOpen = useShortcutHelpOpen();
    const root = useRef<HTMLDivElement>(null);
    const compact = useLittleRoom(root);
    const [size, setSize, widths] = useGoldfishSize(compact);

    const [asking, setAsking] = useState<Asking | null>(null);
    const [countersOn, setCountersOn] = useState<string | null>(null);
    const [zoneOpen, setZoneOpen] = useState<GoldfishZone | null>(null);
    const [zoomed, setZoomed] = useState<GoldfishCard | null>(null);
    const [hovered, setHovered] = useState<string | null>(null);
    const menu = useContextMenu<GoldfishCard>();
    const [libraryMenu, setLibraryMenu] = useState<MenuAt | null>(null);
    const [graveyardMenu, setGraveyardMenu] = useState<MenuAt | null>(null);
    const [over, setOver] = useState<GoldfishZone | null>(null);
    const [shakes, setShakes] = useState(0);
    const [casting, setCasting] = useState<GoldfishCard | null>(null);
    const [attaching, setAttaching] = useState<GoldfishCard | null>(null);

    usePointerCard(setHovered, root);

    const makers = cards
        .filter((card) => card.zone === "Main" || card.zone === "Commander")
        .map((card) => card.printing);
    const tokens = useQuery({
        queryKey: [WORKSPACE_KEY, "tokens", ...new Set(makers.sort())],
        queryFn: () => relatedTokens(makers),
        enabled: asking === "tokens",
        staleTime: Infinity,
    });

    const cardOf = (id: string | null) => (id === null ? null : (game.cards.find((card) => card.id === id) ?? null));
    const library = inZone(game, "library");
    const hand = inZone(game, "hand");
    const graveyard = inZone(game, "graveyard").reverse();
    const exile = inZone(game, "exile").reverse();
    const command = inZone(game, "command");
    const pointed = cardOf(hovered);
    const previewed = cardOf(menu.open?.item.id ?? hovered);
    const spread = zoneOpen === "graveyard" ? graveyard : zoneOpen === "exile" ? exile : library;

    /**
     * Makes a move
     *
     * @param step the move
     * @param face the top cards of the library lying face up afterwards
     */
    function apply(step: (game: GoldfishGame) => GoldfishGame, face?: FaceUpTop | null) {
        keep();
        table.apply(step, face);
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
            table.apply((current) => moveCard(current, card.id, "battlefield"));
            setCasting(null);
        }, CAST_DURATION);
    }

    /**
     * Sends a card somewhere
     *
     * @param card the card
     * @param zone where to
     * @param end which end of the library
     */
    function move(card: GoldfishCard, zone: GoldfishZone, end?: LibraryEnd) {
        if (card.zone === "command" && zone === "battlefield") {
            cast(card);
            return;
        }
        apply((current) => moveCard(current, card.id, zone, end), faceUpAfterMove(game, looking, card.id, zone, end));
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
     * Sends the top card of the library somewhere
     *
     * @param zone where to
     */
    function moveTop(zone: GoldfishZone) {
        const top = library[0];
        if (top !== undefined) move(top, zone);
    }

    /** Mixes the library, visibly */
    function shuffle() {
        apply(shuffleLibrary, null);
        setShakes((count) => count + 1);
    }

    /**
     * Spreads a zone out over the table, or puts it back
     *
     * @param zone the zone
     */
    function showZone(zone: GoldfishZone) {
        table.look(null);
        setZoneOpen((current) => (current === zone ? null : zone));
    }

    /**
     * What lies under a point of this table, which is the only one a card can be dropped on
     *
     * @param at the point on the screen
     *
     * @returns the element, `null` beside the table
     */
    function under(at: ScreenPoint): Element | null {
        const element = document.elementFromPoint(at.x, at.y);
        return root.current?.contains(element) === true ? element : null;
    }

    /**
     * Lights up the zone a dragged card is over
     *
     * @param at where the card is, `null` once it was let go
     */
    function dragMove(at: ScreenPoint | null) {
        const zone = at === null ? null : under(at)?.closest<HTMLElement>("[data-drop-zone]")?.dataset.dropZone;
        setOver((zone ?? null) as GoldfishZone | null);
    }

    /**
     * Sends a dropped card where it was dropped
     *
     * @param card the card
     * @param at where it landed
     */
    function drop(card: GoldfishCard, at: ScreenPoint) {
        setOver(null);
        const target = under(at)?.closest<HTMLElement>("[data-drop-zone]");
        if (target == null) return;
        const zone = target.dataset.dropZone as GoldfishZone;
        const end = target.dataset.dropEnd as LibraryEnd | undefined;
        if (zone === "battlefield") {
            const host = cardOf(under(at)?.closest("[data-pointer-card]")?.getAttribute("data-pointer-card") ?? null);
            if (host !== null && host.zone === "battlefield" && host.id !== card.id) {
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
            if (card.attachedTo !== null) {
                apply((current) => detachCard(current, card.id));
                return;
            }
        }
        if (zone !== card.zone || zone === "library") move(card, zone, end);
    }

    /**
     * Taps or untaps a permanent, or attaches the card picked earlier to it
     *
     * @param card the permanent
     */
    function press(card: GoldfishCard) {
        if (attaching === null) {
            apply((current) => toggleTapped(current, card.id));
            return;
        }
        setAttaching(null);
        if (attaching.id !== card.id) apply((current) => attachCard(current, attaching.id, card.id));
    }

    useGoldfishShortcuts(
        {
            game,
            looking,
            pointed,
            apply,
            move,
            shuffle,
            undo: table.undo,
            showZone,
            zoom: setZoomed,
            ask: setAsking,
            attach: setAttaching,
            editCounters: (card) => setCountersOn(card.id),
            dismiss: () => {
                setZoneOpen(null);
                table.look(null);
                setAttaching(null);
            },
        },
        asking === null && countersOn === null && zoomed === null && !helpOpen,
    );

    const action = (icon: ReactNode, label: string, keys: string, onClick: () => void, disabled = false) => (
        <Button
            outline={true}
            size={compact ? "sm" : "md"}
            disabled={disabled}
            aria-label={label}
            title={`${label} · ${keys}`}
            onClick={onClick}
            className={compact ? "justify-center" : "justify-start"}
        >
            {icon}
            {!compact && label}
        </Button>
    );
    const life = (
        <GoldfishLife
            life={game.life}
            turn={game.turn}
            mulligans={game.mulligans}
            compact={compact}
            onChange={(amount) => apply((current) => changeLife(current, amount))}
        />
    );

    return (
        <MotionConfig reducedMotion={"user"}>
            <LayoutGroup id={tabId}>
                <div ref={root} className={"[container-type:size] relative h-full"}>
                    {active && <KeepAwake />}
                    <TabScroll name={"table"}>
                        <div
                            className={clsx(
                                "flex min-h-[100cqh] flex-col",
                                compact ? "gap-1.5 p-1.5" : "gap-3 p-3 @3xl:p-4",
                            )}
                        >
                            <div className={"flex flex-wrap items-center gap-2"}>
                                <input
                                    type={"range"}
                                    min={0}
                                    max={GOLDFISH_SIZES.length - 1}
                                    step={1}
                                    value={GOLDFISH_SIZES.indexOf(size)}
                                    aria-label={t("label.card-size")}
                                    title={t("label.card-size")}
                                    onChange={(event) => setSize(GOLDFISH_SIZES[Number(event.target.value)] ?? "m")}
                                    className={"h-1 w-20 cursor-pointer accent-(--color-accent)"}
                                />
                                {held && (
                                    <span
                                        role={"status"}
                                        className={"min-w-0 flex-1 text-xs/5 text-zinc-600 dark:text-zinc-400"}
                                    >
                                        {t("description.tab-held", { name })}
                                    </span>
                                )}
                                <div className={"ml-auto flex items-center gap-2"}>
                                    {screen.phone && (
                                        <QuietButton onClick={screen.filling ? screen.leave : screen.fill}>
                                            {screen.filling ? (
                                                <ArrowsPointingInIcon className={"size-3.5"} />
                                            ) : (
                                                <ArrowsPointingOutIcon className={"size-3.5"} />
                                            )}
                                            {screen.filling ? t("button.show-bars") : t("button.fullscreen")}
                                        </QuietButton>
                                    )}
                                    <QuietButton onClick={() => setAsking("restart")}>
                                        <ArrowPathIcon className={"size-3.5"} />
                                        {t("button.restart")}
                                    </QuietButton>
                                    <QuietButton onClick={() => setAsking("end")}>{t("button.end")}</QuietButton>
                                </div>
                            </div>

                            <div className={"flex grow items-stretch gap-6"}>
                                <aside className={"hidden w-72 shrink-0 @5xl:block"}>
                                    <div className={"sticky top-4 flex flex-col gap-3"}>
                                        {life}
                                        <GoldfishPreview
                                            card={previewed}
                                            host={cardOf(previewed?.attachedTo ?? null)}
                                            attachments={
                                                previewed === null ? 0 : attachmentsOf(game, previewed.id).length
                                            }
                                        />
                                    </div>
                                </aside>
                                <div className={clsx("flex min-w-0 flex-1 flex-col", compact ? "gap-1.5" : "gap-3")}>
                                    <div
                                        className={clsx(
                                            "dark relative flex grow flex-col bg-[radial-gradient(ellipse_at_50%_-20%,#2d6a4f_0%,#1b4332_45%,#0b2a1e_100%)] shadow-[inset_0_2px_24px_rgba(0,0,0,0.55)] ring-1 ring-black/40",
                                            compact ? "rounded-xl p-1.5" : "rounded-3xl p-3",
                                        )}
                                    >
                                        <div className={clsx("relative flex grow", compact ? "gap-1.5" : "gap-3")}>
                                            {command.length > 0 && (
                                                <div
                                                    data-drop-zone={"command"}
                                                    title={zoneLabel("command")}
                                                    className={clsx(
                                                        "flex shrink-0 flex-col items-center self-start rounded-2xl border border-dashed border-amber-200/25 bg-black/10 transition",
                                                        compact ? "gap-1 p-1.5" : "gap-2 p-2",
                                                        over === "command" && "bg-blue-500/10 ring-2 ring-blue-400",
                                                    )}
                                                >
                                                    {!compact && (
                                                        <span
                                                            className={
                                                                "text-[10px]/4 font-semibold tracking-[0.2em] text-amber-100/70 uppercase"
                                                            }
                                                        >
                                                            {zoneLabel("command")}
                                                        </span>
                                                    )}
                                                    <AnimatePresence mode={"popLayout"}>
                                                        {command
                                                            .filter((card) => card.id !== casting?.id)
                                                            .map((card) => (
                                                                <TableCard
                                                                    key={card.id}
                                                                    card={card}
                                                                    className={widths.hand}
                                                                    hint={t("button.to-battlefield")}
                                                                    onClick={() => cast(card)}
                                                                    onOpenMenu={(at) => menu.openAt(card, at)}
                                                                    onHover={(on) => setHovered(on ? card.id : null)}
                                                                    onDragMove={dragMove}
                                                                    onDrop={drop}
                                                                />
                                                            ))}
                                                    </AnimatePresence>
                                                </div>
                                            )}
                                            <GoldfishBattlefield
                                                game={game}
                                                attaching={attaching}
                                                over={over === "battlefield"}
                                                compact={compact}
                                                cardWidth={widths.table}
                                                onPress={press}
                                                onOpenMenu={menu.openAt}
                                                onHover={(card) => setHovered(card?.id ?? null)}
                                                onDragMove={dragMove}
                                                onDrop={drop}
                                                onCounter={(card, kind, amount) =>
                                                    apply((current) => changeCounter(current, card.id, kind, amount))
                                                }
                                            />
                                            <div
                                                className={clsx(
                                                    "flex shrink-0 flex-col items-center justify-between gap-2",
                                                    screen.phone &&
                                                        "[@container(min-width:36rem)_and_(max-height:27rem)]:grid [@container(min-width:36rem)_and_(max-height:27rem)]:grid-cols-2 [@container(min-width:36rem)_and_(max-height:27rem)]:*:last:col-start-2",
                                                )}
                                            >
                                                {(["exile", "graveyard"] as const).map((zone) => (
                                                    <GoldfishPile
                                                        key={zone}
                                                        zone={zone}
                                                        over={over === zone}
                                                        label={zoneLabel(zone)}
                                                        cards={zone === "exile" ? exile : graveyard}
                                                        hint={t("description.open-zone")}
                                                        onClick={() => showZone(zone)}
                                                        onOpenMenu={zone === "graveyard" ? setGraveyardMenu : undefined}
                                                        className={widths.pile}
                                                        compact={compact}
                                                    />
                                                ))}
                                                <GoldfishPile
                                                    zone={"library"}
                                                    over={over === "library"}
                                                    shakes={shakes}
                                                    label={zoneLabel("library")}
                                                    cards={library}
                                                    faceDown={true}
                                                    hint={t("description.draw-hint")}
                                                    onClick={() => apply((current) => draw(current, 1))}
                                                    onOpenMenu={setLibraryMenu}
                                                    className={clsx(widths.pile, "mt-auto")}
                                                    compact={compact}
                                                />
                                            </div>
                                        </div>
                                        <AnimatePresence>
                                            {(zoneOpen !== null || looking !== null) && (
                                                <GoldfishZoneOverlay
                                                    key={looking === null ? zoneOpen : "look"}
                                                    zone={looking === null ? (zoneOpen ?? "library") : "library"}
                                                    cards={looking === null ? spread : library.slice(0, looking.count)}
                                                    menued={menu.open?.item.id ?? null}
                                                    onZoom={setZoomed}
                                                    onOpenMenu={menu.openAt}
                                                    onHover={(card) => setHovered(card?.id ?? null)}
                                                    onShuffle={shuffle}
                                                    onReorder={
                                                        looking === null
                                                            ? undefined
                                                            : (ids) =>
                                                                  apply((current) => reorderLibraryTop(current, ids))
                                                    }
                                                    reason={looking?.reason}
                                                    onPutAway={putAway}
                                                    onClose={() => {
                                                        setZoneOpen(null);
                                                        table.look(null);
                                                    }}
                                                    columns={ZONE_COLUMNS}
                                                />
                                            )}
                                        </AnimatePresence>
                                        <AnimatePresence>
                                            {attaching !== null && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className={
                                                        "absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
                                                    }
                                                >
                                                    <span>
                                                        {t("description.attach-hint", { name: attaching.name })}
                                                    </span>
                                                    <button
                                                        type={"button"}
                                                        onClick={() => setAttaching(null)}
                                                        className={
                                                            "flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 ring-1 ring-white/40 hover:bg-white/15"
                                                        }
                                                    >
                                                        <XMarkIcon className={"size-3.5"} />
                                                        {tg("button.cancel")}
                                                    </button>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <div
                                        className={clsx(
                                            "flex items-start",
                                            compact ? "gap-1.5" : "gap-3",
                                            screen.phone ? "flex-wrap @lg:flex-nowrap" : "flex-wrap",
                                        )}
                                    >
                                        <div className={"@5xl:hidden"}>{life}</div>
                                        {screen.phone && (
                                            <button
                                                type={"button"}
                                                aria-label={t("button.show-hand")}
                                                title={t("button.show-hand")}
                                                onClick={() => screen.showHand(true)}
                                                className={
                                                    "flex min-h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-zinc-950/5 text-zinc-600 ring-1 ring-zinc-950/10 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/15"
                                                }
                                            >
                                                <HandRaisedIcon className={"size-5"} />
                                                <span className={"text-[10px]/3 font-semibold tabular-nums"}>
                                                    {hand.length}
                                                </span>
                                            </button>
                                        )}
                                        <div
                                            data-drop-zone={"hand"}
                                            className={clsx(
                                                "flex min-w-0 items-start rounded-2xl bg-zinc-950/5 transition dark:bg-white/5",
                                                screen.phone
                                                    ? "order-last basis-full overflow-x-auto overscroll-x-contain @lg:order-none @lg:flex-1 @lg:basis-0"
                                                    : "order-last basis-full flex-wrap @3xl:order-none @3xl:flex-1 @3xl:basis-0",
                                                compact ? "min-h-16 gap-1 p-1.5" : "min-h-28 gap-2 p-2 pt-3",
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
                                            <AnimatePresence mode={"popLayout"}>
                                                {hand.map((card) => (
                                                    <TableCard
                                                        key={card.id}
                                                        card={card}
                                                        className={clsx(widths.hand, "shrink-0 hover:z-10")}
                                                        hint={t("button.to-battlefield")}
                                                        onClick={() => move(card, "battlefield")}
                                                        onOpenMenu={(at) => menu.openAt(card, at)}
                                                        onHover={(on) => setHovered(on ? card.id : null)}
                                                        onDragMove={screen.phone ? undefined : dragMove}
                                                        onDrop={screen.phone ? undefined : drop}
                                                    />
                                                ))}
                                            </AnimatePresence>
                                        </div>
                                        <div
                                            className={clsx(
                                                "ml-auto",
                                                compact
                                                    ? clsx(
                                                          "gap-1",
                                                          screen.phone ? "grid grid-cols-3" : "flex flex-wrap",
                                                      )
                                                    : "grid shrink-0 grid-cols-3 gap-1.5 @3xl:grid-cols-2",
                                            )}
                                        >
                                            {action(<DocumentPlusIcon />, t("button.draw"), "D", () =>
                                                apply((current) => draw(current, 1)),
                                            )}
                                            {action(<ForwardIcon />, t("button.next-turn"), "N", () => apply(nextTurn))}
                                            {action(<ArrowUturnUpIcon />, t("button.untap-all"), "U", () =>
                                                apply(untapAll),
                                            )}
                                            {action(<SparklesIcon />, t("button.token"), "T", () =>
                                                setAsking("tokens"),
                                            )}
                                            {game.turn === 1
                                                ? action(<ArrowPathIcon />, t("button.mulligan"), "⇧ M", () =>
                                                      apply((current) => mulligan(current)),
                                                  )
                                                : action(<MagnifyingGlassIcon />, t("button.look-library"), "L", () =>
                                                      showZone("library"),
                                                  )}
                                            {action(
                                                <ArrowUturnLeftIcon />,
                                                t("button.undo"),
                                                "Ctrl/⌘ Z",
                                                table.undo,
                                                !undoable,
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TabScroll>
                    <AnimatePresence>
                        {casting !== null && <GoldfishCastStage card={casting} stage={root.current} />}
                        {screen.handOpen && (
                            <GoldfishZoneOverlay
                                key={"hand"}
                                zone={"hand"}
                                cards={hand}
                                menued={menu.open?.item.id ?? null}
                                hint={t("description.pick-hand")}
                                onZoom={setZoomed}
                                onPick={(card) => move(card, "battlefield")}
                                onOpenMenu={menu.openAt}
                                onHover={(card) => setHovered(card?.id ?? null)}
                                onShuffle={shuffle}
                                onClose={() => screen.showHand(false)}
                                columns={ZONE_COLUMNS}
                            />
                        )}
                    </AnimatePresence>
                </div>

                <GoldfishLibraryMenu
                    at={libraryMenu}
                    empty={library.length === 0}
                    onDraw={() => apply((current) => draw(current, 1))}
                    onDrawMany={() => setAsking("draw")}
                    onPeek={() => setZoomed(library[0] ?? null)}
                    onLook={setAsking}
                    onMill={() => moveTop("graveyard")}
                    onExile={() => moveTop("exile")}
                    onSearch={() => {
                        table.look(null);
                        setZoneOpen("library");
                    }}
                    onShuffle={shuffle}
                    onClose={() => setLibraryMenu(null)}
                />
                <GoldfishGraveyardMenu
                    at={graveyardMenu}
                    empty={graveyard.length === 0}
                    onExileAll={() => apply((current) => moveZone(current, "graveyard", "exile"))}
                    onShuffleIn={() => {
                        apply((current) => shuffleIntoLibrary(current, "graveyard"), null);
                        setShakes((count) => count + 1);
                    }}
                    onClose={() => setGraveyardMenu(null)}
                />
                <GoldfishCardMenu
                    control={menu}
                    onMove={move}
                    onTap={(card) => apply((current) => toggleTapped(current, card.id))}
                    onFlip={(card) => apply((current) => toggleFlipped(current, card.id))}
                    onCounters={(card) => setCountersOn(card.id)}
                    onCopy={(card) => apply((current) => copyCard(current, card.id))}
                    onZoom={setZoomed}
                    onAttach={setAttaching}
                    onDetach={(card) => apply((current) => detachCard(current, card.id))}
                />
                <CardZoomDialog card={recordOf(zoomed)} onClose={() => setZoomed(null)} />
                <ConfirmDialog
                    open={asking === "restart" || asking === "end"}
                    onClose={() => setAsking(null)}
                    title={asking === "end" ? t("heading.confirm-end") : t("heading.confirm-restart")}
                    description={asking === "end" ? t("description.confirm-end") : t("description.confirm-restart")}
                    confirmLabel={asking === "end" ? t("button.end") : t("button.restart")}
                    cancelLabel={tg("button.cancel")}
                    size={"sm"}
                    onConfirm={() => {
                        setAsking(null);
                        setZoneOpen(null);
                        if (asking === "end") {
                            table.reset(null);
                            screen.leave();
                        } else onRestart(game.startingLife);
                    }}
                />
                <GoldfishCounterDialog
                    card={cardOf(countersOn)}
                    onChange={(card, kind, amount) => apply((current) => changeCounter(current, card.id, kind, amount))}
                    onClose={() => setCountersOn(null)}
                />
                <GoldfishTokenDialog
                    open={asking === "tokens"}
                    deckTokens={tokens.data ?? (tokens.isError ? [] : null)}
                    onCreate={(token, count) => apply((current) => createToken(current, token, count))}
                    onClose={() => setAsking(null)}
                />
                <GoldfishDrawDialog
                    open={asking === "draw"}
                    available={library.length}
                    onChoose={(count) => apply((current) => draw(current, count))}
                    onClose={() => setAsking(null)}
                />
                {TOP_LOOKS.map((reason) => (
                    <GoldfishDrawDialog
                        key={reason}
                        open={asking === reason}
                        purpose={reason}
                        available={library.length}
                        onChoose={(count) => {
                            setZoneOpen(null);
                            table.look(count, reason);
                        }}
                        onClose={() => setAsking(null)}
                    />
                ))}
            </LayoutGroup>
        </MotionConfig>
    );
}
