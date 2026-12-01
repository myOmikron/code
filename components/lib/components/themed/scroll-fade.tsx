import { ScrollFade as CatalystScrollFade, type ScrollFadeProps } from "../base/scroll-fade.tsx";
import { themed } from "../../theme/themed.tsx";

export type { ScrollFadeProps };

/**
 * The Atlantis look of {@link ScrollFade}: the fade starts from the console panel's fill
 *
 * @param props the properties of the scroll container
 * @returns the scroll container
 */
function AtlantisScrollFade(props: ScrollFadeProps) {
    return <CatalystScrollFade fadeClassName={"from-atl-panel"} {...props} />;
}

/**
 * A scroll container that fades its bottom edge while more content is below, matching the surface of a dialog
 */
export const ScrollFade = themed<ScrollFadeProps>("ScrollFade", {
    catalyst: CatalystScrollFade,
    atlantis: AtlantisScrollFade,
});
