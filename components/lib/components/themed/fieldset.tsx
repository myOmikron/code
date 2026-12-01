import type React from "react";
import {
    Description as CatalystDescription,
    ErrorMessage as CatalystErrorMessage,
    Field as CatalystField,
    FieldGroup as CatalystFieldGroup,
    Fieldset as CatalystFieldset,
    HorizontalField as CatalystHorizontalField,
    InlineError as CatalystInlineError,
    Label as CatalystLabel,
    Legend as CatalystLegend,
    RequiredLabel as CatalystRequiredLabel,
    type DescriptionProps,
    type ErrorMessageProps,
    type FieldProps,
    type FieldsetProps,
    type HorizontalFieldProps,
    type LabelProps,
    type LegendProps,
    type RequiredLabelProps,
} from "../base/fieldset.tsx";
import {
    Description as AtlantisDescription,
    ErrorMessage as AtlantisErrorMessage,
    Field as AtlantisField,
    FieldGroup as AtlantisFieldGroup,
    Fieldset as AtlantisFieldset,
    HorizontalField as AtlantisHorizontalField,
    InlineError as AtlantisInlineError,
    Label as AtlantisLabel,
    Legend as AtlantisLegend,
    RequiredLabel as AtlantisRequiredLabel,
} from "../atlantis/fieldset.tsx";
import { themed } from "../../theme/themed.tsx";

export { HorizontalFieldDivider } from "../base/fieldset.tsx";
export type {
    DescriptionProps,
    ErrorMessageProps,
    FieldProps,
    FieldsetProps,
    HorizontalFieldProps,
    LabelProps,
    LegendProps,
    RequiredLabelProps,
};

/**
 * A group of related form fields, disabling it disables all of them
 *
 * @example
 * ```tsx
 * <Fieldset>
 *   <Legend>Shipping details</Legend>
 *   <FieldGroup>
 *     <Field>
 *       <Label>Street address</Label>
 *       <Input name="street_address" />
 *     </Field>
 *   </FieldGroup>
 * </Fieldset>
 * ```
 */
export const Fieldset = themed<FieldsetProps>("Fieldset", { catalyst: CatalystFieldset, atlantis: AtlantisFieldset });

/**
 * The title of a {@link Fieldset}
 */
export const Legend = themed<LegendProps>("Legend", { catalyst: CatalystLegend, atlantis: AtlantisLegend });

/**
 * Stacks the {@link Field}s of a {@link Fieldset}
 */
export const FieldGroup = themed<React.ComponentPropsWithoutRef<"div">>("FieldGroup", {
    catalyst: CatalystFieldGroup,
    atlantis: AtlantisFieldGroup,
});

/**
 * One form field: ties its {@link Label}, {@link Description} and {@link ErrorMessage} to the control
 */
export const Field = themed<FieldProps>("Field", { catalyst: CatalystField, atlantis: AtlantisField });

/**
 * A field in two columns from `lg` on, its halves split by a `HorizontalFieldDivider`
 *
 * ```tsx
 * <HorizontalField>
 *     I'm on the left
 *     <HorizontalFieldDivider />
 *     I'm on the right
 * </HorizontalField>
 * ```
 */
export const HorizontalField = themed<HorizontalFieldProps>("HorizontalField", {
    catalyst: CatalystHorizontalField,
    atlantis: AtlantisHorizontalField,
});

/**
 * The label of a {@link Field}
 */
export const Label = themed<LabelProps>("Label", { catalyst: CatalystLabel, atlantis: AtlantisLabel });

/**
 * The label of a {@link Field} that has to be filled in, marked by a red asterisk
 */
export const RequiredLabel = themed<RequiredLabelProps>("RequiredLabel", {
    catalyst: CatalystRequiredLabel,
    atlantis: AtlantisRequiredLabel,
});

/**
 * A hint below a {@link Field}'s label or control
 */
export const Description = themed<DescriptionProps>("Description", {
    catalyst: CatalystDescription,
    atlantis: AtlantisDescription,
});

/**
 * Why a {@link Field}'s value is refused, only inside a {@link Field}
 */
export const ErrorMessage = themed<ErrorMessageProps>("ErrorMessage", {
    catalyst: CatalystErrorMessage,
    atlantis: AtlantisErrorMessage,
});

/**
 * Error text outside a {@link Field}, styled like {@link ErrorMessage}
 */
export const InlineError = themed<React.ComponentPropsWithoutRef<"p">>("InlineError", {
    catalyst: CatalystInlineError,
    atlantis: AtlantisInlineError,
});
