import {
    CameraIcon,
    ChartPieIcon,
    PencilSquareIcon,
    RectangleGroupIcon,
    RectangleStackIcon,
    ShareIcon,
    TrashIcon,
} from "@heroicons/react/20/solid";
import { useNavigate } from "@tanstack/react-router";
import clsx from "clsx";
import { Heading, Text } from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CollectionMarker } from "src/components/collection-marker";
import { aimScanner } from "src/components/workspace/collection/aim-scanner";
import type { CollectionDialogKind } from "src/components/workspace/collection/collection-dialogs";
import type { ReadyCollection } from "src/components/workspace/collection/use-open-collection";
import { HeadButton } from "src/components/workspace/head-button";

/** The properties for {@link CollectionHead} */
export type CollectionHeadProps = {
    /** The collection */
    open: ReadyCollection;
    /** Opens a dialog about the collection as a whole */
    onDialog: (dialog: CollectionDialogKind) => void;
    /** Opens another Tab of the collection */
    onOpenBlock: (block: string) => void;
};

/**
 * What a collection is and what can be done with it as a whole. The one of a Physical deck belongs
 * to its deck, so it cannot be shared, edited or deleted here.
 *
 * @returns the head of a cards Tab
 */
export function CollectionHead({ open, onDialog, onOpenBlock }: CollectionHeadProps) {
    const [t] = useTranslation("collection");
    const { collection } = open;
    const navigate = useNavigate();
    const [unfolded, setUnfolded] = useState(false);
    const deck = collection.deck ?? null;

    const scan = async () => {
        await aimScanner(collection).catch(() => undefined);
        await navigate({ to: "/scan" });
    };

    return (
        <header className={"flex flex-col gap-2 px-3 pt-3 pb-2 @xl:px-4"}>
            <div className={"flex items-start gap-3"}>
                <CollectionMarker color={collection.color} icon={collection.icon} size={"lg"} className={"shrink-0"} />
                <div className={"min-w-0"}>
                    <Heading className={"truncate text-lg/7! @xl:text-xl/8!"}>{collection.name}</Heading>
                    {collection.description !== "" && (
                        <button
                            type={"button"}
                            aria-expanded={unfolded}
                            onClick={() => setUnfolded(!unfolded)}
                            className={"block w-full text-left"}
                        >
                            <Text className={clsx("max-w-3xl whitespace-pre-line", !unfolded && "line-clamp-2")}>
                                {collection.description}
                            </Text>
                        </button>
                    )}
                </div>
            </div>
            <div className={"flex flex-wrap items-center gap-1.5"}>
                <HeadButton
                    icon={RectangleGroupIcon}
                    name={t("label.on-loan")}
                    onClick={() => onOpenBlock("collection-on-loan")}
                />
                <HeadButton
                    icon={ChartPieIcon}
                    name={t("heading.statistics")}
                    onClick={() => onOpenBlock("collection-statistics")}
                />
                <HeadButton icon={CameraIcon} name={t("button.scan-into")} onClick={() => void scan()} />
                {deck !== null ? (
                    <HeadButton
                        icon={RectangleStackIcon}
                        name={t("button.open-deck")}
                        onClick={() => void navigate({ to: "/decks/$deckUuid/cards", params: { deckUuid: deck } })}
                    />
                ) : (
                    <>
                        <HeadButton
                            icon={ShareIcon}
                            name={t("button.share-collection")}
                            onClick={() => onDialog("share")}
                        />
                        <HeadButton
                            icon={PencilSquareIcon}
                            name={t("button.edit-collection")}
                            onClick={() => onDialog("edit")}
                        />
                        <HeadButton
                            icon={TrashIcon}
                            name={t("button.delete-collection")}
                            onClick={() => onDialog("delete")}
                        />
                    </>
                )}
            </div>
        </header>
    );
}
