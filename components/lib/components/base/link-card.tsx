import * as Headless from "@headlessui/react";
import { ArrowRightIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import React from "react";
import { Link, LinkProps } from "./link";

/** The icon bubble classes of a {@link LinkCard}, by color */
const colors = {
    brand: "bg-(--color-brand-50) text-(--color-brand-600) dark:bg-(--color-brand-900)/40 dark:text-(--color-brand-300)",
    zinc: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300",
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300",
    cyan: "bg-cyan-50 text-cyan-600 dark:bg-cyan-900/40 dark:text-cyan-300",
    red: "bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300",
    orange: "bg-orange-50 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
    yellow: "bg-yellow-50 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-300",
    lime: "bg-lime-50 text-lime-600 dark:bg-lime-900/40 dark:text-lime-300",
    green: "bg-green-50 text-green-600 dark:bg-green-900/40 dark:text-green-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300",
    teal: "bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300",
    fuchsia: "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-900/40 dark:text-fuchsia-300",
    pink: "bg-pink-50 text-pink-600 dark:bg-pink-900/40 dark:text-pink-300",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
} as const;

/** The color of a {@link LinkCard}'s icon bubble */
export type LinkCardColor = keyof typeof colors;

/**
 * The properties for {@link LinkCard}
 */
export type LinkCardProps = {
    /** Leading icon, drawn in a tinted bubble */
    icon?: React.ReactNode;
    /** The card title */
    header: React.ReactNode;
    /** Short explanatory text below the title */
    description?: React.ReactNode;
    /** Label of the call to action; moves the arrow from the title to the right edge, next to the label */
    action?: React.ReactNode;
    /** Whether title, description and action are cut off with an ellipsis instead of wrapping */
    nowrap?: boolean;
    /** Color of the icon bubble. Defaults to `brand`. */
    color?: LinkCardColor;
    /** Whether the icon bubble and the action are drawn smaller */
    compact?: boolean;
    /** Additional CSS classes */
    className?: string;
} & (
    | Omit<LinkProps, "children" | "render" | "className">
    | (Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "className" | "href"> & {
          /** Whether `href` points outside the app, the card is rendered as a plain anchor then */
          external: true;
          /** The external URL */
          href: string;
      })
);

/**
 * A compact card that links to another page: an optional icon bubble and a title with a trailing arrow that nudges
 * right on hover, over an optional description.
 *
 * Slimmer than full domain cards on purpose: meant for shortcuts, quick actions and similar secondary navigation.
 *
 * @example
 * ```tsx
 * <LinkCard
 *     href={"/settings"}
 *     icon={<Cog8ToothIcon />}
 *     header={t("heading.settings")}
 *     description={t("description.settings")}
 * />
 *
 * <LinkCard external href={"https://docs.example.com"} header={t("heading.docs")} action={t("button.open")} />
 * ```
 */
export function LinkCard(props: LinkCardProps) {
    const { icon, header, description, action, nowrap, color = "brand", compact, className, ...rest } = props;

    const classes = clsx(
        className,
        "group flex items-center gap-3 rounded-(--radius-card) bg-(--surface-card) p-4 shadow-(--shadow-card-sm) ring-1 ring-zinc-950/5 transition-shadow hover:shadow-(--shadow-card-md) dark:ring-white/10",
        "focus:not-data-focus:outline-hidden data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
    );
    const truncate = nowrap && "truncate";

    const content = (
        <>
            {icon !== undefined && (
                <span
                    aria-hidden={"true"}
                    className={clsx(
                        description && !compact ? "size-13" : "size-9",
                        "inline-flex shrink-0 items-center justify-center rounded-(--radius-control) *:size-5",
                        colors[color],
                    )}
                >
                    {icon}
                </span>
            )}
            <div className={clsx("min-w-0 flex-1", !description && "self-center")}>
                <div className={"flex items-center gap-1.5"}>
                    <span
                        className={clsx(
                            "min-w-0 text-base/6 font-semibold text-zinc-950 sm:text-sm/6 dark:text-white",
                            truncate,
                        )}
                    >
                        {header}
                    </span>
                    {!action && (
                        <ArrowRightIcon
                            aria-hidden={"true"}
                            className={
                                "size-3.5 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 dark:text-zinc-500"
                            }
                        />
                    )}
                </div>
                {description && (
                    <span className={clsx("mt-1 block text-xs/5 text-zinc-500 dark:text-zinc-400", truncate)}>
                        {description}
                    </span>
                )}
            </div>
            {action && (
                <div className={"mr-2 flex min-w-0 items-center gap-2 self-center"}>
                    <span
                        className={clsx(
                            "font-semibold text-zinc-950 dark:text-white",
                            compact ? "text-sm/6" : "text-base/6 sm:text-sm/6",
                            truncate,
                        )}
                    >
                        {action}
                    </span>
                    <ArrowRightIcon
                        aria-hidden={"true"}
                        className={
                            "size-3.5 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-1 dark:text-zinc-500"
                        }
                    />
                </div>
            )}
        </>
    );

    if ("external" in rest) {
        const { external: _external, ...anchor } = rest;
        return (
            <Headless.DataInteractive>
                <a {...anchor} className={classes}>
                    {content}
                </a>
            </Headless.DataInteractive>
        );
    }

    return (
        <Link {...rest} className={classes}>
            {content}
        </Link>
    );
}
