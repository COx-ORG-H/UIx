/* Markdown → small syntax tree for the UIx Markdown viewer (RTE-01).
 *
 * Ported from TENSOR's zero-dependency renderer (packages/shared/ui/src/markdown.tsx)
 * with its behaviour preserved — line-based blocks, single newline = line break,
 * blockquote lines joined, raw HTML never interpreted — and extended with the
 * constructs the RichTextEditor writes: strikethrough, task lists, GFM tables,
 * images, nested lists, `---` rules, backslash escapes and character references.
 *
 * Pure data: no React, no DOM, no URL decisions (the renderer applies the policy).
 */

export type MarkdownInline =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'strong'; children: MarkdownInline[] }
  | { type: 'em'; children: MarkdownInline[] }
  | { type: 'del'; children: MarkdownInline[] }
  | { type: 'link'; href: string; title?: string; children: MarkdownInline[]; bare?: boolean }
  | { type: 'image'; src: string; alt: string; title?: string }
  /** `@[Display name](mention:<id>)` — a person mentioned by id; `label` is the stored name. */
  | { type: 'mention'; id: string; label: string }
  | { type: 'br' };

// ── mentions ───────────────────────────────────────────────────────────────────

/**
 * The one stored form of a mention: `@[Display name](mention:<id>)`. The id is the
 * product's (a user id); the name is what the author saw, kept so the text still reads
 * without the product. `[`, `]` and `\` in the name are backslash-escaped. Ids are
 * limited to letters, digits and `_ . -`, so a mention can never carry a URL.
 */
export const MENTION_SCHEME = 'mention:';
const MENTION_ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/;
const MENTION_RE = /^@\[((?:\\[\\[\]]|[^\\[\]\n]){1,200})\]\(mention:([A-Za-z0-9][A-Za-z0-9_.-]{0,127})\)/;

/** A mention's stored name, normalized: one line, single spaces, at most 200 characters. */
const cleanMentionLabel = (label: string): string => label.replace(/\s+/gu, ' ').trim().slice(0, 200);

/** True when `id` can be stored in a mention. */
export function isMentionId(id: string): boolean {
  return MENTION_ID.test(id);
}

/** The markdown for one mention, or `null` when the id cannot be stored or the name is empty. */
export function formatMention(mention: { id: string; label: string }): string | null {
  const label = cleanMentionLabel(mention.label);
  if (!isMentionId(mention.id) || !label) return null;
  return `@[${label.replace(/[\\[\]]/g, (ch) => `\\${ch}`)}](${MENTION_SCHEME}${mention.id})`;
}

/**
 * The mention at the start of `text`, with the number of characters it spans, or `null`.
 * Used by the viewer, the editor and products that read stored text on the server.
 */
export function readMention(text: string): { id: string; label: string; length: number } | null {
  const match = MENTION_RE.exec(text);
  if (!match) return null;
  const label = cleanMentionLabel(match[1]!.replace(/\\([\\[\]])/g, '$1'));
  return label ? { id: match[2]!, label, length: match[0].length } : null;
}


export type TableAlign = 'left' | 'center' | 'right' | null;

export interface MarkdownListItem {
  /** `null` for a plain item, otherwise the task state. */
  checked: boolean | null;
  children: MarkdownInline[];
  /** Nested lists. */
  lists: MarkdownList[];
}

export interface MarkdownList {
  type: 'list';
  ordered: boolean;
  start: number;
  items: MarkdownListItem[];
}

export type MarkdownBlock =
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'heading'; level: number; children: MarkdownInline[] }
  | { type: 'code'; lang: string; value: string }
  | { type: 'quote'; children: MarkdownInline[] }
  | { type: 'rule' }
  | MarkdownList
  | { type: 'table'; align: TableAlign[]; head: MarkdownInline[][]; rows: MarkdownInline[][][] };

// ── inline ─────────────────────────────────────────────────────────────────────

