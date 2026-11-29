import React from "react";
import clsx from "clsx";
import * as Headless from "@headlessui/react";
import { Link as RouterLink, type LinkProps as RouterLinkProps } from "@tanstack/react-router";
import { ArrowDownTrayIcon } from "@heroicons/react/16/solid";
import { Ring } from "./ring.tsx";
import { CUT, CUT_INNER, FOCUS } from "./shape.ts";

/**
 * Where an {@link Attachment} is in its life
 *
 * - `idle`: waiting, or a drop target, framed in dashes
 * - `uploading`: on its way, the media's gate dials one chevron after the other
 * - `processing`: uploaded, the server is still at it, the gate spins
 * - `error`: failed, framed red
 * - `done`: there
 */
export type AttachmentState = "idle" | "uploading" | "processing" | "error" | "done";

/**
 * How dense an {@link Attachment} is
 */
export type AttachmentSize = "lg" | "md" | "sm";

/**
 * Which way an {@link Attachment} lays out its parts
 */
export type AttachmentOrientation = "horizontal" | "vertical";

/**
 * What the parts of an {@link Attachment} need to know of it
 */
type AttachmentContextType = {
    /** Where it is in its life */
    state: AttachmentState;
    /** Its trigger and actions can't be used */
    disabled: boolean;
};

const AttachmentContext = React.createContext<AttachmentContextType>({ state: "done", disabled: false });

const FRAMES: Record<AttachmentState, string> = {
    idle: "bg-[repeating-linear-gradient(45deg,var(--color-atl-line)_0_4px,transparent_4px_8px)]",
    uploading: "bg-atl-frame",
    processing: "bg-atl-frame",
    error: "bg-atl-alert",
    done: "bg-atl-edge",
};

const SIZES: Record<AttachmentSize, string> = {
    lg: "gap-3 text-base/6 has-data-[slot=attachment-content]:px-3 has-data-[slot=attachment-content]:py-2.5 has-data-[slot=attachment-media]:p-2.5",
    md: "gap-2.5 text-sm/5 has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2",
    sm: "gap-2 text-xs/4 has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5",
};

/**
 * The properties for {@link Attachment}
 */
export type AttachmentProps = {
    /** Where it is in its life, it sets the frame, the media's tint and the gate; `done` by default */
    state?: AttachmentState;
    /** How dense it is, `md` by default */
    size?: AttachmentSize;
    /** Media beside the text, or above it as a card; `horizontal` by default */
    orientation?: AttachmentOrientation;
    /** Its trigger and actions can't be used */
    disabled?: boolean;
} & React.ComponentPropsWithoutRef<"div">;

/**
 * A file on the console, in an upload queue or attached to an entry: media, name, a line about it, actions
 *
 * A chamfered frame whose colour tells the state: dashed while idle, teal while it uploads or is
 * processed, red when it failed. An {@link AttachmentTrigger} makes the whole frame tappable; focus
 * lights the frame cyan, an outline would be cut off by the chamfer.
 *
 * @example
 * ```tsx
 * <Attachment state={"uploading"}>
 *   <AttachmentMedia progress={42}>
 *     <DocumentIcon />
 *   </AttachmentMedia>
 *   <AttachmentContent>
 *     <AttachmentTitle>grundriss.pdf</AttachmentTitle>
 *     <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
 *   </AttachmentContent>
 *   <AttachmentActions>
 *     <AttachmentAction aria-label={"Remove grundriss.pdf"} onClick={remove}>
 *       <XMarkIcon />
 *     </AttachmentAction>
 *   </AttachmentActions>
 * </Attachment>
 * ```
 */
