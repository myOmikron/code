import * as Headless from "@headlessui/react";
import { ArrowDownTrayIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";
import React from "react";
import { TouchTarget } from "./button";
import { Link, LinkProps } from "./link";

/** The lifecycle state of an {@link Attachment} */
export type AttachmentState = "idle" | "uploading" | "processing" | "error" | "done";

/** The density of an {@link Attachment} */
export type AttachmentSize = "lg" | "md" | "sm";

/** The layout direction of an {@link Attachment} */
export type AttachmentOrientation = "horizontal" | "vertical";

const sizes: Record<AttachmentSize, string> = {
    lg: "gap-3 rounded-2xl text-base/6 has-data-[slot=attachment-content]:px-3 has-data-[slot=attachment-content]:py-2.5 has-data-[slot=attachment-media]:p-2.5",
    md: "gap-2 rounded-xl text-sm/5 has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2",
    sm: "gap-2.5 rounded-xl text-xs/4 has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5",
};

const orientations: Record<AttachmentOrientation, string> = {
    horizontal: "min-w-40 items-center",
    vertical: "w-24 flex-col has-data-[slot=attachment-content]:w-30",
};

/**
 * The properties for {@link Attachment}
 */
export type AttachmentProps = {
    /** The lifecycle state, controls border, media tint and loading animation. Defaults to `done`. */
    state?: AttachmentState;
    /** The density. Defaults to `md`. */
    size?: AttachmentSize;
    /** The layout direction. Defaults to `horizontal`. */
    orientation?: AttachmentOrientation;
    /** Whether the attachment is disabled: disables its trigger and actions and removes hover effects. Defaults to `false`. */
    disabled?: boolean;
} & React.ComponentPropsWithoutRef<"div">;

/** Whether the surrounding {@link Attachment} is disabled */
const AttachmentDisabledContext = React.createContext(false);

/**
 * A card representing a file, e.g. in an upload queue or attached to a message.
 *
 * @example
 * ```tsx
 * <Attachment state={"uploading"}>
 *     <AttachmentMedia progress={42}>
 *         <DocumentIcon />
 *     </AttachmentMedia>
 *     <AttachmentContent>
 *         <AttachmentTitle>report.pdf</AttachmentTitle>
 *         <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
 *     </AttachmentContent>
 *     <AttachmentActions>
 *         <AttachmentAction aria-label={t("accessibility.remove-file", { name })} onClick={remove}>
 *             <XMarkIcon />
 *         </AttachmentAction>
 *     </AttachmentActions>
 * </Attachment>
 * ```
 *
 * @see https://ui.shadcn.com/docs/components/attachment
 */
export function Attachment(props: AttachmentProps) {
    const { state = "done", size = "md", orientation = "horizontal", disabled = false, className, ...rest } = props;
    return (
        <AttachmentDisabledContext.Provider value={disabled}>
            <div
                data-slot={"attachment"}
                data-state={state}
                data-size={size}
                data-orientation={orientation}
                data-disabled={disabled ? "" : undefined}
                aria-disabled={disabled || undefined}
                {...rest}
                className={clsx(
                    className,
                    "group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap border transition-colors",
                    "border-zinc-950/10 bg-(--surface-card) text-zinc-950 dark:border-white/10 dark:text-white",
                    "has-[>[data-slot=attachment-trigger]:not([data-disabled])]:hover:bg-(--surface-muted)",
                    "has-[>[data-slot=attachment-trigger][data-focus]]:outline-2 has-[>[data-slot=attachment-trigger][data-focus]]:outline-offset-2 has-[>[data-slot=attachment-trigger][data-focus]]:outline-blue-500",
                    "data-[state=error]:border-red-500/30 data-[state=idle]:border-dashed dark:data-[state=error]:border-red-500/40",
                    "has-[>[data-slot=attachment-trigger][data-dragging]]:border-(--color-brand-600) has-[>[data-slot=attachment-trigger][data-dragging]]:bg-(--color-brand-600)/5",
                    "has-[>[data-slot=attachment-trigger][data-disabled]]:opacity-50 data-disabled:opacity-50",
                    sizes[size],
                    orientations[orientation],
                )}
            />
        </AttachmentDisabledContext.Provider>
    );
}

/**
 * The properties for {@link AttachmentMedia}
 */
export type AttachmentMediaProps = {
    /** Whether the media contains an icon or an image preview. Defaults to `icon`. */
    variant?: "icon" | "image";
    /**
     * Upload progress between 0 and 100, drawn as a ring along the edge of the media that follows the
     * {@link Attachment} state: dashed while `idle`, filling while `uploading`, orbiting while `processing`,
     * green once `done` and red on `error`. The value only matters while uploading or on error.
     * Without it, the ring is only shown while `processing`.
     */
    progress?: number;
} & React.ComponentPropsWithoutRef<"div">;

/**
 * A square slot for a file icon or an image preview of an {@link Attachment}. An image preview is dimmed until the
 * attachment is `done` or `idle`; the progress ring is drawn on top of it and stays undimmed.
 *
 * @example
 * ```tsx
 * <Attachment state={progress < 100 ? "uploading" : "done"}>
 *     <AttachmentMedia progress={progress}>
 *         <DocumentIcon />
 *     </AttachmentMedia>
 *     ...
 * </Attachment>
 * ```
 */
export function AttachmentMedia(props: AttachmentMediaProps) {
    const { variant = "icon", progress, className, children, ...rest } = props;
    return (
        <div
            data-slot={"attachment-media"}
            data-variant={variant}
            {...rest}
            className={clsx(
                className,
                "relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg",
                "bg-zinc-950/5 text-zinc-500 dark:bg-white/5 dark:text-zinc-400",
                "group-data-[size=lg]/attachment:w-12 group-data-[size=sm]/attachment:w-8",
                "group-data-[orientation=vertical]/attachment:w-full",
                "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=lg]/attachment:[&_svg:not([class*='size-'])]:size-5",
                "group-data-[state=error]/attachment:bg-red-500/10 group-data-[state=error]/attachment:text-red-600 dark:group-data-[state=error]/attachment:text-red-500",
                variant === "image" &&
                    "*:[img]:aspect-square *:[img]:w-full *:[img]:object-cover *:[img]:opacity-60 *:[img]:transition-opacity group-data-[state=done]/attachment:*:[img]:opacity-100 group-data-[state=idle]/attachment:*:[img]:opacity-100",
            )}
        >
            {children}
            <AttachmentProgressRing progress={progress} />
        </div>
    );
}

/** Where the progress ring starts, in its `pathLength` of 100: the top center of the media */
const RING_START = 10;

/** The properties for {@link AttachmentProgressRing} */
type AttachmentProgressRingProps = {
    /** Upload progress between 0 and 100; without it the ring is only shown while `processing` */
    progress: number | undefined;
};

/**
 * A rounded square ring along the edge of {@link AttachmentMedia}, filling clockwise from the top center.
 *
 * It stacks three rects: the track (dashed while idle, tinted by the state otherwise), the progress (fills while
 * uploading, closes once processing or done, stops where an error occurred) and, while processing, a segment
 * orbiting the closed ring, as the remaining duration is unknown. The geometry is set through CSS, so the 1px inset
 * and the corner radius stay fixed across all media sizes. The rect's path starts right after its top left corner,
 * so the dash is shifted by {@link RING_START} (the same offset the `attachment-orbit` keyframes start at).
 */
function AttachmentProgressRing(props: AttachmentProgressRingProps) {
    const progress = Math.min(Math.max(props.progress ?? 0, 0), 100);
    const rect = "[x:1px] [y:1px] [width:calc(100%_-_2px)] [height:calc(100%_-_2px)] [rx:7px]";

    return (
        <svg
            aria-hidden={"true"}
            className={clsx(
                "absolute inset-0 size-full overflow-visible",
                props.progress === undefined && "hidden group-data-[state=processing]/attachment:block",
            )}
        >
            <rect
                fill={"none"}
                strokeWidth={"2"}
                className={clsx(
                    rect,
                    "stroke-zinc-950/10 transition-[stroke] duration-300 dark:stroke-white/10",
                    "group-data-[state=idle]/attachment:stroke-zinc-400 group-data-[state=idle]/attachment:[stroke-dasharray:3_3] dark:group-data-[state=idle]/attachment:stroke-zinc-500",
                    "group-data-[state=processing]/attachment:stroke-(--color-brand-600)/20",
                    "group-data-[state=error]/attachment:stroke-red-500/20",
                )}
            />
            <rect
                fill={"none"}
                strokeWidth={"2"}
                strokeLinecap={"round"}
                pathLength={100}
                strokeDasharray={`${progress} ${100 - progress}`}
                strokeDashoffset={-RING_START}
                className={clsx(
                    rect,
                    "stroke-(--color-brand-600) transition-[stroke-dasharray,stroke,opacity] duration-300 ease-out motion-reduce:transition-none",
                    progress === 0 && "opacity-0",
                    "group-data-[state=idle]/attachment:opacity-0",
                    "group-data-[state=processing]/attachment:opacity-40 group-data-[state=processing]/attachment:[stroke-dasharray:100_0]",
                    "group-data-[state=done]/attachment:stroke-success group-data-[state=done]/attachment:opacity-100 group-data-[state=done]/attachment:[stroke-dasharray:100_0]",
                    "group-data-[state=error]/attachment:stroke-red-500",
                )}
            />
            <rect
                fill={"none"}
                strokeWidth={"2"}
                strokeLinecap={"round"}
                pathLength={100}
                strokeDasharray={"25 75"}
                className={clsx(
                    rect,
                    "hidden stroke-(--color-brand-600)",
                    "group-data-[state=processing]/attachment:animate-attachment-orbit group-data-[state=processing]/attachment:block motion-reduce:group-data-[state=processing]/attachment:hidden",
                )}
            />
        </svg>
    );
}

/**
 * The text block of an {@link Attachment}, holds {@link AttachmentTitle} and {@link AttachmentDescription}.
 */
export function AttachmentContent(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...rest } = props;
    return (
        <div
            data-slot={"attachment-content"}
            {...rest}
            className={clsx(className, "max-w-full min-w-0 flex-1 group-data-[orientation=vertical]/attachment:px-1")}
        />
    );
}

