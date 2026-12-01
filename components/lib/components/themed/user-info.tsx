import clsx from "clsx";
import CatalystUserInfo, { type UserInfoProps } from "../base/user-info.tsx";
import { Avatar } from "../atlantis/avatar.tsx";
import { Button } from "./button.tsx";
import { LABEL } from "../atlantis/shape.ts";
import { themed } from "../../theme/themed.tsx";

export type { UserInfoProps };

/**
 * The Atlantis look of {@link UserInfo}: the avatar cell, the name, the mail address in the label lettering
 *
 * @param props the Catalyst properties
 * @returns the user's info as a plain button
 */
function AtlantisUserInfo(props: UserInfoProps) {
    const { displayName, mail, avatarThumbnail } = props;

    return (
        <Button className={"flex items-center gap-4! text-left"} plain={true}>
            <Avatar
                className={"size-8"}
                alt={"avatar"}
                src={avatarThumbnail}
                initials={displayName
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}
            />
            <span className={"flex min-w-0 flex-col"}>
                <span className={"text-atl-ink truncate"}>{displayName}</span>
                <span className={clsx(LABEL, "text-atl-mute truncate")}>{mail}</span>
            </span>
        </Button>
    );
}

/**
 * Minimal information about the user: avatar, name and mail address
 */
const UserInfo = themed<UserInfoProps>("UserInfo", { catalyst: CatalystUserInfo, atlantis: AtlantisUserInfo });

export default UserInfo;