export function Attachment(props: AttachmentProps) {
    const {
        state = "done",
        size = "md",
        orientation = "horizontal",
        disabled = false,
        className,
        children,
        ...other
    } = props;
    const cut = size === "sm" ? "sm" : "md";

    return (
        <AttachmentContext.Provider value={{ state, disabled }}>
            <div
                data-slot={"attachment"}
                data-state={state}
                data-size={size}
                data-orientation={orientation}
                data-disabled={disabled ? "" : undefined}
                aria-disabled={disabled || undefined}
                {...other}
                className={clsx(
                    className,
                    CUT[cut],
                    FRAMES[state],
                    "group/attachment flex max-w-full min-w-0 shrink-0 flex-col p-px transition-colors duration-150",
                    orientation === "horizontal" ? "w-fit min-w-40" : "w-24 has-data-[slot=attachment-content]:w-30",
                    "has-[[data-slot=attachment-trigger][data-hover]]:bg-atl-frame has-[[data-slot=attachment-trigger][data-hover]]:bg-none",
                    "has-[[data-slot=attachment-trigger][data-dragging]]:bg-atl-cyan has-[[data-slot=attachment-trigger][data-dragging]]:bg-none",
                    "has-[[data-slot=attachment-trigger][data-focus]]:bg-atl-cyan has-[[data-slot=attachment-trigger][data-focus]]:bg-none",
                    "has-[[data-slot=attachment-trigger]:focus-visible]:bg-atl-cyan has-[[data-slot=attachment-trigger]:focus-visible]:bg-none",
                    "has-[[data-slot=attachment-trigger][data-disabled]]:opacity-40 data-disabled:opacity-40",
                )}
            >
                <div
                    className={clsx(
                        CUT_INNER[cut],
                        SIZES[size],
                        "bg-atl-tile text-atl-ink relative flex min-w-0 grow transition-colors duration-150",
                        orientation === "horizontal" ? "flex-wrap items-center" : "flex-col",
                        "has-[>[data-slot=attachment-trigger][data-hover]]:bg-atl-wash",
                        "has-[>[data-slot=attachment-trigger][data-dragging]]:bg-atl-wash",
                        "has-[>[data-slot=attachment-trigger][data-active]]:bg-atl-wash-high",
                    )}
                >
                    {children}
                </div>
            </div>
        </AttachmentContext.Provider>
    );
}

/**
 * The properties for {@link AttachmentMedia}
 */
export type AttachmentMediaProps = {
    /** An icon drawn in the current text colour, or an `img` preview; `icon` by default */
    variant?: "icon" | "image";
    /**
     * How far the upload is, from 0 to 100, lit as the gate's chevrons over the media while the
     * {@link Attachment} is `uploading`. While it is `processing` the gate spins with every chevron
     * lit, with or without a progress.
     */
    progress?: number;
} & React.ComponentPropsWithoutRef<"div">;

/**
 * A square cell for a file's icon or a preview image in an {@link Attachment}
 *
 * While the file is on its way a Pegasus gate covers it: it dials one chevron per ninth of the
 * upload, then spins while the server processes the file. A preview stays dimmed until it is done.
 */
export function AttachmentMedia(props: AttachmentMediaProps) {
    const { variant = "icon", progress, className, children, ...other } = props;
    const { state } = React.useContext(AttachmentContext);
    const uploading = state === "uploading" && progress !== undefined;
    const busy = uploading || state === "processing";
    const chevrons = uploading ? Math.floor((Math.min(Math.max(progress, 0), 100) / 100) * 9) : 9;

    return (
        <div
            data-slot={"attachment-media"}
            data-variant={variant}
            {...other}
            className={clsx(
                className,
                "border-atl-line bg-atl-void text-atl-frame relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden border",
                "group-data-[size=lg]/attachment:w-12 group-data-[size=sm]/attachment:w-8",
                "group-data-[orientation=vertical]/attachment:w-full",
                "[&_svg]:pointer-events-none [&>svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&>svg:not([class*='size-'])]:size-6 group-data-[size=lg]/attachment:[&>svg:not([class*='size-'])]:size-5",
                "group-data-[state=error]/attachment:border-atl-alert group-data-[state=error]/attachment:bg-atl-alert-wash group-data-[state=error]/attachment:text-atl-alert",
                variant === "image" &&
                    "*:[img]:size-full *:[img]:object-cover *:[img]:opacity-50 *:[img]:transition-opacity *:[img]:duration-300 group-data-[state=done]/attachment:*:[img]:opacity-100 group-data-[state=idle]/attachment:*:[img]:opacity-100",
            )}
        >
            {children}
            {busy && (
                <span className={"bg-atl-void/60 absolute inset-0 flex items-center justify-center"}>
                    <Ring chevrons={chevrons} spinning={state === "processing"} className={"size-[92%]"} />
                </span>
            )}
        </div>
    );
}

/**
 * The text of an {@link Attachment}, an {@link AttachmentTitle} over an {@link AttachmentDescription}
 */
