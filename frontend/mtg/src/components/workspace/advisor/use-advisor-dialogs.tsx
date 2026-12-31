import { useQuery } from "@tanstack/react-query";
import { notify } from "components";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { DeckAdvisorDebriefDialog } from "src/components/deck-advisor-debrief-dialog";
import { DeckAdvisorGoals } from "src/components/deck-advisor-goals";
import type { GoalsTab } from "src/components/deck-advisor-goals";
import { DeckAdvisorSetup, shapeCurve } from "src/components/deck-advisor-setup";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useKeepTab, useTabActive } from "src/context/workspace-context";
import { fixOf } from "src/utils/advisor-directions";
import { withThemeLevel } from "src/utils/advisor-settings";
import type { ThemeLevel } from "src/utils/advisor-settings";
import { isDefault } from "src/utils/deck-targets";
import { graphFacets } from "src/utils/graph-search";
import { tuned, untuned } from "src/workspace/deck/advice";
import { daysFromNow } from "src/workspace/deck/advisor-session";

/** Under this many cards a deck has nothing to detect from, so the advisor asks instead */
const FRESH_DECK_CARDS = 20;

/** How long "not now" puts the question off, in days */
const DEBRIEF_SNOOZE_DAYS = 1;

/** The dialogs about what the advice stands on */
export type AdvisorDialogs = {
    /** The dialogs, to be rendered in the Tab */
    dialogs: ReactNode;
    /** What the advice stands on, in one line */
    goals: string;
    /** Theme id to label, also for themes only the settings know */
    themeLabels: Record<string, string>;
    /** Whether to offer the setup, which does not ask by itself for a deck with cards */
    setupDue: boolean;
    /** Whether a dialog is open */
    busy: boolean;
    /** Opens the goals */
    openGoals: () => void;
    /** Opens the setup */
    openSetup: () => void;
    /** Asks how the deck played */
    openDebrief: () => void;
    /** Sets how much of one theme the deck should hold, `null` for no opinion */
    setThemeLevel: (theme: string, level: ThemeLevel | null) => void;
};

/**
 * The goals, the setup and the debrief of a deck. The setup of a fresh deck and a debrief that is due
 * open by themselves, once per deck and in the Tab that is worked in.
 *
 * @param advisor the deck's advisor
 * @param quiet whether nothing may open by itself right now
 *
 * @returns the dialogs and the ways to open them
 */
