/* Default link policy for the Markdown viewer and RichTextEditor (RTE-01). No DOM, no React. */

const ALLOWED_START = /^(https?:|mailto:|\/|#|\.\/|\.\.\/)/i;
// eslint-disable-next-line no-control-regex
const CONTROL_OR_BACKSLASH = /[\x00-\x1f\x7f\\]/;
const PROTOCOL_RELATIVE = /^[/\\]{2}/;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/**
 * Strips ASCII tabs and newlines (which browsers drop inside URLs) and surrounding whitespace so
 * link policy checks, external-link detection and rendered `href` values always agree.
 */
export function normalizeUrl(raw: string): string {
  return raw.replace(/[\t\n\r]/g, '').trim();
}

/**
 * Allows http(s), mailto and same-app references (`/path`, `#anchor`, `./x`, `../x`).
 * Browsers drop tabs and newlines inside URLs and read `\` as `/`, so those are removed
 * or refused first: `//evil.test`, `/\evil.test` and `/<TAB>/evil.test` are not
 * same-app paths.
 */
export function defaultIsSafeUrl(url: string): boolean {
  const candidate = normalizeUrl(url);
  if (CONTROL_OR_BACKSLASH.test(candidate) || PROTOCOL_RELATIVE.test(candidate)) return false;
  return ALLOWED_START.test(candidate);
}

/**
 * Normalizes `raw` and returns it when allowed by `defaultIsSafeUrl`, or `null` otherwise.
 */
export function sanitizeUrl(raw: string): string | null {
  const candidate = normalizeUrl(raw);
  return defaultIsSafeUrl(candidate) ? candidate : null;
}

/**
 * Normalizes and validates an AI/chart source link (`SourceList`, `AiLabel`, `ChartPanels`):
 * only `http:`, `https:` and relative references (`/kb/204`, `kb/204`, `?q=1`, `#notes`).
 * Returns the normalized URL or `null` when refused.
 */
export function sanitizeSourceHref(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const candidate = normalizeUrl(url);
  if (!candidate || CONTROL_OR_BACKSLASH.test(candidate) || PROTOCOL_RELATIVE.test(candidate)) return null;
  const scheme = SCHEME.exec(candidate)?.[1]?.toLowerCase();
  return scheme === undefined || scheme === 'http' || scheme === 'https' ? candidate : null;
}

/**
 * The link policy for AI sources and disclosure links (`SourceList`, `AiLabel`): only `http:`,
 * `https:` and relative references (`/kb/204`, `kb/204`, `?q=1`, `#notes`). Source data often comes
 * from a model or a search index, so `javascript:`, `data:`, `vbscript:` and every other scheme is
 * refused, after the browser's own clean-up (case, surrounding space, tabs and newlines inside),
 * as are control characters, backslashes and protocol-relative `//host` references.
 */
export function isSafeSourceHref(url: unknown): url is string {
  return sanitizeSourceHref(url) !== null;
}

/**
 * Normalizes and validates a file download/open link (`Attachment`, `FileRow`): allows `http:`,
 * `https:`, `blob:` and relative paths; refuses `javascript:`, `vbscript:`, `data:`, `//host`,
 * control characters and backslashes.
 */
export function sanitizeFileHref(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const candidate = normalizeUrl(url);
  if (!candidate || CONTROL_OR_BACKSLASH.test(candidate) || PROTOCOL_RELATIVE.test(candidate)) return null;
  const scheme = SCHEME.exec(candidate)?.[1]?.toLowerCase();
  return scheme === undefined || scheme === 'http' || scheme === 'https' || scheme === 'blob' ? candidate : null;
}

/** True when `url` is a safe file download/open link (`http:`, `https:`, `blob:` or relative). */
export function isSafeFileHref(url: unknown): url is string {
  return sanitizeFileHref(url) !== null;
}
