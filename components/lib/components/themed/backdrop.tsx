import { Backdrop as CatalystBackdrop } from "../base/backdrop.tsx";
import { Backdrop as ConsoleBackdrop } from "../atlantis/backdrop.tsx";
import { themed } from "../../theme/themed.tsx";

/**
 * The background fixed behind a layout: the plain page in Catalyst, the dark blue of the console
 * in Atlantis
 */
export const Backdrop = themed<object>("Backdrop", { catalyst: CatalystBackdrop, atlantis: ConsoleBackdrop });
