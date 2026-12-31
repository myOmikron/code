import clsx from "clsx";
import type { ComponentType, ReactNode } from "react";
import { useLinkProps } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";

/** The properties for {@link NavEntry} */
export type NavEntryProps = {
    /** The mark, all there is to see while the bar is narrow */
    icon: ComponentType<{ className?: string }>;
    /** What it is called */
    label: string;
    /** Whether the label fits */
    labelled: boolean;
    /** Whether it cannot be used right now */
    disabled?: boolean;
    /** What needs attention, e.g. a dot or a number */
    badge?: ReactNode;
    /** The page it links to, for an entry without {@link onClick} */
    to?: LinkProps["to"];
    /** What it does */
    onClick?: () => void;
};

/**
 * One entry of the navigation bar. It opens something and is never marked as open or active.
 *
 * @returns the entry
 */
export function NavEntry(props: NavEntryProps) {
    const { icon: Icon, label, labelled, disabled = false, badge, to, onClick } = props;
    const className = clsx(
        "relative flex h-9 w-full shrink-0 items-center gap-3 rounded-(--radius-control) px-2 text-sm focus-visible:outline-2 focus-visible:outline-(--color-brand-500)",
        !labelled && "justify-center",
        "text-zinc-600 hover:bg-lime-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white",
        disabled && "pointer-events-none opacity-40",
    );
    const content = (
        <>
            <Icon className={"size-5 shrink-0"} />
            <span className={labelled ? "min-w-0 flex-1 truncate text-left" : "sr-only"}>{label}</span>
            {badge !== undefined && <span className={clsx(!labelled && "absolute top-1 right-1 flex")}>{badge}</span>}
        </>
    );
    if (to !== undefined) {
        return (
            <NavLink to={to} title={label} className={className}>
                {content}
            </NavLink>
        );
    }
    return (
        <button type={"button"} title={label} disabled={disabled} onClick={onClick} className={className}>
            {content}
        </button>
    );
}

/** The properties for {@link NavLink} */
type NavLinkProps = {
    /** The page */
    to: LinkProps["to"];
    /** What it is called */
    title: string;
    /** How it looks */
    className: string;
    /** The mark and the label */
    children: ReactNode;
};

/**
 * A link like `Link`, without the marks the router puts on the one to the current page
 *
 * @returns the link
 */
function NavLink({ to, title, className, children }: NavLinkProps) {
    const link = useLinkProps({ to, title, className, activeProps: {} });
    return (
        <a {...link} aria-current={undefined} data-status={undefined}>
            {children}
        </a>
    );
}
