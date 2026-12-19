---
"@tensor_1/tokens": minor
"@tensor_1/react": minor
---

DataWorkspace: a maximized workspace can leave an app's collapsed sidebar rail visible and usable (TENSOR HAR-5508).

- **Inset hook:** `--uix-data-workspace-maximized-inset-inline-start` (default `0`) sets where `.uix-data-workspace--maximized` starts, as its `inset-inline-start`, so RTL follows. Set it to the rail's width. Unset, a maximized workspace still covers the whole window.
- **Keep-live opt-out:** while maximized, the page under the workspace goes inert as before, except an element marked `data-uix-maximize-keep-live` and its subtree. A marked element nested inside a sibling keeps only its own branch live; the rest of that sibling still goes inert. Focus can move from the workspace into the kept-live rail and back.
- Escape, the exit button and focus restoration are unchanged. Escape inside a kept-live region's own open menu or popover is left to it, as it already is for the workspace's own.
