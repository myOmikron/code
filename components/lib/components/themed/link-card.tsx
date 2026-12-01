import { LinkCard as CatalystLinkCard, type LinkCardColor, type LinkCardProps } from "../base/link-card.tsx";
import { LinkCard as ConsoleLinkCard } from "../atlantis/link-card.tsx";
import { themed } from "../../theme/themed.tsx";

export type { LinkCardColor, LinkCardProps };

/**
 * A compact card that links to another page: an optional icon, a title with a trailing arrow, an optional
 * description below; in the Atlantis look red `color`s frame the card red
 *
 * @example
 * ```tsx
 * <LinkCard href={"/settings"} icon={<Cog8ToothIcon />} header={t("heading.settings")} />
 * <LinkCard external href={"https://docs.example.com"} header={t("heading.docs")} action={t("button.open")} />
 * ```
 */
export const LinkCard = themed<LinkCardProps>("LinkCard", { catalyst: CatalystLinkCard, atlantis: ConsoleLinkCard });
