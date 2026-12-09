import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("package.json declares accurate CSS sideEffects and exports every modular CSS entrypoint", () => {
  const manifest = JSON.parse(read("package.json"));
  assert.deepEqual(manifest.sideEffects, ["*.css", "**/*.css"]);

  const requiredExports = [
    "./css",
    "./tokens.css",
    "./styles",
    "./bundle",
    "./styles.css",
    "./core",
    "./core.css",
    "./rich-text",
    "./rich-text.css",
    "./charts",
    "./charts.css",
    "./kanban",
    "./kanban.css",
    "./scheduling",
    "./scheduling.css",
    "./diff",
    "./diff.css",
    "./tree",
    "./tree.css",
    "./editorial",
    "./editorial.css",
    "./workspace",
    "./workspace.css",
  ];
  for (const key of requiredExports) {
    const target = manifest.exports[key];
    assert.equal(typeof target, "string", `missing export ${key}`);
    const abs = new URL(`../${target}`, import.meta.url);
    assert.ok(existsSync(abs), `built target missing for ${key}: ${target}`);
    assert.ok(statSync(abs).size > 0, `built target empty for ${key}: ${target}`);
  }
});

test("base element resets (including a { color }) live inside @layer uix-base with no unlayered element selectors", () => {
  const root = postcss.parse(read("styles/base.css"));
  const layers = new Set();
  for (const node of root.nodes) {
    if (node.type === "comment") continue;
    assert.equal(node.type, "atrule", `unexpected top-level ${node.type} in styles/base.css`);
    assert.equal(node.name, "layer", `unexpected top-level @${node.name} in styles/base.css`);
    layers.add(node.params.trim());
  }
  assert.deepEqual([...layers], ["uix-base"]);

  let anchorLayer = null;
  root.walkRules((rule) => {
    if (rule.selector.trim() === "a") {
      for (let parent = rule.parent; parent; parent = parent.parent) {
        if (parent.type === "atrule" && parent.name === "layer") {
          anchorLayer = parent.params.trim();
        }
      }
    }
  });
  assert.equal(anchorLayer, "uix-base", "a { color } must be wrapped inside @layer uix-base");
});

test("core.css is significantly smaller than styles.css and excludes heavy route-only widgets", () => {
  const full = read("build/css/styles.css");
  const core = read("build/css/core.css");
  assert.ok(core.length < full.length * 0.65, `core.css (${core.length} B) should be <65% of styles.css (${full.length} B)`);
  for (const absent of [".uix-kanban{", ".uix-sched-", ".uix-rich-text{", ".uix-text-diff", ".uix-dashboard-canvas", ".uix-tree{", ".uix-editorial-home"]) {
    assert.equal(core.includes(absent), false, `core.css must not contain ${absent}`);
  }
  for (const present of [".uix-btn", ".uix-input", ".uix-table", ".uix-pill", ".uix-dialog", "@layer uix-base"]) {
    assert.equal(core.includes(present), true, `core.css must contain ${present}`);
  }
});

test("every bundle declares top-level uix-base before the uix.* parent layer so uix.components wins", () => {
  const entries = [
    "build/css/styles.css",
    "build/css/components.css",
    "build/css/core.css",
    "build/css/rich-text.css",
    "build/css/charts.css",
    "build/css/kanban.css",
    "build/css/scheduling.css",
    "build/css/diff.css",
    "build/css/tree.css",
    "build/css/editorial.css",
    "build/css/workspace.css",
  ];
  for (const file of entries) {
    const root = postcss.parse(read(file));
    const statement = root.nodes.find((n) => n.type === "atrule" && n.name === "layer" && !n.nodes);
    assert.ok(statement, `${file} is missing its top-level @layer order statement`);
    const topLevelOrder = [];
    for (const raw of statement.params.split(",")) {
      const top = raw.trim().split(".")[0];
      if (top && !topLevelOrder.includes(top)) topLevelOrder.push(top);
    }
    const baseIdx = topLevelOrder.indexOf("uix-base");
    const uixIdx = topLevelOrder.indexOf("uix");
    assert.ok(baseIdx >= 0, `${file} does not declare uix-base`);
    assert.ok(uixIdx >= 0, `${file} does not declare uix.*`);
    assert.ok(baseIdx < uixIdx, `${file} must declare uix-base before uix.* (got: ${topLevelOrder.join(", ")})`);
  }
});
