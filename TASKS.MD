# Modern Redmine Theme — UX improvements brief

## Objective

Implement a focused set of optional usability improvements inspired by current Redmine themes, while preserving this project's defining constraints: drop-in theme, no Redmine core edits, no backend/plugin dependency, vanilla JavaScript, existing design tokens, and careful compatibility with Redmine's AJAX-rendered pages.

The goal is to reduce friction on issue lists, mobile, editing, and dialogs. Do not redesign the whole theme or add features solely to match another product.

## Read first

Before editing, read:

1. `CLAUDE.md` — source layout, local Redmine setup, coding conventions, Propshaft behavior.
2. `HANDOFF.md` — visual verification procedure and deliberate layout decisions that must not be undone.
3. `README.md` — existing feature promises and screenshots.

Relevant comparison references:

- Klar: compact mobile issue rows, remembered/collapsible filters with a summary, live editor preview, consistent dialog treatment: <https://github.com/stbt-de/redmine-klar-theme>
- RedmineX: density modes, attachment previews, unified dialogs: <https://www.redmine-x.com/compare/redmine-theme>
- Shadcn: icon consistency and broad Redmine page coverage: <https://github.com/techolve/redmine-shadcn-theme>
- Redmine Modern Layout: richer branding and project dashboards. Those require backend/plugin behavior and are explicitly outside this brief: <https://www.redmine.org/plugins/redmine_modern_layout>

These are references for user-facing behavior only. Do not copy code or assets. Keep any third-party attribution and licensing obligations already documented in the project intact.

## Scope and priority

Deliver the following in order, as independently reviewable changes:

### P1 — Density preference (desktop and mobile)

Add a user-selectable **Comfortable / Compact** density preference. Keep the current look as the default. Compact mode should reduce vertical padding in issue lists, common data tables, and issue history without shrinking text below a readable size or weakening existing tap targets on mobile. Do not alter column widths, `white-space`, horizontal scrolling, or established table layout decisions documented in `HANDOFF.md`.

The preference should be stored per browser, consistent with the current theme's other preferences. Apply it before first paint where practical to avoid a visible layout jump. Scope selectors to the theme's density root attribute/class and avoid globally shrinking all Redmine tables/forms. Ensure compact mode remains usable at <=899px; if controls need larger targets on mobile, preserve them.

Provide an accessible control in `/my/account` alongside the existing theme appearance preferences. It must expose a clear label and current value, work with keyboard navigation, and apply immediately without requiring a save/reload. If the existing account preference UI has a suitable established pattern, follow it rather than introducing a new visual system.

### P1 — Collapsible issue filters with active-filter summary

On issue-list pages only, allow the filter area to collapse and expand. When collapsed, show a compact, readable summary of active filters, for example `Status: Open · Assignee: me`, plus an obvious control to reopen the filters. The open/closed preference may be remembered per browser.

Requirements:

- Do not change filter query semantics or submit behavior.
- Do not hide active conditions without making them discoverable in the summary.
- Preserve access to Add filter, Clear, Apply, Save, and load-query controls when expanded.
- Handle Redmine's actual markup and controls, including filters added/removed dynamically and AJAX re-rendering. Reinitialization must be idempotent (no duplicate controls/listeners/wrappers).
- Do not build a summary by reading arbitrary HTML; use labels and selected values from the rendered filter controls, and gracefully omit empty/unknown values.
- If no filters are active, show a useful neutral summary such as `No filters selected`.
- Use a native button with `aria-expanded` and `aria-controls`; keep focus behavior predictable when collapsing.

### P2 — Mobile issue list presentation

At the existing mobile breakpoint (<=899px), make issue lists easier to scan without horizontal page scrolling. Prefer a compact two-line row presentation: subject and high-priority cue first; secondary metadata (project/ID, status, assignee, dates, estimate/time when present) beneath it. Reuse the current query columns and row data; do not invent or fetch data.

Requirements:

- Whole-row navigation may be used only if it does not break existing issue links, checkboxes, sort interactions, or keyboard access. A simple subject-first layout is acceptable if safe row activation is not.
- Keep selection checkboxes, inline actions, and context-menu controls operable and visible when relevant.
- Do not add long-press-only actions. Any touch gesture must have an equivalent visible/button/keyboard path.
- Avoid repeating values that are fixed by the current query/grouping if the page markup makes this reliably detectable; otherwise leave values intact rather than guessing.
- Preserve current table/card horizontal scrolling semantics and avoid changing body width.
- Ensure priority remains understandable without color alone (the existing priority icon/text semantics must remain available).

### P2 — Live text editor preview (only if Redmine provides a safe native preview path)

Investigate Redmine 6's existing Textile/Markdown editor and preview behavior before implementation. If native preview can be invoked without duplicating or reimplementing server rendering, expose a theme-level layout that places the native preview next to the editor on wide screens and below it on narrow screens. Remember the user's layout choice per browser if a toggle is introduced.

Do not parse/convert Textile or Markdown in the theme. Do not send extra requests beyond Redmine's own preview mechanism. If a reliable preview is not available from theme JS/CSS alone, document the blocker and omit this item rather than adding a backend dependency.

### P3 — Dialog and attachment polish

Audit the common jQuery UI dialogs used by core (watchers, categories/versions, members, exports, wiki/editor dialogs) and make their spacing, title area, close affordance, overlay, and responsive width consistent with this theme. Keep modal content scrollable on short screens and preserve focus/keyboard behavior provided by Redmine/jQuery UI.

