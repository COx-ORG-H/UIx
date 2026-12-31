/*
 * The UIx ECharts theme (HAR-1552). Every chart reads its colours, fonts, grid, axes and tooltip from
 * --uix-* tokens, so a chart with no styling of its own looks like UIx in both themes. Pure functions:
 * no ECharts import, no DOM beyond reading computed custom properties, so the vanilla styleguide
 * (packages/tokens/guide/chart-theme.js) ports this module 1:1 and chart-theme.test.mjs locks the two.
 *
 * Rules carried here, from the dataviz method:
 * - the grid is a SOLID hairline; dashes mean projection or threshold, never "gridline";
 * - text wears text tokens (axis labels muted, tooltip text primary), never a series colour;
 * - categorical colour comes from --uix-chart-1..8 in fixed order (palette v2, calm kit 2.56: the
 *   series blue, teal and violet first; red never encodes a series and amber is kept for attention).
 */
import type { EChartsOption } from 'echarts';

/** Where tokens are read from: an element (its computed style), or a reader for tests and non-DOM use. */
export type ChartTokenSource = Element | ((token: string) => string);

function reader(source?: ChartTokenSource): (token: string) => string {
  if (typeof source === 'function') return source;
  if (typeof getComputedStyle === 'undefined' || typeof document === 'undefined') return () => '';
  const style = getComputedStyle(source ?? document.documentElement);
  return (token) => style.getPropertyValue(token).trim();
}

/**
 * The analytic chart roles: reference lines, threshold zones, forecast bands, events, partial periods.
 * The calm-kit fields (series, seriesSoft, categories, radius, shadow) are optional, so an object
 * built for 2.55 still type-checks; `uixChartTokens()` always fills them, and the glance charts fall
 * back to `palette[0]` when an object of your own leaves them out.
 */
export interface UixChartTokens {
  /** The categorical palette, --uix-chart-1..8 (v2, calm kit 2.56): no red slot and no amber slot. */
  palette: string[];
  /** THE series colour of a glance chart (--uix-chart-series, = chart-1). */
  series?: string;
  /** The series colour as a faint wash (an area under a glance line). */
  seriesSoft?: string;
  /** The three quiet category hues (blue, teal, violet) for a chart that truly needs more than one. */
  categories?: string[];
  neutral: string;
  grid: string;
  axis: string;
  reference: string;
  zoneWarning: string;
  zoneDanger: string;
  forecastBand: string;
  event: string;
  partial: string;
  comparison: string;
  /** Status hues for an emphasised mark (a point that breaches); never a series colour. */
  warning: string;
  danger: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  fontSans: string;
  fontMono: string;
  /** --uix-radius-md, for a glance tooltip. */
  radius?: string;
  /** --uix-shadow-popover, for a glance tooltip. */
  shadow?: string;
}

/** Resolve the chart tokens once (current theme). */
export function uixChartTokens(source?: ChartTokenSource): UixChartTokens & Required<Pick<UixChartTokens, 'series' | 'seriesSoft' | 'categories' | 'radius' | 'shadow'>> {
  const read = reader(source);
  const t = (name: string) => read(`--uix-${name}`);
  const unquote = (font: string) => font.replace(/"/g, '');
  return {
    palette: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => t(`chart-${i}`)),
    series: t('chart-series'),
    seriesSoft: t('chart-series-soft'),
    categories: [1, 2, 3].map((i) => t(`chart-${i}`)),
    neutral: t('chart-neutral'),
    grid: t('chart-grid'),
    axis: t('chart-axis'),
    reference: t('chart-reference'),
    zoneWarning: t('chart-zone-warning'),
    zoneDanger: t('chart-zone-danger'),
    forecastBand: t('chart-forecast-band'),
    event: t('chart-event'),
    partial: t('chart-partial'),
    comparison: t('chart-comparison'),
    warning: t('warning'),
    danger: t('danger'),
    surface: t('surface'),
    text: t('text'),
    textMuted: t('text-muted'),
    border: t('border-strong'),
    fontSans: unquote(t('font-sans')),
    fontMono: unquote(t('font-mono')),
    radius: t('radius-md'),
    shadow: t('shadow-popover'),
  };
}

/**
 * The base option every UIx chart merges under the consumer's option (the consumer wins).
 * Axis defaults apply to every x/y axis, whether the consumer passes one axis or an array.
 */
export function uixChartTheme(source?: ChartTokenSource): EChartsOption {
  const k = uixChartTokens(source);
  const read = reader(source);
  const axis = {
    axisLine: { lineStyle: { color: k.axis } },
    axisTick: { show: false },
    axisLabel: { color: k.textMuted, fontFamily: k.fontMono, fontSize: 11 },
    splitLine: { lineStyle: { color: k.grid, type: 'solid', width: 1 } },
  };
  return {
    color: k.palette,
    backgroundColor: 'transparent',
    textStyle: { color: k.textMuted, fontFamily: k.fontSans, fontSize: 12 },
    title: { textStyle: { color: k.text, fontFamily: k.fontSans }, subtextStyle: { color: k.textMuted, fontFamily: k.fontSans } },
    legend: { textStyle: { color: k.textMuted, fontFamily: k.fontSans, fontSize: 12 }, icon: 'roundRect', itemWidth: 10, itemHeight: 6, itemGap: 12 },
    tooltip: {
      backgroundColor: k.surface,
      borderColor: k.border,
      borderWidth: 1,
      padding: [8, 10],
      textStyle: { color: k.text, fontFamily: k.fontSans, fontSize: 12 },
      extraCssText: `border-radius:${read('--uix-radius-sm')};box-shadow:${read('--uix-shadow-popover')}`,
      axisPointer: { lineStyle: { color: k.reference, width: 1 }, crossStyle: { color: k.reference }, shadowStyle: { color: k.forecastBand } },
    },
    xAxis: axis,
    yAxis: axis,
  } as EChartsOption;
}