/**
 * The file name of an {@link Attachment}. Pulses while uploading, processing or downloading.
 */
export function AttachmentTitle(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...rest } = props;
    return (
        <span
            data-slot={"attachment-title"}
            {...rest}
            className={clsx(
                className,
                "block max-w-full min-w-0 truncate font-medium text-zinc-950 dark:text-white",
                "group-data-[state=processing]/attachment:animate-pulse group-data-[state=uploading]/attachment:animate-pulse",
                "group-has-[>[data-slot=attachment-trigger][data-downloading]]/attachment:animate-pulse",
            )}
        />
    );
}

/**
 * Secondary information of an {@link Attachment}, e.g. file type and size or an error message.
 */
export function AttachmentDescription(props: React.ComponentPropsWithoutRef<"span">) {
    const { className, ...rest } = props;
    return (
        <span
            data-slot={"attachment-description"}
            {...rest}
            className={clsx(
                className,
                "mt-0.5 block max-w-full min-w-0 truncate text-xs/4 text-zinc-500 group-data-[size=lg]/attachment:text-sm/5 dark:text-zinc-400",
                "group-data-[state=error]/attachment:text-red-600 dark:group-data-[state=error]/attachment:text-red-500",
            )}
        />
    );
}

/**
 * Container for {@link AttachmentAction}s. Sits above an {@link AttachmentTrigger}, so the actions stay clickable,
 * and is placed in the top right corner of vertical attachments.
 */
