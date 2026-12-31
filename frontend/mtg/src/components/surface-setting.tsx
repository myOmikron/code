import {
    Description,
    HorizontalField,
    HorizontalFieldDivider,
    Label,
    Listbox,
    ListboxLabel,
    ListboxOption,
} from "components";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { chooseSurface, currentSurface, subscribeSurface, SURFACE_OFFERED } from "src/utils/surface";

/**
 * The choice between the Classic layout and the Workspace
 *
 * @returns the field, or nothing while the Workspace is not offered
 */
export function SurfaceSetting() {
    const [t] = useTranslation("profile");
    const surface = useSyncExternalStore(subscribeSurface, currentSurface);
    if (!SURFACE_OFFERED) return null;
    return (
        <HorizontalField>
            <Label>{t("label.surface")}</Label>
            <Description>{t("description.surface")}</Description>
            <HorizontalFieldDivider />
            <Listbox value={surface} onChange={chooseSurface}>
                <ListboxOption value={"classic"}>
                    <ListboxLabel>{t("label.surface-classic")}</ListboxLabel>
                </ListboxOption>
                <ListboxOption value={"workspace"}>
                    <ListboxLabel>{t("label.surface-workspace")}</ListboxLabel>
                </ListboxOption>
            </Listbox>
        </HorizontalField>
    );
}
