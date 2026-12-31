import {
    ArchiveBoxIcon,
    ArrowRightIcon,
    BellAlertIcon,
    HeartIcon,
    RectangleStackIcon,
    SparklesIcon,
} from "@heroicons/react/20/solid";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button, Heading, Skeleton, Subheading, Text } from "components";
import { useTranslation } from "react-i18next";
import { Api } from "src/api/api";
import { CollectionPulse } from "src/components/collection-pulse";
import { useDeckLabels } from "src/components/deck-labels";
import { DeckSpotlight } from "src/components/deck-spotlight";
import { HomeStat } from "src/components/home-stat";
import { PrimaryButton } from "src/components/primary-button";
import { PublicDeckTile } from "src/components/public-deck-tile";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { useWorkspace } from "src/context/workspace-context";
import { letters } from "src/utils/deck-rules";
import { formatCurrency } from "src/utils/format";
import { ALARM_ROWS, FRESH_DECKS, homeDecks, progress, readPersonal, targetOf } from "src/utils/home-decks";
import { formatsQuery } from "src/workspace/queries";
import { WORKSPACE_KEY } from "src/workspace/workspace-key";

const LIST =
    "flex flex-col gap-px overflow-hidden rounded-(--radius-card) bg-zinc-950/5 ring-1 ring-zinc-950/5 dark:bg-white/10 dark:ring-white/10";

/**
 * Where the reader left off: the deck to go on with, their numbers, alarms and new decks of others.
 *
 * @returns the view
 */