const ASCII_PUNCT = /[!-/:-@[-`{-~]/;
const WORD = /[\p{L}\p{N}]/u;
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', hellip: '…', mdash: '—', ndash: '–',
};
const ENTITY_RE = /^&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|([a-zA-Z][a-zA-Z\d]{1,31}));/;
const ENTITY_STICKY = /&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|([a-zA-Z][a-zA-Z\d]{1,31}));/y;
const ENTITY_GLOBAL = /&(?:#\d{1,7}|#[xX][\da-fA-F]{1,6}|[a-zA-Z][a-zA-Z\d]{1,31});/g;
const BARE_URL_STICKY = /https?:\/\/[^\s<>()]+/y;
const BR_STICKY = /<br\s*\/?>/iy;
const AUTOLINK_STICKY = /<((?:https?:|mailto:)[^\s<>]*)>/iy;

const decodeEntity = (match: RegExpExecArray): string | null => {
  const [, dec, hex, name] = match;
  const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : undefined;
  if (code !== undefined) return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '�';
  return name && Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name) ? NAMED_ENTITIES[name]! : null;
};

/**
 * Bounds that keep hostile input linear-ish on the server: link text and destinations
 * longer than MAX_SCAN characters are not links, and spans nest at most MAX_DEPTH deep.
 */
const MAX_SCAN = 2000;
const MAX_DEPTH = 12;

/** Index of the `]` matching the `[` at `open`, honouring escapes and nesting. */
const findBracketEnd = (text: string, open: number): number => {
  let depth = 0;
  const stop = Math.min(text.length, open + MAX_SCAN);
  for (let i = open; i < stop; i += 1) {
    const ch = text[i];
    if (ch === '\\') { i += 1; continue; }
    if (ch === '`') {
      const close = text.indexOf('`', i + 1);
      if (close > 0) { i = close; continue; }
    }
    if (ch === '[') depth += 1;
    else if (ch === ']') { depth -= 1; if (depth === 0) return i; }
  }
  return -1;
};

/** Parses `(url "title")` at `open`; returns the destination, title and end index. */
const readDestination = (text: string, open: number): { url: string; title?: string; end: number } | null => {
  if (text[open] !== '(') return null;
  let depth = 0;
  let end = -1;
  const stop = Math.min(text.length, open + MAX_SCAN);
  for (let i = open; i < stop; i += 1) {
    const ch = text[i];
    if (ch === '\\') { i += 1; continue; }
    if (ch === '(') depth += 1;
    else if (ch === ')') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) return null;
  const inner = text.slice(open + 1, end).trim();
  const titled = /^(\S+)\s+(?:"([^"]*)"|'([^']*)')$/.exec(inner);
  const rawUrl = titled ? titled[1]! : inner;
  const url = rawUrl
    .replace(/^<(.*)>$/, '$1')
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .replace(ENTITY_GLOBAL, (match: string) => decodeEntity(ENTITY_RE.exec(match)!) ?? match);
  const title = titled ? (titled[2] ?? titled[3]) : undefined;
  return title === undefined ? { url, end } : { url, title, end };
};

const backtickRun = (text: string, at: number): string => {
  let end = at;
  while (text[end] === '`') end += 1;
  return text.slice(at, end);
};

/**
 * Finds the closing delimiter run for emphasis-like spans. `misses` remembers, per
 * delimiter, the earliest start that found no closer: a later start cannot find one either.
 */
const findCloser = (text: string, from: number, delim: string, misses: Map<string, number>): number => {
  if (from >= (misses.get(delim) ?? Infinity)) return -1;
  for (let i = from; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '\\') { i += 1; continue; }
    if (ch === '`') {
      const run = backtickRun(text, i);
      const close = text.indexOf(run, i + run.length);
      if (close > 0) { i = close + run.length - 1; continue; }
    }
    if (text.startsWith(delim, i) && i > from && !/\s/u.test(text[i - 1]!)) {
      if (delim[0] === '_' && WORD.test(text[i + delim.length] ?? '')) continue;
      // `**` inside `*…*` must not close the single delimiter early.
      if (delim.length === 1 && text[i + 1] === delim) { i += 1; continue; }
      return i;
    }
  }
  misses.set(delim, Math.min(from, misses.get(delim) ?? Infinity));
  return -1;
};

