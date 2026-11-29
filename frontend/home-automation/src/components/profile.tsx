import React from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "@tanstack/react-form";
import {
    Button,
    Divider,
    Field,
    FieldGroup,
    Fieldset,
    Label,
    Listbox,
    ListboxLabel,
    ListboxOption,
    PageLayout,
    Panel,
} from "components-atlantis";
import { Api } from "src/api/api";
import { LOGIN_CONTEXT } from "src/context/login";

/**
 * A language the app is translated into
 */
type Lang = "DE" | "EN";

/**
 * The properties for {@link Profile}
 */
export type ProfileProps = {};

/**
 * Settings of the logged-in account on this device
 */
export default function Profile(props: ProfileProps) {
    const [t, i18n] = useTranslation("profile");
    const [tg] = useTranslation();
    const { reset } = React.useContext(LOGIN_CONTEXT);

    const preferredLang = localStorage.getItem("preferredLang");

    const form = useForm({
        defaultValues: {
            preferredLanguage: preferredLang === "EN" ? "EN" : ("DE" as Lang),
        },
        onSubmit: async ({ value }) => {
            localStorage.setItem("preferredLang", value.preferredLanguage);
            await i18n.changeLanguage(value.preferredLanguage.toLowerCase());
        },
    });

    /**
     * Logout of the account, the login guard then redirects to the login page
     */
    const logout = async () => {
        await Api.auth.logout().then(() => reset());
    };

    return (
        <PageLayout heading={t("heading.profile")}>
            <Panel className={"max-w-2xl"}>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        void form.handleSubmit();
                    }}
                >
                    <Fieldset>
                        <FieldGroup>
                            <form.Field name={"preferredLanguage"}>
                                {(fieldApi) => (
                                    <Field>
                                        <Label>{t("label.preferred-lang")}</Label>
                                        <Listbox value={fieldApi.state.value} onChange={fieldApi.handleChange}>
                                            <ListboxOption value={"DE"}>
                                                <ListboxLabel>{t("label.lang-de")}</ListboxLabel>
                                            </ListboxOption>
                                            <ListboxOption value={"EN"}>
                                                <ListboxLabel>{t("label.lang-en")}</ListboxLabel>
                                            </ListboxOption>
                                        </Listbox>
                                    </Field>
                                )}
                            </form.Field>

                            <Divider />
                            <div className={"flex justify-between gap-3"}>
                                <Button variant={"plain"} onClick={() => void logout()}>
                                    {tg("button.logout")}
                                </Button>
                                <Button variant={"primary"} type={"submit"}>
                                    {tg("button.save")}
                                </Button>
                            </div>
                        </FieldGroup>
                    </Fieldset>
                </form>
            </Panel>
        </PageLayout>
    );
}
