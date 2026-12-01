import React from "react";
import {
    Attachment as CatalystAttachment,
    AttachmentAction as CatalystAttachmentAction,
    AttachmentActions as CatalystAttachmentActions,
    AttachmentContent as CatalystAttachmentContent,
    AttachmentDescription as CatalystAttachmentDescription,
    AttachmentGroup as CatalystAttachmentGroup,
    AttachmentMedia as CatalystAttachmentMedia,
    AttachmentTitle as CatalystAttachmentTitle,
    AttachmentTrigger as CatalystAttachmentTrigger,
    type AttachmentActionProps,
    type AttachmentMediaProps,
    type AttachmentOrientation,
    type AttachmentProps,
    type AttachmentSize,
    type AttachmentState,
    type AttachmentTriggerProps,
} from "../base/attachment.tsx";
import {
    Attachment as ConsoleAttachment,
    AttachmentAction as ConsoleAttachmentAction,
    AttachmentActions as ConsoleAttachmentActions,
    AttachmentContent as ConsoleAttachmentContent,
    AttachmentDescription as ConsoleAttachmentDescription,
    AttachmentGroup as ConsoleAttachmentGroup,
    AttachmentMedia as ConsoleAttachmentMedia,
    AttachmentTitle as ConsoleAttachmentTitle,
    AttachmentTrigger as ConsoleAttachmentTrigger,
} from "../atlantis/attachment.tsx";
import { themed } from "../../theme/themed.tsx";

export type {
    AttachmentActionProps,
    AttachmentMediaProps,
    AttachmentOrientation,
    AttachmentProps,
    AttachmentSize,
    AttachmentState,
    AttachmentTriggerProps,
};

/**
 * A file: its media, title and description, actions; it shows the upload's progress and failure through `state`
 *
 * All parts of one attachment come from the same look.
 *
 * @example
 * ```tsx
 * <Attachment state={"uploading"}>
 *     <AttachmentMedia progress={40}><DocumentIcon /></AttachmentMedia>
 *     <AttachmentContent>
 *         <AttachmentTitle>report.pdf</AttachmentTitle>
 *         <AttachmentDescription>1.2 MB</AttachmentDescription>
 *     </AttachmentContent>
 * </Attachment>
 * ```
 */
export const Attachment = themed<AttachmentProps>("Attachment", {
    catalyst: CatalystAttachment,
    atlantis: ConsoleAttachment,
});

/**
 * The icon or image of an {@link Attachment}, with the upload's progress over it
 */
export const AttachmentMedia = themed<AttachmentMediaProps>("AttachmentMedia", {
    catalyst: CatalystAttachmentMedia,
    atlantis: ConsoleAttachmentMedia,
});

/**
 * The text of an {@link Attachment}, an {@link AttachmentTitle} over an {@link AttachmentDescription}
 */
export const AttachmentContent = themed<React.ComponentPropsWithoutRef<"div">>("AttachmentContent", {
    catalyst: CatalystAttachmentContent,
    atlantis: ConsoleAttachmentContent,
});

/**
 * The file name of an {@link Attachment}
 */
export const AttachmentTitle = themed<React.ComponentPropsWithoutRef<"span">>("AttachmentTitle", {
    catalyst: CatalystAttachmentTitle,
    atlantis: ConsoleAttachmentTitle,
});

/**
 * The line below an {@link AttachmentTitle}: size, type, the error
 */
export const AttachmentDescription = themed<React.ComponentPropsWithoutRef<"span">>("AttachmentDescription", {
    catalyst: CatalystAttachmentDescription,
    atlantis: ConsoleAttachmentDescription,
});

/**
 * The buttons of an {@link Attachment}, clickable above its {@link AttachmentTrigger}
 */
export const AttachmentActions = themed<React.ComponentPropsWithoutRef<"div">>("AttachmentActions", {
    catalyst: CatalystAttachmentActions,
    atlantis: ConsoleAttachmentActions,
});

/**
 * An icon button within {@link AttachmentActions}
 */
export const AttachmentAction = themed<AttachmentActionProps>("AttachmentAction", {
    catalyst: CatalystAttachmentAction,
    atlantis: ConsoleAttachmentAction,
});

/**
 * An invisible layer making the whole {@link Attachment} clickable: a link with `href`, a download with
 * `onDownload`, a drop target and file picker with `onSelectFiles`, otherwise a button
 */
export const AttachmentTrigger = themed<AttachmentTriggerProps>("AttachmentTrigger", {
    catalyst: CatalystAttachmentTrigger,
    atlantis: ConsoleAttachmentTrigger,
});

/**
 * Several {@link Attachment}s side by side, wrapping
 */
export const AttachmentGroup = themed<React.ComponentPropsWithoutRef<"div">>("AttachmentGroup", {
    catalyst: CatalystAttachmentGroup,
    atlantis: ConsoleAttachmentGroup,
});