export function AttachmentActions(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...rest } = props;
    return (
        <div
            data-slot={"attachment-actions"}
            {...rest}
            className={clsx(
                className,
                "relative z-20 flex shrink-0 items-center",
                "group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1",
            )}
        />
    );
}

/**
 * The properties for {@link AttachmentAction}
 */
export type AttachmentActionProps = {
    /** Additional CSS classes */
    className?: string;
    /** The icon to display */
    children: React.ReactNode;
} & Omit<Headless.ButtonProps, "className" | "children">;

/**
 * A small icon button inside {@link AttachmentActions}, e.g. to remove or retry a file.
 *
 * Always set an `aria-label`, as the button only contains an icon.
 */
export function AttachmentAction(props: AttachmentActionProps) {
    const { className, children, disabled, ...rest } = props;
    const attachmentDisabled = React.useContext(AttachmentDisabledContext);
    return (
        <Headless.Button
            data-slot={"attachment-action"}
            type={"button"}
            {...rest}
            disabled={attachmentDisabled || disabled}
            className={clsx(
                className,
                "relative inline-flex size-6 items-center justify-center rounded-md text-zinc-500 transition-colors",
                "data-hover:bg-zinc-950/5 data-hover:text-zinc-950 dark:text-zinc-400 dark:data-hover:bg-white/10 dark:data-hover:text-white",
                "focus:not-data-focus:outline-hidden data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-500",
                "data-disabled:opacity-50",
                "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
            )}
        >
            <TouchTarget>{children}</TouchTarget>
        </Headless.Button>
    );
}