export function useAdvisorDialogs(advisor: Advisor, quiet = false): AdvisorDialogs {
    const { open, reading, session, settings, analysis, query, save } = advisor;
    const { deck, edit } = open;
    const { houseRules, cards } = reading.legality;
    const [t] = useTranslation("advisor");
    const active = useTabActive();
    const keep = useKeepTab();
    const [goalsTab, setGoalsTab] = useState<GoalsTab | null>(null);
    const [settingUp, setSettingUp] = useState(false);
    const [debriefing, setDebriefing] = useState(false);
    const report = analysis.data;

    const facets = useQuery({
        queryKey: ["graph-facets"],
        queryFn: graphFacets,
        enabled: Object.keys(settings.themes.levels).length > 0,
    }).data;
    const themeLabels = useMemo(
        () => ({
            ...Object.fromEntries((facets?.themes ?? []).map((theme) => [theme.value, theme.label])),
            ...Object.fromEntries((report?.themes ?? []).map((theme) => [theme.theme, theme.label])),
        }),
        [facets, report],
    );
    const detected = useMemo(
        () => Object.fromEntries((report?.themes ?? []).map((theme) => [theme.theme, theme.cards ?? 0])),
        [report],
    );

    const asking = active && !quiet;
    useEffect(() => {
        if (!asking || settings.setup_done || cards >= FRESH_DECK_CARDS) return;
        if (session.ask("setup")) setSettingUp(true);
    }, [asking, session, settings.setup_done, cards]);
    useEffect(() => {
        if (!asking || settings.debrief_at === null || Date.parse(settings.debrief_at) > Date.now()) return;
        if (session.ask("debrief")) setDebriefing(true);
    }, [asking, session, settings.debrief_at]);

    const saveBracket = (bracket: number | null) => {
        keep();
        void edit?.setBracket(bracket);
    };
    const setThemeLevel = (theme: string, level: ThemeLevel | null) =>
        session.change((held) => ({ ...held, themes: withThemeLevel(held.themes, theme, level) }));
    const forget = (list: "ignored" | "kept") => (card: { oracle_id: string }) =>
        session.change((held) => ({ ...held, [list]: held[list].filter((one) => one.oracle_id !== card.oracle_id) }));
    const askAgainAt = (debrief_at: string | null) => {
        setDebriefing(false);
        session.change((held) => ({ ...held, debrief_at }));
    };

    const assumed = Math.round(query.speed * 4) + 1;
    const goals = [
        t("label.goals"),
        ...settings.directions.flatMap((direction) => {
            const fix = fixOf(direction);
            return fix === undefined ? [] : [t(`label.fix-${fix.id}`)];
        }),
        deck.bracket == null
            ? t("label.assumed-bracket", { number: assumed })
            : t("label.bracket", { number: deck.bracket }),
        ...(houseRules.length > 0 ? [t("label.house-rules", { count: houseRules.length })] : []),
        ...(settings.pool_query === null ? [] : [t("label.pool-restricted")]),
        ...(isDefault(settings.targets) || settings.directions.length > 0 ? [] : [t("label.targets-moved")]),
        ...(settings.ignored.length > 0 ? [t("label.ignored-count", { count: settings.ignored.length })] : []),
        ...(settings.kept.length > 0 ? [t("label.kept-count", { count: settings.kept.length })] : []),
    ].join(" · ");

    const dialogs = (
        <>
            <DeckAdvisorGoals
                tab={goalsTab}
                onTab={setGoalsTab}
                onClose={() => setGoalsTab(null)}
                bracket={deck.bracket ?? assumed}
                claimed={deck.bracket != null}
                brackets={reading.brackets}
                houseRules={houseRules}
                poolQuery={settings.pool_query}
                onApplyPool={(pool_query) => session.change((held) => ({ ...held, pool_query }))}
                ignored={settings.ignored}
                onUnignore={forget("ignored")}
                kept={settings.kept}
                onUnkeep={forget("kept")}
                settings={settings}
                onSaveSettings={save}
                onSaveBracket={saveBracket}
                detected={detected}
                typeSource={report?.type_source}
                report={report}
                themeLabels={themeLabels}
                onSetThemeLevel={setThemeLevel}
                onSetShape={(shape) =>
                    session.change((held) => ({ ...held, targets: { ...held.targets, curve: shapeCurve(shape) } }))
                }
                onRemoveDirection={(direction) => session.change((held) => untuned(held, report, direction))}
                onAddDirection={() => {
                    setGoalsTab(null);
                    setDebriefing(true);
                }}
            />
            <DeckAdvisorDebriefDialog
                open={debriefing}
                deckName={deck.name}
                onTune={(chosen) => {
                    setDebriefing(false);
                    if (report === null) return;
                    session.change((held) => tuned(held, report, chosen));
                    session.askAgain("plateau");
                    notify.success(t("toast.tuned"));
                }}
                onFine={() => askAgainAt(null)}
                onSomethingElse={() => {
                    askAgainAt(null);
                    setGoalsTab("goals");
                }}
                onLater={() =>
                    askAgainAt(settings.debrief_at === null ? null : daysFromNow(DEBRIEF_SNOOZE_DAYS, Date.now()))
                }
            />
            <DeckAdvisorSetup
                open={settingUp}
                onClose={() => setSettingUp(false)}
                deck={{ bracket: deck.bracket }}
                brackets={reading.brackets}
                settings={settings}
                onSave={save}
                onSaveBracket={saveBracket}
                detected={detected}
            />
        </>
    );

    return {
        dialogs,
        goals,
        themeLabels,
        setupDue: !settings.setup_done && cards >= FRESH_DECK_CARDS,
        busy: goalsTab !== null || settingUp || debriefing,
        openGoals: () => setGoalsTab("goals"),
        openSetup: () => setSettingUp(true),
        openDebrief: () => setDebriefing(true),
        setThemeLevel,
    };
}
