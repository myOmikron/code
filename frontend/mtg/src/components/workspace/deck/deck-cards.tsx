import clsx from "clsx";
import { EmptyState, notify } from "components";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, DragEvent } from "react";
import { useTranslation } from "react-i18next";
import type { DeckCardResponse, DeckTagResponse, DeckZone } from "src/api/generated";
import type { MenuAt } from "src/components/context-menu";
import { DeckCardMenu } from "src/components/deck-card-menu";
import { DeckCardPreview } from "src/components/deck-card-preview";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckPhysicalDialog } from "src/components/deck-physical-dialog";
import { DeckReplaceDialog } from "src/components/deck-replace-dialog";
import { DeckRuleZeroDialog } from "src/components/deck-rule-zero-dialog";
import { useDeckSourcingMenu } from "src/components/deck-sourcing-menu";
import { DeckTagsDialog } from "src/components/deck-tags-dialog";
import { DeckViewDialog } from "src/components/deck-view-dialog";
import { DeckAddDialog } from "src/components/workspace/deck/deck-add-dialog";
import { CardSize } from "src/components/workspace/deck/deck-arrange";
import type { Arrange } from "src/components/workspace/deck/deck-arrange";
import { DeckBar } from "src/components/workspace/deck/deck-bar";
import { DeckEntryDialog, useEntryPrinting } from "src/components/workspace/deck/deck-entry-dialog";
import { DeckGroups } from "src/components/workspace/deck/deck-groups";
import type { CardContext } from "src/components/workspace/deck/deck-groups";
import { DeckHead } from "src/components/workspace/deck/deck-head";
import { DeckPrinting } from "src/components/workspace/deck/deck-printing";
import { DeckTagStrip, KEYED_TAGS } from "src/components/workspace/deck/deck-tag-strip";
import { useDeckActions } from "src/components/workspace/deck/use-deck-actions";
import { useDeckReading } from "src/components/workspace/deck/use-deck-reading";
import type { ReadyDeck } from "src/components/workspace/deck/use-open-deck";
import { usePhysicalDeck } from "src/components/workspace/deck/use-physical-deck";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useAccount } from "src/context/account";
import { DeckDeviationProvider } from "src/context/deck-deviation-context";
import { DeckTagWritableContext } from "src/context/deck-tag-writable-context";
import { usePageShortcuts, useShortcutHelpOpen } from "src/context/shortcut-help-context";
import { usePickCard, useTabActive, useTabShortcuts, useTabTail, useTabView } from "src/context/workspace-context";
import type { CardFocus } from "src/utils/card-focus";
import { canBeCommander } from "src/utils/commander";
import { bracketSpeed } from "src/utils/deck-advisor";
import { DECK_GROUPINGS, groupDeck } from "src/utils/deck-grouping";
import { tagWritable } from "src/utils/deck-rights";
import { DECK_VIEWS, useDeckViewSettings } from "src/utils/deck-view-settings";
import { parseCardUrl, resolveCardUrl } from "src/utils/scryfall";
import { useBracketClaim } from "src/utils/use-bracket-claim";
import { useCollapsedGroups } from "src/utils/use-collapsed-groups";
import { useDeckSourcing } from "src/utils/use-deck-sourcing";
import { useFlippedCards } from "src/utils/use-flipped-cards";
import { usePointerCard } from "src/utils/use-pointer-card";
import { useShortcuts } from "src/utils/use-shortcuts";
import { deckTail, parseDeckTail, shownCards } from "src/workspace/deck/deck-tab-view";
import type { DeckTabView } from "src/workspace/deck/deck-tab-view";

/** What lies over the cards besides the dialogs the URL names */
type Overlay = "add" | "tags" | "rule-zero" | "view" | "group";

/** The search within the deck, as the Tab keeps it */
type Finding = {
    /** Whether its field shows */
    open: boolean;
    /** The part of a name that is searched */
    query: string;
};

/** The properties for {@link DeckCards} */
export type DeckCardsProps = {
    /** The deck */
    open: ReadyDeck;
};

