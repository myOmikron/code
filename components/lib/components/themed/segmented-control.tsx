import {
    Segment as CatalystSegment,
    SegmentedControl as CatalystSegmentedControl,
    type SegmentedControlProps,
    type SegmentProps,
} from "../base/segmented-control.tsx";
import {
    Segment as AtlantisSegment,
    SegmentedControl as AtlantisSegmentedControl,
} from "../atlantis/segmented-control.tsx";
import { useLook } from "../../theme/theme-provider.tsx";

export type { SegmentedControlProps, SegmentProps };

/**
 * Pick one of a few values side by side, like Off / Auto / On, generic over the value
 *
 * @example
 * ```tsx
 * <SegmentedControl value={mode} onChange={setMode} aria-label={t("accessibility.mode")}>
 *   <Segment value={"off"}>{t("label.off")}</Segment>
 *   <Segment value={"auto"}>{t("label.auto")}</Segment>
 *   <Segment value={"on"}>{t("label.on")}</Segment>
 * </SegmentedControl>
 * ```
 *
 * @param props the properties of the control
 * @returns the control in the current look
 */
export function SegmentedControl<T>(props: SegmentedControlProps<T>) {
    return useLook() === "atlantis" ? <AtlantisSegmentedControl {...props} /> : <CatalystSegmentedControl {...props} />;
}

/**
 * One choice of a {@link SegmentedControl}
 *
 * @param props the properties of the segment
 * @returns the segment in the current look
 */
export function Segment<T>(props: SegmentProps<T>) {
    return useLook() === "atlantis" ? <AtlantisSegment {...props} /> : <CatalystSegment {...props} />;
}
