import { notify } from "components";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BugReportDialog } from "src/components/bug-report-dialog";
import { ImpersonationBanner } from "src/components/impersonation-banner";
import { ShortcutHelpDialog } from "src/components/shortcut-help-dialog";
import { VersionWarning } from "src/components/version-warning";
import { CommandPalette } from "src/components/workspace/command-palette";
import { DiscardDialog } from "src/components/workspace/discard-dialog";
import { SubjectKeeper } from "src/components/workspace/subject-keeper";
import { WorkspacePhone } from "src/components/workspace/phone/workspace-phone";
import { useKeyboardRoom } from "src/components/workspace/use-keyboard-room";
import { WorkspaceDock } from "src/components/workspace/workspace-dock";
import { WorkspaceNav } from "src/components/workspace/workspace-nav";
import { ERROR_STORE } from "src/context/error-context";
import { ShortcutHelpProvider } from "src/context/shortcut-help-context";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import type { ReportStart } from "src/utils/diagnostics";
import { useShortcuts } from "src/utils/use-shortcuts";

/** Where a Bug report from the Workspace starts */
const MENU_START: ReportStart = { kind: "menu" };

/**
 * The Workspace on the whole window: the navigation bar at the outer edge and the Tabs beside it, on a
 * phone the Tabs with a bar under them. It keeps clear of notches and of the on-screen keyboard.
 *
 * It stays mounted under a Classic page, out of sight and out of reach.
 *
 * @returns the frame
 */
export function WorkspaceFrame() {
    const [t] = useTranslation("workspace");
    const { store, shortcuts } = useWorkspace();
    const covered = useWorkspaceState((state) => state.cover !== null);
    const active = useWorkspaceState((state) => state.arrangement.focused);
    const searching = useWorkspaceState((state) => state.overlay === "search");
    const setSearching = (open: boolean) => store.setOverlay(open ? "search" : null);
    const room = useKeyboardRoom();
    const [helping, setHelping] = useState(false);
    const [reporting, setReporting] = useState(false);

    useEffect(() => ERROR_STORE.subscribe((error) => notify.error(String(error))), []);

    useShortcuts(
        {
            "mod+k": () => setSearching(!searching),
            "mod+b": () => store.toggle("left"),
            "?": () => setHelping((open) => !open),
        },
        !covered,
        true,
    );

    const help = useMemo(() => ({ open: helping, show: () => setHelping(true), register: () => undefined }), [helping]);
    const rows = [
        { keys: "Ctrl K", description: t("button.all-commands") },
        { keys: "Ctrl B", description: t("button.toggle-left") },
        { keys: "?", description: t("description.shortcut-help") },
        ...(active === null ? [] : (shortcuts[active] ?? [])),
    ];

    return (
        <ShortcutHelpProvider value={help}>
            <div
                data-workspace={covered ? "covered" : "shown"}
                inert={covered}
                style={room}
                className={`fixed inset-0 flex flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] ${store.phone ? "" : "pb-[env(safe-area-inset-bottom)]"} bg-(--surface-page) text-zinc-950 dark:text-white ${covered ? "invisible [clip-path:inset(100%)]" : ""}`}
            >
                <ImpersonationBanner />
                <VersionWarning />
                {store.phone ? (
                    <WorkspacePhone
                        typing={room !== undefined}
                        onHelp={() => setHelping(true)}
                        onReport={() => setReporting(true)}
                    />
                ) : (
                    <div className={"flex min-h-0 flex-1"}>
                        <WorkspaceNav
                            onSearch={() => setSearching(true)}
                            onHelp={() => setHelping(true)}
                            onReport={() => setReporting(true)}
                        />
                        <WorkspaceDock />
                    </div>
                )}
            </div>
            <SubjectKeeper />
            <Suspense>
                <CommandPalette open={searching && !covered} onClose={() => setSearching(false)} />
                <DiscardDialog />
                <ShortcutHelpDialog open={helping && !covered} shortcuts={rows} onClose={() => setHelping(false)} />
                <BugReportDialog open={reporting} onClose={() => setReporting(false)} start={MENU_START} />
            </Suspense>
        </ShortcutHelpProvider>
    );
}