/**
 * The properties for {@link AttachmentTrigger}
 */
export type AttachmentTriggerProps = {
    /** Additional CSS classes */
    className?: string;
    /** Accessible content, usually visually hidden; prefer an `aria-label` */
    children?: React.ReactNode;
} & (
    | (Omit<LinkProps, "className" | "children" | "render"> & {
          /** Accessible name of the link, also kept by the button that replaces it while disabled */
          "aria-label"?: string;
      })
    | (Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href"> & {
          /** Whether `href` points outside the app, it is rendered as a plain anchor then */
          external: true;
          /** The external URL */
          href: string;
      })
    | ({
          /** Fetches and downloads the file when the attachment is clicked. Shows a download icon. */
          onDownload: () => void | Promise<void>;
          /** Not available when using onDownload */
          onClick?: never;
          /** Not available when using onDownload */
          onSelectFiles?: never;
      } & Omit<Headless.ButtonProps, "className" | "children" | "onClick">)
    | ({
          /**
           * Called with the files dropped onto the attachment or picked in the file dialog, which opens on click.
           * Files not matching `accept` are left out; it isn't called when none are left.
           */
          onSelectFiles: (files: File[]) => void;
          /**
           * Comma-separated file extensions and MIME types, e.g. `.pdf, image/*, application/json`,
           * like the [`accept` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file#accept).
           * Wildcards work for any MIME supertype (e.g. `application/*`), and `*\/*` matches everything.
           * Files with an unknown MIME type are always accepted.
           */
          accept?: string;
          /** Whether several files can be selected at once. Defaults to `false`. */
          multiple?: boolean;
          /** Not available when using onSelectFiles */
          onClick?: never;
          /** Not available when using onSelectFiles */
          onDownload?: never;
      } & Omit<Headless.ButtonProps, "className" | "children" | "onClick">)
    | (Omit<Headless.ButtonProps, "className" | "children"> & {
          /** Only available without onClick */
          onDownload?: never;
          /** Only available without onClick */
          onSelectFiles?: never;
      })
);

