"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { boundRelationshipGraph, edgeLabelSize, layeredNeighbor, layoutLayeredGraph, separateEdgeLabels } from '../relationship-graph-model.js';
import type { LayeredItem, LayeredLayout, LayeredNavigationKey, RoutedEdge } from '../relationship-graph-model.js';
import { cx } from '../cx.js';
import { Maximize2Icon, Minimize2Icon, MinusIcon, PlusIcon, RotateCcwIcon, ScanIcon } from '../icons/components.js';
import { useKbdPlatform } from './Kbd.js';
import { prefersReducedMotion } from '../hooks/useReducedMotion.js';
import type { ResolvedRelationshipGraphProps } from './RelationshipGraph.js';
import { EquivalentRelationshipList } from './RelationshipGraphList.js';
import { Tooltip } from './Tooltip.js';

const EMPTY_IDS: ReadonlySet<string> = new Set<string>();
// useLayoutEffect warns during SSR; fall back to useEffect on the server.
const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 1.5;
/** The initial view never shrinks text below this to make a graph "fit". */
const READABLE_ZOOM = 0.75;
const ZOOM_STEP = 1.2;
const PAN_STEP = 64;
const FOCUS_MARGIN = 24;
/** A node's description names this many relationships, then points to the list (HAR-1387). */
const DESCRIBED_RELATIONS = 5;
/** How long the "Ctrl + scroll to zoom" hint stays after a plain wheel over the map. */
const HINT_MS = 1600;
/** An edge label's text size (the kit's meta, 12.5 px) and the smallest it may be drawn on screen. */
const LABEL_FONT_PX = 12.5;
const MIN_LABEL_PX = 11;
/** An edge label's chip around its measured text (the model's estimate uses the same padding). */
const LABEL_CHIP_PAD_X = 6;
const LABEL_CHIP_PAD_Y = 2;
const NAV_KEYS: readonly string[] =['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];

interface View { x: number; y: number; zoom: number }
interface Size { width: number; height: number }

const clampZoom = (zoom: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
/** The height of the map footer's band along the viewport's bottom edge (0 with no footer). */
const footerGutter = (viewport: HTMLElement, footer: HTMLElement | null): number =>
  footer && footer.parentElement === viewport ? Math.min(footer.offsetHeight, viewport.clientHeight) : 0;

function initialView(layout: LayeredLayout, size: Size): View {
  if (size.width === 0 || size.height === 0 || layout.width === 0 || layout.height === 0) return { x: 0, y: 0, zoom: 1 };
  const fit = Math.min(size.width / layout.width, size.height / layout.height);
  if (fit < READABLE_ZOOM) return { x: 0, y: 0, zoom: READABLE_ZOOM };
  const zoom = Math.min(fit, 1);
  return { x: (size.width - layout.width * zoom) / 2, y: Math.max(0, (size.height - layout.height * zoom) / 2), zoom };
}

function fitView(layout: LayeredLayout, size: Size): View {
  if (size.width === 0 || size.height === 0 || layout.width === 0 || layout.height === 0) return { x: 0, y: 0, zoom: 1 };
  const zoom = clampZoom(Math.min(size.width / layout.width, size.height / layout.height, 1));
  return { x: (size.width - layout.width * zoom) / 2, y: Math.max(0, (size.height - layout.height * zoom) / 2), zoom };
}

const arrowPoints = '0,0 -8,-4.5 -8,4.5';


/** `RelationshipGraph layout="layered"` (ADR-0003). Internal — reached through RelationshipGraph. */
export function LayeredRelationshipGraph({
  nodes, edges, selectedId, onSelect, onExpandNeighbors, onOpenDetails, maxNodes = 400,
  density = 'standard', highlightedNodeIds = EMPTY_IDS, conflictedNodeIds = EMPTY_IDS,
  highlightedEdgeIds = EMPTY_IDS, conflictedEdgeIds = EMPTY_IDS, legend = [], className, labels,
  rootId, renderNode, nodeAriaLabel, renderCluster, clusterThreshold, expandedClusterIds,
  onToggleCluster, dimmedNodeIds = EMPTY_IDS, edgeLabels = 'auto', showList = true, height,
  focusId, onFocusChange, controls = 'full', initialView: initialViewMode = 'readable', revealId, markRoot,
}: ResolvedRelationshipGraphProps) {
  const hintId = useId();
  const describeId = useId();
  const viewportHintId = useId();
  const compact = controls === 'compact';
  const bounded = useMemo(() => boundRelationshipGraph(nodes, edges, maxNodes), [nodes, edges, maxNodes]);
  const [localExpanded, setLocalExpanded] = useState<ReadonlySet<string>>(EMPTY_IDS);
  const expanded = expandedClusterIds ?? localExpanded;
  const layout = useMemo(
    () => layoutLayeredGraph(bounded.nodes, bounded.edges, {
      ...(rootId !== undefined ? { rootId } : {}),
      ...(clusterThreshold !== undefined ? { clusterThreshold } : {}),
      expandedClusterIds: expanded,
      density,
    }),
    [bounded, rootId, clusterThreshold, expanded, density],
  );
  const itemById = useMemo(() => new Map(layout.items.map((item) => [item.id, item])), [layout]);
  // The first view, and the one Reset (and `0`) returns to.
  const startView = useCallback(
    (forLayout: LayeredLayout, forSize: Size): View =>
      initialViewMode === 'fit' ? fitView(forLayout, forSize) : initialView(forLayout, forSize),
    [initialViewMode],
  );

  const viewportRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLButtonElement>());
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const edgesRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [animate, setAnimate] = useState(false);
  const [localFocus, setLocalFocus] = useState<string | undefined>(undefined);
  const [hoverId, setHoverId] = useState<string | undefined>(undefined);
  // The item that really has the keyboard focus — not the roving tab stop, which the root holds
  // before anyone tabs in (HAR-1387: its 53 labels were drawn on load).
  const [focusWithinId, setFocusWithinId] = useState<string | undefined>(undefined);
  const [fullscreen, setFullscreen] = useState(false);
  const [wheelHint, setWheelHint] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const fullscreenRef = useRef(fullscreen);
  fullscreenRef.current = fullscreen;
  const compactRef = useRef(compact);
  compactRef.current = compact;
  const pendingFocus = useRef<string | undefined>(undefined);
  const initialisedFor = useRef<string | undefined>(undefined);
  const refitOnResize = useRef(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const modifier = useKbdPlatform() === 'mac' ? '⌘' : 'Ctrl';

  const rootItemId = layout.rootId !== undefined ? layout.itemOf[layout.rootId] : layout.items[0]?.id;
  const requestedFocus = focusId !== undefined ? (layout.itemOf[focusId] ?? focusId) : localFocus;
  const focusedId = requestedFocus !== undefined && itemById.has(requestedFocus) ? requestedFocus : rootItemId;
  const selectedItemId = selectedId !== undefined ? layout.itemOf[selectedId] : undefined;
  const edgesByItem = useMemo(() => {
    const map = new Map<string, RoutedEdge[]>();
    for (const edge of layout.edges) {
      let from = map.get(edge.source);
      if (!from) { from = []; map.set(edge.source, from); }
      from.push(edge);
      if (edge.target !== edge.source) {
        let to = map.get(edge.target);
        if (!to) { to = []; map.set(edge.target, to); }
        to.push(edge);
      }
    }
    return map;
  }, [layout]);

  // The free part of the viewport: above the map footer's band (compact controls), whose height
  // fit, the first view, Reset and zoom-about-the-centre leave clear, so they never put a node
  // under the hint, the zoom level or the controls (PR #166 review).
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: Math.max(0, element.clientHeight - footerGutter(element, footerRef.current)) });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (footerRef.current) observer.observe(footerRef.current);
    return () => observer.disconnect();
  }, [compact]);

  // Initial view once per root (a cluster toggle or data refresh must not jump the view).
  useEffect(() => {
    if (size.width === 0) return;
    const key = `${layout.rootId ?? ''}`;
    if (initialisedFor.current === key) return;
    initialisedFor.current = key;
    setView(startView(layout, size));
  }, [layout, size, startView]);

  // Entering or leaving full screen resizes the viewport: show the start view at the new size.
  useEffect(() => {
    if (!refitOnResize.current || size.width === 0) return;
    refitOnResize.current = false;
    setAnimate(false);
    setView(startView(layoutRef.current, size));
  }, [size, startView]);

  // Full screen covers the page, so the page behind it must not scroll.
  useEffect(() => {
    if (!fullscreen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, [fullscreen]);

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  const moveView = useCallback((next: View, smooth: boolean) => {
    // A pan, zoom or reveal glides; with reduced motion (the OS's or the app's own data-motion
    // choice, read at the moment of the move) it lands at once (HAR-1639, the motion contract).
    setAnimate(smooth && !prefersReducedMotion());
    setView(next);
  }, []);

  const ensureVisible = useCallback((id: string, smooth: boolean) => {
    const element = viewportRef.current;
    const item = layoutRef.current.items.find((candidate) => candidate.id === id);
    if (!element || !item) return;
    const { x, y, zoom } = viewRef.current;
    const width = element.clientWidth;
    const heightPx = element.clientHeight;
    const left = item.x * zoom + x;
    const top = item.y * zoom + y;
    const right = left + item.width * zoom;
    const bottom = top + item.height * zoom;
    let nextX = x;
    let nextY = y;
    if (left < FOCUS_MARGIN) nextX += FOCUS_MARGIN - left;
    else if (right > width - FOCUS_MARGIN) nextX -= right - (width - FOCUS_MARGIN);
    // The map's footer (hint, zoom level, controls) covers its bottom edge: keep the item above it.
    const footer = footerRef.current;
    const bottomMargin = footer ? Math.max(FOCUS_MARGIN, heightPx - footer.offsetTop + 8) : FOCUS_MARGIN;
    if (top < FOCUS_MARGIN) nextY += FOCUS_MARGIN - top;
    else if (bottom > heightPx - bottomMargin) nextY -= bottom - (heightPx - bottomMargin);
    if (nextX !== x || nextY !== y) moveView({ x: nextX, y: nextY, zoom }, smooth);
  }, [moveView]);

  const focusItem = useCallback((id: string) => {
    setLocalFocus(id);
    onFocusChange?.(id);
    requestAnimationFrame(() => {
      itemRefs.current.get(id)?.focus({ preventScroll: true });
      ensureVisible(id, true);
    });
  }, [ensureVisible, onFocusChange]);

  // Controlled focus, and focus requested before a layout change (cluster toggle).
  useEffect(() => {
    const wanted = pendingFocus.current;
    if (wanted !== undefined && itemById.has(wanted)) {
      pendingFocus.current = undefined;
      focusItem(wanted);
    }
  }, [itemById, focusItem]);
  // Moves focus when the requested id changes (or its item first appears) after
  // mount — never on first render, so a page load does not steal focus.
  const controlledTarget = focusId !== undefined ? (layout.itemOf[focusId] ?? focusId) : undefined;
  const controlledPresent = controlledTarget !== undefined && itemById.has(controlledTarget);
  const controlledKey = `${controlledTarget ?? ''}|${controlledPresent}`;
  const lastControlledKey = useRef(controlledKey);
  useEffect(() => {
    if (lastControlledKey.current === controlledKey) return;
    lastControlledKey.current = controlledKey;
    if (!controlledPresent || controlledTarget === undefined) return;
    requestAnimationFrame(() => {
      itemRefs.current.get(controlledTarget)?.focus({ preventScroll: true });
      ensureVisible(controlledTarget, true);
    });
  }, [controlledKey, controlledTarget, controlledPresent, ensureVisible]);

  // Bring `revealId` into view without focus (HAR-1639): when it changes, or once its item and
  // the first view exist. A cluster stands in for a member it hides.
  const revealTarget = revealId !== undefined ? (layout.itemOf[revealId] ?? revealId) : undefined;
  const revealReady = revealTarget !== undefined && itemById.has(revealTarget) && size.width > 0;
  const revealedKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!revealReady || revealTarget === undefined || initialisedFor.current === undefined) return;
    if (revealedKey.current === revealTarget) return;
    revealedKey.current = revealTarget;
    requestAnimationFrame(() => ensureVisible(revealTarget, true));
  }, [revealReady, revealTarget, ensureVisible]);
  useEffect(() => { if (revealId === undefined) revealedKey.current = undefined; }, [revealId]);

  // Ctrl/⌘ + wheel zooms around the pointer; a plain wheel scrolls the page (in full
  // screen there is no page to scroll, so it zooms). With the compact controls, a plain
  // wheel over the map says how to zoom instead of doing nothing visible.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey && !fullscreenRef.current) {
        if (compactRef.current) {
          setWheelHint(true);
          clearTimeout(hintTimer.current);
          hintTimer.current = setTimeout(() => setWheelHint(false), HINT_MS);
        }
        return;
      }
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const current = viewRef.current;
      const zoom = clampZoom(current.zoom * Math.exp(-event.deltaY * 0.002));
      const ratio = zoom / current.zoom;
      setAnimate(false);
      setView({ zoom, x: px - (px - current.x) * ratio, y: py - (py - current.y) * ratio });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);

  // Drag to pan; two pointers pinch to zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | undefined>(undefined);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('button')) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinchDistance.current = undefined;
    setAnimate(false);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, current);
    const all = [...pointers.current.values()];
    if (all.length >= 2) {
      const [a, b] = all as [{ x: number; y: number }, { x: number; y: number }];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = event.currentTarget.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - rect.left;
      const my = (a.y + b.y) / 2 - rect.top;
      if (pinchDistance.current !== undefined && pinchDistance.current > 0) {
        const base = viewRef.current;
        const zoom = clampZoom(base.zoom * (distance / pinchDistance.current));
        const ratio = zoom / base.zoom;
        setView({ zoom, x: mx - (mx - base.x) * ratio, y: my - (my - base.y) * ratio });
      }
      pinchDistance.current = distance;
      return;
    }
    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    setView((value) => ({ ...value, x: value.x + dx, y: value.y + dy }));
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    pinchDistance.current = undefined;
  };

  const zoomBy = (factor: number) => {
    const current = viewRef.current;
    const zoom = clampZoom(current.zoom * factor);
    const ratio = zoom / current.zoom;
    const cx0 = size.width / 2;
    const cy0 = size.height / 2;
    moveView({ zoom, x: cx0 - (cx0 - current.x) * ratio, y: cy0 - (cy0 - current.y) * ratio }, true);
  };
  const panBy = (dx: number, dy: number) => moveView({ ...viewRef.current, x: viewRef.current.x + dx, y: viewRef.current.y + dy }, true);
  const resetView = () => moveView(startView(layout, size), true);

  const toggleFullscreen = () => {
    const next = !fullscreenRef.current;
    refitOnResize.current = true;
    setFullscreen(next);
    // Entering puts the keyboard on the map; leaving returns it to the toggle (WCAG 2.4.3).
    requestAnimationFrame(() => (next ? viewportRef.current : fullscreenButtonRef.current)?.focus({ preventScroll: true }));
  };

  // The compact map's keyboard. Arrow keys pan only when the map itself has focus (a
  // focused item's arrows move between items); + − 0 and Escape work from anywhere in it.
  const onViewportKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!compact || event.altKey || event.ctrlKey || event.metaKey) return;
    const onMap = event.target === event.currentTarget;
    if (onMap && event.key === 'ArrowLeft') panBy(PAN_STEP, 0);
    else if (onMap && event.key === 'ArrowRight') panBy(-PAN_STEP, 0);
    else if (onMap && event.key === 'ArrowUp') panBy(0, PAN_STEP);
    else if (onMap && event.key === 'ArrowDown') panBy(0, -PAN_STEP);
    else if (event.key === '+' || event.key === '=') zoomBy(ZOOM_STEP);
    else if (event.key === '-' || event.key === '_') zoomBy(1 / ZOOM_STEP);
    else if (event.key === '0') resetView();
    else if (event.key === 'Escape' && fullscreen) toggleFullscreen();
    else return;
    event.preventDefault();
  };

  const toggleCluster = (clusterId: string, focusAfter: string) => {
    const isExpanded = expanded.has(clusterId);
    pendingFocus.current = focusAfter;
    if (expandedClusterIds === undefined) {
      setLocalExpanded((previous) => {
        const next = new Set(previous);
        if (isExpanded) next.delete(clusterId);
        else next.add(clusterId);
        return next;
      });
    }
    onToggleCluster?.(clusterId, !isExpanded);
  };

  const activate = (item: LayeredItem) => {
    if (item.cluster) {
      toggleCluster(item.cluster.id, item.cluster.members[0]?.id ?? item.id);
      return;
    }
    if (item.node) {
      setLocalFocus(item.id);
      onFocusChange?.(item.id);
      onSelect?.(item.node);
    }
  };

  const onItemKeyDown = (event: KeyboardEvent<HTMLButtonElement>, item: LayeredItem) => {
    if (NAV_KEYS.includes(event.key)) {
      event.preventDefault();
      const next = layeredNeighbor(layout, item.id, event.key as LayeredNavigationKey);
      if (next !== undefined) focusItem(next);
    }
  };

  const labelFor = (item: LayeredItem): string => {
    if (item.cluster) {
      const cluster = item.cluster;
      return `${labels.cluster(cluster.members.length, cluster.type, cluster.edgeLabel)}, ${labels.expandCluster}`;
    }
    const node = item.node!;
    const conflict = conflictedNodeIds.has(node.id) ? labels.conflict : undefined;
    if (nodeAriaLabel) return [nodeAriaLabel(node), item.inCycle ? labels.cycle : undefined, conflict].filter(Boolean).join(', ');
    return [node.label, node.type, node.description, labels.relationships(item.degree), item.inCycle ? labels.cycle : undefined, conflict]
      .filter(Boolean)
      .join(', ');
  };

  // Each node says its relationships (HAR-1639): the edge layer is drawn for the eye only.
  const nodeLabelById = useMemo(() => new Map(bounded.nodes.map((node) => [node.id, node.label])), [bounded.nodes]);
  const relationsOf = useMemo(() => {
    const map = new Map<string, string[]>();
    const add = (id: string, text: string) => { const list = map.get(id); if (list) list.push(text); else map.set(id, [text]); };
    for (const edge of bounded.edges) {
      if (!nodeLabelById.has(edge.source) || !nodeLabelById.has(edge.target) || edge.source === edge.target) continue;
      const relation = edge.label ?? edge.type ?? labels.relationship;
      const note = edge.description ? ` (${edge.description})` : '';
      add(edge.source, `${labels.relationTo(relation, nodeLabelById.get(edge.target)!)}${note}`);
      add(edge.target, `${labels.relationFrom(relation, nodeLabelById.get(edge.source)!)}${note}`);
    }
    // A hub's description names a few and points to the list: 2,890 characters at 300 nodes
    // were read on every focus (HAR-1387).
    const described = new Map<string, string>();
    for (const [id, list] of map) {
      const hidden = list.length - DESCRIBED_RELATIONS;
      described.set(id, hidden > 0
        ? `${list.slice(0, DESCRIBED_RELATIONS).join('; ')}; ${labels.moreRelations(hidden, showList)}`
        : list.join('; '));
    }
    return described;
  }, [bounded.edges, nodeLabelById, labels, showList]);
  const showRoot = markRoot ?? rootId !== undefined;

  const showBaseLabel = (edge: RoutedEdge): boolean => {
    if (edgeLabels === 'never' || edge.label === undefined) return false;
    if (edgeLabels === 'always') return true;
    // Said once by the column header.
    if (edge.columnLabel) return false;
    return edge.autoLabel || selectedItemId === edge.source || selectedItemId === edge.target || focusWithinId === edge.source || focusWithinId === edge.target;
  };

  const viewportStyle = (height !== undefined ? { '--uix-relationship-graph-height': height } : {}) as CSSProperties;
  // Edge labels keep their size on screen when the map is zoomed out (operator review 2026-10-23:
  // at a 62 % fit the 12.5 px labels were 7 px glyphs). Each label is counter-scaled by up to
  // 1 / zoom (never below the map's own size: on screen never larger than at 100 %), but only as far
  // as its chip still fits its room (the column gap or a bus stub), so it never covers a node. A
  // label that would then be under 11 px on screen is left out until the map is zoomed in (not with
  // edgeLabels="always"); its relation is in the column header (when shared), the descriptions and
  // the list. The zoom is
  // rounded down in steps of 0.05, so the size on screen is never under the estimate and a wheel
  // zoom places the labels again a few times, not on every frame; panning never does.
  const zoomStep = Math.min(1, Math.max(0.05, Math.floor(view.zoom * 20) / 20));
  const stageStyle = {
    width: layout.width,
    height: layout.height,
    transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
  } as CSSProperties;
  const zoomPercent = Math.round(view.zoom * 100);
  // Labels drawn now, at the size they take on screen: moved apart where two would overlap; one
  // that would drift too far or cover a node is left out. A label that says what others say (the
  // same words) gives way first to a one-of-a-kind, toned or emphasised one. Decoupled from
  // `hoverId` so pointer hover never re-runs separateEdgeLabels across the whole graph.
  const labelPlacement = useMemo(() => {
    const shown = layout.edges.filter(showBaseLabel);
    const count = new Map<string, number>();
    for (const edge of shown) count.set(edge.label ?? '', (count.get(edge.label ?? '') ?? 0) + 1);
    const scales = new Map<string, number>();
    const boxes = [];
    for (const edge of shown) {
      const lines = edge.kind === 'cycle' ? [...edge.labelLines, labels.cycle] : edge.labelLines;
      const size = edgeLabelSize(lines);
      const scale = Math.max(1, Math.min(1 / zoomStep, edge.labelRoom / size.width));
      // under 11 px on screen: too small to read here, left out until the map is zoomed in, unless
      // the product asked for every label (edgeLabels="always", TENSOR's K3 map)
      if (edgeLabels !== 'always' && LABEL_FONT_PX * scale * zoomStep < MIN_LABEL_PX - 0.01) continue;
      scales.set(edge.id, scale);
      const priority = (selectedItemId === edge.source || selectedItemId === edge.target ? 4 : 0) + (edge.tone || edge.emphasis ? 2 : 0) + (count.get(edge.label ?? '') === 1 ? 1 : 0);
      boxes.push({ id: edge.id, x: edge.labelX, y: edge.labelY, width: size.width * scale, height: size.height * scale, priority });
    }
    const placed = separateEdgeLabels(boxes, { maxShift: 48 / zoomStep, obstacles: layout.items });
    return new Map([...placed].map(([id, place]) => [id, { ...place, scale: scales.get(id) ?? 1 }]));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- showBaseLabel reads exactly these
  }, [layout, edgeLabels, selectedItemId, focusWithinId, labels, zoomStep]);

  // HAR-1387: a pan or a zoom changes the stage's transform and nothing else. The edges, the
  // items and the list are kept from the last render unless what they show changed, so dragging
  // a 600-node map does not rebuild 600 buttons and 700 paths per pointer move (measured: p95
  // frame time 450 ms before, see tests/a11y/relationship-graph-gaps.spec.mjs). Handlers reach the
  // latest props through a ref, so they do not invalidate the kept layers.
  const live = useRef({ activate, onItemKeyDown, onFocusChange, toggleCluster, onSelect });
  live.current = { activate, onItemKeyDown, onFocusChange, toggleCluster, onSelect };

  const orderedBaseEdges = useMemo(() => {
    // Active edges are drawn last, so a highlighted bus edge is not covered on the shared trunk.
    return layout.edges
      .map((edge) => ({ edge, active: selectedItemId === edge.source || selectedItemId === edge.target || edge.edgeIds.some((id) => highlightedEdgeIds.has(id)) }))
      .sort((a, b) => Number(a.active) - Number(b.active));
  }, [layout, selectedItemId, highlightedEdgeIds]);

  const baseEdgePaths = useMemo(() => {
    const dimmed = (edge: RoutedEdge) => (dimmedNodeIds.has(edge.source) && dimmedNodeIds.has(edge.target)) || undefined;
    return orderedBaseEdges.map(({ edge, active }) => {
      const angle = (edge.arrowAngle * 180) / Math.PI;
      return <g
        key={edge.id}
        className="uix-relationship-graph__link"
        data-edge={edge.id}
        data-kind={edge.kind}
        data-bus={edge.bus || undefined}
        data-active={active || undefined}
        data-emphasis={edge.emphasis || undefined}
        data-conflicted={edge.edgeIds.some((id) => conflictedEdgeIds.has(id)) || undefined}
        data-dimmed={dimmed(edge)}
        data-variant={edge.variant === 'dashed' ? 'dashed' : undefined}
        data-tone={edge.tone}
      >
        <path d={edge.path} />
        {edge.arrow !== 'none' && <polygon points={arrowPoints} transform={`translate(${edge.arrowX} ${edge.arrowY}) rotate(${angle})`} />}
      </g>;
    });
  }, [orderedBaseEdges, conflictedEdgeIds, dimmedNodeIds]);

  const baseEdgeLabels = useMemo(() => {
    const dimmed = (edge: RoutedEdge) => (dimmedNodeIds.has(edge.source) && dimmedNodeIds.has(edge.target)) || undefined;
    return <g className="uix-relationship-graph__edge-labels">
      {orderedBaseEdges.map(({ edge, active }) => {
        const placed = labelPlacement.get(edge.id);
        if (!placed || placed.hidden) return null;
        const lines = edge.kind === 'cycle' ? [...edge.labelLines, labels.cycle] : edge.labelLines;
        const chip = edgeLabelSize(lines);
        return <g
          key={edge.id}
          className="uix-relationship-graph__edge-label"
          data-edge={edge.id}
          data-active={active || undefined}
          data-dimmed={dimmed(edge)}
          data-tone={edge.tone}
          data-moved={placed.y !== edge.labelY || undefined}
          style={placed.scale !== 1 ? ({ '--uix-graph-label-scale': placed.scale } as CSSProperties) : undefined}
        >
          <rect x={placed.x - chip.width / 2} y={placed.y - chip.height / 2} width={chip.width} height={chip.height} rx={4} />
          <text x={placed.x} y={placed.y} textAnchor="middle" dominantBaseline="central">
            {lines.map((line, index) => (
              <tspan key={index} x={placed.x} dy={index === 0 ? `${-(lines.length - 1) * 0.6}em` : '1.2em'}>{line}</tspan>
            ))}
          </text>
        </g>;
      })}
    </g>;
  }, [orderedBaseEdges, dimmedNodeIds, labelPlacement, labels]);

  // Lightweight hover overlay: highlights only the few edges incident to `hoverId` on top of the
  // base layer without rebuilding `baseEdgePaths` or re-running `separateEdgeLabels`.
  const hoverOverlay = useMemo(() => {
    if (hoverId === undefined) return null;
    const incident = edgesByItem.get(hoverId);
    if (!incident || incident.length === 0) return null;
    const dimmed = (edge: RoutedEdge) => (dimmedNodeIds.has(edge.source) && dimmedNodeIds.has(edge.target)) || undefined;
    const extraLabels: ReactNode[] = [];
    if (edgeLabels === 'auto') {
      for (const edge of incident) {
        if (edge.label === undefined || edge.columnLabel) continue;
        const existing = labelPlacement.get(edge.id);
        if (existing && !existing.hidden) continue;
        const lines = edge.kind === 'cycle' ? [...edge.labelLines, labels.cycle] : edge.labelLines;
        const chip = edgeLabelSize(lines);
        const scale = Math.max(1, Math.min(1 / zoomStep, edge.labelRoom / chip.width));
        if (LABEL_FONT_PX * scale * zoomStep < MIN_LABEL_PX - 0.01) continue;
        extraLabels.push(
          <g
            key={`hover-label-${edge.id}`}
            className="uix-relationship-graph__edge-label"
            data-hover-label=""
            data-edge={edge.id}
            data-active="true"
            data-dimmed={dimmed(edge)}
            data-tone={edge.tone}
            style={scale !== 1 ? ({ '--uix-graph-label-scale': scale } as CSSProperties) : undefined}
          >
            <rect x={edge.labelX - chip.width / 2} y={edge.labelY - chip.height / 2} width={chip.width} height={chip.height} rx={4} />
            <text x={edge.labelX} y={edge.labelY} textAnchor="middle" dominantBaseline="central">
              {lines.map((line, index) => (
                <tspan key={index} x={edge.labelX} dy={index === 0 ? `${-(lines.length - 1) * 0.6}em` : '1.2em'}>{line}</tspan>
              ))}
            </text>
          </g>,
        );
      }
    }
    return <>
      {incident.map((edge) => {
        const angle = (edge.arrowAngle * 180) / Math.PI;
        return <g
          key={`hover-link-${edge.id}`}
          className="uix-relationship-graph__link"
          data-hover-link=""
          data-edge={edge.id}
          data-kind={edge.kind}
          data-bus={edge.bus || undefined}
          data-active="true"
          data-emphasis={edge.emphasis || undefined}
          data-conflicted={edge.edgeIds.some((id) => conflictedEdgeIds.has(id)) || undefined}
          data-dimmed={dimmed(edge)}
          data-variant={edge.variant === 'dashed' ? 'dashed' : undefined}
          data-tone={edge.tone}
        >
          <path d={edge.path} />
          {edge.arrow !== 'none' && <polygon points={arrowPoints} transform={`translate(${edge.arrowX} ${edge.arrowY}) rotate(${angle})`} />}
        </g>;
      })}
      {extraLabels.length > 0 && <g className="uix-relationship-graph__edge-labels">{extraLabels}</g>}
    </>;
  }, [hoverId, edgesByItem, dimmedNodeIds, conflictedEdgeIds, edgeLabels, labelPlacement, labels, zoomStep]);

  const edgeLayer = (
    <svg ref={edgesRef} className="uix-relationship-graph__edges" width={layout.width} height={layout.height} aria-hidden="true" focusable="false">
      {baseEdgePaths}
      {/* Labels above every line, each on a chip of the map's own surface, so no line runs through
          the words (operator review 2026-10-23: a later edge was drawn over an earlier label). The
          tone is the chip's border; the words keep the text colour. The chip is sized from the
          estimate here and fitted to the measured text after layout. */}
      {baseEdgeLabels}
      {hoverOverlay}
    </svg>
  );

  // Mark already-placed base labels of hovered edges active without rebuilding `baseEdgeLabels`.
  useIsomorphicLayoutEffect(() => {
    const svg = edgesRef.current;
    if (!svg || hoverId === undefined) return;
    const incident = edgesByItem.get(hoverId);
    if (!incident || incident.length === 0) return;
    const incidentIds = new Set(incident.map((edge) => edge.id));
    const marked: SVGGElement[] = [];
    for (const group of Array.from(svg.querySelectorAll<SVGGElement>('.uix-relationship-graph__edge-label:not([data-hover-label])'))) {
      const edgeId = group.dataset.edge;
      if (edgeId && incidentIds.has(edgeId) && !group.hasAttribute('data-active')) {
        group.setAttribute('data-active', 'true');
        marked.push(group);
      }
    }
    return () => {
      for (const group of marked) group.removeAttribute('data-active');
    };
  }, [hoverId, edgesByItem, baseEdgeLabels]);

  // Fit each label's chip to its measured text before paint (batching all reads before writes).
  const fitLabelChips = (selector: string) => {
    const svg = edgesRef.current;
    if (!svg) return;
    const measurements: Array<{ rect: SVGRectElement; box: DOMRect }> = [];
    for (const group of Array.from(svg.querySelectorAll<SVGGElement>(selector))) {
      const text = group.querySelector('text');
      const rect = group.querySelector('rect');
      if (!text || !rect || typeof text.getBBox !== 'function') continue;
      let box: DOMRect;
      try { box = text.getBBox(); } catch { continue; }
      if (box.width === 0) continue;
      measurements.push({ rect, box });
    }
    for (const { rect, box } of measurements) {
      rect.setAttribute('x', String(box.x - LABEL_CHIP_PAD_X));
      rect.setAttribute('y', String(box.y - LABEL_CHIP_PAD_Y));
      rect.setAttribute('width', String(box.width + 2 * LABEL_CHIP_PAD_X));
      rect.setAttribute('height', String(box.height + 2 * LABEL_CHIP_PAD_Y));
    }
  };
  useIsomorphicLayoutEffect(() => {
    fitLabelChips('.uix-relationship-graph__edge-label:not([data-hover-label])');
  }, [baseEdgeLabels]);
  useIsomorphicLayoutEffect(() => {
    if (hoverOverlay) fitLabelChips('.uix-relationship-graph__edge-label[data-hover-label]');
  }, [hoverOverlay]);
  const itemLayer = useMemo(() => <>
    {layout.columns.map((column) => <div
      key={column.depth}
      className="uix-relationship-graph__column"
      aria-hidden="true"
      style={{ left: column.x, width: layout.nodeWidth + 64 }}
    >{labels.column(column.depth, column.count)}{column.edgeLabel !== undefined && <> · {column.edgeLabel}</>}</div>)}
    <div role="group" aria-roledescription={labels.roleDescription} aria-label={labels.graphSummary(bounded.nodes.length, bounded.edges.length)} aria-describedby={hintId}>
      {layout.items.map((item, itemIndex) => {
        const selected = item.id === selectedItemId;
        const relations = item.node ? relationsOf.get(item.node.id) : undefined;
        const dimmed = item.node ? dimmedNodeIds.has(item.node.id) : item.cluster!.members.every((member) => dimmedNodeIds.has(member.id));
        const body = item.cluster
          ? (renderCluster?.(item.cluster) ?? <>
              <span className="uix-relationship-graph__item-label">{labels.cluster(item.cluster.members.length, item.cluster.type, item.cluster.edgeLabel)}</span>
              <span className="uix-relationship-graph__item-meta">{labels.expandCluster}</span>
            </>)
          : (renderNode?.(item.node!, { selected, dimmed }) ?? <>
              <span className="uix-relationship-graph__item-label">{item.node!.label}</span>
              {(item.node!.type || item.node!.description) && <span className="uix-relationship-graph__item-meta">{[item.node!.type, item.node!.description].filter(Boolean).join(' · ')}</span>}
            </>);
        return <button
          key={item.id}
          ref={(element) => {
            if (element) itemRefs.current.set(item.id, element);
            else itemRefs.current.delete(item.id);
          }}
          type="button"
          className="uix-relationship-graph__item"
          data-kind={item.kind}
          data-node-id={item.id}
          data-selected={selected || undefined}
          data-dimmed={dimmed || undefined}
          data-highlighted={(item.node && highlightedNodeIds.has(item.node.id)) || undefined}
          data-conflicted={(item.node && conflictedNodeIds.has(item.node.id)) || undefined}
          data-root={(showRoot && item.id === rootItemId) || undefined}
          data-tone={item.node?.tone}
          data-flag={item.inCycle || undefined}
          style={{ left: item.x, top: item.y, width: item.width, height: item.height }}
          tabIndex={item.id === focusedId ? 0 : -1}
          aria-label={labelFor(item)}
          aria-describedby={relations ? `${describeId}-${itemIndex}` : undefined}
          {...(item.cluster ? { 'aria-expanded': false } : { 'aria-pressed': selected })}
          onClick={() => live.current.activate(item)}
          onKeyDown={(event) => live.current.onItemKeyDown(event, item)}
          onFocus={() => {
            setFocusWithinId(item.id);
            if (item.id === focusedId) return;
            setLocalFocus(item.id);
            live.current.onFocusChange?.(item.id);
          }}
          onBlur={() => setFocusWithinId((current) => (current === item.id ? undefined : current))}
          onPointerEnter={() => setHoverId(item.id)}
          onPointerLeave={() => setHoverId((current) => (current === item.id ? undefined : current))}
        >
          {body}
          {item.inCycle && <span className="uix-relationship-graph__item-flag" aria-hidden="true">{labels.cycle}</span>}
        </button>;
      })}
    </div>
    <div hidden>{layout.items.map((item, itemIndex) => {
      const relations = item.node ? relationsOf.get(item.node.id) : undefined;
      return relations ? <span key={item.id} id={`${describeId}-${itemIndex}`}>{relations}</span> : null;
    })}</div>
    {layout.items.filter((item) => item.expandedGroup).map((item) => {
      const group = item.expandedGroup!;
      return <button
        key={`collapse:${group.id}`}
        type="button"
        className="uix-relationship-graph__collapse"
        aria-expanded="true"
        style={{ left: item.x, top: item.y - 26, width: item.width }}
        onClick={() => live.current.toggleCluster(group.id, group.id)}
      >{labels.collapseCluster(group.members.length, group.type)}</button>;
    })}
  </>, [layout, labels, selectedItemId, focusedId, relationsOf, dimmedNodeIds, highlightedNodeIds, conflictedNodeIds, showRoot, rootItemId, describeId, hintId, bounded, renderNode, renderCluster, nodeAriaLabel]);
  const listLayer = useMemo(() => showList && <EquivalentRelationshipList
    nodes={bounded.nodes}
    edges={bounded.edges}
    selectedId={selectedId}
    labels={labels}
    onSelect={(id) => { const node = bounded.nodes.find((candidate) => candidate.id === id); if (node) live.current.onSelect?.(node); }}
    onExpandNeighbors={onExpandNeighbors}
    onOpenDetails={onOpenDetails}
  />, [showList, bounded, selectedId, labels, onExpandNeighbors, onOpenDetails]);

  // One icon control of the compact cluster: a named button, its words in a tooltip.
  const control = (
    label: string,
    icon: ReactNode,
    onClick: () => void,
    { disabled = false, keys, ref }: { disabled?: boolean; keys?: readonly string[]; ref?: typeof fullscreenButtonRef } = {},
  ) => (
    <Tooltip label={label} placement="top" {...(keys ? { shortcut: keys } : {})}>
      <button ref={ref} type="button" className="uix-relationship-graph__control" aria-label={label} onClick={onClick} disabled={disabled}>
        {icon}
      </button>
    </Tooltip>
  );

  return <section
    className={cx(
      'uix-relationship-graph',
      'uix-relationship-graph--layered',
      compact && 'uix-relationship-graph--map',
      fullscreen && 'uix-relationship-graph--fullscreen',
      density === 'compact' && 'uix-relationship-graph--compact',
      className,
    )}
    aria-label={labels.graph}
  >
    {controls === 'full' && <div className="uix-relationship-graph__toolbar" role="group" aria-label={labels.controls}>
      <button type="button" onClick={() => zoomBy(ZOOM_STEP)} disabled={view.zoom >= MAX_ZOOM}>{labels.zoomIn}</button>
      <button type="button" onClick={() => zoomBy(1 / ZOOM_STEP)} disabled={view.zoom <= MIN_ZOOM}>{labels.zoomOut}</button>
      <button type="button" onClick={() => moveView(fitView(layout, size), true)}>{labels.fit}</button>
      <button type="button" onClick={resetView}>{labels.reset}</button>
      <button type="button" onClick={() => panBy(PAN_STEP, 0)} aria-label={labels.panLeft}>{labels.left}</button>
      <button type="button" onClick={() => panBy(0, PAN_STEP)} aria-label={labels.panUp}>{labels.up}</button>
      <button type="button" onClick={() => panBy(0, -PAN_STEP)} aria-label={labels.panDown}>{labels.down}</button>
      <button type="button" onClick={() => panBy(-PAN_STEP, 0)} aria-label={labels.panRight}>{labels.right}</button>
      <span aria-live="polite">{labels.zoomLevel(zoomPercent)}</span>
    </div>}
    {bounded.omittedNodeCount > 0 && <p className="uix-relationship-graph__bounded" role="status">{labels.bounded(bounded.nodes.length, bounded.omittedNodeCount)}</p>}
    <p id={hintId} className="uix-visually-hidden">{labels.keyboardHint}</p>
    {compact && <p id={viewportHintId} className="uix-visually-hidden">{labels.viewportKeyboardHint}</p>}
    <div
      ref={viewportRef}
      className="uix-relationship-graph__viewport"
      style={viewportStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      // A pan must never become a native drag of the words under the pointer (operator review
      // 2026-10-23: a ghost of the node labels followed the pointer). The map is also unselectable
      // in CSS; the list below it stays selectable, and every name is still read by screen readers.
      onDragStart={(event) => event.preventDefault()}
      {...(compact
        ? {
            tabIndex: 0,
            role: 'group',
            'aria-label': labels.graph,
            'aria-describedby': viewportHintId,
            onKeyDown: onViewportKeyDown,
          }
        : {})}
    >
      <div className="uix-relationship-graph__stage" style={stageStyle} data-animate={animate || undefined} onTransitionEnd={() => setAnimate(false)}>
        {edgeLayer}
        {itemLayer}
      </div>
      {compact && <>
        {wheelHint && <p className="uix-relationship-graph__toast" role="status">{labels.navigationHint(modifier)}</p>}
        {/* One row along the map's bottom edge: the hint takes only the room the controls
            leave, so the three never overlap at any map width (TENSOR HAR-2512). */}
        <div ref={footerRef} className="uix-relationship-graph__footer">
          <p className="uix-relationship-graph__hint" aria-hidden="true">{labels.navigationHint(modifier)}</p>
          <div className="uix-relationship-graph__controls" role="group" aria-label={labels.controls}>
            <span className="uix-relationship-graph__zoom-level" aria-live="polite">{labels.zoomLevel(zoomPercent)}</span>
            <div className="uix-relationship-graph__control-cluster">
              {control(labels.zoomIn, <PlusIcon aria-hidden="true" />, () => zoomBy(ZOOM_STEP), { disabled: view.zoom >= MAX_ZOOM, keys: ['+'] })}
              {control(labels.zoomOut, <MinusIcon aria-hidden="true" />, () => zoomBy(1 / ZOOM_STEP), { disabled: view.zoom <= MIN_ZOOM, keys: ['−'] })}
              {control(labels.fit, <ScanIcon aria-hidden="true" />, () => moveView(fitView(layout, size), true))}
              {control(labels.reset, <RotateCcwIcon aria-hidden="true" />, resetView, { keys: ['0'] })}
              {control(
                fullscreen ? labels.exitFullscreen : labels.fullscreen,
                fullscreen ? <Minimize2Icon aria-hidden="true" /> : <Maximize2Icon aria-hidden="true" />,
                toggleFullscreen,
                { ref: fullscreenButtonRef, ...(fullscreen ? { keys: ['Esc'] } : {}) },
              )}
            </div>
          </div>
        </div>
      </>}
    </div>
    {legend.length > 0 && <ul className="uix-relationship-graph__legend" aria-label={labels.legend}>{legend.map((entry) => <li key={entry.id} data-type={entry.id} data-tone={entry.tone} data-shape={entry.shape} data-variant={entry.variant}><span className="uix-relationship-graph__legend-mark" aria-hidden="true" />{entry.label}</li>)}</ul>}
    {listLayer}
  </section>;
}