const pushText = (out: MarkdownInline[], value: string) => {
  if (!value) return;
  const last = out[out.length - 1];
  if (last?.type === 'text') last.value += value;
  else out.push({ type: 'text', value });
};

/** Inline markdown to nodes. Newlines become line breaks. */
export function parseInline(text: string, depth = 0): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  if (depth > MAX_DEPTH) {
    pushText(out, text);
    return out;
  }
  const misses = new Map<string, number>();
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;

    if (ch === '\\' && ASCII_PUNCT.test(text[i + 1] ?? '')) {
      pushText(out, text[i + 1]!);
      i += 2;
      continue;
    }
    if (ch === '\n') {
      out.push({ type: 'br' });
      i += 1;
      continue;
    }
    if (ch === '`') {
      const run = backtickRun(text, i);
      const close = text.indexOf(run, i + run.length);
      if (close > 0 && text[close + run.length] !== '`') {
        let value = text.slice(i + run.length, close).replace(/\n/g, ' ');
        if (/^ .* $/.test(value) && value.trim()) value = value.slice(1, -1);
        out.push({ type: 'code', value });
        i = close + run.length;
        continue;
      }
      pushText(out, run);
      i += run.length;
      continue;
    }
    if (ch === '@' && text[i + 1] === '[') {
      const mention = readMention(text.slice(i, i + 544));
      if (mention) {
        out.push({ type: 'mention', id: mention.id, label: mention.label });
        i += mention.length;
        continue;
      }
    }
    if (ch === '!' && text[i + 1] === '[') {
      const end = findBracketEnd(text, i + 1);
      const dest = end > 0 ? readDestination(text, end + 1) : null;
      if (dest) {
        const alt = plainText(parseInline(text.slice(i + 2, end), depth + 1));
        out.push(dest.title === undefined
          ? { type: 'image', src: dest.url, alt }
          : { type: 'image', src: dest.url, alt, title: dest.title });
        i = dest.end + 1;
        continue;
      }
    }
    if (ch === '[') {
      const end = findBracketEnd(text, i);
      const dest = end > 0 ? readDestination(text, end + 1) : null;
      if (dest) {
        const children = parseInline(text.slice(i + 1, end), depth + 1);
        out.push(dest.title === undefined
          ? { type: 'link', href: dest.url, children }
          : { type: 'link', href: dest.url, title: dest.title, children });
        i = dest.end + 1;
        continue;
      }
    }
    if (ch === '<') {
      // `<br>` is the one tag read (a line break; GFM table cells have no other way to hold one).
      BR_STICKY.lastIndex = i;
      const br = BR_STICKY.exec(text);
      if (br) {
        out.push({ type: 'br' });
        i += br[0].length;
        continue;
      }
      AUTOLINK_STICKY.lastIndex = i;
      const auto = AUTOLINK_STICKY.exec(text);
      if (auto) {
        out.push({ type: 'link', href: auto[1]!, children: [{ type: 'text', value: auto[1]!.replace(/^mailto:/i, '') }], bare: true });
        i += auto[0].length;
        continue;
      }
    }
    if (ch === '&') {
      ENTITY_STICKY.lastIndex = i;
      const entity = ENTITY_STICKY.exec(text);
      const decoded = entity ? decodeEntity(entity) : null;
      if (entity && decoded !== null) {
        pushText(out, decoded);
        i += entity[0].length;
        continue;
      }
    }
    if (ch === '~' && text[i + 1] === '~' && text[i + 2] && !/\s/u.test(text[i + 2]!)) {
      const close = findCloser(text, i + 2, '~~', misses);
      if (close > 0) {
        out.push({ type: 'del', children: parseInline(text.slice(i + 2, close), depth + 1) });
        i = close + 2;
        continue;
      }
    }
    if (ch === '*' || ch === '_') {
      const leftOk = ch === '*' || !WORD.test(text[i - 1] ?? '');
      const double = text[i + 1] === ch;
      const delim = double ? ch + ch : ch;
      const after = text[i + delim.length];
      if (leftOk && after && !/\s/u.test(after)) {
        const close = findCloser(text, i + delim.length, delim, misses);
        if (close > 0) {
          const children = parseInline(text.slice(i + delim.length, close), depth + 1);
          out.push(double ? { type: 'strong', children } : { type: 'em', children });
          i = close + delim.length;
          continue;
        }
      }
      let end = i + 1;
      while (text[end] === ch) end += 1;
      pushText(out, text.slice(i, end));
      i = end;
      continue;
    }
    if (ch === 'h' && text[i + 1] === 't' && text[i + 2] === 't' && text[i + 3] === 'p' && !WORD.test(text[i - 1] ?? '')) {
      BARE_URL_STICKY.lastIndex = i;
      const bare = BARE_URL_STICKY.exec(text);
      if (bare) {
        const url = bare[0].replace(/[.,;:!?'"]+$/, '');
        out.push({ type: 'link', href: url, children: [{ type: 'text', value: url }], bare: true });
        i += url.length;
        continue;
      }
    }
    pushText(out, ch);
    i += 1;
  }
  return out;
}

