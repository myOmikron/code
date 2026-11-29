import { Navigate, createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { GridBackdrop } from "src/components/grid-backdrop";
import { AuthLayout, Button, Heading, InlineError, Text } from "components-atlantis";
import Logo from "src/assets/logo.svg?react";
import { Api } from "src/api/api";
import { OidcLoginFailure } from "src/api/generated";

/**
 * Search params of the login route
 */
export type LoginSearch = {
    /** Why the OpenID provider's callback refused the last login */
    oidc_error?: OidcLoginFailure;
};

const FAILURES: ReadonlyArray<OidcLoginFailure> = ["cancelled", "expired", "provider_unavailable", "failed"];

/**
 * Login through the household's OpenID provider
 *
 * The first login creates the account.
 *
 * @returns the page
 */
function Login() {
    const [t] = useTranslation("login");
    const [tg] = useTranslation();
    const search = Route.useSearch();
    const [session, setSession] = React.useState<"checking" | "authenticated" | "unauthenticated">("checking");
    const [provider, setProvider] = React.useState<string>();
    const [loading, setLoading] = React.useState(false);
    const failures: Record<OidcLoginFailure, string> = {
        cancelled: t("error.oidc-cancelled"),
        expired: t("error.oidc-expired"),
        provider_unavailable: t("error.oidc-provider-unavailable"),
        failed: t("error.oidc-failed"),
    };
    const [error, setError] = React.useState<string | undefined>(search.oidc_error && failures[search.oidc_error]);

    React.useEffect(() => {
        Api.auth.me().then(
            () => setSession("authenticated"),
            () => setSession("unauthenticated"),
        );
        Api.auth.provider().then((response) => setProvider(response.display_name));
    }, []);

    /**
     * Leave for the OpenID provider
     */
    async function login() {
        setLoading(true);
        setError(undefined);
        try {
            const response = await Api.auth.startLogin();
            if ("url" in response) {
                window.location.assign(response.url);
                return;
            }
            setError(failures.provider_unavailable);
            setLoading(false);
        } catch (e) {
            console.error(e);
            setError(failures.provider_unavailable);
            setLoading(false);
        }
    }

    if (session === "checking") return null;
    if (session === "authenticated") return <Navigate to={"/"} replace />;

    return (
        <AuthLayout title={tg("heading.app")} backdrop={<GridBackdrop />}>
            <div className={"flex w-full flex-col gap-8"}>
                <div className={"flex flex-col items-center gap-4 text-center"}>
                    <Logo className={"size-16"} />
                    <Heading>{t("heading.login")}</Heading>
                    <Text>{t("description.login")}</Text>
                </div>
                <Button
                    variant={"primary"}
                    className={"w-full"}
                    loading={loading}
                    disabled={provider === undefined}
                    onClick={() => void login()}
                >
                    {t("button.sign-in", { provider: provider ?? "" })}
                </Button>
                {error && <InlineError>{error}</InlineError>}
            </div>
        </AuthLayout>
    );
}

export const Route = createFileRoute("/login")({
    component: Login,
    validateSearch: (search: Record<string, unknown>): LoginSearch => ({
        oidc_error: FAILURES.find((failure) => failure === search.oidc_error),
    }),
});
