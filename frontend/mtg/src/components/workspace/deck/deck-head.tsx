import {
    ArchiveBoxIcon,
    ArrowDownTrayIcon,
    ArrowRightStartOnRectangleIcon,
    ArrowUpTrayIcon,
    ArrowUturnLeftIcon,
    CubeIcon,
    DocumentDuplicateIcon,
    EllipsisHorizontalIcon,
    ExclamationTriangleIcon,
    FolderIcon,
    FolderMinusIcon,
    PencilSquareIcon,
    PrinterIcon,
    RectangleStackIcon,
    ShareIcon,
    TrashIcon,
    UserGroupIcon,
    UsersIcon,
} from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import {
    Badge,
    BadgeButton,
    Dropdown,
    DropdownButton,
    DropdownDescription,
    DropdownDivider,
    DropdownHeading,
    DropdownItem,
    DropdownLabel,
    DropdownMenu,
    DropdownSection,
    Heading,
    Text,
    notify,
} from "components";
import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DeckBracketPicker } from "src/components/deck-bracket-picker";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckProxyMarker } from "src/components/deck-proxy-marker";
import { DeckHeadDialogs } from "src/components/workspace/deck/deck-head-dialogs";
import type { DeckHeadDialog } from "src/components/workspace/deck/deck-head-dialogs";
import type { DeckActions } from "src/components/workspace/deck/use-deck-actions";
import type { DeckReading } from "src/components/workspace/deck/use-deck-reading";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { useWorkspace } from "src/context/workspace-context";
import { deviationCount } from "src/utils/deck-deviation";
import { folderOptions } from "src/utils/deck-folders";
import { ruleZeroCount } from "src/utils/deck-rules";
import { formatCurrency } from "src/utils/format";
import type { DeckPhysical } from "src/utils/use-deck-physical";
import { deckCollaboratorsQuery } from "src/workspace/deck/deck-queries";
import { deckFoldersQuery } from "src/workspace/queries";

/** How the small buttons of the head are framed */
const ACTION_RING = "ring-1 ring-zinc-950/10 dark:ring-white/15";

/** The properties for {@link HeadButton} */
type HeadButtonProps = {
    /** Its mark */
    icon: ComponentType<{ className?: string }>;
    /** What it opens; a narrow Tab has only room for the mark */
    name: string;
    /** Called when it is pressed */
    onClick: () => void;
    /** What shows beside the name, however narrow the Tab is */
    children?: ReactNode;
};

/**
 * One of the small buttons of the head
 *
 * @returns the button
 */
function HeadButton({ icon: Icon, name, onClick, children }: HeadButtonProps) {
    return (
        <span title={name} className={"inline-flex"}>
            <BadgeButton color={"zinc"} className={ACTION_RING} onClick={onClick}>
                <Icon className={"size-3.5"} />
                <span className={"@max-sm:sr-only"}>{name}</span>
                {children}
            </BadgeButton>
        </span>
    );
}

/** The properties for {@link MenuEntry} */
type MenuEntryProps = {
    /** Its mark */
    icon: ComponentType;
    /** What it does */
    label: string;
    /** What to know about it */
    description?: string;
    /** Called when it is picked */
    onClick: () => void;
};

/**
 * One entry of the deck's menu
 *
 * @returns the entry
 */
function MenuEntry({ icon: Icon, label, description, onClick }: MenuEntryProps) {
    return (
        <DropdownItem onClick={onClick}>
            <Icon />
            <DropdownLabel>{label}</DropdownLabel>
            {description !== undefined && <DropdownDescription>{description}</DropdownDescription>}
        </DropdownItem>
    );
}

/** The properties for {@link DeckHead} */
export type DeckHeadProps = {
    /** The deck */
    open: ReadyDeck;
    /** The deck read against its format */
    reading: DeckReading;
    /** The changes the reader may make, `null` for none */
    actions: DeckActions | null;
    /** The Physical deck */
    physical: DeckPhysical;
    /** Opens the house rules */
    onEditRuleZero: () => void;
    /** Opens the Physical deck */
    onOpenPhysical: () => void;
};

/**
 * What a deck is and what can be done with it as a whole, by the reader's role
 *
 * @returns the head of a cards Tab
 */
