import { ArrowDownTrayIcon, ArrowUturnLeftIcon } from "@heroicons/react/20/solid";
import {
    Button,
    Description,
    Dialog,
    DialogActions,
    DialogBody,
    DialogDescription,
    DialogTitle,
    Field,
    Fieldset,
    Input,
    Label,
    Legend,
    Listbox,
    ListboxLabel,
    ListboxOption,
    Switch,
    SwitchField,
} from "components";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InlineError } from "src/components/inline-error";
import { ScanDebugLog } from "src/components/scan-debug-log";
import type { FrameReadout } from "src/scanner/scan-readout";
import {
    changedSettings,
    sanitizeTuning,
    settingDefault,
    settingSpec,
    settingValue,
    withSetting,
} from "src/scanner/scanner-tuning";
import type { ScannerTuning, SettingPath, SettingSpec, TuningGroup, TuningKey } from "src/scanner/scanner-tuning";

/**
 * The properties for {@link ScanDebugPanel}
 */
export type ScanDebugPanelProps = {
    open: boolean;
    onClose: () => void;
    tuning: ScannerTuning;
    onChange: (tuning: ScannerTuning) => void;
    /** The recent frames, oldest first */
    log: FrameReadout[];
    /** Downloads the last frame with its readout and the settings */
    onSaveFrame: () => Promise<void>;
};

/** One setting as the panel shows it. */
type Row = { path: SettingPath; label: string; description?: string };

/**
 * Names one setting for the panel
 *
 * @param group the setting's group
 * @param key the setting
 * @param label what the panel calls it
 * @param description what it does, when the label does not say
 * @returns the row
 */
function row<G extends TuningGroup>(group: G, key: TuningKey<G>, label: string, description?: string): Row {
    return { path: { group, key } as SettingPath, label, description };
}

/**
 * A number field that commits on leaving it, so typing through an out-of-range value is possible
 *
 * @returns the field
 */
function NumberInput({
    value,
    spec,
    label,
    onCommit,
}: {
    value: number;
    spec: Extract<SettingSpec, { kind: "number" }>;
    label: string;
    onCommit: (value: number) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    const commit = () => {
        if (draft === null) return;
        const parsed = Number(draft.replace(",", "."));
        if (draft.trim() !== "" && Number.isFinite(parsed)) onCommit(parsed);
        setDraft(null);
    };
    return (
        <Input
            type={"number"}
            inputMode={"decimal"}
            aria-label={label}
            min={spec.min}
            max={spec.max}
            step={spec.step}
            value={draft ?? String(value)}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
            }}
        />
    );
}

/**
 * The Admin debug mode of the live scanner: every check and threshold, switchable on the phone, and
 * a log of what the recent frames did with them.
 *
 * Settings apply from the next frame and are kept on this device only.
 *
 * @returns the dialog
 */
