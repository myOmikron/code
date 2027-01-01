import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { notify } from "components";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import type { MeResponse } from "src/api/generated";
import { ClassicCover } from "src/components/workspace/classic-cover";
import { WorkspaceFrame } from "src/components/workspace/workspace-frame";
import { useAccount } from "src/context/account";
import { CardTouchProvider } from "src/context/card-touch-context";
import type { TouchPrinting } from "src/context/card-touch-context";
import type { ShortcutRow } from "src/context/shortcut-help-context";
import { WorkspaceProvider } from "src/context/workspace-context";
import type { AppRouter } from "src/router";
import { guardSurface } from "src/utils/surface";
import { deckCombos } from "src/utils/use-deck-combos";
import { searchPrintings, resolvePrintings } from "src/utils/scryfall";
import { blockById, BLOCKS } from "src/workspace/blocks";
import { CardPreviewStore } from "src/workspace/card-preview";
import { ownCollectionSource } from "src/workspace/collection/collection-source";
import { CollectionStore, CollectionStores } from "src/workspace/collection/collection-store";
import { claimBrackets } from "src/workspace/deck/bracket-claim";
import { toRequest } from "src/utils/advisor-settings";
import { AdvisorSession, AdvisorSessions } from "src/workspace/deck/advisor-session";
import { deckKey } from "src/workspace/deck/deck-key";
import { deckSource } from "src/workspace/deck/deck-source";
import { GoldfishGames } from "src/workspace/deck/goldfish-games";
import { DeckStore, DeckStores } from "src/workspace/deck/deck-store";
import { isCramped, onCrampedChange } from "src/workspace/form-factor";
import { phoneBlocks } from "src/workspace/phone";
import { deckRulesQuery, refreshWorkspace } from "src/workspace/queries";
import { loadWorkspace, saveWorkspace, storageKey } from "src/workspace/saved-workspace";
import type { FormFactor } from "src/workspace/saved-workspace";
import { WorkspaceStore } from "src/workspace/workspace-store";
import type { Notice } from "src/workspace/workspace-store";
import { connectUrl } from "src/workspace/workspace-url";
import type { UrlConnection } from "src/workspace/workspace-url";

/**
 * The router the Tabs share: it has a single route and is there for their links, which only write
 * the history. Which Tab a URL opens is up to {@link connectUrl}.
 *
 * @param history the browser's history
 *
 * @returns the router
 */
function createFrameRouter(history: RouterHistory) {
    const root = createRootRoute({ component: WorkspaceFrame, notFoundComponent: () => null });
    const anywhere = createRoute({ getParentRoute: () => root, path: "$" });
    return createRouter({ routeTree: root.addChildren([anywhere]), history });
}

/** The connection to the browser's history and the router of the Tabs on it */
type Connection = {
    /** Turns URLs into Tabs and back */
    url: UrlConnection;
    /** The router the Tabs share */
    frame: AppRouter;
};

/** The properties for {@link WorkspaceSurface} */
export type WorkspaceSurfaceProps = {
    /** Whose Workspace it is */
    account: MeResponse;
    /** The kind of window its arrangement is made for */
    formFactor: FormFactor;
    /** Called once it can change over to another kind of window without losing input, `null` while it need not */
    onReady: (() => void) | null;
    /** Whether the session ran out, so that only the login is shown */
    suspended: boolean;
    /** The browser's history */
    history: RouterHistory;
};

/**
 * The Workspace of one Account, and the Classic pages lying over it
 *
 * @returns the surface
 */