export function DeckHead({ open, reading, actions, physical, onEditRuleZero, onOpenPhysical }: DeckHeadProps) {
    const [t] = useTranslation("deck");
    const labels = useDeckLabels();
    const { url } = useWorkspace();
    const { deck, member, rights, own, ref } = open;
    const [dialog, setDialog] = useState<DeckHeadDialog | null>(null);
    const [unfolded, setUnfolded] = useState(false);
    const folders = useQuery({ ...deckFoldersQuery, enabled: rights.edit }).data ?? [];
    const collaborators = useQuery({ ...deckCollaboratorsQuery(ref), enabled: rights.owner }).data?.length ?? 0;

    const { deviation, values } = physical;
    const deviated = deviation === null ? 0 : deviationCount(deviation);
    const lacking = deviation?.entries.some((line) => line.missing > 0) === true;
    const houseRules = ruleZeroCount(deck);
    const { claimed } = reading;

    const move = async (folder: string | null) => {
        if ((await own?.setFolder(folder)) === true) notify.success(t("toast.deck-moved"));
    };
    const tool = (path: string, missing: boolean) =>
        url.openClassic(`/game-utils/${path}?deck=${ref.id}${missing ? "&missing=true" : ""}`);

    return (
        <header className={"flex flex-col gap-2 px-3 pt-3 pb-2 @xl:px-4"}>
            <div className={"flex items-start justify-between gap-2"}>
                <div className={"min-w-0"}>
                    <Heading className={"truncate text-lg/7! @xl:text-xl/8!"}>{deck.name}</Heading>
                    {deck.description != null && deck.description !== "" && (
                        <button
                            type={"button"}
                            aria-expanded={unfolded}
                            onClick={() => setUnfolded(!unfolded)}
                            className={"block w-full text-left"}
                        >
                            <Text className={clsx("max-w-3xl whitespace-pre-line", !unfolded && "line-clamp-2")}>
                                {deck.description}
                            </Text>
                        </button>
                    )}
                </div>
                <Dropdown>
                    <DropdownButton outline={true} aria-label={t("button.deck-actions")} className={"shrink-0"}>
                        <EllipsisHorizontalIcon />
                        <span className={"@max-3xl:sr-only"}>{t("button.deck-actions")}</span>
                    </DropdownButton>
                    <DropdownMenu anchor={"bottom end"}>
                        {rights.edit && (
                            <MenuEntry
                                icon={ArrowDownTrayIcon}
                                label={t("button.import")}
                                description={t("description.import-menu")}
                                onClick={() => setDialog("import")}
                            />
                        )}
                        <MenuEntry
                            icon={ArrowUpTrayIcon}
                            label={t("button.export")}
                            description={t("description.export-menu")}
                            onClick={() => setDialog("export")}
                        />
                        {rights.edit && (
                            <>
                                <MenuEntry
                                    icon={PrinterIcon}
                                    label={t("button.print-proxies")}
                                    description={t("description.print-proxies")}
                                    onClick={() => tool("proxy-printer", false)}
                                />
                                {lacking && (
                                    <MenuEntry
                                        icon={DocumentDuplicateIcon}
                                        label={t("button.print-missing")}
                                        description={t("description.print-missing")}
                                        onClick={() => tool("proxy-printer", true)}
                                    />
                                )}
                                <MenuEntry
                                    icon={CubeIcon}
                                    label={t("button.order-mpc-fill")}
                                    description={
                                        lacking
                                            ? t("description.order-mpc-fill-missing")
                                            : t("description.order-mpc-fill")
                                    }
                                    onClick={() => tool("mpc-fill", lacking)}
                                />
                            </>
                        )}
                        {own !== null && (
                            <>
                                <DropdownDivider />
                                <MenuEntry
                                    icon={ArrowUturnLeftIcon}
                                    label={t("button.dissolve-deck")}
                                    description={t("description.dissolve-menu")}
                                    onClick={() => setDialog("dissolve")}
                                />
                                <DropdownDivider />
                                <DropdownSection>
                                    <DropdownHeading>{t("label.move-to-folder")}</DropdownHeading>
                                    {folderOptions(folders, t("label.folder-archive"))
                                        .filter(({ folder }) => folder.uuid !== member?.folder)
                                        .map(({ folder, label }) => (
                                            <MenuEntry
                                                key={folder.uuid}
                                                icon={folder.kind === "Archive" ? ArchiveBoxIcon : FolderIcon}
                                                label={label}
                                                onClick={() => void move(folder.uuid)}
                                            />
                                        ))}
                                    {member?.folder != null && (
                                        <MenuEntry
                                            icon={FolderMinusIcon}
                                            label={t("label.folder-none")}
                                            onClick={() => void move(null)}
                                        />
                                    )}
                                </DropdownSection>
                                <DropdownDivider />
                                <MenuEntry
                                    icon={TrashIcon}
                                    label={t("button.delete-deck")}
                                    description={t("description.delete-menu")}
                                    onClick={() => setDialog("delete")}
                                />
                            </>
                        )}
                        {member !== null && own === null && (
                            <>
                                <DropdownDivider />
                                <MenuEntry
                                    icon={ArrowRightStartOnRectangleIcon}
                                    label={t("button.leave-deck")}
                                    onClick={() => setDialog("leave")}
                                />
                            </>
                        )}
                    </DropdownMenu>
                </Dropdown>
            </div>

            <div className={"flex flex-wrap items-center gap-1.5"}>
                <Badge color={"lime"}>{labels.format(deck.format)}</Badge>
                {actions !== null ? (
                    <DeckBracketPicker
                        brackets={reading.brackets}
                        bracket={deck.bracket ?? null}
                        onChange={(bracket) => actions.setBracket(bracket)}
                        className={ACTION_RING}
                    />
                ) : (
                    claimed !== undefined && (
                        <Badge color={"zinc"} title={t("label.bracket")}>
                            {`B${claimed.number} · ${labels.bracket(claimed.slug)}`}
                        </Badge>
                    )
                )}
                {rights.edit && (
                    <HeadButton
                        icon={UserGroupIcon}
                        name={
                            houseRules === 0 ? t("label.rule-zero") : t("label.rule-zero-count", { count: houseRules })
                        }
                        onClick={onEditRuleZero}
                    />
                )}
                {deviated > 0 ? (
                    <BadgeButton color={"amber"} className={ACTION_RING} onClick={onOpenPhysical}>
                        <ExclamationTriangleIcon className={"size-3.5"} />
                        {t("label.deviation", { count: deviated })}
                    </BadgeButton>
                ) : (
                    (rights.owner || physical.exists) && (
                        <HeadButton
                            icon={RectangleStackIcon}
                            name={t("label.physical-deck")}
                            onClick={onOpenPhysical}
                        />
                    )
                )}
                <DeckProxyMarker count={values?.physical?.proxies} />
                {values !== null && (
                    <Badge color={"zinc"}>
                        <span className={"tabular-nums"}>
                            {t("label.header-list-value", { value: formatCurrency(values.list_value_cents / 100) })}
                        </span>
                        {values.physical != null && (
                            <>
                                <span aria-hidden={true}>·</span>
                                <span className={"tabular-nums"}>
                                    {t("label.header-physical-value", {
                                        value: formatCurrency(values.physical.physical_value_cents / 100),
                                    })}
                                </span>
                            </>
                        )}
                    </Badge>
                )}
                {member !== null && (
                    <HeadButton
                        icon={rights.owner ? ShareIcon : UsersIcon}
                        name={rights.owner ? t("button.share-deck") : t("button.people")}
                        onClick={() => setDialog("share")}
                    >
                        {collaborators > 0 && (
                            <span
                                className={"flex items-center gap-0.5"}
                                title={t("label.collaborator-count", { count: collaborators })}
                            >
                                <UsersIcon className={"size-3.5"} />
                                {collaborators}
                            </span>
                        )}
                    </HeadButton>
                )}
                {rights.edit && (
                    <HeadButton
                        icon={PencilSquareIcon}
                        name={t("button.edit-deck")}
                        onClick={() => setDialog("edit")}
                    />
                )}
                {member !== null && !rights.edit && <Text>{t("label.collaborating-read-only")}</Text>}
            </div>

            <DeckHeadDialogs
                open={open}
                formats={reading.formats}
                folders={folders}
                dialog={dialog}
                onChangeDialog={setDialog}
                onChanged={async () => actions?.refresh()}
            />
        </header>
    );
}
