import { useMemo } from "react";
import { DeckAdvisorCockpit } from "src/components/deck-advisor-cockpit";
import { DeckAdvisorHeader } from "src/components/deck-advisor-header";
import { DeckAdvisorSetupBanner } from "src/components/deck-advisor-setup-banner";
import type { Advisor } from "src/components/workspace/advisor/use-advisor";
import { useAdvisorDialogs } from "src/components/workspace/advisor/use-advisor-dialogs";
import { effectiveManaValue } from "src/utils/commander";
import { deckArt } from "src/utils/deck-art";
import {
    DEFAULT_TARGETS,
    withCorridor,
    withCurve,
    withoutCorridor,
    withoutCurve,
    withoutTypeCorridor,
    withTypeCorridor,
} from "src/utils/deck-targets";
import type { DeckTargets } from "src/utils/deck-targets";

/** The properties for {@link AdvisorCockpit} */
export type AdvisorCockpitProps = {
    /** The deck's advisor */
    advisor: Advisor;
};

/**
 * The shape of the deck and what it is measured against: the goals, and the targets to move
 *
 * @returns the view
 */
export function AdvisorCockpit({ advisor }: AdvisorCockpitProps) {
    const { open, reading, session, settings, query, analysis } = advisor;
    const { cards } = open;
    const goals = useAdvisorDialogs(advisor);
    const art = useMemo(() => deckArt(cards), [cards]);
    const eminence = useMemo(() => effectiveManaValue(cards).eminence, [cards]);
    const aim = (move: (targets: DeckTargets) => DeckTargets) =>
        session.change((held) => ({ ...held, targets: move(held.targets) }));

    return (
        <>
            <DeckAdvisorHeader
                count={reading.legality.cards}
                target={reading.target}
                goals={goals.goals}
                onOpenGoals={goals.openGoals}
            />
            {goals.setupDue && (
                <DeckAdvisorSetupBanner
                    onSetup={goals.openSetup}
                    onNotNow={() => session.change((held) => ({ ...held, setup_done: true }))}
                />
            )}
            <DeckAdvisorCockpit
                analysis={analysis}
                unknown={query.deck.unknown}
                targets={settings.targets}
                onSetCurve={(counts) => aim((targets) => withCurve(targets, counts))}
                onResetCurve={() => aim(withoutCurve)}
                onSetCorridor={(bucket, corridor) => aim((targets) => withCorridor(targets, bucket, corridor))}
                onResetCorridor={(bucket) => aim((targets) => withoutCorridor(targets, bucket))}
                onSetTypeCorridor={(type, corridor) => aim((targets) => withTypeCorridor(targets, type, corridor))}
                onResetTypeCorridor={(type) => aim((targets) => withoutTypeCorridor(targets, type))}
                onResetTargets={() => session.change((held) => ({ ...held, targets: DEFAULT_TARGETS, directions: [] }))}
                eminence={eminence}
                themePrefs={settings.themes}
                onSetThemeLevel={goals.setThemeLevel}
                themeLabels={goals.themeLabels}
                art={art}
            />
            {goals.dialogs}
        </>
    );
}
