import type { ReactNode } from "react";
import { ContextMenu, useContextMenu } from "src/components/context-menu";
import type { CardSearchPanelProps } from "src/components/card-search-panel";
import { noteCardPointer, pickUpCard } from "src/components/workspace/card-drag-source";
import { useSendMenu } from "src/components/workspace/use-send-menu";
import type { Printing } from "src/utils/scryfall";

/** The properties for {@link HitActions} */
export type HitActionsProps = {
    /** Draws the card search with what its hits can do */
    children: (hits: Pick<CardSearchPanelProps, "onDragHit" | "onHitMenu">) => ReactNode;
};

/**
 * Lets the hits of a card search be dragged to other Tabs, and sent there from their menu
 *
 * @returns the search
 */
export function HitActions({ children }: HitActionsProps) {
    const menu = useContextMenu<Printing>();
    const send = useSendMenu();
    return (
        <div className={"contents"} onPointerDownCapture={noteCardPointer}>
            {children({
                onDragHit: (event, printing) => pickUpCard(event, { from: "search", printing }),
                onHitMenu: menu.openAt,
            })}
            <ContextMenu
                title={menu.open?.item.name}
                at={menu.open?.at ?? null}
                sections={menu.open === null ? [] : [send.section({ from: "search", printing: menu.open.item })]}
                onClose={menu.close}
            />
            {send.dialog}
        </div>
    );
}
