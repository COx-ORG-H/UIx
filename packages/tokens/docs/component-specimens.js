/* Explicit component-to-specimen contract. Markup remains owned by showcase-data.js. */
export const COMPONENT_SPECIMENS = {
  "button": {
    "route": "examples-form-controls",
    "selector": ".uix-btn"
  },
  "input": {
    "route": "examples-form-controls",
    "selector": ".uix-field"
  },
  "textarea": {
    "route": "examples-form-controls",
    "selector": ".uix-textarea"
  },
  "select": {
    "route": "examples-form-controls",
    "selector": ".uix-select__value",
    "container": "[data-select-example]"
  },
  "checkbox": {
    "route": "examples-form-controls",
    "selector": ".uix-checkbox"
  },
  "radio": {
    "route": "examples-form-controls",
    "selector": ".uix-radio-group"
  },
  "switch": {
    "route": "examples-form-controls",
    "selector": ".uix-switch"
  },
  "slider": {
    "route": "examples-form-controls",
    "selector": ".uix-slider"
  },
  "segmented": {
    "route": "examples-form-controls",
    "selector": ".uix-segmented"
  },
  "combobox": {
    "route": "examples-form-controls",
    "selector": ".uix-combobox",
    "anchor": "#rs-type",
    "container": "[data-uix-richselect]"
  },
  "display-preferences": {
    "route": "examples-form-controls",
    "selector": ".uix-display-prefs",
    "parts": [".uix-display-prefs", "[data-theme-switcher-example]"]
  },
  "search-bar": {
    "route": "examples-form-controls",
    "selector": "[data-search-bar-example]"
  },
  "search-suggest": {
    "route": "examples-form-controls",
    "selector": ".uix-search-suggest"
  },
  "arrival": {
    "route": "examples-motion",
    "selector": ".uix-arrival"
  },
  "busy-region": {
    "route": "examples-motion",
    "selector": ".uix-busy-region"
  },
  "change-highlight": {
    "route": "examples-motion",
    "selector": ".uix-change-highlight"
  },
  "count": {
    "route": "examples-motion",
    "selector": ".uix-count"
  },
  "list-motion": {
    "route": "examples-motion",
    "selector": ".uix-motion-list"
  },
  "drag": {
    "route": "examples-motion",
    "selector": "[data-uix-drop-target]"
  },
  "tag-input": {
    "route": "examples-form-controls",
    "selector": ".uix-taginput"
  },
  "file-upload": {
    "route": "examples-form-controls",
    "selector": ".uix-dropzone"
  },
  "date-picker": {
    "route": "examples-form-controls",
    "selector": ".uix-date-picker",
    "container": "[data-date-fields-example]"
  },
  "date-range-picker": {
    "route": "examples-date-range-picker",
    "selector": ".uix-date-range-picker"
  },
  "color-picker": {
    "route": "examples-color-picker",
    "selector": ".uix-color-picker"
  },
  "metric-input": {
    "route": "examples-metrics",
    "selector": ".uix-metric-input"
  },
  "sortable-list": {
    "route": "examples-form-controls",
    "selector": ".uix-sortable",
    "container": "[data-sortable-list-example]"
  },
  "form": {
    "route": "examples-form-controls",
    "selector": ".uix-form-grid"
  },
  "app-shell": {
    "route": "examples-navigation",
    "selector": ".uix-shell",
    "parts": [".uix-shell", "[data-shell-viewport-example]"]
  },
  "area-mark": {
    "route": "examples-navigation",
    "selector": ".uix-area-mark"
  },
  "sidebar": {
    "route": "examples-navigation",
    "selector": ".uix-sidebar",
    "parts": [".uix-sidebar", "[data-sidebar-account-example]", "[data-sidebar-quiet-example]"]
  },
  "breadcrumbs": {
    "route": "examples-navigation",
    "selector": ".uix-breadcrumbs"
  },
  "tabs": {
    "route": "examples-navigation",
    "selector": ".uix-tabs"
  },
  "pagination": {
    "route": "examples-navigation",
    "selector": ".uix-pagination"
  },
  "steps": {
    "route": "examples-navigation",
    "selector": ".uix-steps"
  },
  "stepper": {
    "route": "examples-form-controls",
    "selector": ".uix-stepper"
  },
  "page-header": {
    "route": "examples-navigation",
    "selector": ".uix-page-header",
    "parts": [".uix-page-header", "[data-shell-viewport-example] .uix-page-header--display"]
  },
  "command-palette": {
    "route": "examples-navigation",
    "selector": ".uix-cmdk"
  },
  "shortcut-sheet": {
    "route": "examples-navigation",
    "selector": ".uix-shortcut-sheet",
    "parts": ["[data-uix-open=\"#docs-shortcut-sheet\"]", "#docs-shortcut-sheet"]
  },
  "menu": {
    "route": "examples-navigation",
    "selector": ".uix-menu"
  },
  "nav-favourites": {
    "route": "examples-navigation",
    "selector": ".uix-sidebar"
  },
  "card": {
    "route": "examples-data-display",
    "selector": ".uix-card",
    "parts": [".uix-card", "[data-card-inset-example]"]
  },
  "table": {
    "route": "examples-data-display",
    "selector": ".uix-table-wrap"
  },
  "table-toolbar": {
    "route": "examples-data-display",
    "selector": ".uix-toolbar"
  },
  "list": {
    "route": "examples-data-display",
    "selector": ".uix-list"
  },
  "list-summary": {
    "route": "examples-data-display",
    "selector": ".uix-list-summary"
  },
  "description-list": {
    "route": "examples-overlays",
    "selector": ".uix-dl",
    "parts": [".uix-dl", "[data-dl-narrow-example]"]
  },
  "status-pill": {
    "route": "examples-data-display",
    "selector": ".uix-pill"
  },
  "avatar": {
    "route": "examples-data-display",
    "selector": ".uix-avatar",
    "container": "[data-avatar-specimen]"
  },
  "stat-tile": {
    "route": "examples-data-display",
    "selector": ".uix-stat",
    "parts": [".uix-stat", "[data-stat-row-example]"]
  },
  "progress": {
    "route": "examples-data-display",
    "selector": ".uix-progress"
  },
  "meter": {
    "route": "examples-data-display",
    "selector": ".uix-meter"
  },
  "timeline": {
    "route": "examples-data-display",
    "selector": ".uix-timeline"
  },
  "tree": {
    "route": "examples-data-display",
    "selector": ".uix-tree"
  },
  "org-chart": {
    "route": "examples-org-chart",
    "selector": ".uix-org-chart"
  },
  "calendar": {
    "route": "examples-data-display",
    "selector": ".uix-calendar"
  },
  "chart": {
    "route": "examples-data-display",
    "selector": ".uix-chart"
  },
  "insight-card": {
    "route": "examples-insight-charts",
    "selector": ".uix-insight"
  },
  "dashboard-grid": {
    "route": "examples-dashboard-grid",
    "selector": ".uix-dashboard-grid"
  },
  "dashboard-canvas": {
    "route": "examples-dashboard-canvas",
    "selector": ".uix-dashboard-canvas"
  },
  "tooltip": {
    "route": "examples-data-display",
    "selector": ".uix-tooltip"
  },
  "inline-edit": {
    "route": "examples-form-controls",
    "selector": ".uix-inline-edit",
    "container": "[data-inline-edit-example]"
  },
  "info-tip": {
    "route": "examples-data-display",
    "selector": ".uix-info-tip",
    "parts": ["#demo-info-tip-page", "#demo-info-tip-field"]
  },
  "states": {
    "route": "examples-data-display",
    "selector": ".uix-empty"
  },
  "alert": {
    "route": "examples-overlays",
    "selector": ".uix-alert"
  },
  "toast": {
    "route": "examples-overlays",
    "selector": ".uix-toast"
  },
  "modal": {
    "route": "examples-overlays",
    "selector": ".uix-dialog",
    "parts": ["[data-uix-open=\"#demo-modal\"]", "#demo-modal"]
  },
  "drawer": {
    "route": "examples-overlays",
    "selector": ".uix-drawer",
    "parts": ["[data-uix-open=\"#demo-drawer\"]", "#demo-drawer", "[data-discard-prompt-example]"]
  },
  "popover": {
    "route": "examples-overlays",
    "selector": ".uix-popover",
    "parts": ["[popovertarget=\"demo-pop\"]", "#demo-pop"]
  },
  "peek": {
    "route": "examples-overlays",
    "selector": ".uix-peek",
    "parts": ["[data-uix-open-peek]", "#demo-peek"]
  },
  "spinner": {
    "route": "examples-overlays",
    "selector": ".uix-spinner"
  },
  "lightbox": {
    "route": "examples-images",
    "selector": ".uix-lightbox",
    "parts": ["[data-uix-lightbox]", "[data-uix-lightbox-dialog]"]
  },
  "inbox": {
    "route": "examples-crm-itsm",
    "selector": ".uix-inbox"
  },
  "kanban": {
    "route": "examples-crm-itsm",
    "selector": ".uix-kanban"
  },
  "detail-layout": {
    "route": "examples-crm-itsm",
    "selector": ".uix-detail"
  },
  "comments": {
    "route": "examples-crm-itsm",
    "selector": ".uix-comments"
  },
  "task-tray": {
    "route": "examples-overlays",
    "selector": ".uix-task-tray",
    "container": "[data-task-tray-example]"
  },
  "save-status": {
    "route": "examples-crm-itsm",
    "selector": ".uix-save-status"
  },
  "copy-button": {
    "route": "examples-crm-itsm",
    "selector": ".uix-copy-button"
  },
  "composer": {
    "route": "examples-crm-itsm",
    "selector": ".uix-composer"
  },
  "qr-code": {
    "route": "examples-data-display",
    "selector": ".uix-qr-code"
  },
  "code-display": {
    "route": "examples-data-display",
    "selector": ".uix-code-display"
  },
  "print-layout": {
    "route": "examples-prose",
    "selector": ".uix-print-layout"
  },
  "qr-scanner": {
    "route": "examples-form-controls",
    "selector": ".uix-qr-scanner"
  },
  "contact-card": {
    "route": "examples-crm-itsm",
    "selector": ".uix-contact"
  },
  "attachment": {
    "route": "examples-crm-itsm",
    "selector": ".uix-attachments"
  },
  "ai-assistance": {
    "route": "examples-crm-itsm",
    "selector": ".uix-proposal",
    "container": "[data-ai-example]"
  },
  "file-kit": {
    "route": "examples-crm-itsm",
    "selector": ".uix-file-drop",
    "container": "[data-file-kit-example=\"panel\"]"
  },
  "audit-log": {
    "route": "examples-crm-itsm",
    "selector": ".uix-audit"
  },
  "notification-center": {
    "route": "examples-crm-itsm",
    "selector": ".uix-notifs"
  },
  "task-checklist": {
    "route": "examples-crm-itsm",
    "selector": ".uix-task-checklist"
  },
  "pipeline": {
    "route": "examples-workflows-pipelines",
    "selector": ".uix-pipeline"
  },
  "sla": {
    "route": "examples-crm-itsm",
    "selector": ".uix-sla"
  },
  "heartbeat": {
    "route": "examples-utility",
    "selector": ".uix-heartbeat"
  },
  "rule-builder": {
    "route": "examples-rule-builder",
    "selector": ".uix-rule-builder"
  },
  "builder-canvas": {
    "route": "examples-builder-canvas",
    "selector": ".uix-builder-canvas"
  },
  "relationship-graph": {
    "route": "examples-relationship-graph",
    "selector": ".uix-relationship-graph"
  },
  "scheduling-timeline": {
    "route": "examples-scheduling-calendar",
    "selector": ".uix-scheduling-timeline"
  },
  "scheduling-calendar": {
    "route": "examples-scheduling-calendar",
    "selector": ".uix-scheduling-calendar"
  },
  "text-diff": {
    "route": "examples-text-diff",
    "selector": ".uix-text-diff"
  },
  "diff-viewer": {
    "route": "examples-diff-viewer",
    "selector": ".uix-diff-viewer"
  },
  "match-review": {
    "route": "examples-match-review",
    "selector": ".uix-match-review"
  },
  "license-position-bar": {
    "route": "examples-metrics",
    "selector": ".uix-license-position"
  },
  "brand-profiles": {
    "route": "examples-brand-profiles",
    "selector": ".uix-brand-profiles"
  },
  "flow": {
    "route": "examples-workflows-pipelines",
    "selector": ".uix-flow"
  },
  "typography": {
    "route": "examples-foundations",
    "selector": ".uix-text-display"
  },
  "prose": {
    "route": "examples-prose",
    "selector": ".uix-prose"
  },
  "editorial-home": {
    "route": "examples-editorial-home",
    "selector": ".uix-featured__stage"
  },
  "labels": {
    "route": "examples-crm-itsm",
    "selector": ".uix-label"
  },
  "rich-text": {
    "route": "examples-rich-text",
    "selector": ".uix-rich-text"
  },
  "markdown": {
    "route": "examples-rich-text",
    "selector": ".uix-markdown"
  },
  "reactions": {
    "route": "examples-crm-itsm",
    "selector": ".uix-reactions"
  },
  "media": {
    "route": "examples-images",
    "selector": ".uix-media"
  },
  "icon": {
    "route": "examples-icons",
    "selector": ".uix-icon"
  },
  "kbd": {
    "route": "examples-utility",
    "selector": ".uix-kbd"
  },
  "link": {
    "route": "examples-utility",
    "selector": ".uix-link--quiet"
  },
  "utility-bits": {
    "route": "examples-utility",
    "selector": ".uix-code"
  },
  "chart-card": {
    "route": "examples-data-display",
    "selector": ".uix-chart-card",
    "container": "[data-calm-example]"
  },
  "arrive": {
    "route": "examples-data-display",
    "selector": ".uix-arrive",
    "container": "[data-calm-example]"
  },
  "matrix": {
    "route": "examples-data-display",
    "selector": ".uix-matrix",
    "container": "[data-matrix-example]"
  },
  "overflow-row": {
    "route": "examples-data-display",
    "selector": ".uix-overflow-row",
    "container": "[data-overflow-row-example]"
  },
  "data-workspace": {
    "route": "examples-data-display",
    "selector": ".uix-data-workspace",
    "container": "[data-data-workspace-example]"
  },
  "view-menu": {
    "route": "examples-workspace",
    "selector": ".uix-view-menu"
  },
  "filter-popover": {
    "route": "examples-data-display",
    "selector": ".uix-filter-popover"
  },
  "saved-view-menu": {
    "route": "examples-data-display",
    "selector": ".uix-saved-views"
  },
  "relative-time": {
    "route": "examples-utility",
    "selector": "[data-uix-relative-time]"
  },
  "as-of": {
    "route": "examples-data-display",
    "selector": ".uix-as-of"
  },
  "confirm-dialog": {
    "route": "examples-overlays",
    "selector": "#demo-confirm",
    "parts": ["[data-uix-open=\"#demo-confirm\"]", "#demo-confirm"]
  },
  "prompt-dialog": {
    "route": "examples-overlays",
    "selector": "#demo-prompt",
    "parts": ["[data-uix-open=\"#demo-prompt\"]", "#demo-prompt"]
  },
  "async-operation-status": {
    "route": "examples-overlays",
    "selector": ".uix-operation"
  },
  "detail-page": {
    "route": "examples-workspace",
    "selector": ".uix-detail-page",
    "parts": [".uix-detail-page", "[data-detail-staff-example]"]
  },
  "related-links": {
    "route": "examples-workspace",
    "selector": ".uix-related-links"
  },
  "toggle-row": {
    "route": "examples-form-controls",
    "selector": ".uix-toggle-row"
  },
  "collapsible-section": {
    "route": "examples-data-display",
    "selector": ".uix-collapsible"
  }
};
