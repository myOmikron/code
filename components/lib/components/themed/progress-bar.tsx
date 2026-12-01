import CatalystProgressBar, { type ProgressBarProps } from "../base/progress-bar.tsx";
import { Meter } from "../atlantis/meter.tsx";
import { themed } from "../../theme/themed.tsx";

export type { ProgressBarProps };

/**
 * The Atlantis look of {@link ProgressBar}: a `Meter`, its lit bars the progress
 *
 * @param props the Catalyst properties
 * @returns the meter
 */
function AtlantisProgressBar(props: ProgressBarProps) {
    const { progress, offset = 0 } = props;
    return <Meter value={Math.min(offset + progress * ((100 - offset) / 100), 100)} className={"w-full"} />;
}

/**
 * A horizontal progress bar: a thin rounded bar in the Catalyst look, a row of bars in the Atlantis look
 */
const ProgressBar = themed<ProgressBarProps>("ProgressBar", {
    catalyst: CatalystProgressBar,
    atlantis: AtlantisProgressBar,
});

export default ProgressBar;