/** The text a reader sees, for accessible names and image alt text. */
export function plainText(nodes: ReadonlyArray<MarkdownInline>): string {
  return nodes.map((n) => {
    switch (n.type) {
      case 'text':
      case 'code': return n.value;
      case 'br': return ' ';
      case 'image': return n.alt;
      case 'mention': return `@${n.label}`;
      default: return plainText(n.children);
    }
  }).join('');
}

const collectMentions = (nodes: ReadonlyArray<MarkdownInline>, out: Array<{ id: string; label: string }>): void => {
  for (const n of nodes) {
    if (n.type === 'mention') out.push({ id: n.id, label: n.label });
    else if ('children' in n) collectMentions(n.children, out);
  }
};

/**
 * Every mention in a markdown text, in reading order (an id may repeat). Code spans and
 * code blocks hold no mentions. For products that act on mentions when text is saved.
 */
export function findMentions(markdown: string): Array<{ id: string; label: string }> {
  const out: Array<{ id: string; label: string }> = [];
  const walkList = (list: MarkdownList): void => {
    for (const item of list.items) {
      collectMentions(item.children, out);
      item.lists.forEach(walkList);
    }
  };
  for (const block of parseMarkdown(markdown)) {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
      case 'quote':
        collectMentions(block.children, out);
        break;
      case 'list':
        walkList(block);
        break;
      case 'table':
        block.head.forEach((cell) => collectMentions(cell, out));
        block.rows.forEach((row) => row.forEach((cell) => collectMentions(cell, out)));
        break;
      default:
        break;
    }
  }
  return out;
}

// ── blocks ─────────────────────────────────────────────────────────────────────

const FENCE_RE = /^(`{3,}|~{3,})\s*([^`\s]*)/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const RULE_RE = /^(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/;
const BULLET_RE = /^(\s*)([-*+])\s+(.*)$/;
const ORDERED_RE = /^(\s*)(\d{1,9})[.)]\s+(.*)$/;
const TASK_RE = /^\[([ xX])\]\s+(.*)$/;
const DELIMITER_CELL_RE = /^:?-+:?$/;

/** Strip optional ATX closing hash sequence (`... ###`) procedurally in linear time. */
const stripClosingHashes = (text: string): string => {
  let end = text.length;
  while (end > 0 && text[end - 1] === '#') end -= 1;
  if (end === text.length) return text;
  let ws = end;
  while (ws > 0 && /\s/.test(text[ws - 1]!)) ws -= 1;
  return ws < end ? text.slice(0, ws) : text;
};

