"use client";

import type { ReactElement } from 'react';
import * as echarts from 'echarts/core';
import {
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
} from 'echarts/charts';
import {
  AxisPointerComponent,
  DatasetComponent,
  DataZoomInsideComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  TitleComponent,
  TooltipComponent,
  TransformComponent,
  VisualMapPiecewiseComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { ChartCore } from './ChartCore.js';
import type { ChartEngine, ChartProps } from './ChartCore.js';
import { GlanceLineChartCore, PairedBarChartCore } from './GlanceCharts.js';
import type { GlanceLineChartProps, PairedBarChartProps } from './GlanceCharts.js';

export type ChartExtension = Parameters<typeof echarts.use>[0];

let registered = false;
function ensureChartEngine(): ChartEngine {
  if (!registered) {
    registered = true;
    echarts.use([
      BarChart,
      LineChart,
      PieChart,
      ScatterChart,
      AxisPointerComponent,
      DatasetComponent,
      DataZoomInsideComponent,
      GridComponent,
      LegendComponent,
      MarkAreaComponent,
      MarkLineComponent,
      MarkPointComponent,
      TitleComponent,
      TooltipComponent,
      TransformComponent,
      VisualMapPiecewiseComponent,
      SVGRenderer,
    ]);
  }
  return echarts as unknown as ChartEngine;
}

/** Register additional `echarts/charts`, `echarts/components`, or `echarts/renderers` extensions on `echarts/core`. */
export function registerChartExtensions(extensions: ChartExtension): void {
  ensureChartEngine();
  echarts.use(extensions);
}

export { ChartLegend, ChartLegendItem, ChartMetric, DEFAULT_CHART_LABELS, uixChartPalette } from './ChartCore.js';
export { mergeChartTheme, uixChartAreaGradient, uixChartTheme, uixChartTokens } from '../chart-theme.js';
export type { ChartTokenSource, UixChartTokens } from '../chart-theme.js';
export { GLANCE_AT_REST, PAIRED_BARS_MAX_BUCKETS, glanceLineOption, pairedBarsOption, uixGlanceBase } from '../chart-glance.js';
export type { GlanceFormat, GlanceLineInput, GlanceMotion, PairedBarsInput } from '../chart-glance.js';
export type { GlanceChartBaseProps, GlanceLineChartProps, PairedBarChartProps } from './GlanceCharts.js';
export type { ChartEventHandler, ChartLabels, ChartLegendItemProps, ChartLegendProps, ChartMetricProps, ChartOption, ChartProps, ChartTable, ChartTableRow } from './ChartCore.js';

/**
 * Tree-shaken `echarts/core` adapter (bar, line, pie, scatter + standard components, SVG).
 * Use `registerChartExtensions` to add extra ECharts series/components on demand, or
 * `@tensor_1/react/chart/preset` for the lean line/bar/pie preset.
 */
export function Chart(props: ChartProps): ReactElement {
  return <ChartCore {...props} engine={ensureChartEngine()} />;
}

/** A glance line (calm kit 2.56): one series in the series blue, labelled at its end, an optional dashed forecast. Put it in a `ChartCard`. */
export function GlanceLineChart(props: GlanceLineChartProps): ReactElement {
  return <GlanceLineChartCore {...props} engine={ensureChartEngine()} />;
}

/** Paired bars (calm kit 2.56): per bucket the measure in blue beside its grey comparison, up to 12 buckets. Put it in a `ChartCard`. */
export function PairedBarChart(props: PairedBarChartProps): ReactElement {
  return <PairedBarChartCore {...props} engine={ensureChartEngine()} />;
}