export function AttachmentContent(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;

    return (
        <div
            data-slot={"attachment-content"}
            {...other}
            className={clsx(className, "max-w-full min-w-0 flex-1 group-data-[orientation=vertical]/attachment:px-1")}
        />
    );
}

/**
 * The file's name, it breathes while the file uploads, is processed or downloads
 *
 * It stands still under reduced motion.
 */
export function AttachmentTitle(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;

    return (
        <span
            data-slot={"attachment-title"}
            {...other}
            className={clsx(
                className,
                "text-atl-ink block max-w-full min-w-0 truncate",
                "motion-safe:group-data-[state=processing]/attachment:animate-atl-breathe motion-safe:group-data-[state=uploading]/attachment:animate-atl-breathe",
                "motion-safe:group-has-[[data-slot=attachment-trigger][data-downloading]]/attachment:animate-atl-breathe",
            )}
        />
    );
}

/**
 * A line about the file below its {@link AttachmentTitle}: type and size, the progress, what failed
 */
export function AttachmentDescription(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...other } = props;

    return (
        <span
            data-slot={"attachment-description"}
            {...other}
            className={clsx(
                className,
                "text-atl-mute mt-0.5 block max-w-full min-w-0 truncate text-xs/4 group-data-[size=lg]/attachment:text-sm/5",
                "group-data-[state=error]/attachment:text-atl-alert",
            )}
        />
    );
}

/**
 * The {@link AttachmentAction}s of an {@link Attachment}, at the end of the row or, upright, in the
 * media's top right corner
 */
export function AttachmentActions(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;

    return (
        <div
            data-slot={"attachment-actions"}
            {...other}
            className={clsx(
                className,
                "relative z-20 flex shrink-0 items-center gap-1",
                "group-data-[orientation=vertical]/attachment:bg-atl-void/80 group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-2.5 group-data-[orientation=vertical]/attachment:right-2.5",
            )}
        />
    );
}

/**
 * The properties for {@link AttachmentAction}
 */
export type AttachmentActionProps = {
    /** Additional classes */
    className?: string;
    /** The icon */
    children: React.ReactNode;
} & Omit<Headless.ButtonProps, "className" | "children">;

/**
 * A small square icon button in {@link AttachmentActions}, to remove a file or try again
 *
 * It only shows an icon, so give it an `aria-label`. Its touch target is 44px below `sm`.
 */
export function AttachmentAction(props: AttachmentActionProps) {
    const { className, children, disabled, ...other } = props;
    const attachment = React.useContext(AttachmentContext);

    return (
        <Headless.Button
            data-slot={"attachment-action"}
            type={"button"}
            {...other}
            disabled={attachment.disabled || disabled}
            className={clsx(
                className,
                FOCUS,
                "text-atl-mute relative inline-flex size-7 cursor-pointer items-center justify-center transition-colors duration-150 sm:size-6",
                "after:absolute after:-inset-2 sm:after:hidden",
                "data-hover:bg-atl-wash data-hover:text-atl-ink data-active:bg-atl-wash-high data-active:text-atl-cyan",
                "data-disabled:cursor-default data-disabled:opacity-40",
                "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
            )}
        >
            {children}
        </Headless.Button>
    );
}

/**
 * The properties of an {@link AttachmentTrigger} that leads to a route
 */
type AttachmentTriggerLinkProps = {
    /** The route the attachment leads to, a preview */
    to: RouterLinkProps["to"];
    /** The route's path parameters */
    params?: RouterLinkProps["params"];
    /** The route's search parameters */
    search?: RouterLinkProps["search"];
    /** Not available on a link */
    disabled?: never;
} & Omit<React.ComponentPropsWithoutRef<"a">, "className" | "children" | "href">;

/**
 * The properties of an {@link AttachmentTrigger} that downloads the file
 */
