import {
    ArrowsRightLeftIcon,
    ArrowsUpDownIcon,
    DocumentPlusIcon,
    EyeIcon,
    FireIcon,
    FunnelIcon,
    MagnifyingGlassIcon,
    QueueListIcon,
    RectangleStackIcon,
    SparklesIcon,
} from "@heroicons/react/20/solid";
import { useTranslation } from "react-i18next";
import { ContextMenu } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { useGoldfishZoneLabel } from "src/components/goldfish-labels";
import type { TopLook } from "src/utils/goldfish";

/** The properties for {@link GoldfishLibraryMenu} */
export type GoldfishLibraryMenuProps = {
    /** Where it opens, `null` while it is closed */
    at: MenuAt | null;
    /** Whether the library has no cards left */
    empty: boolean;
    /** Draws a card */
    onDraw: () => void;
    /** Asks how many cards to draw */
    onDrawMany: () => void;
    /** Shows the top card large */
    onPeek: () => void;
    /** Asks how many top cards to look at, scry or surveil */
    onLook: (reason: TopLook) => void;
    /** Puts the top card into the graveyard */
    onMill: () => void;
    /** Exiles the top card */
    onExile: () => void;
    /** Looks through the library */
    onSearch: () => void;
    /** Shuffles the library */
    onShuffle: () => void;
    /** Closes the menu */
    onClose: () => void;
};

/**
 * What can be done with the library as a pile
 *
 * @returns the menu
 */
export function GoldfishLibraryMenu(props: GoldfishLibraryMenuProps) {
    const { at, empty, onClose } = props;
    const [t] = useTranslation("goldfish");
    const zoneLabel = useGoldfishZoneLabel();
    const closing = (act: () => void) => () => {
        act();
        onClose();
    };

    return (
        <ContextMenu
            title={zoneLabel("library")}
            at={at}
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
                            disabled: empty,
                            onSelect: props.onDraw,
                        },
                        {
                            key: "draw-many",
                            label: t("button.draw-many"),
                            icon: <RectangleStackIcon />,
                            shortcut: "⇧ D",
                            disabled: empty,
                            onSelect: closing(props.onDrawMany),
                        },
                        {
                            key: "peek",
                            label: t("button.peek-top"),
                            icon: <EyeIcon />,
                            shortcut: "⇧ Z",
                            disabled: empty,
                            onSelect: closing(props.onPeek),
                        },
                        {
                            key: "look-top",
                            label: t("button.look-top"),
                            icon: <QueueListIcon />,
                            disabled: empty,
                            onSelect: closing(() => props.onLook("look")),
                        },
                        {
                            key: "scry",
                            label: t("button.scry"),
                            icon: <ArrowsUpDownIcon />,
                            shortcut: "Y",
                            disabled: empty,
                            onSelect: closing(() => props.onLook("scry")),
                        },
                        {
                            key: "surveil",
                            label: t("button.surveil"),
                            icon: <FunnelIcon />,
                            shortcut: "⇧ Y",
                            disabled: empty,
                            onSelect: closing(() => props.onLook("surveil")),
                        },
                        {
                            key: "mill",
                            label: t("button.mill-top"),
                            icon: <FireIcon />,
                            shortcut: "M",
                            keepOpen: true,
                            disabled: empty,
                            onSelect: props.onMill,
                        },
                        {
                            key: "exile-top",
                            label: t("button.exile-top"),
                            icon: <SparklesIcon />,
                            keepOpen: true,
                            disabled: empty,
                            onSelect: props.onExile,
                        },
                        {
                            key: "search",
                            label: t("button.look-library"),
                            icon: <MagnifyingGlassIcon />,
                            shortcut: "L",
                            onSelect: closing(props.onSearch),
                        },
                        {
                            key: "shuffle",
                            label: t("button.shuffle"),
                            icon: <ArrowsRightLeftIcon />,
                            shortcut: "S",
                            onSelect: closing(props.onShuffle),
                        },
                    ],
                },
            ]}
            onClose={onClose}
        />
    );
}

/** The properties for {@link GoldfishGraveyardMenu} */
export type GoldfishGraveyardMenuProps = {
    /** Where it opens, `null` while it is closed */
    at: MenuAt | null;
    /** Whether the graveyard is empty */
    empty: boolean;
    /** Exiles every card in it */
    onExileAll: () => void;
    /** Shuffles every card in it into the library */
    onShuffleIn: () => void;
    /** Closes the menu */
    onClose: () => void;
};

/**
 * What can be done with the graveyard as a pile
 *
 * @returns the menu
 */
export function GoldfishGraveyardMenu({ at, empty, onExileAll, onShuffleIn, onClose }: GoldfishGraveyardMenuProps) {
    const [t] = useTranslation("goldfish");
    const zoneLabel = useGoldfishZoneLabel();

    return (
        <ContextMenu
            title={zoneLabel("graveyard")}
            at={at}
            sections={[
                {
                    key: "graveyard",
                    items: [
                        {
                            key: "exile-all",
                            label: t("button.exile-all"),
                            icon: <SparklesIcon />,
                            disabled: empty,
                            onSelect: () => {
                                onExileAll();
                                onClose();
                            },
                        },
                        {
                            key: "shuffle-into-library",
                            label: t("button.shuffle-into-library"),
                            icon: <ArrowsRightLeftIcon />,
                            disabled: empty,
                            onSelect: () => {
                                onShuffleIn();
                                onClose();
                            },
                        },
                    ],
                },
            ]}
            onClose={onClose}
        />
    );
}
