import { EllipsisVerticalIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import { EmptyState } from "components";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ContextMenu } from "src/components/context-menu";
import type { MenuAt } from "src/components/context-menu";
import { PhoneBar } from "src/components/workspace/phone/phone-bar";
import { PhoneSheetHead } from "src/components/workspace/phone/phone-sheet-head";
import { PhoneSwitcher } from "src/components/workspace/phone/phone-switcher";
import { useAreasMenu } from "src/components/workspace/phone/use-areas-menu";
import { TabFrame } from "src/components/workspace/tab-frame";
import { TabTitle } from "src/components/workspace/tab-title";
import { useAddMenu } from "src/components/workspace/use-add-menu";
import { useTabMenu } from "src/components/workspace/use-tab-menu";
import { useWorkspace, useWorkspaceState } from "src/context/workspace-context";
import { fillsScreen, layersOf, sheetHeight } from "src/workspace/phone";
import type { SheetHeight } from "src/workspace/phone";

/** The rows of the title, the full view, the head of the sheet and the sheet */
const ROWS: Record<SheetHeight, string> = {
    closed: "grid-rows-[auto_minmax(0,1fr)_0_0]",
    half: "grid-rows-[auto_minmax(0,9fr)_auto_minmax(0,11fr)]",
    full: "grid-rows-[0_0_auto_minmax(0,1fr)]",
};

/** The rows while the on-screen keyboard is open, which leaves the sheet the larger part */
const ROWS_TYPING = "grid-rows-[0_minmax(0,1fr)_auto_minmax(0,2fr)]";

/** @returns where a menu opens in a window too wide for a sheet: at the bottom, from its right end */
const cornerOf = (): MenuAt => ({ x: window.innerWidth, y: window.innerHeight });

/** The properties for {@link WorkspacePhone} */
export type WorkspacePhoneProps = {
    /** Whether the on-screen keyboard is open */
    typing: boolean;
    /** Opens the shortcut help */
    onHelp: () => void;
    /** Opens the Bug report */
    onReport: () => void;
};

/**
 * The Tabs on a phone: one fills the screen, another can lie over its lower part as a sheet. Every
 * Tab seen once stays mounted in the same place of the page, wherever it shows.
 *
 * @returns the Tabs with the bar under them
 */
export function WorkspacePhone({ typing, onHelp, onReport }: WorkspacePhoneProps) {
    const [t] = useTranslation("workspace");
    const { store } = useWorkspace();
    const arrangement = useWorkspaceState((state) => state.arrangement);
    const overlay = useWorkspaceState((state) => state.overlay);
    const area = useRef<HTMLDivElement>(null);
    const [pulled, setPulled] = useState<number | null>(null);
    const [seen, setSeen] = useState<Array<string>>([]);
    const [at, setAt] = useState<MenuAt>(cornerOf);
    const height = sheetHeight(arrangement);
    const { base, sheet } = layersOf({ arrangement, overlay });
    const bare = fillsScreen(arrangement);

    const menued = typeof overlay === "object" && overlay !== null && "menu" in overlay ? overlay.menu : null;
    const tabMenu = useTabMenu(menued);
    const areasMenu = useAreasMenu({ onHelp, onReport });
    const addMenu = useAddMenu("default");

    const open = seen.filter((id) => id in arrangement.tabs);
    for (const id of [base, sheet]) if (id !== null && !open.includes(id)) open.push(id);
    if (open.length !== seen.length || open.some((id, index) => id !== seen[index])) setSeen(open);

    const close = () => store.setOverlay(null);
    const openMenu = (id: string) => {
        setAt(cornerOf());
        store.setOverlay({ menu: id });
    };

    return (
        <>
            <div ref={area} className={"relative min-h-0 flex-1"}>
                <div
                    inert={overlay === "switcher"}
                    data-sheet={height}
                    className={clsx(
                        "absolute inset-0 grid grid-cols-[minmax(0,1fr)]",
                        bare
                            ? "grid-rows-[0_minmax(0,1fr)_0_0]"
                            : typing && height === "half"
                              ? ROWS_TYPING
                              : ROWS[height],
                    )}
                    style={pulled === null ? undefined : { gridTemplateRows: `auto minmax(0, 1fr) auto ${pulled}px` }}
                >
                    {base !== null && !bare && height !== "full" && !(typing && height === "half") && (
                        <header
                            className={
                                "col-start-1 row-start-1 flex h-10 items-center gap-2 border-b border-zinc-950/10 bg-(--surface-muted) pl-3 dark:border-white/10"
                            }
                        >
                            <h1 className={"min-w-0 flex-1 text-sm font-medium"}>
                                <TabTitle id={base} />
                            </h1>
                            <button
                                type={"button"}
                                data-tab-menu={base}
                                aria-label={t("accessibility.tab-menu")}
                                title={t("accessibility.tab-menu")}
                                aria-haspopup={"menu"}
                                onClick={() => openMenu(base)}
                                className={
                                    "flex size-10 shrink-0 items-center justify-center text-zinc-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-brand-500) dark:text-zinc-400"
                                }
                            >
                                <EllipsisVerticalIcon className={"size-5"} />
                            </button>
                        </header>
                    )}
                    {sheet !== null && (
                        <PhoneSheetHead
                            id={sheet}
                            height={height}
                            area={area}
                            onPull={setPulled}
                            onMenu={() => openMenu(sheet)}
                        />
                    )}
                    {base === null && (
                        <div className={"col-start-1 row-start-2 grid place-items-center overflow-hidden"}>
                            <EmptyState
                                variant={"bare"}
                                title={t("heading.no-tabs")}
                                description={t("description.no-tabs-phone")}
                            />
                        </div>
                    )}
                    {open.map((id) => (
                        <div
                            key={id}
                            data-place={id === sheet ? "sheet" : id === base ? "full" : undefined}
                            className={clsx(
                                "col-start-1 min-h-0 min-w-0",
                                id === sheet
                                    ? "row-start-4"
                                    : id === base && (height !== "full" || pulled !== null)
                                      ? "row-start-2"
                                      : "hidden",
                            )}
                        >
                            <TabFrame id={id} />
                        </div>
                    ))}
                </div>
                {overlay === "switcher" && <PhoneSwitcher onMenu={openMenu} onClose={close} />}
            </div>
            {!bare && !typing && <PhoneBar />}
            <ContextMenu
                title={tabMenu.title}
                at={menued === null ? null : at}
                sections={tabMenu.sections}
                onClose={close}
            />
            <ContextMenu
                title={t("heading.areas")}
                at={overlay === "areas" ? at : null}
                sections={areasMenu}
                onClose={close}
            />
            <ContextMenu
                title={t("heading.open-block")}
                at={overlay === "add" ? at : null}
                sections={addMenu}
                onClose={close}
            />
        </>
    );
}
