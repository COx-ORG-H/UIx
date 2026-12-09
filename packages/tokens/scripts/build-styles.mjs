/**
 * Bundles the UIx stylesheets (and all their @imports) using postcss + postcss-import.
 *   styles/main.css       -> build/css/styles.css      (full: tokens + base + util + motion + components)
 *   styles/components.css -> build/css/components.css   (component-only: util + motion + components,
 *                                                        NO token block / NO global reset — for consumers
 *                                                        that get tokens from @tensor_1/tokens/css + a theme)
 *
 * Run: node scripts/build-styles.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import postcssImport from 'postcss-import';
import { transform } from 'esbuild';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');

mkdirSync(join(root, 'build', 'css'), { recursive: true });

/**
 * Merges consecutive top-level `@layer <name> { ... }` blocks with the same layer name.
 * Each component stylesheet opens its own `@layer uix.components` block for standalone use;
 * collapsing adjacent blocks after @import inlining preserves exact source order while
 * eliminating ~160 redundant layer wrappers from the shipped bundles.
 */
const mergeConsecutiveLayers = () => ({
  postcssPlugin: 'uix-merge-consecutive-layers',
  OnceExit(root) {
    let prevLayer = null;
    for (const node of [...root.nodes]) {
      if (node.type === 'comment') continue;
      if (node.type === 'atrule' && node.name === 'layer' && Array.isArray(node.nodes)) {
        const name = node.params.trim();
        if (prevLayer && prevLayer.params.trim() === name) {
          while (node.first) prevLayer.append(node.first);
          node.remove();
          continue;
        }
        prevLayer = node;
      } else {
        prevLayer = null;
      }
    }
  },
});
mergeConsecutiveLayers.postcss = true;

async function bundle(srcName, outName) {
  const from = join(root, 'styles', srcName);
  const to = join(root, 'build', 'css', outName);
  const css = readFileSync(from, 'utf8');
  const result = await postcss([postcssImport, mergeConsecutiveLayers()]).process(css, { from, to });
  // Authored CSS stays readable under styles/. Published output is minified so
  // consumers do not pay for comments and formatting on the wire or in parsing.
  const built = await transform(result.css, { loader: 'css', minify: true });
  writeFileSync(to, built.code);
  console.log(`✓ build/css/${outName}`);
}

const ENTRIES = [
  ['main.css', 'styles.css'],
  ['components.css', 'components.css'],
  ['core.css', 'core.css'],
  ['rich-text.css', 'rich-text.css'],
  ['charts.css', 'charts.css'],
  ['kanban.css', 'kanban.css'],
  ['scheduling.css', 'scheduling.css'],
  ['diff.css', 'diff.css'],
  ['tree.css', 'tree.css'],
  ['editorial.css', 'editorial.css'],
  ['workspace.css', 'workspace.css'],
];

for (const [srcName, outName] of ENTRIES) {
  await bundle(srcName, outName);
}
