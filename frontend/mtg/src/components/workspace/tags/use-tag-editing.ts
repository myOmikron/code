import { useState } from "react";
import { useKeepSubject, useUnsavedInput } from "src/context/workspace-context";

/**
 * Keeps a Tab with its deck or collection while one of its tags is being changed. To be used wherever
 * such a Tab shows tags, also where they only are looked at, so that a Tab that was held is let go.
 *
 * @returns notes whether a tag is being changed right now, for the tag manager to call
 */
export function useTagEditing(): (editing: boolean) => void {
    const [editing, setEditing] = useState(false);
    useUnsavedInput(editing);
    useKeepSubject(editing);
    return setEditing;
}
