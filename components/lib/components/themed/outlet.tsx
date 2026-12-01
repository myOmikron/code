import { Outlet as CatalystOutlet, type OutletProps } from "../base/outlet.tsx";
import { Outlet as ConsoleOutlet } from "../atlantis/outlet.tsx";
import { themed } from "../../theme/themed.tsx";

export type { OutletProps };

/**
 * TanStack Router's `Outlet` inside a `Suspense` boundary, for layout routes such as a page with
 * tabs; while the child route loads, a spinner of the current look stands in its place
 */
export const Outlet = themed<OutletProps>("Outlet", { catalyst: CatalystOutlet, atlantis: ConsoleOutlet });