Improve attachment presentation on issue detail where the existing markup exposes previews: thumbnails should be usable at their natural aspect ratio and open/expand accessibly, with a visible close action and Escape support if a lightbox is implemented. Do not intercept downloads or break plugin-provided attachment controls. Avoid custom image processing, external libraries, and backend work.

## Out of scope

- No Redmine core edits, plugins, controllers, routes, migrations, gems, frameworks, CDNs, network requests, or new runtime dependencies.
- No administrator Appearance page, custom logo uploader, server-wide enforced palette, login redesign, analytics dashboard, or project metrics. These require backend/plugin behavior and should be proposed separately.
- No further color-scheme expansion as part of this task; the project already has a large curated/searchable palette system.
- No redesign of Gantt, calendar, project cards, navigation, or issue-table column widths unless an in-scope feature requires a narrowly scoped adjustment.
- Do not rewrite or split the large CSS/JS files as incidental cleanup.

## Project-specific constraints

- Ship behavior only in `stylesheets/application.css` and `javascripts/theme.js`, unless an explicitly approved source asset is necessary. The theme is a drop-in Redmine theme.
- `theme.js` is plain vanilla JS. Keep the synchronous dark-mode initialization IIFE at the very top of the file; do not move code ahead of it.
- Call new initializers from the existing `init()` path. Use `rm-*` names for injected elements and theme attributes/classes. Avoid global names unless necessary.
- Initializers must be idempotent and survive Redmine AJAX updates. Use the existing observer/reinitialization patterns where appropriate; avoid observing the whole document with expensive repeated full-page scans.
- Store preferences in localStorage, matching the existing per-browser preference model. Wrap storage access in `try/catch` where appropriate so private/restricted storage does not break the rest of the theme. Use versioned or namespaced keys (for example `rm-density`, `rm-issue-filters-collapsed`).
- CSS colors must use existing tokens. No new hardcoded hex values outside the token sections. Respect light/dark mode and all schemes, including Gogh palettes.
- Preserve reduced-motion support and do not add animation that ignores `prefers-reduced-motion`.
- Keep accessible names, visible focus, keyboard operation, and non-color indicators for state.
- Keep mobile breakpoint at 899px unless a measured, documented reason requires a change.
- Never modify Redmine core or generated Gogh sections/files by hand.
- Do not alter intentional issue-list horizontal overflow or scrollbar visibility documented in `HANDOFF.md`.

## Suggested implementation sequence

1. Inspect current account preference injection, issue filter DOM, issue table selectors, dialogs, and editor preview markup in the local Redmine 6 source. Confirm actual DOM before writing selectors.
2. Implement density preference and its account control. Verify first-paint application and confirm the default remains visually unchanged.
3. Implement collapsible filters and summary, including dynamic filter changes and AJAX re-render behavior.
4. Implement mobile issue row presentation with the real available columns and interaction controls.
5. Investigate native editor preview. Implement only if it can remain a frontend-only enhancement; otherwise record the finding and move on.
6. Polish dialogs and attachment previews, keeping each behavior narrowly scoped.
7. Update README feature descriptions and screenshots only for features that are actually implemented and reviewed.
8. Review the diff for accidental edits, hard-coded colors, duplicated initialization, console errors, and conflicts with handoff decisions.

Do not batch all features into one unreviewable change. Prefer one commit/change per feature group if the user asks for commits; otherwise leave a clear, grouped diff.

## Acceptance criteria

### Functional

- Existing appearance, dark/light toggle, scheme selection, sidebar preferences, navigation, and issue operations continue to work.
- Density setting defaults to the current layout, persists per browser, applies immediately, and does not make text or controls uncomfortably small.
- Filter collapse state persists if enabled; active filter summary updates after add/change/remove and accurately reflects selected values; filters can always be reopened and applied.
- Mobile issue lists have no new page-level horizontal overflow at 390px; rows remain readable and issue links, sorting, bulk selection, and actions continue to work.
- Editor preview (if implemented) uses Redmine's rendered preview and works at desktop and mobile widths without duplicate requests/conversion logic.
- Dialogs remain keyboard usable, fit small viewports, and retain Redmine/plugin behavior. Attachment preview/lightbox (if implemented) is dismissible by button and Escape and does not break downloads.
- JavaScript remains functional if localStorage is unavailable, and AJAX re-renders do not duplicate injected UI.

### Visual and compatibility

- Check light and dark modes, Modern and representative curated/Gogh schemes, at desktop widths 1280px and 1440px and mobile width 390px.
- Follow `HANDOFF.md` for visual measurement. In particular, use a current Chrome for `color-mix()` behavior, a real-browser/Xvfb run for scrollbar/layout-space questions, and compare against unmodified CSS when measuring possible regressions.
- Review issue list, issue detail/edit, `/my/account`, filters, wiki editor, watchers dialog, project settings, and an admin page with tabular controls.
- Verify controls with keyboard (Tab/Shift+Tab, Enter/Space, Escape where relevant), visible focus, and screen-reader labels/state attributes.
- Check browser console for errors and verify normal operation when JavaScript/localStorage is unavailable as far as theme behavior permits.

### Documentation

- README describes only shipped behavior and accurately states that preferences are browser-local when applicable.
- Screenshots are updated only if the affected documented views materially change.

## Completion report expected from the implementing agent

Report:

1. Which P1/P2/P3 items were implemented and which were intentionally omitted, with reasons.
2. Files changed and the user-visible behavior added.
3. Redmine version/browser/viewports and modes/schemes reviewed.
4. Checks performed and their results; clearly identify any unverified plugin or browser compatibility.
5. Any remaining risks or follow-up tasks.
