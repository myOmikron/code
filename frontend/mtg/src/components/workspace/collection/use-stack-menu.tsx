import {
    CheckIcon,
    MagnifyingGlassIcon,
    MinusIcon,
    PhotoIcon,
    PlusIcon,
    TagIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import type { DeckTagResponse, ListedEntryResponse } from "src/api/generated";
import type { ContextMenuSection } from "src/components/context-menu";
import { DeckTagMarker } from "src/components/deck-tag-marker";
import { tagColor, tagIcon } from "src/utils/deck-tags";

/** What the menu of a stack does */
export type StackMenuActions = {
    /** Shows the stack in full */
    onInspect: (entry: ListedEntryResponse) => void;
    /** Opens the choice of another printing */
    onPrinting: (entry: ListedEntryResponse) => void;
    /** Changes the count, asks before the last copy goes */
    onChangeQuantity: (entry: ListedEntryResponse, quantity: number) => void;
    /** Puts a tag on the card or takes it off */
    onToggleTag: (entry: ListedEntryResponse, tag: DeckTagResponse, on: boolean) => void;
    /** Opens the tag manager */
    onManageTags: () => void;
    /** Asks before the stack is deleted */
    onDelete: (entry: ListedEntryResponse) => void;
};

/**
 * What one stack can be told from its menu
 *
 * @param tags the card-wide tags
 * @param actions what the lines do
 *
 * @returns gives the lines for a stack
 */
export function useStackMenu(
    tags: Array<DeckTagResponse>,
    actions: StackMenuActions,
): (entry: ListedEntryResponse) => Array<ContextMenuSection> {
    const [t] = useTranslation("collection");
    const [tg] = useTranslation();
    return (entry) => [
        {
            key: "stack",
            items: [
                {
                    key: "inspect",
                    label: t("button.inspect-card"),
                    icon: <MagnifyingGlassIcon />,
                    onSelect: () => actions.onInspect(entry),
                },
                {
                    key: "printing",
                    label: t("button.change-printing"),
                    icon: <PhotoIcon />,
                    onSelect: () => actions.onPrinting(entry),
                },
                {
                    key: "add",
                    label: t("button.add-one"),
                    icon: <PlusIcon />,
                    onSelect: () => actions.onChangeQuantity(entry, entry.quantity + 1),
                },
                {
                    key: "remove",
                    label: t("button.remove-one"),
                    icon: <MinusIcon />,
                    onSelect: () => actions.onChangeQuantity(entry, entry.quantity - 1),
                },
            ],
        },
        {
            key: "tags",
            heading: t("label.tags"),
            items: [
                ...tags.map((tag) => ({
                    key: tag.uuid,
                    label: tag.name,
                    icon: entry.tags.includes(tag.uuid) ? (
                        <CheckIcon />
                    ) : (
                        <DeckTagMarker color={tagColor(tag.color)} icon={tagIcon(tag.icon)} size={"sm"} />
                    ),
                    keepOpen: true,
                    onSelect: () => actions.onToggleTag(entry, tag, !entry.tags.includes(tag.uuid)),
                })),
                {
                    key: "manage-tags",
                    label: tg("button.manage-tags"),
                    icon: <TagIcon />,
                    onSelect: actions.onManageTags,
                },
            ],
        },
        {
            key: "delete",
            items: [
                {
                    key: "delete",
                    label: t("button.delete-entry"),
                    icon: <TrashIcon />,
                    tone: "danger",
                    onSelect: () => actions.onDelete(entry),
                },
            ],
        },
    ];
}
