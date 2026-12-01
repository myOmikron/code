import React from "react";
import clsx from "clsx";
import {
    Code as CatalystCode,
    Strong as CatalystStrong,
    Text as CatalystText,
    TextLink as CatalystTextLink,
} from "../base/text.tsx";
import { Link as ConsoleLink } from "../atlantis/link.tsx";
import { Strong as ConsoleStrong, Text as ConsoleText } from "../atlantis/text.tsx";
import { themed } from "../../theme/themed.tsx";

/** The properties for {@link Text} */
export type TextProps = React.ComponentPropsWithoutRef<"p">;

/** The properties for {@link TextLink} */
export type TextLinkProps = React.ComponentPropsWithoutRef<typeof CatalystTextLink>;

/** The properties for {@link Strong} */
export type StrongProps = React.ComponentPropsWithoutRef<"strong">;

/** The properties for {@link Code} */
export type CodeProps = React.ComponentPropsWithoutRef<"code">;

/**
 * A paragraph of secondary text
 *
 * @example
 * ```tsx
 * <Text>This is secondary body text.</Text>
 * ```
 */
export const Text = themed<TextProps>("Text", { catalyst: CatalystText, atlantis: ConsoleText });

/**
 * The Atlantis look of {@link TextLink}: cyan, underlined in teal; a link with `render` keeps the Catalyst look
 *
 * @param props the properties of the link
 * @returns the link
 */
function AtlantisTextLink(props: TextLinkProps) {
    if (props.render !== undefined) return <CatalystTextLink {...props} />;
    return <ConsoleLink {...props} />;
}

/**
 * An inline link for use within {@link Text}
 */
export const TextLink = themed<TextLinkProps>("TextLink", { catalyst: CatalystTextLink, atlantis: AtlantisTextLink });

/**
 * Bold inline text for emphasis within {@link Text}
 */
export const Strong = themed<StrongProps>("Strong", { catalyst: CatalystStrong, atlantis: ConsoleStrong });

/**
 * The Atlantis look of {@link Code}: cyan in a hairline teal frame
 *
 * @param props the properties of the element
 * @returns the code
 */
function AtlantisCode(props: CodeProps) {
    const { className, ...other } = props;
    return (
        <code
            {...other}
            className={clsx(
                className,
                "border-atl-edge bg-atl-wash text-atl-cyan border px-0.5 text-sm sm:text-[0.8125rem]",
            )}
        />
    );
}

/**
 * Inline code text for use within {@link Text}
 */
export const Code = themed<CodeProps>("Code", { catalyst: CatalystCode, atlantis: AtlantisCode });
