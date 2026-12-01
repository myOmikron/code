import { Heading as CatalystHeading, Subheading as CatalystSubheading, type HeadingProps } from "../base/heading.tsx";
import { Heading as ConsoleHeading, Subheading as ConsoleSubheading } from "../atlantis/text.tsx";
import { themed } from "../../theme/themed.tsx";

export type { HeadingProps };

/**
 * A primary page heading
 *
 * @example
 * ```tsx
 * <Heading>Users</Heading>
 * <Heading level={2}>Section Title</Heading>
 * ```
 */
export const Heading = themed<HeadingProps>("Heading", { catalyst: CatalystHeading, atlantis: ConsoleHeading });

/**
 * A secondary heading, smaller than {@link Heading}
 */
export const Subheading = themed<HeadingProps>("Subheading", {
    catalyst: CatalystSubheading,
    atlantis: ConsoleSubheading,
});
