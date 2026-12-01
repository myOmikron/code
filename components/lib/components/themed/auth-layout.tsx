import { AuthLayout as CatalystAuthLayout, type AuthLayoutProps } from "../base/auth-layout.tsx";
import { AuthLayout as ConsoleAuthLayout } from "../atlantis/auth-layout.tsx";
import { themed } from "../../theme/themed.tsx";

export type { AuthLayoutProps };

/**
 * The page before login: its content in the middle of the screen, on a card from `lg` on or in
 * one console frame
 */
export const AuthLayout = themed<AuthLayoutProps>("AuthLayout", {
    catalyst: CatalystAuthLayout,
    atlantis: ConsoleAuthLayout,
});