/**
 * The cards of an open deck. The reader's rights decide what it offers, the deck itself is shared
 * with every other Tab that shows it.
 *
 * @returns the view of a cards Tab
 */
export function DeckCards({ open }: DeckCardsProps) {
    const { deck, member, cards, tags, rights, ref } = open;
    const [t] = useTranslation("deck");
    const [tg] = useTranslation();
    const labels = useDeckLabels();
    const { account } = useAccount();
    const [settings, setSettings] = useDeckViewSettings(account?.uuid ?? null);
    const reading = useDeckReading(open);
    const actions = useDeckActions(open);
    const physical = usePhysicalDeck(open, settings.physical, (on) => setSettings({ physical: on }));
    const refresh = async () => actions?.refresh();
    const write = useCallback(
        async (work: () => Promise<unknown>) => {
            await actions?.write(work);
        },
        [actions],
    );
    const sourcing = useDeckSourcing(ref.id, physical, rights.owner, write, async () => undefined);
    const sourcingSection = useDeckSourcingMenu(sourcing);
    const flipped = useFlippedCards();
    const collapsed = useCollapsedGroups(ref.id);
    const pickCard = usePickCard();
    const tabActive = useTabActive();
    const helpOpen = useShortcutHelpOpen();

    const [tail, setTail] = useTabTail();
    const view = useMemo(() => parseDeckTail(tail), [tail]);
    const [finding, setFinding] = useTabView<Finding>("find", { open: false, query: "" });
    const [focus, setFocus] = useTabView<CardFocus | null>(`focus:${ref.id}`, null);

    const [overlay, setOverlay] = useState<Overlay | null>(null);
    const [active, setActive] = useState<string | null>(null);
    const [menu, setMenu] = useState<{ card: string; at: MenuAt } | null>(null);
    const [printingOf, setPrintingOf] = useState<string | null>(null);
    const [replacing, setReplacing] = useState<DeckCardResponse | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [barHeight, setBarHeight] = useState(0);
    const root = useRef<HTMLDivElement>(null);
    const bar = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);

    const arrange: Arrange = {
        view: view.view ?? settings.view,
        size: view.size ?? settings.size,
        sort: view.sort ?? settings.sort,
        grouping: view.group ?? "type",
        zones: view.zones,
    };
    const { zones, legality, claimed, target } = reading;
    const only = view.zones?.length === 1 ? view.zones[0] : "Main";
    const zone: DeckZone = view.zone !== undefined && zones.includes(view.zone) ? view.zone : only;

    const shown = useMemo(
        () => shownCards(cards, { zones: view.zones, query: finding.query, focus }),
        [cards, view.zones, finding.query, focus],
    );
    const groups = useMemo(
        () => groupDeck(shown, arrange.grouping, arrange.sort, tags),
        [shown, arrange.grouping, arrange.sort, tags],
    );

    const entryOf = (uuid: string | null | undefined) =>
        uuid == null ? null : (cards.find((entry) => entry.uuid === uuid) ?? null);
    const hovered = entryOf(active);
    const menued = entryOf(menu?.card);
    const inspected = entryOf(view.card);
    const leader = cards.find((entry) => entry.zone === "Commander") ?? null;
    const menuPrinting = useEntryPrinting(menued);
    const quiet =
        overlay === null &&
        !helpOpen &&
        printingOf === null &&
        replacing === null &&
        inspected === null &&
        view.physical === undefined;
    const previewed = menued ?? (quiet ? (hovered ?? leader) : null);

    const go = (next: Partial<DeckTabView>) => setTail(deckTail({ ...view, ...next }));
    const rearrange = (next: Partial<Arrange>) => {
        const { grouping, zones: showing, ...layout } = { ...arrange, ...next };
        setSettings(layout);
        go({ ...layout, group: grouping === "type" ? undefined : grouping, zones: showing });
    };
    const inspect = (card: DeckCardResponse) => {
        pickCard({ printing: card.printing, name: card.card?.name ?? null, entry: card.uuid });
        go({ card: card.uuid });
    };

    usePointerCard(setActive, root);
    useBracketClaim(
        ref.id,
        deck.bracket ?? null,
        legality.cards,
        target,
        legality.combos === null || actions === null ? null : reading.detected,
        (bracket) => actions?.setBracket(bracket, tg("toast.bracket-detected", { number: bracket })),
    );

    useLayoutEffect(() => {
        const element = bar.current;
        if (element === null) return;
        const observer = new ResizeObserver(() => setBarHeight(element.offsetHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const openSearch = () => {
        setFinding({ ...finding, open: true });
        requestAnimationFrame(() => {
            field.current?.focus();
            field.current?.select();
        });
    };
    const quickTag = (tag: DeckTagResponse) => {
        if (!tagWritable(rights, tag)) return;
        if (hovered === null) notify.error(t("toast.no-card-under-pointer"));
        else actions?.toggleTag(hovered, tag, !hovered.tags.includes(tag.uuid));
    };

    useTabShortcuts(
        {
            "mod+f": openSearch,
            v: () => setOverlay("view"),
            g: () => setOverlay("group"),
            ...(physical.setOn !== undefined ? { b: () => physical.setOn?.(!physical.on) } : {}),
            ...(actions !== null
                ? {
                      ...Object.fromEntries(
                          tags.slice(0, KEYED_TAGS).map((tag, index) => [String(index + 1), () => quickTag(tag)]),
                      ),
                      t: () => setOverlay("tags"),
                      a: () => setOverlay("add"),
                      p: () => hovered !== null && setPrintingOf(hovered.uuid),
                      f: () => hovered !== null && actions.setFoil(hovered, !hovered.foil),
                  }
                : {}),
            ...(actions?.undo !== undefined ? { "mod+z": actions.undo } : {}),
            ...(actions?.redo !== undefined ? { "mod+y": actions.redo, "mod+shift+z": actions.redo } : {}),
            ...(sourcing !== undefined ? { x: () => hovered !== null && sourcing.toggleProxy(hovered) } : {}),
        },
        quiet,
    );
    usePageShortcuts([
        ...(actions === null ? [] : [{ keys: "A", description: t("button.add-cards") }]),
        { keys: "Ctrl/⌘ F", description: t("label.search-cards") },
        { keys: "V", description: t("label.view") },
        { keys: "G", description: t("label.grouping") },
        ...(physical.setOn === undefined ? [] : [{ keys: "B", description: t("label.physical-marks") }]),
        ...(actions === null
            ? []
            : [
                  { keys: "T", description: t("button.manage-tags") },
                  { keys: "1-9", description: t("description.quick-tag") },
                  { keys: "P", description: t("button.change-printing") },
                  { keys: "F", description: t("button.use-foil") },
              ]),
        ...(sourcing === undefined ? [] : [{ keys: "X", description: t("description.shortcut-proxy") }]),
        ...(actions?.undo === undefined
            ? []
            : [
                  { keys: "Ctrl/⌘ Z", description: tg("button.undo") },
                  { keys: "Ctrl/⌘ Y", description: tg("button.redo") },
              ]),
    ]);
    useShortcuts(
        {
            v: () => setOverlay(overlay === "view" ? null : "view"),
            g: () => setOverlay(overlay === "group" ? null : "group"),
        },
        tabActive && (overlay === "view" || overlay === "group") && !helpOpen,
        true,
    );

    const takesDrop = (event: DragEvent) => actions !== null && event.dataTransfer.types.includes("text/uri-list");
    const drop = async (event: DragEvent) => {
        setDragOver(false);
        if (!takesDrop(event) || actions === null) return;
        event.preventDefault();
        const coordinate = parseCardUrl(event.dataTransfer.getData("text/uri-list").split("\n")[0] ?? "");
        if (coordinate === null) {
            notify.error(t("toast.not-a-card-link"));
            return;
        }
        const printing = await resolveCardUrl(coordinate);
        if (printing === null) {
            notify.error(t("toast.unknown-card-link"));
            return;
        }
        if ((await actions.add(printing, { zone })) !== "filed") return;
        notify.success(t("toast.card-dropped", { name: printing.name }));
    };

    const context: CardContext = {
        violations: legality.slots,
        tags,
        onInspect: inspect,
        onChangeQuantity: actions?.setQuantity,
        onDelete: actions?.remove,
        onToggleTag: actions?.toggleTag,
        onManageTags: actions === null ? undefined : () => setOverlay("tags"),
        onActivate: (card) => setActive(card?.uuid ?? null),
        isFlipped: (card) => flipped.isFlipped(card.uuid),
        onFlip: (card) => flipped.toggle(card.uuid),
        onMenu: actions === null ? undefined : (card, at) => setMenu({ card: card.uuid, at }),
    };
    const writable = useCallback((tag: DeckTagResponse) => tagWritable(rights, tag), [rights]);

    useEffect(() => {
        if (menu !== null && menued === null) setMenu(null);
    }, [menu, menued]);

    return (
        <DeckTagWritableContext value={writable}>
            <DeckDeviationProvider lines={physical.lines} openMenu={sourcing && ((card, at) => setMenu({ card, at }))}>
                <div ref={root} className={"flex h-full flex-col"}>
                    <TabScroll className={"flex-1"}>
                        <DeckHead
                            open={open}
                            reading={reading}
                            actions={actions}
                            physical={physical}
                            onEditRuleZero={() => setOverlay("rule-zero")}
                            onOpenPhysical={() => go({ physical: true })}
                        />
                        <DeckBar
                            ref={bar}
                            open={open}
                            reading={reading}
                            actions={actions}
                            arrange={{
                                arrange,
                                onChange: rearrange,
                                zones,
                                physical: physical.on,
                                onChangePhysical: physical.setOn,
                            }}
                            search={{
                                open: finding.open,
                                query: finding.query,
                                field,
                                onOpen: openSearch,
                                onChange: (query) => {
                                    setFinding({ open: true, query });
                                    setActive(null);
                                },
                                onClose: () => setFinding({ open: false, query: "" }),
                            }}
                            focus={focus}
                            onFocus={setFocus}
                            onAdd={() => setOverlay("add")}
                            onEditRuleZero={() => setOverlay("rule-zero")}
                            onManageTags={() => setOverlay("tags")}
                        />

                        <div
                            className={"flex items-start gap-6 p-3 @xl:p-4"}
                            style={{ "--deck-bar": `${barHeight}px` } as CSSProperties}
                        >
                            <aside
                                className={"sticky hidden w-72 shrink-0 @6xl:block"}
                                style={{ top: "calc(var(--deck-bar) + 1rem)" }}
                            >
                                <DeckCardPreview
                                    card={menued ?? (quiet ? hovered : null)}
                                    commander={quiet ? leader : null}
                                    tags={tags}
                                    flipped={previewed !== null && flipped.isFlipped(previewed.uuid)}
                                />
                            </aside>
                            <div
                                onDragOver={(event) => {
                                    if (!takesDrop(event)) return;
                                    event.preventDefault();
                                    event.dataTransfer.dropEffect = "copy";
                                    setDragOver(true);
                                }}
                                onDragLeave={() => setDragOver(false)}
                                onDrop={(event) => void drop(event)}
                                className={clsx(
                                    "min-h-40 min-w-0 flex-1 rounded-lg",
                                    dragOver && "outline-2 outline-offset-4 outline-blue-500 outline-dashed",
                                )}
                            >
                                {(arrange.view === "grid" || arrange.view === "stack") && shown.length > 0 && (
                                    <CardSize
                                        size={arrange.size}
                                        onChange={(size) => rearrange({ size })}
                                        className={"mb-3 block w-full @lg:hidden"}
                                    />
                                )}
                                {cards.length === 0 ? (
                                    <EmptyState title={t("heading.no-cards")} description={t("description.no-cards")} />
                                ) : shown.length === 0 ? (
                                    <EmptyState
                                        title={t("heading.no-cards-found")}
                                        description={t("description.no-cards-found")}
                                    />
                                ) : (
                                    <DeckGroups
                                        groups={groups}
                                        grouping={arrange.grouping}
                                        view={arrange.view}
                                        size={arrange.size}
                                        collapsed={collapsed}
                                        context={context}
                                    />
                                )}
                            </div>
                        </div>
                    </TabScroll>
                    {actions !== null && <DeckTagStrip tags={tags} onManage={() => setOverlay("tags")} />}
                </div>

                <DeckViewDialog
                    choosing={overlay === "view" || overlay === "group" ? overlay : null}
                    view={arrange.view}
                    views={DECK_VIEWS}
                    grouping={arrange.grouping}
                    groupings={DECK_GROUPINGS}
                    groupingLabel={labels.grouping}
                    onChangeView={(next) => rearrange({ view: next })}
                    onChangeGrouping={(grouping) => rearrange({ grouping })}
                    onClose={() => setOverlay(null)}
                />
                <DeckEntryDialog
                    card={inspected}
                    zones={zones}
                    onMoveTo={actions?.moveTo}
                    onClose={() => go({ card: undefined })}
                />
                {actions !== null && (
                    <>
                        <DeckAddDialog
                            shown={overlay === "add"}
                            onClose={() => setOverlay(null)}
                            open={open}
                            reading={reading}
                            actions={actions}
                            zone={zone}
                            onChangeZone={(next) => go({ zone: next })}
                        />
                        <DeckTagsDialog
                            open={overlay === "tags"}
                            tags={tags}
                            scope={rights.globalTags ? "both" : "local"}
                            onCreate={actions.createTags}
                            onUpdate={actions.updateTag}
                            onDelete={actions.deleteTag}
                            onClose={() => setOverlay(null)}
                        />
                        <DeckCardMenu
                            card={menued}
                            at={menu?.at ?? null}
                            tags={tags}
                            zones={zones.filter(
                                (option) =>
                                    option !== "Commander" ||
                                    menued?.zone === "Commander" ||
                                    (menuPrinting !== null && canBeCommander(menuPrinting)),
                            )}
                            onInspect={inspect}
                            onChangeQuantity={actions.setQuantity}
                            onMoveTo={actions.moveTo}
                            onChangePrinting={(card) => setPrintingOf(card.uuid)}
                            onReplace={
                                deck.format === "commander"
                                    ? (card) => card.card?.oracle_id != null && setReplacing(card)
                                    : undefined
                            }
                            onToggleFoil={actions.setFoil}
                            onToggleTag={actions.toggleTag}
                            extra={sourcingSection}
                            onDelete={actions.remove}
                            onClose={() => setMenu(null)}
                        />
                        <DeckPrinting
                            deckUuid={ref.id}
                            card={entryOf(printingOf)}
                            owner={rights.owner}
                            physical={physical}
                            actions={actions}
                            onClose={() => setPrintingOf(null)}
                        />
                        {replacing !== null && (
                            <DeckReplaceDialog
                                card={replacing}
                                onClose={() => setReplacing(null)}
                                deckUuid={ref.id}
                                deck={reading.advisor}
                                speed={bracketSpeed(deck.bracket)}
                                onReplaced={() => void refresh()}
                                counts={legality}
                                claim={
                                    replacing.zone === "Main" || replacing.zone === "Commander" ? claimed : undefined
                                }
                            />
                        )}
                        {member !== null && (
                            <DeckRuleZeroDialog
                                open={overlay === "rule-zero"}
                                deck={member}
                                colors={legality.allowedColors}
                                formatSize={reading.rules?.deck_size.cards ?? null}
                                onClose={() => setOverlay(null)}
                                onSaved={refresh}
                            />
                        )}
                        <DeckPhysicalDialog
                            open={physical.allowed && view.physical === true}
                            onClose={() => go({ physical: undefined })}
                            deck={{ uuid: ref.id, name: deck.name }}
                            cards={cards}
                            owner={rights.owner}
                            wording={{
                                description: rights.owner
                                    ? t("description.physical-deck-dialog")
                                    : t("description.physical-deck-read-only"),
                                offTheListHeading: t("heading.off-the-list"),
                                offTheListDescription: t("description.off-the-list"),
                            }}
                            physical={physical}
                            onChanged={refresh}
                        />
                    </>
                )}
            </DeckDeviationProvider>
        </DeckTagWritableContext>
    );
}
