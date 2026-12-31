import { useTranslation } from "react-i18next";
import type { ContextMenuSection } from "src/components/context-menu";
import { useBlockContext, useWorkspace } from "src/context/workspace-context";
import type { Container } from "src/workspace/arrangement";
import { BLOCKS } from "src/workspace/blocks";
import { isOffered } from "src/workspace/building-block";

/**
 * What the "+" menu of a Tab group offers: the building blocks the Account may use right now
 *
 * @param at the edge or group the Tab opens in, `default` for where the block belongs, `null` while no
 * menu is open
 *
 * @returns the lines of the menu
 */
export function useAddMenu(at: Container | "default" | null): Array<ContextMenuSection> {
    const [tg] = useTranslation();
    const { store } = useWorkspace();
    const context = useBlockContext();
    if (at === null) return [];
    return [
        {
            key: "blocks",
            items: BLOCKS.filter((block) => isOffered(block, context(block))).map((block) => ({
                key: block.id,
                label: (block.menuTitle ?? block.title)(tg),
                icon: <block.icon />,
                onSelect: () => void store.openBlock(block.id, at === "default" ? { alone: true } : { at }),
            })),
        },
    ];
}
