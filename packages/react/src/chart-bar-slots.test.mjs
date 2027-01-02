/* A wide card must not spread a few bars across its whole width: 23 px of bar in a 200 px day reads
 * as missing data (TENSOR Home, 2026-12-31). The options are laid out by ECharts itself (SSR, no DOM),
 * then resized, because the cap has to switch on and off with the chart's width. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as echarts from 'echarts';
import { pairedBarsOption } from '../dist/chart-glance.js';
import { chartPanelsModel } from '../dist/chart-panels-model.js';
import { mergeChartTheme, uixChartTheme, uixChartTokens } from '../dist/chart-theme.js';

const tokens = uixChartTokens(() => '');
const DAYS = ['25.12.', '26.12.', '27.12.', '28.12.', '29.12.', '30.12.', '31.12.'];
const WEEKS = ['KW 45', 'KW 46', 'KW 47', 'KW 48', 'KW 49', 'KW 50', 'KW 51'];
const VALUES = DAYS.map((_, i) => i + 3);

/** The drawn slot width, the plot's right edge and every bar's width, at each container width in turn. */
function layouts(option, widths, height = 160) {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: widths[0], height });
  chart.setOption({ ...option, animation: false });
  const out = widths.map((width) => {
    chart.resize({ width, height });
    const model = chart.getModel();
    return {
      width,
      grids: model.queryComponents({ mainType: 'grid' }).map((g) => g.coordinateSystem.getRect()),
      slots: model.queryComponents({ mainType: 'xAxis' }).map((a) => a.axis.getBandWidth()),
      bars: model.getSeriesByType('bar').map((s) => s.getData().getItemLayout(0).width),
    };
  });
  chart.dispose();
  return out;
}

const paired = () => pairedBarsOption(tokens, {
  categories: DAYS,
  series: { name: 'Eröffnet', values: VALUES },
  comparison: { name: 'Gelöst', values: VALUES },
});
const panels = (type = 'category', days = DAYS) => chartPanelsModel({
  x: { type, values: type === 'time' ? DAYS.map((_, i) => `2026-12-${25 + i}`) : days },
  panels: [
    { id: 'rate', title: 'Rate', kind: 'line', series: [{ id: 'r', label: 'Rate', values: VALUES }] },
    { id: 'volume', title: 'Volume', kind: 'bar', series: [{ id: 'v', label: 'Volume', values: VALUES }] },
  ],
}, tokens).option;

test('paired bars stay together on a wide card: the bars fill at least half of each day', () => {
  for (const at of layouts(paired(), [1390, 900, 700])) {
    assert.ok(at.slots[0] <= 72, `a day is ${at.slots[0]} px wide at ${at.width}`);
    const filled = (at.bars[0] + at.bars[1]) / at.slots[0];
    assert.ok(filled >= 0.5, `bars fill ${filled} of a day at ${at.width}`);
  }
});

test('a narrow card is still used in full, also after it was wide, and the cap returns', () => {
  const [wide, narrow, again] = layouts(paired(), [1390, 320, 1390]);
  assert.ok(Math.abs(narrow.grids[0].x + narrow.grids[0].width - 308) < 1, `the plot ends at ${narrow.grids[0].x + narrow.grids[0].width}`);
  assert.deepEqual(again.grids, wide.grids);
});

test('stacked panels with bars share one capped width, so their buckets stay aligned', () => {
  for (const type of ['category', 'time']) {
    const [wide, narrow] = layouts(panels(type), [1390, 360], 340);
    for (const at of [wide, narrow]) assert.ok(at.grids.every((g) => g.width === at.grids[0].width && g.x === at.grids[0].x));
    assert.ok(wide.grids[0].width <= 72 * DAYS.length, `${type}: ${wide.grids[0].width}`);
    assert.equal(narrow.grids[0].x + narrow.grids[0].width, 360 - 16);
  }
  const [wide] = layouts(panels(), [1390], 340);
  assert.ok(wide.bars[0] / wide.slots[1] >= 0.45, `a bar fills ${wide.bars[0] / wide.slots[1]} of its bucket`);
});

test('panels without bars keep the full width: a line fills its card', () => {
  const lines = chartPanelsModel({
    x: { type: 'category', values: DAYS },
    panels: [{ id: 'rate', title: 'Rate', kind: 'line', series: [{ id: 'r', label: 'Rate', values: VALUES }] }],
  }, tokens).option;
  const [wide] = layouts(lines, [1390], 200);
  assert.equal(wide.grids[0].x + wide.grids[0].width, 1390 - 16);
});

test('every bucket of a capped chart keeps its label', () => {
  // with the UIx theme, as Chart draws it: its label font decides what overlaps
  const read = (name) => (name === '--uix-font-mono' ? 'monospace' : '');
  const themedPanels = mergeChartTheme(uixChartTheme(read), panels('category', WEEKS));
  for (const [option, labels, height] of [[paired(), DAYS, 160], [themedPanels, WEEKS, 340]]) {
    const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 1390, height });
    chart.setOption({ ...option, animation: false });
    const svg = chart.renderToSVGString();
    chart.dispose();
    assert.deepEqual(labels.filter((label) => !svg.includes(`>${label}<`)), []);
  }
});

const MONTH = Array.from({ length: 30 }, (_, i) => `${String(i + 1).padStart(2, '0')}.12.`);
const month = (format) => pairedBarsOption(tokens, {
  categories: MONTH,
  series: { name: 'Zugestellt', values: MONTH.map((_, i) => 1000 + i * 150) },
  comparison: { name: 'Fehlgeschlagen', values: MONTH.map((_, i) => i * 20) },
  format,
});

test('a month of days fills a wide card, and still reads as bars on a narrow one', () => {
  const [wide, tile, phone] = layouts(month(), [960, 420, 290]);
  assert.ok(Math.abs(wide.grids[0].x + wide.grids[0].width - 948) < 1, `the plot ends at ${wide.grids[0].x + wide.grids[0].width} of 960`);
  for (const at of [wide, tile, phone]) {
    assert.ok(at.bars[0] >= 2.5, `a bar is ${at.bars[0]} px wide at ${at.width}`);
    const filled = (at.bars[0] + at.bars[1]) / at.slots[0];
    assert.ok(filled >= 0.6 && filled < 0.9, `bars fill ${filled} of a day at ${at.width}`);
  }
});

test('a month thins its labels instead of printing them over each other', () => {
  for (const width of [960, 420, 290]) {
    const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width, height: 140 });
    chart.setOption({ ...month(), animation: false });
    const svg = chart.renderToSVGString();
    chart.dispose();
    const xs = [...svg.matchAll(/translate\(([\d.]+) [\d.]+\)"[^>]*>\d\d\.12\.</g)].map((m) => Number(m[1]));
    assert.ok(xs.length >= 3, `${xs.length} labels at ${width}`);
    for (let i = 1; i < xs.length; i += 1) assert.ok(xs[i] - xs[i - 1] >= 34, `labels ${xs[i] - xs[i - 1]} px apart at ${width}`);
  }
});