/**
 * An invisible overlay making the whole {@link Attachment} clickable, e.g. to open a preview or download the file.
 *
 * Renders a router link when `href` is set (a plain anchor with `external`), otherwise a button. With `onDownload`
 * a download icon is shown as well. With `onSelectFiles` the attachment becomes a drop target that opens a file
 * dialog on click. {@link AttachmentActions} stay clickable above it. Disabled together with the surrounding
 * {@link Attachment}; a disabled link is replaced by a disabled button, as links can't be disabled.
 *
 * @example
 * ```tsx
 * <Attachment>
 *     <AttachmentTrigger onDownload={downloadReport} aria-label={t("accessibility.download-report")} />
 *     ...
 * </Attachment>
 *
 * <Attachment state={"idle"}>
 *     <AttachmentTrigger onSelectFiles={upload} accept={".pdf"} aria-label={t("accessibility.select-pdf")} />
 *     ...
 * </Attachment>
 *
 * <Attachment>
 *     <AttachmentTrigger external href={file.url} target={"_blank"} aria-label={file.name} />
 *     ...
 * </Attachment>
 * ```
 */
export function AttachmentTrigger(props: AttachmentTriggerProps) {
    const { className, children, ...rest } = props;
    const disabled = React.useContext(AttachmentDisabledContext) || ("disabled" in rest && !!rest.disabled);
    const classes = clsx(
        className,
        "absolute inset-0 z-10 cursor-default focus:outline-hidden not-data-disabled:hover:cursor-pointer",
    );

    if ("onDownload" in rest && rest.onDownload !== undefined) {
        return (
            <AttachmentDownloadTrigger {...rest} onDownload={rest.onDownload} disabled={disabled} className={classes}>
                {children}
            </AttachmentDownloadTrigger>
        );
    }

    if ("onSelectFiles" in rest && rest.onSelectFiles !== undefined) {
        return (
            <AttachmentFileTrigger {...rest} onSelectFiles={rest.onSelectFiles} disabled={disabled} className={classes}>
                {children}
            </AttachmentFileTrigger>
        );
    }

    if ("href" in rest) {
        if (disabled) {
            return (
                <Headless.Button
                    data-slot={"attachment-trigger"}
                    type={"button"}
                    disabled
                    aria-label={rest["aria-label"]}
                    className={classes}
                >
                    {children}
                </Headless.Button>
            );
        }

        if ("external" in rest) {
            const { external: _external, ...anchor } = rest;
            return (
                <Headless.DataInteractive>
                    <a data-slot={"attachment-trigger"} {...anchor} className={classes}>
                        {children}
                    </a>
                </Headless.DataInteractive>
            );
        }

        return <Link data-slot={"attachment-trigger"} {...rest} className={classes} render={() => children} />;
    }

    return (
        <Headless.Button
            data-slot={"attachment-trigger"}
            type={"button"}
            {...rest}
            disabled={disabled}
            className={classes}
        >
            {children}
        </Headless.Button>
    );
}

/** The properties for {@link AttachmentDownloadTrigger} */
type AttachmentDownloadTriggerProps = {
    /** Fetches and downloads the file */
    onDownload: () => void | Promise<void>;
    /** The classes of the trigger overlay */
    className: string;
    /** Accessible content of the trigger */
    children?: React.ReactNode;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The button variant of {@link AttachmentTrigger} with a download icon at the end of the row. The icon turns into
 * a spinner and further clicks are ignored until `onDownload` settles; clicks on the icon pass through to the trigger.
 */
function AttachmentDownloadTrigger(props: AttachmentDownloadTriggerProps) {
    const { onDownload, ...button } = props;
    const [downloading, setDownloading] = React.useState(false);

    /** Runs `onDownload` unless a download is already in progress */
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
        "pointer-events-none order-last mr-1 size-4 shrink-0 self-center text-zinc-500 transition-colors dark:text-zinc-400",
        !props.disabled && "group-hover/attachment:text-zinc-950 dark:group-hover/attachment:text-white",
        "group-data-[size=lg]/attachment:size-5",
        "group-data-[orientation=vertical]/attachment:hidden",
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
                <svg
                    aria-hidden={"true"}
                    data-slot={"attachment-download-icon"}
                    viewBox={"0 0 24 24"}
                    fill={"none"}
                    className={clsx(icon, "animate-spin")}
                >
                    <circle
                        cx={"12"}
                        cy={"12"}
                        r={"10"}
                        stroke={"currentColor"}
                        strokeOpacity={"0.25"}
                        strokeWidth={"3"}
                    />
                    <path d={"M4 12a8 8 0 0 1 8-8"} stroke={"currentColor"} strokeWidth={"3"} strokeLinecap={"round"} />
                </svg>
            ) : (
                <ArrowDownTrayIcon aria-hidden={"true"} data-slot={"attachment-download-icon"} className={icon} />
            )}
        </>
    );
}

