import type { ReactNode } from 'react';
import { CircleAlertIcon, CircleCheckIcon, FlagIcon, InfoIcon, TriangleAlertIcon } from '../icons/components.js';

const TONE_ICON = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  // a step to take, not a fault: a flag, so it never reads as the warning triangle (HAR-5577)
  attention: FlagIcon,
  danger: CircleAlertIcon,
} as const;

/**
 * The icon of an Alert or Note (HAR-5541). The tone shows in the icon alone, so a toned notice
 * always has one: the caller's, or the tone's own. `icon={null}` is the caller saying "none".
 */
export function toneIcon(tone: string | undefined, icon: ReactNode): ReactNode {
  if (icon !== undefined) return icon;
  const Icon = TONE_ICON[tone as keyof typeof TONE_ICON];
  return Icon ? <Icon /> : null;
}
