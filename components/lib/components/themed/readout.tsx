import { Readout as CatalystReadout, type ReadoutProps } from "../base/readout.tsx";
import { Readout as ConsoleReadout } from "../atlantis/readout.tsx";
import { themed } from "../../theme/themed.tsx";

export type { ReadoutProps };

/**
 * The Atlantis look of {@link Readout}: `sub` is the console's detail line
 *
 * @param props the properties of the readout
 * @returns the readout
 */
function AtlantisReadout(props: ReadoutProps) {
    const { sub, icon: _icon, ...other } = props;
    return <ConsoleReadout {...other} detail={sub} />;
}

/**
 * One value in a small card, a `Stat` with its history below, such as a `Sparkline`
 */
export const Readout = themed<ReadoutProps>("Readout", { catalyst: CatalystReadout, atlantis: AtlantisReadout });