/** Non-ambiguous linear-time check for a GFM table delimiter row. */
const isDelimiterRow = (line: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  let start = 0;
  let end = trimmed.length;
  if (trimmed[start] === '|') start += 1;
  if (end > start && trimmed[end - 1] === '|') end -= 1;
  if (start >= end) return false;
  for (const part of trimmed.slice(start, end).split('|')) {
    if (!DELIMITER_CELL_RE.test(part.trim())) return false;
  }
  return true;
};

const PARSE_CACHE_MAX = 64;
const parseCache = new Map<string, MarkdownBlock[]>();

const freezeInline = (node: MarkdownInline): void => {
  if ('children' in node) {
    for (const child of node.children) freezeInline(child);
    Object.freeze(node.children);
  }
  Object.freeze(node);
};

const freezeList = (list: MarkdownList): void => {
  for (const item of list.items) {
    for (const child of item.children) freezeInline(child);
    Object.freeze(item.children);
    for (const sub of item.lists) freezeList(sub);
    Object.freeze(item.lists);
    Object.freeze(item);
  }
  Object.freeze(list.items);
  Object.freeze(list);
};

const freezeBlocks = (blocks: MarkdownBlock[]): MarkdownBlock[] => {
  for (const block of blocks) {
    if (block.type === 'list') freezeList(block);
    else if (block.type === 'table') {
      Object.freeze(block.align);
      for (const cell of block.head) {
        for (const n of cell) freezeInline(n);
        Object.freeze(cell);
      }
      Object.freeze(block.head);
      for (const row of block.rows) {
        for (const cell of row) {
          for (const n of cell) freezeInline(n);
          Object.freeze(cell);
        }
        Object.freeze(row);
      }
      Object.freeze(block.rows);
      Object.freeze(block);
    } else if ('children' in block) {
      for (const child of block.children) freezeInline(child);
      Object.freeze(block.children);
      Object.freeze(block);
    } else {
      Object.freeze(block);
    }
  }
  return Object.freeze(blocks) as unknown as MarkdownBlock[];
};

const indentOf = (s: string): number => s.replace(/\t/g, '    ').length;

