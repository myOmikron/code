import { EmptyState as CatalystEmptyState, type EmptyStateProps } from "../base/empty-state.tsx";
import { EmptyState as ConsoleEmptyState } from "../atlantis/empty-state.tsx";
import { themed } from "../../theme/themed.tsx";

export type { EmptyStateProps };

/**
 * What a list, a table or a detail view shows while it has nothing to show
 *
 * @example
 * ```tsx
 * <EmptyState
 *     icon={<FolderIcon />}
 *     title="No items found"
 *     description="Create your first item to get started."
 *     action={<Button>Create item</Button>}
 * />
 * ```
 */
export const EmptyState = themed<EmptyStateProps>("EmptyState", {
    catalyst: CatalystEmptyState,
    atlantis: ConsoleEmptyState,
});
