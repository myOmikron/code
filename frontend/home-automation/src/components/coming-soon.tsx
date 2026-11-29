import React from "react";
import { useTranslation } from "react-i18next";
import { PageLayout, Panel, Text } from "components-atlantis";

/**
 * The properties for {@link ComingSoon}
 */
export type ComingSoonProps = {
    /** The page heading */
    heading: string;
};

/**
 * Stand-in for a page that is planned but not built yet, so the navigation already leads somewhere
 */
export function ComingSoon(props: ComingSoonProps) {
    const [tg] = useTranslation();

    return (
        <PageLayout heading={props.heading}>
            <Panel>
                <Text>{tg("description.coming-soon")}</Text>
            </Panel>
        </PageLayout>
    );
}
