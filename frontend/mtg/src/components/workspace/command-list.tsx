import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { matchCommands } from "src/workspace/commands";
import type { Command } from "src/workspace/commands";

/** How many entries are shown at most; typing narrows them down */
const SHOWN = 60;

/** The properties for {@link CommandList} */
export type CommandListProps = {
    /** Every entry there is, each group in one piece */
    commands: Array<Command>;
    /** What the field asks for */
    label: string;
    /** Whether the field takes the cursor at once */
    autoFocus: boolean;
    /** Additional CSS classes, which limit the height */
    className?: string;
    /** Called before an entry is run */
    onClose: () => void;
};

/**
 * A field and the entries it leaves, chosen with the arrow keys and Enter or by a click. Mount it
 * anew each time it opens.
 *
 * @returns the field above the list
 */
export function CommandList({ commands, label, autoFocus, className, onClose }: CommandListProps) {
    const [t] = useTranslation("workspace");
    const [query, setQuery] = useState("");
    const [marked, setMarked] = useState(0);
    const list = useId();
    const found = matchCommands(commands, query).slice(0, SHOWN);
    const at = Math.min(marked, found.length - 1);

    /**
     * Closes the list and does what an entry stands for
     *
     * @param command the entry
     */
    function run(command: Command) {
        onClose();
        command.run();
    }

    /**
     * Moves through the entries without leaving the field
     *
     * @param event the key
     */
    function onKeyDown(event: KeyboardEvent) {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step !== undefined && found.length > 0) {
            event.preventDefault();
            const next = (at + step + found.length) % found.length;
            setMarked(next);
            document.getElementById(`${list}-${next}`)?.scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter" && at >= 0) {
            event.preventDefault();
            run(found[at]);
        }
    }

    return (
        <div data-palette className={clsx("flex min-h-0 flex-col gap-2", className)}>
            <label
                className={
                    "flex shrink-0 items-center gap-2 border-b border-zinc-950/10 px-2 pb-3 text-zinc-500 dark:border-white/10 dark:text-zinc-400"
                }
            >
                <MagnifyingGlassIcon className={"size-5 shrink-0"} />
                <input
                    autoFocus={autoFocus}
                    role={"combobox"}
                    aria-expanded={true}
                    aria-controls={list}
                    aria-activedescendant={at >= 0 ? `${list}-${at}` : undefined}
                    aria-label={label}
                    placeholder={label}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setMarked(0);
                    }}
                    onKeyDown={onKeyDown}
                    className={
                        "min-w-0 flex-1 bg-transparent text-base text-zinc-950 outline-none placeholder:text-zinc-500 dark:text-white"
                    }
                />
            </label>
            <ul
                id={list}
                role={"listbox"}
                aria-label={t("heading.commands")}
                className={"min-h-0 overflow-y-auto overscroll-contain"}
            >
                {found.map((command, index) => (
                    <li key={command.id} role={"presentation"}>
                        {command.group !== found[index - 1]?.group && (
                            <p className={"px-2 pt-3 pb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400"}>
                                {command.group}
                            </p>
                        )}
                        <div
                            id={`${list}-${index}`}
                            role={"option"}
                            aria-selected={index === at}
                            onPointerMove={() => setMarked(index)}
                            onClick={() => run(command)}
                            className={clsx(
                                "flex cursor-default items-center gap-3 rounded-(--radius-control) px-2 py-2 text-sm text-zinc-950 dark:text-white",
                                index === at && "bg-lime-400/15",
                            )}
                        >
                            {command.icon !== undefined && (
                                <command.icon className={"size-4 shrink-0 text-zinc-500 dark:text-zinc-400"} />
                            )}
                            <span className={"min-w-0 flex-1 truncate"}>{command.label}</span>
                            {command.hint !== undefined && (
                                <span className={"truncate text-xs text-zinc-500 dark:text-zinc-400"}>
                                    {command.hint}
                                </span>
                            )}
                            {command.keys !== undefined && (
                                <kbd className={"font-sans text-xs text-zinc-500 dark:text-zinc-400"}>
                                    {command.keys}
                                </kbd>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            {found.length === 0 && (
                <p className={"px-2 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400"}>
                    {t("label.no-commands")}
                </p>
            )}
        </div>
    );
}