/** Split a table row on unescaped pipes outside code spans. */
export function splitTableRow(line: string): string[] {
  let row = line.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|') && !row.endsWith('\\|')) row = row.slice(0, -1);
  const cells: string[] = [];
  let cell = '';
  let inCode = false;
  for (let i = 0; i < row.length; i += 1) {
    const ch = row[i]!;
    if (ch === '\\' && row[i + 1] === '|') { cell += '|'; i += 1; continue; }
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) { cells.push(cell.trim()); cell = ''; continue; }
    cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

const alignOf = (cell: string): TableAlign => {
  const c = cell.trim();
  const left = c.startsWith(':');
  const right = c.endsWith(':');
  return left && right ? 'center' : right ? 'right' : left ? 'left' : null;
};

interface ListLine { indent: number; ordered: boolean; number: number; text: string }

const matchListLine = (line: string): ListLine | null => {
  const bullet = BULLET_RE.exec(line);
  if (bullet && !RULE_RE.test(line.trim())) return { indent: indentOf(bullet[1]!), ordered: false, number: 1, text: bullet[3]! };
  const ordered = ORDERED_RE.exec(line);
  if (ordered) return { indent: indentOf(ordered[1]!), ordered: true, number: Number(ordered[2]), text: ordered[3]! };
  return null;
};

const toItem = (text: string): MarkdownListItem => {
  const task = TASK_RE.exec(text);
  return task
    ? { checked: task[1] !== ' ', children: parseInline(task[2]!), lists: [] }
    : { checked: null, children: parseInline(text), lists: [] };
};

/**
 * Builds nested lists from consecutive list lines. A line indented deeper than its
 * item's marker opens a nested list; a marker kind change at the top level ends the
 * list (as in the original renderer).
 */
const buildList = (lines: ListLine[]): MarkdownList[] => {
  const lists: MarkdownList[] = [];
  const stack: Array<{ list: MarkdownList; indent: number }> = [];
  for (const line of lines) {
    while (stack.length && line.indent < stack[stack.length - 1]!.indent) stack.pop();
    let top = stack[stack.length - 1];
    if (top && line.indent > top.indent) {
      const parentItem = top.list.items[top.list.items.length - 1]!;
      const nested: MarkdownList = { type: 'list', ordered: line.ordered, start: line.number, items: [] };
      parentItem.lists.push(nested);
      stack.push({ list: nested, indent: line.indent });
      top = stack[stack.length - 1];
    } else if (!top || top.list.ordered !== line.ordered) {
      const list: MarkdownList = { type: 'list', ordered: line.ordered, start: line.number, items: [] };
      if (stack.length <= 1) {
        lists.push(list);
        stack.length = 0;
      } else {
        stack.pop();
        const parent = stack[stack.length - 1]!.list;
        parent.items[parent.items.length - 1]!.lists.push(list);
      }
      stack.push({ list, indent: line.indent });
      top = stack[stack.length - 1];
    }
    top!.list.items.push(toItem(line.text));
  }
  return lists;
};

/** Markdown source to blocks. Empty or whitespace-only input yields no blocks. */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const cached = parseCache.get(source);
  if (cached !== undefined) {
    parseCache.delete(source);
    parseCache.set(source, cached);
    return cached;
  }
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let i = 0;

  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n')) });
      paragraph = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (trimmed === '') { flush(); i += 1; continue; }

    const fence = FENCE_RE.exec(trimmed);
    if (fence) {
      flush();
      const marker = fence[1]!;
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.trim().startsWith(marker)) {
        body.push(lines[i]!);
        i += 1;
      }
      i += 1; // closing fence, if any
      blocks.push({ type: 'code', lang: fence[2] ?? '', value: body.join('\n') });
      continue;
    }

    const heading = HEADING_RE.exec(trimmed);
    if (heading) {
      flush();
      blocks.push({ type: 'heading', level: heading[1]!.length, children: parseInline(stripClosingHashes(heading[2]!)) });
      i += 1;
      continue;
    }

    if (RULE_RE.test(trimmed)) {
      flush();
      blocks.push({ type: 'rule' });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      flush();
      const quote: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        quote.push(lines[i]!.trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', children: parseInline(quote.join(' ')) });
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && isDelimiterRow(lines[i + 1]!)) {
      const head = splitTableRow(line);
      const delimiters = splitTableRow(lines[i + 1]!);
      if (delimiters.length === head.length) {
        flush();
        const rows: MarkdownInline[][][] = [];
        i += 2;
        while (i < lines.length && lines[i]!.trim() !== '' && lines[i]!.includes('|')) {
          const cells = splitTableRow(lines[i]!);
          rows.push(head.map((_, c) => parseInline(cells[c] ?? '')));
          i += 1;
        }
        blocks.push({ type: 'table', align: delimiters.map(alignOf), head: head.map((c) => parseInline(c)), rows });
        continue;
      }
    }

    const first = matchListLine(line);
    if (first) {
      flush();
      const listLines: ListLine[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        const item = matchListLine(current);
        if (item) {
          if (listLines.length && item.indent <= listLines[0]!.indent && item.ordered !== listLines[0]!.ordered) break;
          listLines.push(item);
        } else if (current.trim() !== '' && indentOf(current) > listLines[0]!.indent && listLines.length) {
          // Lazy continuation of the previous item.
          listLines[listLines.length - 1]!.text += `\n${current.trim()}`;
        } else {
          break;
        }
        i += 1;
      }
      const base = Math.min(...listLines.map((l) => l.indent));
      blocks.push(...buildList(listLines.map((l) => ({ ...l, indent: l.indent - base }))));
      continue;
    }

    paragraph.push(trimmed);
    i += 1;
  }
  flush();
  const frozen = freezeBlocks(blocks);
  if (parseCache.size >= PARSE_CACHE_MAX) {
    const oldest = parseCache.keys().next().value;
    if (oldest !== undefined) parseCache.delete(oldest);
  }
  parseCache.set(source, frozen);
  return frozen;
}
