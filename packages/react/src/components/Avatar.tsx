import type { ReactElement, ReactNode, HTMLAttributes } from 'react';
import { cx } from '../cx.js';

/** Presence of a person (HAR-1374). Each state has its own shape as well as its own colour. */
export type AvatarPresence = 'online' | 'busy' | 'away' | 'offline';

/** The words read for each presence state. English; pass translations as `presenceLabels`. */
export const DEFAULT_PRESENCE_LABELS: Record<AvatarPresence, string> = {
  online: 'online',
  busy: 'busy',
  away: 'away',
  offline: 'offline',
};

const NAMED_AVATAR_PIXELS: Record<'sm' | 'md' | 'lg' | 'xl' | '2xl', number> = {
  sm: 24,
  md: 32,
  lg: 44,
  xl: 64,
  '2xl': 96,
};

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** TENSOR RX-125 (UIX-04): translatable; English default. Still honoured for `online`. */
  onlineLabel?: string;
  /** Named kit size (`sm` 24px, `md` 32px, `lg` 44px, `xl` 64px, `2xl` 96px), or positive pixels with proportional initials. Invalid numbers use md. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  /**
   * Avatar image URL. Serve intrinsic dimensions `<= 2x` display size (`sm` ≤48px, `md` ≤64px,
   * `lg` ≤88px, `xl` ≤128px, `2xl` ≤192px) to avoid downloading oversized photos for small circles.
   */
  src?: string;
  alt?: string;
  /** Image loading hint. Defaults to `'lazy'` so offscreen avatars do not compete with LCP. */
  loading?: 'lazy' | 'eager';
  /** Image decoding hint. Defaults to `'async'` so decode does not block main-thread paint. */
  decoding?: 'async' | 'sync' | 'auto';
  /** Initials / fallback shown when there is no `src`. */
  children?: ReactNode;
  /** Online status dot. The same as `presence="online"`; kept for existing callers. */
  status?: boolean;
  /**
   * A presence dot: `online` (filled green), `busy` (red with a bar), `away` (an amber ring),
   * `offline` (a grey ring). The state is also in visually hidden text, so it is never colour
   * alone.
   */
  presence?: AvatarPresence;
  /** Translations of the presence words. */
  presenceLabels?: Partial<Record<AvatarPresence, string>>;
}

const positivePixels = (size: unknown): number | undefined =>
  typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : undefined;

/**
 * Avatar over `.uix-avatar`. Renders an image when `src` is set (defaulting to
 * `loading="lazy"` and `decoding="async"` with intrinsic `width`/`height`), else children (initials).
 * Recommended source dimensions: `<= 2x` display px (`sm` ≤48px, `md` ≤64px, `lg` ≤88px, `xl` ≤128px, `2xl` ≤192px).
 */
export function Avatar({
  size = 'md',
  src,
  alt,
  loading = 'lazy',
  decoding = 'async',
  children,
  status,
  presence,
  presenceLabels,
  onlineLabel,
  className,
  style,
  ...props
}: AvatarProps): ReactElement {
  const state = presence ?? (status ? 'online' : undefined);
  const word = state && (presenceLabels?.[state] ?? (state === 'online' ? onlineLabel : undefined) ?? DEFAULT_PRESENCE_LABELS[state]);
  const pixels = positivePixels(size);
  const imgDim = pixels !== undefined ? Math.round(pixels) : (typeof size === 'string' && size in NAMED_AVATAR_PIXELS ? NAMED_AVATAR_PIXELS[size] : NAMED_AVATAR_PIXELS.md);
  const resolvedStyle = pixels === undefined ? style : { width: pixels, height: pixels, fontSize: Math.max(9, Math.round(pixels * 0.42)), ...style };
  return (
    <span className={cx('uix-avatar', typeof size === 'string' && size !== 'md' && `uix-avatar--${size}`, className)} style={resolvedStyle} {...props}>
      {src ? <img src={src} alt={alt ?? ''} width={imgDim} height={imgDim} loading={loading} decoding={decoding} /> : children}
      {/* the dot is a shape and a colour — pair it with hidden text so AT hears the state (UIX-A11Y-4) */}
      {state && <span className="uix-avatar__status" data-presence={state === 'online' ? undefined : state} aria-hidden="true" />}
      {state && <span className="uix-visually-hidden">{word}</span>}
    </span>
  );
}

export interface PresenceDotProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  presence: AvatarPresence;
  /** Positive pixel dimensions; invalid or omitted values keep the kit default. */
  size?: number;
  /**
   * The state in words for assistive technology. Default: the English word. Pass `null` when
   * the state is already written next to the dot, to make the dot decorative.
   */
  label?: string | null;
}

/** The presence dot on its own, for a row or a menu that shows no avatar (HAR-1374). */
export function PresenceDot({ presence, label, size, className, style, ...props }: PresenceDotProps): ReactElement {
  const decorative = label === null;
  const pixels = positivePixels(size);
  const resolvedStyle = pixels === undefined ? style : { width: pixels, height: pixels, ...style };
  return (
    <span
      className={cx('uix-presence', `uix-presence--${presence}`, className)}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : (label ?? DEFAULT_PRESENCE_LABELS[presence])}
      aria-hidden={decorative ? true : undefined}
      style={resolvedStyle}
      {...props}
    />
  );
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode;
}

/** Overlapping avatar stack over `.uix-avatar-group`. */
export function AvatarGroup({ children, className, ...props }: AvatarGroupProps): ReactElement {
  return (
    <span className={cx('uix-avatar-group', className)} {...props}>
      {children}
    </span>
  );
}

export interface UserChipProps extends HTMLAttributes<HTMLSpanElement> {
  /** Usually an `<Avatar />`. */
  avatar?: ReactNode;
  name?: ReactNode;
  /** Secondary line (role, email). */
  sub?: ReactNode;
}

/** Avatar + name (+ optional sub-line) over `.uix-user-chip`. */
export function UserChip({ avatar, name, sub, className, children, ...props }: UserChipProps): ReactElement {
  return (
    <span className={cx('uix-user-chip', className)} {...props}>
      {avatar}
      <span className="uix-user-chip__text">
        {name != null && <span className="uix-user-chip__name">{name}</span>}
        {sub != null && (
          <span className="uix-user-chip__sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {children}
    </span>
  );
}
