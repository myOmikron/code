import React from "react";
import {
    Avatar as CatalystAvatar,
    AvatarButton as CatalystAvatarButton,
    type AvatarButtonProps,
    type AvatarProps,
} from "../base/avatar.tsx";
import { Avatar as ConsoleAvatar, AvatarButton as ConsoleAvatarButton } from "../atlantis/avatar.tsx";
import { themed } from "../../theme/themed.tsx";

export type { AvatarProps, AvatarButtonProps };

/** The properties of an {@link Avatar}, the span's ones included */
type AvatarElementProps = AvatarProps & React.ComponentPropsWithoutRef<"span">;

/**
 * An avatar with an initials fallback: round or square in the Catalyst look, a chamfered or square cell in the
 * Atlantis look
 *
 * @example
 * ```tsx
 * <Avatar src="/profile.jpg" alt="User" />
 * <Avatar initials="JD" className="size-8" />
 * <Avatar square initials="AB" />
 * ```
 */
export const Avatar = themed<AvatarElementProps>("Avatar", { catalyst: CatalystAvatar, atlantis: ConsoleAvatar });

/**
 * The Atlantis look of {@link AvatarButton}: a link with `href`, a button without
 *
 * @param props the Catalyst properties
 * @returns the avatar to tap
 */
function AtlantisAvatarButton(props: AvatarButtonProps) {
    if ("href" in props) {
        const { href, ...other } = props;
        return <ConsoleAvatarButton {...other} to={href} />;
    }
    return <ConsoleAvatarButton {...props} />;
}

/**
 * An {@link Avatar} that acts as a button or a link
 */
export const AvatarButton = themed<React.ComponentProps<typeof CatalystAvatarButton>>("AvatarButton", {
    catalyst: CatalystAvatarButton,
    atlantis: AtlantisAvatarButton,
});
