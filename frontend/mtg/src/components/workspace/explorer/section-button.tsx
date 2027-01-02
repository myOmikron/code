import type { ComponentType } from "react";

/** The properties for {@link SectionButton} */
export type SectionButtonProps = {
    /** Its mark, which is all there is to see */
    icon: ComponentType<{ className?: string }>;
    /** What it does */
    label: string;
    /** Whether it cannot be used right now */
    disabled?: boolean;
    /** Called when it is pressed */
    onClick: () => void;
};

/**
 * One of the buttons in the heading of a section
 *
 * @returns the button
 */
export function SectionButton({ icon: Icon, label, disabled, onClick }: SectionButtonProps) {
    return (
        <button
            type={"button"}
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
            className={
                "shrink-0 rounded-(--radius-control) p-1 text-zinc-600 hover:bg-lime-400/25 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-(--color-brand-500) disabled:opacity-40 dark:text-zinc-400 dark:hover:text-white pointer-coarse:p-2"
            }
        >
            <Icon className={"size-5"} />
        </button>
    );
}
