import { EmptyState, Field, Heading, Input, Label, Text } from "components";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { GoldfishRotateNotice } from "src/components/goldfish-rotate-notice";
import { PrimaryButton } from "src/components/primary-button";
import { useOpenDeckBlock } from "src/components/workspace/deck/use-open-deck-block";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { GoldfishGameView } from "src/components/workspace/goldfish/goldfish-game-view";
import { useGoldfishScreen } from "src/components/workspace/goldfish/use-goldfish-screen";
import { useGoldfishTable } from "src/components/workspace/goldfish/use-goldfish-table";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useHoldSubject, useKeepTab } from "src/context/workspace-context";
import { newGame, startingLifeFor } from "src/utils/goldfish";
import { resolvePrintings } from "src/utils/scryfall";

/** The properties for {@link GoldfishView} */
export type GoldfishViewProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The goldfish of a deck: where a game starts, and the table while one runs. The Tab stays with
 * the deck as long as it runs.
 *
 * @returns the view
 */
export function GoldfishView({ open }: GoldfishViewProps) {
    const { cards, deck, ref } = open;
    const [t] = useTranslation("goldfish");
    const [table, state] = useGoldfishTable(ref.id);
    const keep = useKeepTab();
    const openBlock = useOpenDeckBlock(ref);
    const screen = useGoldfishScreen();
    const held = useHoldSubject(state.game !== null);
    const [life, setLife] = useState(() => String(startingLifeFor(deck.format)));
    const [dealing, setDealing] = useState(false);
    const playable = useMemo(() => cards.some((card) => card.zone === "Main"), [cards]);

    /**
     * Shuffles up and draws a hand
     *
     * @param startingLife the life the game starts at
     */
    const deal = async (startingLife: number) => {
        screen.fill();
        keep();
        setDealing(true);
        const missing = [...new Set(cards.filter((card) => card.card == null).map((card) => card.printing))];
        try {
            const printings = missing.length > 0 ? await resolvePrintings(missing) : new Map();
            table.reset(newGame(cards, printings, startingLife));
        } finally {
            setDealing(false);
        }
    };

    if (state.game !== null && screen.askToTurn) {
        const back = () => void openBlock("deck-cards");
        return <GoldfishRotateNotice onBack={back} onStay={screen.stayUpright} />;
    }
    if (state.game !== null) {
        return (
            <GoldfishGameView
                cards={cards}
                name={deck.name}
                table={table}
                game={state.game}
                looking={state.looking}
                undoable={state.undoable}
                held={held}
                screen={screen}
                onRestart={(startingLife) => void deal(startingLife)}
            />
        );
    }
    if (!playable) return <EmptyState title={t("heading.no-cards")} description={t("description.no-cards")} />;

    const start = (event: FormEvent) => {
        event.preventDefault();
        void deal(Math.max(1, Math.min(999, Number(life) || startingLifeFor(deck.format))));
    };
    return (
        <TabScroll name={"start"}>
            <form onSubmit={start} className={"flex max-w-2xl flex-col gap-5 p-4 @xl:p-6"}>
                <div className={"flex flex-col gap-2"}>
                    <Heading>{t("heading.start")}</Heading>
                    <Text>{t("description.start")}</Text>
                </div>
                <div className={"flex flex-wrap items-end gap-3"}>
                    <Field className={"w-36"}>
                        <Label>{t("label.starting-life")}</Label>
                        <Input
                            type={"number"}
                            inputMode={"numeric"}
                            min={1}
                            max={999}
                            value={life}
                            onChange={(event) => setLife(event.target.value)}
                        />
                    </Field>
                    <PrimaryButton type={"submit"} loading={dealing}>
                        {t("button.start")}
                    </PrimaryButton>
                </div>
                <Text>{t(screen.phone ? "description.touch" : "description.shortcuts")}</Text>
            </form>
        </TabScroll>
    );
}
