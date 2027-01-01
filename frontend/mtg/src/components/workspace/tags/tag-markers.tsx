import type { DeckTagResponse } from "src/api/generated";
import { DeckTagMarker } from "src/components/deck-tag-marker";

/** The properties for {@link TagMarkers} */
export type TagMarkersProps = {
    /** The tags */
    tags: Array<DeckTagResponse>;
    /** What a pointer is told about them, nothing where their names stand beside them */
    title?: string;
};

/**
 * The markers of several tags, overlapping to save room
 *
 * @returns the markers, nothing without a tag
 */
export function TagMarkers({ tags, title }: TagMarkersProps) {
    if (tags.length === 0) return null;
    return (
        <span className={"flex shrink-0 -space-x-1"} title={title}>
            {tags.map((tag) => (
                <DeckTagMarker key={tag.uuid} color={tag.color} icon={tag.icon} size={"sm"} />
            ))}
        </span>
    );
}
