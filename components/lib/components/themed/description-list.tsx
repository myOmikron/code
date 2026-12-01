import React from "react";
import {
    DescriptionDetails as CatalystDescriptionDetails,
    DescriptionList as CatalystDescriptionList,
    DescriptionTerm as CatalystDescriptionTerm,
} from "../base/description-list.tsx";
import {
    DescriptionDetails as ConsoleDescriptionDetails,
    DescriptionList as ConsoleDescriptionList,
    DescriptionTerm as ConsoleDescriptionTerm,
} from "../atlantis/description-list.tsx";
import { themed } from "../../theme/themed.tsx";

/**
 * A list of key and value pairs, each a {@link DescriptionTerm} and its {@link DescriptionDetails}
 *
 * @example
 * ```tsx
 * <DescriptionList>
 *     <DescriptionTerm>Name</DescriptionTerm>
 *     <DescriptionDetails>Lindsay Walton</DescriptionDetails>
 * </DescriptionList>
 * ```
 */
export const DescriptionList = themed<React.ComponentPropsWithoutRef<"dl">>("DescriptionList", {
    catalyst: CatalystDescriptionList,
    atlantis: ConsoleDescriptionList,
});

/**
 * A term, the key, within a {@link DescriptionList}
 */
export const DescriptionTerm = themed<React.ComponentPropsWithoutRef<"dt">>("DescriptionTerm", {
    catalyst: CatalystDescriptionTerm,
    atlantis: ConsoleDescriptionTerm,
});

/**
 * The value of the {@link DescriptionTerm} before it
 */
export const DescriptionDetails = themed<React.ComponentPropsWithoutRef<"dd">>("DescriptionDetails", {
    catalyst: CatalystDescriptionDetails,
    atlantis: ConsoleDescriptionDetails,
});
