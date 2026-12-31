import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "react-i18next";
import type { MenuAt } from "src/components/context-menu";
import { GoldfishCard } from "src/components/goldfish-card";
import type { ScreenPoint } from "src/components/goldfish-card";
import { attachmentsOf, inZone, isLand } from "src/utils/goldfish";
import type { GoldfishGame, GoldfishCard as TableCard } from "src/utils/goldfish";

/** The properties for {@link GoldfishBattlefield} */
export type GoldfishBattlefieldProps = {
    /** The game */
    game: GoldfishGame;
    /** The card that is about to be attached to another, `null` for none */
    attaching: TableCard | null;
    /** Whether a dragged card is over it */
    over: boolean;
    /** Whether there is little room */
    compact: boolean;
    /** How wide a card is drawn */
    cardWidth: string;
    /** Taps or untaps a permanent, or finishes attaching */
    onPress: (card: TableCard) => void;
    /** Opens the menu of a card */
    onOpenMenu: (card: TableCard, at: MenuAt) => void;
    /** Told which card the pointer rests on */
    onHover: (card: TableCard | null) => void;
    /** Told where a card is being dragged */
    onDragMove: (at: ScreenPoint | null) => void;
    /** Told where a card was dropped */
    onDrop: (card: TableCard, at: ScreenPoint) => void;
    /** Changes the counters of a permanent */
    onCounter: (card: TableCard, kind: string, amount: number) => void;
};

/**
 * The permanents: spells above, lands below, each with what is attached to it peeking out
 *
 * @returns the battlefield
 */
export function GoldfishBattlefield({
    game,
    attaching,
    over,
    compact,
    cardWidth,
    onPress,
    onOpenMenu,
    onHover,
    onDragMove,
    onDrop,
    onCounter,
}: GoldfishBattlefieldProps) {
    const [t] = useTranslation("goldfish");
    const standing = inZone(game, "battlefield").filter((card) => card.attachedTo === null);
    const step = compact ? 14 : 22;

    const permanent = (card: TableCard) => {
        const target = attaching !== null && attaching.id !== card.id;
        return (
            <GoldfishCard
                card={card}
                className={clsx(
                    "w-full",
                    target && "ring-2 ring-sky-400 ring-offset-2 ring-offset-[#0f2a20]",
                    attaching?.id === card.id && "opacity-60",
                )}
                hint={target ? t("button.attach-here") : card.tapped ? t("button.untap") : t("button.tap")}
                onClick={() => onPress(card)}
                onOpenMenu={(at) => onOpenMenu(card, at)}
                onHover={(hovering) => onHover(hovering ? card : null)}
                onDragMove={onDragMove}
                onDrop={onDrop}
                onCounter={(kind, amount) => onCounter(card, kind, amount)}
            />
        );
    };

    const row = (entries: Array<TableCard>, empty: string) => (
        <div className={clsx("flex flex-wrap items-start", compact ? "min-h-14 gap-2 p-2" : "min-h-24 gap-5 p-4")}>
            {entries.length === 0 && (
                <div
                    className={clsx(
                        "w-full self-center text-center text-white/50",
                        compact ? "py-1 text-xs" : "py-2 text-sm",
                    )}
                >
                    {empty}
                </div>
            )}
            <AnimatePresence mode={"popLayout"}>
                {entries.map((host) => {
                    const attached = attachmentsOf(game, host.id);
                    return (
                        <motion.div
                            key={host.id}
                            layout={true}
                            className={clsx("relative", cardWidth)}
                            style={{ paddingTop: attached.length * step }}
                        >
                            {attached.map((card, index) => (
                                <div
                                    key={card.id}
                                    className={"absolute inset-x-0 bottom-0"}
                                    style={{
                                        transform: `translateY(${-(index + 1) * step}px)`,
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

    return (
        <div
            data-drop-zone={"battlefield"}
            className={clsx(
                "flex min-w-0 grow flex-col divide-y divide-white/10 rounded-2xl transition",
                over && "bg-blue-500/10 ring-2 ring-blue-400",
            )}
        >
            <div className={"grow"}>
                {row(
                    standing.filter((card) => !isLand(card)),
                    t("description.empty-battlefield"),
                )}
            </div>
            <div>
                <div
                    className={clsx(
                        "font-semibold tracking-[0.2em] text-white/50 uppercase",
                        compact ? "px-2 pt-1 text-[8px]/3" : "px-3 pt-2 text-[10px]/4",
                    )}
                >
                    {t("label.lands")}
                </div>
                {row(standing.filter(isLand), t("description.empty-lands"))}
            </div>
        </div>
    );
}