export function ScanDebugPanel({ open, onClose, tuning, onChange, log, onSaveFrame }: ScanDebugPanelProps) {
    const [t] = useTranslation("scan");
    const [tg] = useTranslation();
    const [view, setView] = useState<"settings" | "log">("settings");
    const [saving, setSaving] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const changed = changedSettings(tuning);

    const choices: Record<string, string> = {
        printing: t("label.tuning-key-printing"),
        name: t("label.tuning-key-name"),
        off: t("label.off"),
        on: t("label.on"),
        hint: t("label.tuning-mode-hint"),
        refuse: t("label.tuning-mode-refuse"),
        auto: t("label.tuning-mode-auto"),
    };

    const sections: { title: string; rows: Row[] }[] = [
        {
            title: t("heading.tuning-gate"),
            rows: [
                row("gate", "moving", t("label.tuning-moving")),
                row("gate", "maxMotion", t("label.tuning-max-motion")),
                row(
                    "gate",
                    "motionPerTime",
                    t("label.tuning-motion-per-time"),
                    t("description.tuning-motion-per-time"),
                ),
                row("gate", "motionReferenceMs", t("label.tuning-motion-reference")),
                row("gate", "blurred", t("label.tuning-blurred")),
                row("gate", "minSharpness", t("label.tuning-min-sharpness")),
                row("gate", "relativeSharpness", t("label.tuning-relative-sharpness")),
                row("gate", "closer", t("label.tuning-closer")),
                row("gate", "minArea", t("label.tuning-min-area")),
                row("gate", "tilted", t("label.tuning-tilted")),
                row("gate", "minSymmetry", t("label.tuning-min-symmetry")),
                row("gate", "minAspect", t("label.tuning-min-aspect")),
                row("gate", "glare", t("label.tuning-glare")),
                row("gate", "maxClipped", t("label.tuning-max-clipped")),
                row("gate", "dark", t("label.tuning-dark")),
                row("gate", "minMean", t("label.tuning-min-mean")),
                row("gate", "absentFrames", t("label.tuning-gate-absent")),
                row("gate", "newPresentationMotion", t("label.tuning-new-presentation")),
                row("gate", "peakDecay", t("label.tuning-peak-decay")),
            ],
        },
        {
            title: t("heading.tuning-agreement"),
            rows: [
                row("agreement", "key", t("label.tuning-key"), t("description.tuning-key")),
                row("agreement", "window", t("label.tuning-window")),
                row("agreement", "hits", t("label.tuning-hits")),
            ],
        },
        {
            title: t("heading.tuning-ocr"),
            rows: [
                row("ocr", "mode", t("label.tuning-ocr"), t("description.tuning-ocr-mode")),
                row("ocr", "fuzzy", t("label.tuning-fuzzy")),
                row("ocr", "maxEdits", t("label.tuning-max-edits")),
                row("ocr", "sightOnFuzzy", t("label.tuning-sight-on-fuzzy"), t("description.tuning-sight-on-fuzzy")),
                row("ocr", "budgetMs", t("label.tuning-ocr-budget")),
                row("ocr", "scriptPatience", t("label.tuning-script-patience")),
            ],
        },
        {
            title: t("heading.tuning-verification"),
            rows: [
                row("verification", "prefetch", t("label.tuning-prefetch"), t("description.tuning-prefetch")),
                row("verification", "minAcceptInliers", t("label.tuning-min-accept")),
                row("verification", "minTieInliers", t("label.tuning-min-tie")),
                row("verification", "tieRatio", t("label.tuning-tie-ratio")),
                row("verification", "shortlist", t("label.tuning-shortlist")),
                row("verification", "namedCandidates", t("label.tuning-named-candidates")),
                row("verification", "namedWithoutModel", t("label.tuning-named-without-model")),
            ],
        },
        {
            title: t("heading.tuning-detection"),
            rows: [
                row("detection", "quickPass", t("label.tuning-quick-pass")),
                row("detection", "frameSpanFraction", t("label.tuning-frame-span")),
                row("detection", "guideMargin", t("label.tuning-guide-margin")),
                row("detection", "guideHeight", t("label.tuning-guide-height")),
                row("detection", "workingSize", t("label.tuning-working-size")),
            ],
        },
        {
            title: t("heading.tuning-display"),
            rows: [
                row("display", "readout", t("label.tuning-readout")),
                row("display", "hideStaleQuad", t("label.tuning-hide-stale-quad")),
                row("display", "staleQuadMs", t("label.tuning-stale-quad")),
                row("display", "previewWins", t("label.tuning-preview-wins")),
                row("display", "hintDwellMs", t("label.tuning-hint-dwell")),
                row("display", "hintConfirmations", t("label.tuning-hint-confirmations")),
                row("display", "hintDelayMs", t("label.tuning-hint-delay"), t("description.tuning-hint-delay")),
            ],
        },
        {
            title: t("heading.tuning-capture"),
            rows: [row("capture", "absentFrames", t("label.tuning-capture-absent"))],
        },
        {
            title: t("heading.tuning-pacing"),
            rows: [
                row(
                    "pacing",
                    "searchingMs",
                    t("label.tuning-searching-pause"),
                    t("description.tuning-searching-pause"),
                ),
                row("pacing", "idleMs", t("label.tuning-idle-pause")),
            ],
        },
    ];

    /**
     * A value as the panel prints it
     *
     * @param value the setting's value
     * @returns the text
     */
    const shown = (value: unknown): string =>
        typeof value === "boolean"
            ? value
                ? t("label.on")
                : t("label.off")
            : typeof value === "string"
              ? (choices[value] ?? value)
              : String(value);

    /**
     * One setting with its control, its default and its reset
     *
     * @param setting the row
     * @returns the row's element
     */
    const render = (setting: Row) => {
        const spec = settingSpec(setting.path);
        const value = settingValue(tuning, setting.path);
        const fallback = settingDefault(setting.path);
        const differs = value !== fallback;
        const set = (next: unknown) => onChange(withSetting(tuning, setting.path, next));
        const note = [t("label.setting-default", { value: shown(fallback) }), setting.description]
            .filter(Boolean)
            .join(" · ");
        const name = (
            <Label>
                {setting.label}
                {differs ? (
                    <span className="ml-2 inline-block size-2 rounded-full bg-amber-500 dark:bg-amber-400" />
                ) : null}
            </Label>
        );

        return (
            <div key={`${setting.path.group}.${setting.path.key}`} className="flex items-start gap-2 py-3">
                <div className="min-w-0 flex-1">
                    {spec.kind === "boolean" ? (
                        <SwitchField>
                            {name}
                            <Description>{note}</Description>
                            <Switch color={"lime"} checked={value === true} onChange={(checked) => set(checked)} />
                        </SwitchField>
                    ) : spec.kind === "choice" ? (
                        <Field>
                            {name}
                            <Listbox<string> value={String(value)} onChange={(next) => set(next)}>
                                {spec.options.map((option) => (
                                    <ListboxOption key={option} value={option}>
                                        <ListboxLabel>{choices[option] ?? option}</ListboxLabel>
                                    </ListboxOption>
                                ))}
                            </Listbox>
                            <Description>{note}</Description>
                        </Field>
                    ) : (
                        <Field>
                            {name}
                            <NumberInput value={Number(value)} spec={spec} label={setting.label} onCommit={set} />
                            <Description>{note}</Description>
                        </Field>
                    )}
                </div>
                <Button
                    plain
                    aria-label={t("accessibility.reset-setting", { setting: setting.label })}
                    disabled={!differs}
                    onClick={() => set(fallback)}
                    className={differs ? undefined : "invisible"}
                >
                    <ArrowUturnLeftIcon />
                </Button>
            </div>
        );
    };

    const save = async () => {
        setSaving(true);
        setSaveFailed(false);
        try {
            await onSaveFrame();
        } catch {
            setSaveFailed(true);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} size={"2xl"}>
            <DialogTitle>{t("heading.debug")}</DialogTitle>
            <DialogDescription>{t("description.debug")}</DialogDescription>
            <DialogBody>
                <div className="mb-4 flex gap-2">
                    {(["settings", "log"] as const).map((tab) => {
                        const label = tab === "settings" ? t("button.debug-settings") : t("button.debug-log");
                        return tab === view ? (
                            <Button key={tab} aria-pressed={true} onClick={() => setView(tab)}>
                                {label}
                            </Button>
                        ) : (
                            <Button key={tab} outline aria-pressed={false} onClick={() => setView(tab)}>
                                {label}
                            </Button>
                        );
                    })}
                </div>

                {view === "settings" ? (
                    <div className="flex flex-col gap-8">
                        {sections.map((section) => (
                            <Fieldset key={section.title}>
                                <Legend>{section.title}</Legend>
                                <div className="mt-2 divide-y divide-zinc-950/5 dark:divide-white/5">
                                    {section.rows.map(render)}
                                </div>
                            </Fieldset>
                        ))}
                    </div>
                ) : (
                    <ScanDebugLog log={log} />
                )}

                {saveFailed ? (
                    <div className="mt-4">
                        <InlineError>{t("error.save-frame")}</InlineError>
                    </div>
                ) : null}
            </DialogBody>
            <DialogActions>
                <Button outline disabled={saving} onClick={() => void save()}>
                    <ArrowDownTrayIcon />
                    {t("button.save-frame")}
                </Button>
                <Button outline disabled={changed.length === 0} onClick={() => onChange(sanitizeTuning({}))}>
                    {t("button.reset-all")}
                </Button>
                <Button plain onClick={onClose}>
                    {tg("button.close")}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
