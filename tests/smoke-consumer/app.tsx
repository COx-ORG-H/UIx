// Smoke consumer source — type-checked against the PACKED tarballs (not the
// workspace), so it catches packaging bugs (missing files, wrong exports, bad
// types) that a symlinked workspace would hide. ADR-0016 Decision 6.
//
// Only the main @tensor_1/react entry + @tensor_1/tokens/ts are imported here; the ./chart
// entry pulls in echarts types, so its packaging is checked via require.resolve
// in run.mjs instead of a typed import (keeps the smoke lean).
import { ErrorSummaryForm } from './error-summary-form.js';
import {
  AsOf,
  BrandProfiles,
  Avatar,
  PresenceDot,
  DataWorkspace,
  BuilderCanvas,
  Button,
  Card,
  ChartMetric,
  ColorPicker,
  DateRangePicker,
  DiffViewer,
  Fieldset,
  Flow,
  FormGrid,
  LicensePositionBar,
  MatchReview,
  MetricInput,
  Modal,
  NotificationCenter,
  Pipeline,
  PipelineStage,
  RelationshipGraph,
  RuleBuilder,
  SaveStatus,
  SchedulingCalendar,
  StatusPill,
  TaskChecklist,
  buildThreeWayDiff,
  DEFAULT_RELATIONSHIP_GRAPH_LABELS,
  layeredNeighbor,
  layoutLayeredGraph,
  layoutRelationshipGraph,
  normalizeHex,
  stepMetricValue,
} from '@tensor_1/react';
import type { DataWorkspaceSort } from '@tensor_1/react';
import type { BrandProfile, ButtonProps, LayeredLayout, RelationshipGraphLabels, RuleDefinition } from '@tensor_1/react';
import { Chart } from '@tensor_1/react/chart';
import { Chart as PresetChart, ChartLegend } from '@tensor_1/react/chart/preset';
import { cssVar, light, dark, num } from '@tensor_1/tokens/ts';
import { Icon, ShieldCheckIcon, AlertTriangleIcon } from '@tensor_1/react/icons';
import type { IconName, UixIcon } from '@tensor_1/react/icons';
import { XIcon as IntrinsicXIcon } from '@tensor_1/react/icons/intrinsic';
const intrinsicIcon = <IntrinsicXIcon size="1em" aria-label="Schließen" />;
void intrinsicIcon;

// The icon subpath (HAR-996): a typed name, a component type that replaces LucideIcon.
const iconName: IconName = 'shield-check';
const entityIcon: UixIcon = AlertTriangleIcon;
const iconElements = [<Icon key="n" name={iconName} size="sm" label="Verified" />, <ShieldCheckIcon key="c" tone="success" />, entityIcon];

// cssVar is Record<UixTokenName,string>; light is that minus the per-element tokens (radius-inner); dark/num are Partial<Record<…>>.
const accent: string = cssVar.accent;
const body: string = light['text-body'];
const space4: number | undefined = num['space-4'];
const darkBg: string | undefined = dark['bg-app'];

// Exercise an exported prop type.
const renderButton = (props: ButtonProps) => props;
const rule: RuleDefinition = {
  when: { id: 'root', combinator: 'and', conditions: [] },
  then: [],
};
const sizedPeople = [<Avatar key="avatar" size={28}>AM</Avatar>, <PresenceDot key="dot" size={8} presence="busy" label="Beschäftigt" />];
const optionalRule = <RuleBuilder value={rule} onChange={() => {}} fields={[]} operators={[]} maxConditions={1} conditionsOnly allowGroups={false} maxDepth={1} checks={{ emptyGroup: false }} />;
const brand: BrandProfile = {
  id: 'default', name: 'Default', brand: '#1447E6', brandForeground: '#FFFFFF',
};

// Layered RelationshipGraph model + localisable labels (ADR-0003).
const layered: LayeredLayout = layoutLayeredGraph(
  [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', depth: 1 }],
  [{ id: 'ab', source: 'a', target: 'b', arrow: 'backward', emphasis: true }],
  { rootId: 'a', clusterThreshold: 0 },
);
const nextId: string | undefined = layeredNeighbor(layered, 'a', 'ArrowRight');
const graphLabels: Partial<RelationshipGraphLabels> = { zoomIn: DEFAULT_RELATIONSHIP_GRAPH_LABELS.zoomIn };

// DataWorkspace's sort (HAR-2623): one key in, one key (or null) out; a list in, a list out.
type Book = { id: string; title: string };
let single: DataWorkspaceSort | null = null;
let several: DataWorkspaceSort[] = [];
const sortOne = DataWorkspace<Book>({ label: 'Books', rows: [], getRowId: (r) => r.id, columns: [], sort: single, onSortChange: (s) => { single = s; void s?.columnId; } });
const sortNone = DataWorkspace({ label: 'Books', rows: [] as Book[], getRowId: (r) => r.id, columns: [], sort: null, onSortChange: (s) => { void s?.direction; } });
const sortMany = DataWorkspace({ label: 'Books', rows: [] as Book[], getRowId: (r) => r.id, columns: [], sort: several, onSortChange: (s) => { several = s; void s.length; } });
const bodyMetric = <ChartMetric value={0} label="Vorgänge" delta="−12 %" deltaTone="positive" align="start" />;
const crossPortfolioWave = [
  <AsOf key="asof" date="2027-03-13" now={new Date('2027-03-17T12:00:00Z')} />,
  <SaveStatus key="queued" state="queued" queuedCount={2} />,
  <Fieldset key="fs" legend="Contract"><FormGrid columns={2}><FormGrid.Item span="full">Body</FormGrid.Item></FormGrid></Fieldset>,
  <TaskChecklist key="tc" progress="1 of 2 done" tasks={[{ id: '1', title: 'Check', stateLabel: 'Open', tone: 'info' }]} />,
  <NotificationCenter key="nc" count={3} items={[]} status="idle" />,
];

export default {
  ErrorSummaryForm,
  AsOf, BrandProfiles, BuilderCanvas, Button, Card, ColorPicker, DateRangePicker,
  DiffViewer, Fieldset, Flow, FormGrid, LicensePositionBar, MatchReview, MetricInput, Modal, NotificationCenter, Pipeline, PipelineStage,
  RelationshipGraph, RuleBuilder, SaveStatus, SchedulingCalendar, StatusPill, TaskChecklist, Chart,
  PresetChart, ChartMetric, ChartLegend, buildThreeWayDiff, layoutRelationshipGraph, normalizeHex,
  stepMetricValue, layered, nextId, graphLabels, accent, body, space4, darkBg, renderButton, rule, optionalRule, brand, iconElements, sortOne, sortNone, sortMany, bodyMetric, sizedPeople, crossPortfolioWave,
};
