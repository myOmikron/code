import { useState } from "react";
import type { DeckTagsManagerProps } from "src/components/deck-tags-manager";
import { useKeepSubject, useTabAutoFocus, useTabView, useUnsavedInput } from "src/context/workspace-context";
import type { SubjectRef } from "src/workspace/subjects";

/** What a Tab keeps while tags are written in it */
export type TagEditing = {
    /** Whether the Tab stays with its deck or collection because a tag is being changed */
    held: boolean;
    /** What the tag manager takes of it */
    manager: Pick<DeckTagsManagerProps, "draft" | "onDraft" | "autoFocus" | "onEditing">;
};

/**
 * Keeps what is typed into the tag manager of a Tab, and the Tab with its deck or collection while a
 * tag is being changed. To be used wherever such a Tab shows tags, also where they only are looked
 * at, so that a Tab that was held is let go.
 *
 * @param ref the deck or collection
 *
 * @returns what the Tab keeps
 */
export function useTagEditing(ref: SubjectRef): TagEditing {
    const [draft, setDraft] = useTabView(`draft:${ref.id}`, "");
    const [editing, setEditing] = useState(false);
    const autoFocus = useTabAutoFocus();
    useUnsavedInput(editing || draft.trim() !== "");
    const held = useKeepSubject(editing);
    return { held, manager: { draft, onDraft: setDraft, autoFocus, onEditing: setEditing } };
}