/** The properties for {@link AttachmentFileTrigger} */
type AttachmentFileTriggerProps = {
    /** Called with the accepted files */
    onSelectFiles: (files: File[]) => void;
    /** The accepted file types, see `accept` of {@link AttachmentTriggerProps} for the syntax */
    accept?: string;
    /** Whether several files can be selected at once */
    multiple?: boolean;
    /** The classes of the trigger overlay */
    className: string;
    /** Accessible content of the trigger */
    children?: React.ReactNode;
} & Omit<Headless.ButtonProps, "className" | "children" | "onClick">;

/**
 * The button variant of {@link AttachmentTrigger} opening a file dialog, which also accepts dropped files. The
 * hidden input is reset after every pick, so the same file can be selected again.
 */
function AttachmentFileTrigger(props: AttachmentFileTriggerProps) {
    const { onSelectFiles, accept, multiple = false, disabled, ...button } = props;
    const input = React.useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = React.useState(false);

    /**
     * Passes the accepted files on, only the first one unless `multiple` is set
     *
     * @param list the dropped or picked files
     */
    const select = (list: FileList | null) => {
        const files = acceptedFiles(Array.from(list ?? []), accept);
        if (files.length === 0) return;
        onSelectFiles(multiple ? files : files.slice(0, 1));
    };

    /**
     * Allows dropping files, the browser would open them otherwise
     *
     * @param e the drag event
     */
    const dragOver = (e: React.DragEvent) => {
        if (disabled || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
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
                onDrop={(e: React.DragEvent) => {
                    e.preventDefault();
                    setDragging(false);
                    if (!disabled) select(e.dataTransfer.files);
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
                onChange={(e) => {
                    select(e.target.files);
                    e.target.value = "";
                }}
            />
        </>
    );
}

/**
 * The files that match an `accept` list, see `accept` of {@link AttachmentTriggerProps} for the syntax.
 * The file dialog filters by itself, dropped files need to be checked here.
 * Files with an unknown (empty) type are always accepted, as the browser couldn't determine it.
 *
 * @param files the files to check
 * @param accept the accepted file types, everything is accepted when empty
 * @returns the accepted files, in their original order
 */
function acceptedFiles(files: File[], accept: string | undefined): File[] {
    if (!accept) return files;
    const tokens = accept
        .split(",")
        .map((token) => token.trim().toLowerCase())
        .filter((token) => token !== "");
    return files.filter((file) => {
        const name = file.name.toLowerCase();
        const type = file.type.toLowerCase();
        if (type === "") return true;
        return tokens.some((token) => {
            if (token === "*/*") return true;
            if (token.startsWith(".")) return name.endsWith(token);
            if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
            return type === token;
        });
    });
}

/**
 * A horizontally scrolling row of {@link Attachment}s with snap points and a hidden scrollbar.
 */
export function AttachmentGroup(props: React.ComponentPropsWithoutRef<"div">) {
    const { className, ...rest } = props;
    return (
        <div
            data-slot={"attachment-group"}
            {...rest}
            className={clsx(
                className,
                "flex min-w-0 snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain py-1",
                "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                "*:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start",
            )}
        />
    );
}