const rgbChannels = (color: string) =>
  /^#?[0-9a-f]{6}$/i.test(color) ? color.replace('#', '').match(/.{2}/g)!.map((channel) => Number.parseInt(channel, 16)) : undefined;

function mixChartColors(color: string, tint: string, weight: number): string {
  const base = rgbChannels(color);
  const end = rgbChannels(tint);
  if (!base || !end) return color;
  return `rgb(${base.map((channel, i) => Math.round(channel + (end[i] - channel) * weight)).join(',')})`;
}

/** A vertical area fill that fades the series colour (27 % → 9 % → 0) toward the baseline. */
export function uixChartAreaGradient(color: string) {
  const channels = rgbChannels(color);
  const alpha = (opacity: number) => channels ? `rgba(${channels.join(',')},${opacity})` : color;
  return {
    type: 'linear' as const, x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [{ offset: 0, color: alpha(0.27) }, { offset: 0.7, color: alpha(0.09) }, { offset: 1, color: alpha(0) }],
  };
}

/** Blue shifts toward cyan as in the Balanced study. Other series keep their hue and gain contrast. */
function balancedTint(color: string, k: UixChartTokens): string {
  return color === k.palette[0] || color === k.series
    ? mixChartColors(color, k.palette[6] ?? color, 0.55)
    : mixChartColors(color, k.text, 0.2475);
}

export function uixChartBarGradient(color: string, k: UixChartTokens) {
  const tint = balancedTint(color, k);
  return tint === color ? color : {
    type: 'linear' as const, x: 0, y: 1, x2: 0, y2: 0,
    colorStops: [{ offset: 0, color }, { offset: 1, color: tint }],
  };
}

export function uixChartRingGradient(color: string, k: UixChartTokens) {
  const tint = balancedTint(color, k);
  return tint === color ? color : {
    type: 'linear' as const, x: 0, y: 1, x2: 1, y2: 0,
    colorStops: [{ offset: 0, color }, { offset: 1, color: tint }],
  };
}

export function uixChartTrendGradient(color: string, k: UixChartTokens) {
  const tint = balancedTint(color, k);
  return tint === color ? color : {
    type: 'linear' as const, x: 0, y: 0, x2: 1, y2: 0,
    colorStops: [{ offset: 0, color }, { offset: 1, color: tint }],
  };
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

const UNSAFE_MERGE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function deepMerge(base: unknown, over: unknown): unknown {
  if (over === undefined) return base;
  if (!isPlainObject(base) || !isPlainObject(over)) return over;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(over)) {
    if (UNSAFE_MERGE_KEYS.has(key)) continue;
    out[key] = deepMerge(Object.prototype.hasOwnProperty.call(base, key) ? base[key] : undefined, over[key]);
  }
  return out;
}

/** Components the theme only styles: present in the merge only when the consumer's option has them
    (a theme `legend` or `xAxis` alone would make ECharts draw one). */
const STYLED_ONLY = ['xAxis', 'yAxis', 'legend', 'title'];

/**
 * Merge the theme under a consumer option: plain objects merge deeply, everything else (arrays,
 * series, data, functions) is the consumer's. Array-valued components (`xAxis: [...]`, `title: [...]`)
 * take the theme entry per element.
 */
export function mergeChartTheme(theme: EChartsOption, option: EChartsOption): EChartsOption {
  const merged = deepMerge(theme, option) as Record<string, unknown>;
  const source = option as Record<string, unknown>;
  const base = theme as Record<string, unknown>;
  for (const key of STYLED_ONLY) {
    if (Array.isArray(source[key])) merged[key] = (source[key] as unknown[]).map((axis) => deepMerge(base[key], axis));
    else if (!(key in source)) delete merged[key];
  }
  return merged as EChartsOption;
}

/** The widest one bucket (a day, a week) of a bar chart is drawn, in px. */
export const CHART_BUCKET_MAX_WIDTH = 72;

/**
 * Keeps the bars of a wide chart together. An axis always fills its grid, so a week of bars on a
 * full-width card stood 200 px apart and read as days without data. From the width where every
 * bucket would pass {@link CHART_BUCKET_MAX_WIDTH}, the grid takes that width instead and the rest
 * of the card stays empty; below it, the grid fills the card. ECharts re-evaluates `media` on every
 * resize, so each step sets both edges and a card that shrinks again leaves no stale width.
 */
export function chartBucketMedia(buckets: number, grids: { left: number; right: number }[]) {
  const width = Math.max(1, buckets) * CHART_BUCKET_MAX_WIDTH;
  const minWidth = Math.max(...grids.map((grid) => grid.left + width + grid.right));
  return [
    { option: { grid: grids.map(({ left, right }) => ({ left, right })) } },
    { query: { minWidth }, option: { grid: grids.map(({ left }) => ({ left, width })) } },
  ];
}