type AttachmentTriggerDownloadProps = {
    /** Fetches and saves the file when the attachment is tapped, a download icon shows at its end */
    onDownload: () => void | Promise<void>;
    /** Not available with `onDownload` */
    onClick?: never;
    /** Not available with `onDownload` */
    onSelectFiles?: never;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The properties of an {@link AttachmentTrigger} that picks files
 */
type AttachmentTriggerFilesProps = {
    /**
     * Called with the files dropped on the attachment or picked in the file dialog, which a tap opens
     *
     * Files that don't match `accept` are left out; it isn't called when none are left.
     */
    onSelectFiles: (files: File[]) => void;
    /**
     * File extensions and MIME types, separated by commas, `.pdf, image/*`, as in the file input's
     * `accept`. `*\/*` matches everything, and a file of unknown type is always accepted.
     */
    accept?: string;
    /** Several files can be picked at once */
    multiple?: boolean;
    /** Not available with `onSelectFiles` */
    onClick?: never;
    /** Not available with `onSelectFiles` */
    onDownload?: never;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The properties of an {@link AttachmentTrigger} that is a plain button
 */
type AttachmentTriggerButtonProps = {
    /** Only available without `onClick` */
    onDownload?: never;
    /** Only available without `onClick` */
    onSelectFiles?: never;
} & Omit<Headless.ButtonProps, "className" | "children">;

/**
 * The properties for {@link AttachmentTrigger}
 */
export type AttachmentTriggerProps = {
    /** Additional classes */
    className?: string;
    /** Content for assistive technology, usually none and an `aria-label` instead */
    children?: React.ReactNode;
} & (
    | AttachmentTriggerLinkProps
    | AttachmentTriggerDownloadProps
    | AttachmentTriggerFilesProps
    | AttachmentTriggerButtonProps
);

/**
 * An invisible layer over the whole {@link Attachment} that makes it tappable: to a preview, to
 * download the file, to pick files
 *
 * With `to` it is a router link, otherwise a button. `onDownload` shows a download icon, and the
 * gate ring while the download runs. `onSelectFiles` makes the attachment a drop target that opens
 * the file dialog on a tap; files dragged over it light the frame cyan. The {@link AttachmentActions}
 * stay tappable above it. It is disabled with its attachment.
 *
 * @example
 * ```tsx
 * <Attachment state={"idle"}>
 *   <AttachmentTrigger onSelectFiles={upload} accept={".pdf"} aria-label={"Pick a PDF"} />
 *   ...
 * </Attachment>
 * ```
 */
export function AttachmentTrigger(props: AttachmentTriggerProps) {
    const { className, ...other } = props;
    const disabled = React.useContext(AttachmentContext).disabled || ("disabled" in other && !!other.disabled);
    const classes = clsx(className, "absolute inset-0 z-10 cursor-pointer outline-none data-disabled:cursor-default");

    if ("onDownload" in other && other.onDownload !== undefined) {
        return <DownloadTrigger {...other} onDownload={other.onDownload} disabled={disabled} className={classes} />;
    }

    if ("onSelectFiles" in other && other.onSelectFiles !== undefined) {
        return <FilesTrigger {...other} onSelectFiles={other.onSelectFiles} disabled={disabled} className={classes} />;
    }

    if ("to" in other && other.to !== undefined) {
        if (disabled) {
            return (
                <Headless.Button
                    data-slot={"attachment-trigger"}
                    type={"button"}
                    disabled={true}
                    aria-label={other["aria-label"]}
                    className={classes}
                />
            );
        }
        return (
            <Headless.DataInteractive>
                <RouterLink data-slot={"attachment-trigger"} preload={"intent"} {...other} className={classes} />
            </Headless.DataInteractive>
        );
    }

    return (
        <Headless.Button
            data-slot={"attachment-trigger"}
            type={"button"}
            {...(other as AttachmentTriggerButtonProps)}
            disabled={disabled}
            className={classes}
        />
    );
}

/**
 * The properties for {@link DownloadTrigger}
 */
type DownloadTriggerProps = {
    /** Fetches and saves the file */
    onDownload: () => void | Promise<void>;
    /** The classes of the layer */
    className: string;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The {@link AttachmentTrigger} that downloads: a download icon at the end of the row, the gate ring
 * in its place while `onDownload` runs, taps in the meantime are ignored
 */
function DownloadTrigger(props: DownloadTriggerProps) {
    const { onDownload, ...button } = props;
    const [downloading, setDownloading] = React.useState(false);

    /** Runs `onDownload` unless a download is already running */
    const download = async () => {
        if (downloading) return;
        setDownloading(true);
        try {
            await onDownload();
        } finally {
            setDownloading(false);
        }
    };

    const icon = clsx(
        "pointer-events-none order-last mr-1 size-4 shrink-0 self-center",
        "group-data-[size=lg]/attachment:size-5 group-data-[orientation=vertical]/attachment:hidden",
    );

    return (
        <>
            <Headless.Button
                data-slot={"attachment-trigger"}
                data-downloading={downloading ? "" : undefined}
                aria-busy={downloading}
                type={"button"}
                {...button}
                onClick={download}
                className={clsx(button.className, "data-downloading:cursor-progress")}
            />
            {downloading ? (
                <span data-slot={"attachment-download-icon"} className={icon}>
                    <Ring spinning={true} className={"size-full"} />
                </span>
            ) : (
                <ArrowDownTrayIcon
                    aria-hidden={"true"}
                    data-slot={"attachment-download-icon"}
                    className={clsx(
                        icon,
                        "text-atl-frame transition-colors duration-150",
                        !props.disabled &&
                            "group-has-[[data-slot=attachment-trigger][data-hover]]/attachment:text-atl-cyan",
                    )}
                />
            )}
        </>
    );
}

/**
 * The properties for {@link FilesTrigger}
 */
type FilesTriggerProps = {
    /** Called with the accepted files */
    onSelectFiles: (files: File[]) => void;
    /** The accepted file types, see {@link AttachmentTriggerFilesProps.accept} */
    accept?: string;
    /** Several files can be picked at once */
    multiple?: boolean;
    /** The classes of the layer */
    className: string;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The {@link AttachmentTrigger} that picks files: a tap opens the file dialog, files can be dropped on it
 */
function FilesTrigger(props: FilesTriggerProps) {
    const { onSelectFiles, accept, multiple = false, disabled, ...button } = props;
    const input = React.useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = React.useState(false);

    /**
     * Hands on the accepted files, only the first one without `multiple`
     *
     * @param list - the dropped or picked files
     */
    const select = (list: FileList | null) => {
        const files = Array.from(list ?? []).filter((file) => matchesAccept(file, accept));
        if (files.length === 0) return;
        onSelectFiles(multiple ? files : files.slice(0, 1));
    };

    /**
     * Lets files be dropped, the browser would open them otherwise
     *
     * @param event - the drag over the layer
     */
    const dragOver = (event: React.DragEvent) => {
        if (disabled || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setDragging(true);
    };

    return (
        <>
            <Headless.Button
                data-slot={"attachment-trigger"}
                data-dragging={dragging ? "" : undefined}
                type={"button"}
                disabled={disabled}
                {...button}
                onClick={() => input.current?.click()}
                onDragEnter={dragOver}
                onDragOver={dragOver}
                onDragLeave={() => setDragging(false)}
                onDrop={(event: React.DragEvent) => {
                    event.preventDefault();
                    setDragging(false);
                    if (!disabled) select(event.dataTransfer.files);
                }}
            />
            <input
                ref={input}
                type={"file"}
                accept={accept}
                multiple={multiple}
                disabled={disabled}
                tabIndex={-1}
                aria-hidden={"true"}
                className={"hidden"}
                onChange={(event) => {
                    select(event.target.files);
                    event.target.value = "";
                }}
            />
        </>
    );
}

/**
 * Whether a file matches an `accept` list, see {@link AttachmentTriggerFilesProps.accept}
 *
 * The file dialog filters on its own, dropped files are checked here. A file whose type the browser
 * couldn't tell is accepted.
 *
 * @param file - the file
 * @param accept - the accepted types, everything when empty
 * @returns whether the file is accepted
 */
function matchesAccept(file: File, accept: string | undefined) {
    if (!accept) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    if (type === "") return true;
    return accept
        .split(",")
        .map((token) => token.trim().toLowerCase())
        .some((token) => {
            if (token === "*/*") return true;
            if (token.startsWith(".")) return name.endsWith(token);
            if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
            return token !== "" && type === token;
        });
}

/**
 * A row of {@link Attachment}s that scrolls sideways and snaps to each, without dragging the page along
 */
export function AttachmentGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...other } = props;

    return (
        <div
            data-slot={"attachment-group"}
            {...other}
            className={clsx(
                className,
                "flex min-w-0 snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain py-1",
                "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                "*:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start",
            )}
        />
    );
}
