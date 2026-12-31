import { Heading, Text } from "components";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ReleaseNotes } from "src/components/release-notes";
import { TabScroll } from "src/components/workspace/tab-scroll";
import { markReleaseNotesSeen, RELEASES } from "src/utils/use-release-notes";

/**
 * The Release notes of every Release, newest first
 *
 * @returns the view
 */
export function WhatsNewTab() {
    const [t] = useTranslation("whats-new");

    useEffect(markReleaseNotesSeen, []);

    return (
        <TabScroll>
            <div className={"flex max-w-3xl flex-col gap-6 p-4 @xl:gap-8 @xl:p-8"}>
                <div className={"flex flex-col gap-2"}>
                    <Heading>{t("heading.whats-new")}</Heading>
                    <Text>{t("description.whats-new")}</Text>
                </div>
                {RELEASES.length === 0 ? (
                    <Text>{t("description.no-release-notes")}</Text>
                ) : (
                    RELEASES.map((release) => <ReleaseNotes key={release.version} release={release} />)
                )}
            </div>
        </TabScroll>
    );
}
