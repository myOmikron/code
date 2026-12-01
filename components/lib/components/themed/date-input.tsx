import type React from "react";
import {
    DateInput as CatalystDateInput,
    DateTimeInput as CatalystDateTimeInput,
    TimeInput as CatalystTimeInput,
    type DateInputProps,
} from "../base/date-input.tsx";
import {
    DateInput as AtlantisDateInput,
    DateTimeInput as AtlantisDateTimeInput,
    TimeInput as AtlantisTimeInput,
} from "../atlantis/date-input.tsx";
import { themed } from "../../theme/themed.tsx";

export type { DateInputProps };

/**
 * A date input, its value a `YYYY-MM-DD` string, empty while no date is set
 *
 * The browser's own control, so phones open their native date picker.
 */
export const DateInput = themed<DateInputProps & React.RefAttributes<HTMLInputElement>>("DateInput", {
    catalyst: CatalystDateInput,
    atlantis: AtlantisDateInput,
});

/**
 * A time input, its value a `HH:MM` string (`HH:MM:SS` with a `step` below 60), empty while no time is set
 */
export const TimeInput = themed<DateInputProps & React.RefAttributes<HTMLInputElement>>("TimeInput", {
    catalyst: CatalystTimeInput,
    atlantis: AtlantisTimeInput,
});

/**
 * A date and time input, its value a local `YYYY-MM-DDTHH:MM` string without a time zone
 *
 * Convert the value to a timestamp in the user's time zone before sending it.
 */
export const DateTimeInput = themed<DateInputProps & React.RefAttributes<HTMLInputElement>>("DateTimeInput", {
    catalyst: CatalystDateTimeInput,
    atlantis: AtlantisDateTimeInput,
});
