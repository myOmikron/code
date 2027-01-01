import { useTranslation } from "react-i18next";

/**
 * The language the app shows, which may differ from the one the browser asks for
 *
 * @returns its code, e.g. `de`
 */
export function useAppLanguage(): string {
    const [, i18n] = useTranslation();
    return i18n.resolvedLanguage ?? "en";
}
