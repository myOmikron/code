/** The properties for {@link AlarmBadge} */
export type AlarmBadgeProps = {
    /** How many price alarms the reader has not seen */
    count: number;
    /** The same in words, for the tooltip and screen readers */
    label: string;
};

/**
 * How many unread price alarms there are
 *
 * @returns the number, nothing where there is none
 */
export function AlarmBadge({ count, label }: AlarmBadgeProps) {
    if (count === 0) return null;
    return (
        <span
            title={label}
            className={
                "min-w-4 shrink-0 rounded-full bg-amber-500 px-1 text-center text-[0.625rem]/4 font-medium text-amber-950 tabular-nums"
            }
        >
            <span aria-hidden={true}>{count}</span>
            <span className={"sr-only"}>{label}</span>
        </span>
    );
}
