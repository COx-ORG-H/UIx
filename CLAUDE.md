# UIx — agent notes

UIx is the portfolio's design system: `@tensor_1/tokens` (design tokens and CSS) and `@tensor_1/react` (components), with the documentation site in `packages/tokens/docs`. `README.md` is the map: packages, scripts, release and checks.

- **A lesson is a check first.** When a trap bites, add the test or lint whose failure message says what to do. Only a trap no check can catch gets one line under `## Gotchas`. The fixing commit says which with `Lesson: gate|gotcha|none`.
- **Records do not live here.** Plans and next steps go on the Linear issue; audits, specs of shipped components and old lesson logs are in the archive repo (`COx-ORG-H/archive`, folder `UIx/`). The `records-check` workflow blocks them. A comment that cites `LESSONS_LEARNED <commit>` or a `Docs/specs/…` file means the archive copy.

## Gotchas

One line each: the trigger an agent would see → what to do.

- Screenshotting a scroll-timeline effect (revealed divider, scroll fade) → never pass `animations: 'disabled'`; it resets the animation to its start. Scroll, wait two frames, then shoot.
- More than one `mask-image` layer on an element → use one; WebKit 26.5 crashes on two or more and ignores `mask-clip: no-clip`.
- Reading an animation's easing in a browser test → `animation.effect.getKeyframes()[0].easing`; `getComputedTiming().easing` reads `linear` everywhere. During a view transition, named parts are snapshots and cannot be clicked.
- Reading a `--uix-dur-*` / `--uix-delay-*` value → parse the unit (`tokenMs` in `motion.ts`); the minified bundle turns `160ms` into `.16s`.
- Copying an element's size into CSS inside a popover or drawer that is still scaling in → `offsetWidth`/`offsetHeight`, not `getBoundingClientRect()`.
- Asserting that something moves → record every `requestAnimationFrame` in the page and assert on the recording; never sample once after `waitForTimeout`.
- Asserting a dialog "stayed open" → check `dialog.open`; an exit animation keeps a closed dialog `toBeVisible`.
- Only the WebKit job fails (timeouts, "not stable", "Page crashed") → reproduce Linux WebKit locally (WSL) instead of guessing from CI logs.
- Running Playwright while another worktree's server holds port 4178 → use an untracked config on a unique port with `reuseExistingServer: false`; the repo config silently tests the other tree.
- Giving a new block class its first CSS rule → look it up in `HOOKS` in `packages/react/src/react-classes-defined.test.mjs`; another component may already emit it as an unstyled hook.
- A chart theme default for a component key (`legend`, `xAxis`, …) → drop it when the consumer's option lacks that key; any key makes ECharts draw the component.
- A `parts` specimen whose height depends on its width (an `auto-fit` grid, wrapping text) → give it `width: 100%`; the wrapping preview column sizes its height before stretching it.
