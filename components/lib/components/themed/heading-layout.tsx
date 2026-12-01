import CatalystHeadingLayout, { type HeadingLayoutProps } from "../base/heading-layout.tsx";
import { PageLayout } from "../atlantis/page-layout.tsx";
import { themed } from "../../theme/themed.tsx";

export type { HeadingLayoutProps };

/**
 * The Atlantis look of {@link HeadingLayout}: the console's page layout, the heading behind the
 * teal square, the heading's children as its actions
 *
 * @param props the Catalyst properties
 * @returns the console page layout
 */
function AtlantisHeadingLayout(props: HeadingLayoutProps) {
    return (
        <PageLayout
            heading={props.heading}
            description={props.headingDescription}
            actions={props.headingChildren}
            className={props.className}
        >
            {props.children}
        </PageLayout>
    );
}

/**
 * A page with its top level heading: an optional description below it, buttons beside it, then
 * the content
 *
 * @example
 * ```tsx
 * <HeadingLayout heading={"Orders"} headingChildren={<Button>New order</Button>}>
 *     <Table>...</Table>
 * </HeadingLayout>
 * ```
 */
export const HeadingLayout = themed<HeadingLayoutProps>("HeadingLayout", {
    catalyst: CatalystHeadingLayout,
    atlantis: AtlantisHeadingLayout,
});