export function WorkspaceSurface({ account, formFactor, onReady, suspended, history }: WorkspaceSurfaceProps) {
    const [t] = useTranslation("workspace");
    const [tg] = useTranslation();
    const client = useQueryClient();
    const { logout } = useAccount();
    const [shortcuts, setShortcuts] = useState<Record<string, Array<ShortcutRow>>>({});
    const [connection, setConnection] = useState<Connection | null>(null);

    const tell = useRef<(notice: Notice) => void>(undefined);
    useEffect(() => {
        tell.current = ({ names }) =>
            notify.info(
                t("toast.gone", {
                    count: names.length,
                    names: names.map((name) => name ?? t("label.nameless")).join(", "),
                }),
            );
    }, [t]);
    const tellClaim = useRef<(bracket: number) => void>(undefined);
    useEffect(() => {
        tellClaim.current = (number) => notify.success(tg("toast.bracket-detected", { number }));
    }, [tg]);

    const [store] = useState(() => {
        const key = storageKey(account.uuid, formFactor);
        const phone = formFactor === "phone";
        return new WorkspaceStore({
            phone,
            cramped: phone ? undefined : isCramped,
            blocks: phone ? phoneBlocks(BLOCKS) : BLOCKS,
            saved: loadWorkspace(key, BLOCKS),
            save: (saved) => saveWorkspace(key, saved),
            notify: (notice) => tell.current?.(notice),
        });
    });
    const [goldfish] = useState(() => new GoldfishGames(store, `${formFactor}.${account.uuid}`));
    const [preview] = useState(() => new CardPreviewStore());
    const [decks] = useState(
        () =>
            new DeckStores((ref) => {
                const deck = new DeckStore({
                    key: deckKey(ref),
                    source: deckSource(ref),
                    client,
                    catalog: {
                        resolve: (ids) => resolvePrintings(ids),
                        search: (name) => searchPrintings(`!"${name}"`, undefined, "cards"),
                    },
                });
                claimBrackets(deck, {
                    rules: () => client.ensureQueryData(deckRulesQuery),
                    combos: deckCombos,
                    onClaim: (bracket) => tellClaim.current?.(bracket),
                });
                return deck;
            }),
    );
    const [collections] = useState(
        () => new CollectionStores((uuid) => new CollectionStore({ uuid, source: ownCollectionSource(uuid), client })),
    );
    const [advisors] = useState(
        () =>
            new AdvisorSessions(
                (deck) =>
                    new AdvisorSession({
                        deck,
                        client,
                        save: (settings) => Api.decks.advisorSettings.save(deck, toRequest(settings)),
                    }),
            ),
    );
    const cover = useSyncExternalStore(store.subscribe, () => store.getState().cover);

    useLayoutEffect(() => goldfish.connect(), [goldfish]);
    useLayoutEffect(() => preview.connect(store), [preview, store]);
    const touchPrinting = useCallback<TouchPrinting>(
        (printing, flipped = false) => preview.touch({ from: "printing", printing, flipped }),
        [preview],
    );

    useLayoutEffect(() => {
        const url = connectUrl(store, history, (block) => !store.phone && (blockById(block)?.browses ?? false));
        const frame = createFrameRouter(history) as unknown as AppRouter;
        setConnection({ url, frame });
        return () => {
            url.disconnect();
            store.flush();
        };
    }, [store, history]);

    useLayoutEffect(() => {
        store.fit();
        return onCrampedChange(() => store.fit());
    }, [store]);

    useEffect(() => {
        if (onReady === null) return;
        const check = () => {
            if (!store.hasUnsaved()) onReady();
        };
        check();
        return store.subscribe(check);
    }, [store, onReady]);

    useEffect(
        () =>
            guardSurface((leave) =>
                store.leave(async () => {
                    await collections.flush();
                    leave();
                }),
            ),
        [store, collections],
    );

    useLayoutEffect(() => connection?.url.suspend(suspended), [connection, suspended]);

    useEffect(() => {
        const save = () => store.flush();
        const write = () => {
            if (document.visibilityState === "hidden") void collections.flush();
        };
        const warn = (event: BeforeUnloadEvent) => {
            if (store.hasUnsaved()) event.preventDefault();
        };
        window.addEventListener("pagehide", save);
        document.addEventListener("visibilitychange", write);
        window.addEventListener("beforeunload", warn);
        return () => {
            window.removeEventListener("pagehide", save);
            document.removeEventListener("visibilitychange", write);
            window.removeEventListener("beforeunload", warn);
            void collections.flush();
        };
    }, [store, collections]);

    const covered = cover !== null;
    const wasCovered = useRef(covered);
    useEffect(() => {
        if (wasCovered.current && !covered) void refreshWorkspace(client);
        if (covered) void collections.flush();
        wasCovered.current = covered;
    }, [client, collections, covered]);

    useLayoutEffect(() => {
        if (covered) return;
        const { style } = document.documentElement;
        style.scrollbarGutter = "auto";
        style.overscrollBehavior = "none";
        return () => {
            style.scrollbarGutter = "";
            style.overscrollBehavior = "";
        };
    }, [covered]);

    const listShortcuts = useCallback((tab: string, rows: Array<ShortcutRow> | null) => {
        setShortcuts((before) => {
            const { [tab]: _, ...others } = before;
            return rows === null ? others : { ...others, [tab]: rows };
        });
    }, []);

    const workspace = useMemo(
        () =>
            connection === null
                ? null
                : {
                      store,
                      url: connection.url,
                      decks,
                      collections,
                      advisors,
                      goldfish,
                      preview,
                      account,
                      shortcuts,
                      listShortcuts,
                      logout: () =>
                          store.leave(async () => {
                              await collections.flush();
                              await logout();
                              history.push("/");
                          }),
                  },
        [
            store,
            connection,
            decks,
            collections,
            advisors,
            goldfish,
            preview,
            account,
            shortcuts,
            listShortcuts,
            logout,
            history,
        ],
    );

    if (connection === null || workspace === null) return null;
    return (
        <WorkspaceProvider value={workspace}>
            <CardTouchProvider value={touchPrinting}>
                <RouterProvider router={connection.frame} />
            </CardTouchProvider>
            {covered && <ClassicCover history={connection.url.coverHistory} suspended={suspended} />}
        </WorkspaceProvider>
    );
}
