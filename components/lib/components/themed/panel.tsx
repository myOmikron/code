import { Panel as CatalystPanel, type PanelProps } from "../base/panel.tsx";
import { Panel as ConsolePanel } from "../atlantis/panel.tsx";
import { themed } from "../../theme/themed.tsx";

export type { PanelProps };

/**
 * A pane that groups content under an optional title: a card in the Catalyst look, a framed console panel titled
 * behind the teal square in the Atlantis look; `lit` marks the panel that currently matters
 *
 * @example
 * ```tsx
 * <Panel title={"Network"} lit={selected} bodyClassName={"flex flex-col gap-2"}>
 *     ...
 * </Panel>
 * ```
 */
export const Panel = themed<PanelProps>("Panel", { catalyst: CatalystPanel, atlantis: ConsolePanel });