export function HomeTab() {
    const [t] = useTranslation("home");
    const { account } = useWorkspace();
    const labels = useDeckLabels();
    const formats = useQuery(formatsQuery).data ?? [];
    const personal = useQuery({ queryKey: [WORKSPACE_KEY, "home", "personal"], queryFn: readPersonal }).data;
    const community = useQuery({
        queryKey: [WORKSPACE_KEY, "home", "community"],
        queryFn: async () => Api.explore.decks.search({ limit: FRESH_DECKS, sort: "Created", descending: true }),
    }).data;

    const { lead, rest } = homeDecks(personal?.decks ?? [], formats);
    const alarms = personal?.alarms.alarms ?? [];
    const fresh = community?.decks ?? [];

    return (
        <TabScroll>
            <div className={"mx-auto flex max-w-7xl flex-col gap-8 p-4 @2xl:p-8"}>
                <header className={"flex flex-col gap-3"}>
                    <Heading>{t("heading.welcome-back", { name: account.username })}</Heading>
                    <Text>{t("description.welcome-back")}</Text>
                    <div className={"mt-1 flex flex-wrap items-center gap-3"}>
                        <PrimaryButton href={"/decks"}>
                            {t("button.to-decks")}
                            <ArrowRightIcon />
                        </PrimaryButton>
                        <Button plain={true} href={"/game-utils/life-tracker"}>
                            <HeartIcon />
                            {t("button.life-counter")}
                        </Button>
                    </div>
                </header>

                {personal === undefined ? (
                    <Skeleton variant={"card"} />
                ) : (
                    <>
                        <div
                            className={
                                "grid grid-cols-2 gap-px overflow-hidden rounded-(--radius-card) bg-zinc-950/5 ring-1 ring-zinc-950/5 @2xl:grid-cols-4 dark:bg-white/10 dark:ring-white/10"
                            }
                        >
                            <HomeStat
                                to={"/decks"}
                                icon={<RectangleStackIcon />}
                                label={t("label.your-decks")}
                                value={personal.decks.length}
                            />
                            <HomeStat
                                to={"/collections"}
                                icon={<ArchiveBoxIcon />}
                                label={t("label.your-cards")}
                                value={personal.totals.cards}
                            />
                            <HomeStat
                                to={"/collections"}
                                icon={<SparklesIcon />}
                                label={t("label.your-value")}
                                value={formatCurrency(personal.totals.price_eur_cents / 100)}
                            />
                            <HomeStat
                                to={"/watch-lists"}
                                icon={<BellAlertIcon />}
                                label={t("label.your-alarms")}
                                value={personal.alarms.unread}
                                alarming={personal.alarms.unread > 0}
                            />
                        </div>

                        <div className={"grid min-w-0 gap-4 @4xl:grid-cols-3"}>
                            <div className={"min-w-0 @4xl:col-span-2"}>
                                {lead === null ? (
                                    <div
                                        className={
                                            "flex h-full flex-col items-start justify-center gap-3 rounded-(--radius-card) bg-(--surface-card) p-6 ring-1 ring-zinc-950/5 dark:ring-white/10"
                                        }
                                    >
                                        <Subheading>{t("heading.no-decks")}</Subheading>
                                        <Text>{t("description.no-decks")}</Text>
                                        <PrimaryButton href={"/decks"}>{t("button.first-deck")}</PrimaryButton>
                                    </div>
                                ) : (
                                    <DeckSpotlight
                                        to={"/decks/$deckUuid/cards"}
                                        deckUuid={lead.deck.uuid}
                                        eyebrow={
                                            progress(lead, formats) < 1
                                                ? t("label.keep-building")
                                                : t("label.newest-deck")
                                        }
                                        name={lead.deck.name}
                                        format={labels.format(lead.deck.format)}
                                        commanders={lead.commanders}
                                        colors={letters(
                                            lead.deck.allowed_color_identity ??
                                                lead.commanders.map((commander) => commander.color_identity).join(""),
                                        )}
                                        cards={lead.cards}
                                        bracket={lead.deck.bracket}
                                        target={targetOf(lead, formats)}
                                        priceCents={lead.price_eur_cents}
                                        action={t("button.open-deck")}
                                    />
                                )}
                            </div>
                            {personal.collections.length > 0 && <CollectionPulse collections={personal.collections} />}
                        </div>
                    </>
                )}

                {alarms.length > 0 && (
                    <section className={"flex flex-col gap-3"}>
                        <Subheading>{t("heading.alarms")}</Subheading>
                        <ul className={LIST}>
                            {alarms.slice(0, ALARM_ROWS).map((alarm) => (
                                <li key={alarm.entry} className={"bg-(--surface-card)"}>
                                    <Link
                                        to={"/watch-lists/$watchListUuid"}
                                        params={{ watchListUuid: alarm.watch_list }}
                                        className={"flex items-center gap-3 p-3 text-sm hover:bg-lime-400/15"}
                                    >
                                        <span className={"min-w-0 flex-1 truncate text-zinc-950 dark:text-white"}>
                                            {alarm.name}
                                        </span>
                                        <span className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>
                                            {alarm.watch_list_name}
                                        </span>
                                        {alarm.triggered_price_cents != null && (
                                            <span className={"font-medium text-(--color-warning) tabular-nums"}>
                                                {formatCurrency(alarm.triggered_price_cents / 100)}
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {rest.length > 0 && (
                    <section className={"flex flex-col gap-3"}>
                        <Subheading>{t("heading.your-decks")}</Subheading>
                        <ul className={LIST}>
                            {rest.map((overview) => (
                                <li key={overview.deck.uuid} className={"bg-(--surface-card)"}>
                                    <Link
                                        to={"/decks/$deckUuid/cards"}
                                        params={{ deckUuid: overview.deck.uuid }}
                                        className={"flex items-center gap-4 p-3 hover:bg-lime-400/15"}
                                    >
                                        <span className={"flex min-w-0 flex-1 flex-col"}>
                                            <span className={"truncate font-medium text-zinc-950 dark:text-white"}>
                                                {overview.deck.name}
                                            </span>
                                            <span className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>
                                                {[
                                                    labels.format(overview.deck.format),
                                                    ...overview.commanders.map((commander) => commander.name),
                                                ].join(" · ")}
                                            </span>
                                        </span>
                                        <span className={"text-sm text-zinc-500 tabular-nums dark:text-zinc-400"}>
                                            {t("label.card-count", { count: overview.cards })}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {fresh.length > 0 && (
                    <section className={"flex flex-col gap-3"}>
                        <div className={"flex flex-wrap items-end justify-between gap-2"}>
                            <Subheading>{t("heading.fresh")}</Subheading>
                            <Link
                                to={"/global/decks"}
                                className={"text-sm font-medium text-(--color-accent) hover:underline"}
                            >
                                {t("button.browse-decks")}
                            </Link>
                        </div>
                        <ul className={"grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4"}>
                            {fresh.map((deck) => (
                                <PublicDeckTile key={deck.uuid} deck={deck} />
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </TabScroll>
    );
}
