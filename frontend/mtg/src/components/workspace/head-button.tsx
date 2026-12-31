import { BadgeButton } from "components";
import type { ComponentType, ReactNode } from "react";

/** How the small buttons of the head are framed */
export const ACTION_RING = "ring-1 ring-zinc-950/10 dark:ring-white/15";

/** The properties for {@link HeadButton} */
export type HeadButtonProps = {
    /** Its mark */
    icon: ComponentType<{ className?: string }>;
    /** What it opens; a narrow Tab has only room for the mark */
    name: string;
    /** Called when it is pressed */
    onClick: () => void;
    /** What shows beside the name, however narrow the Tab is */
    children?: ReactNode;
};

/**
 * One of the small buttons of the head
 *
 * @returns the button
 */
export function HeadButton({ icon: Icon, name, onClick, children }: HeadButtonProps) {
    return (
        <span title={name} className={"inline-flex"}>
            <BadgeButton color={"zinc"} className={ACTION_RING} onClick={onClick}>
                <Icon className={"size-3.5"} />
                <span className={"@max-sm:sr-only"}>{name}</span>
                {children}
            </BadgeButton>
        </span>
    );
}
