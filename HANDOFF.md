# Handoff — Modern Redmine Theme, branch `redmine-7`

Written 2026-11-12, last updated 2026-12-07. Read `CLAUDE.md` first (architecture, traps, local setup, tools).
This file holds the state, what was verified and how, decisions, and what is open.
The Redmine 6 history (production hosts, plugin audits, earlier decisions) is in
`HANDOFF.md` on `main` — still the reference for the 6.x theme and for the servers.

## State

Branch `redmine-7`, pushed to GitHub on 2026-11-12. Latest pre-release:
`v2.0.0-beta.6` (2026-12-07, tag on `9b0ebc2`: the Fonts setting; `main` got the same as
`v1.5.0`). Before it: `v2.0.0-beta.5` (2026-12-07, tag on `98a9100`: the Gogh browser and
the static preview; `v1.4.0` on `main`), `v2.0.0-beta.4` (2026-12-03, tag on `ecf90ec`:
the issue subject as the page heading; `v1.3.0` on `main`), `v2.0.0-beta.3` (tag on `2707a04`, the five
Klar items below; `v1.2.0` on `main`), `v2.0.0-beta.2` (2026-12-02, the UX brief below; tag on `967a963`; the later
commits only add README screenshots). `main` keeps `v1.x` for Redmine 6; the same
UX brief was ported there by hand and released as `v1.1.0` on 2026-12-03 — the branches
are never merged, a fix wanted on both is written twice.
**Not deployed on any Redmine.** Started from
`main` at `346823f`; the first commit removes the Redmine 6 stylesheet and script.
No production server runs Redmine 7 yet. The only public copy of this branch at work is
the static preview, <https://acosonic.github.io/redmine-modern-theme/7/> (see "Static
preview"), last regenerated 2026-12-07 from `c0ecffd`'s theme code.

State on 2026-12-07: working tree clean, `redmine-7` level with `origin`. Three branches
on GitHub: `main` (Redmine 6), `redmine-7`, `gh-pages` (generated). On this machine
`gh-pages` is checked out as a worktree in `/home/aco/posao/redmine7/tmp/theme-pages` and
`main` in `/home/aco/posao/redmine6/themes/modern-redmine-theme`.

Size (2026-12-07): `application.css` ~2,080 lines (145 of them font faces), `schemes.css`
~200, `theme.js` ~1,660. The Redmine 6 theme has ~4,750 + ~2,050 lines with ~2,160
`!important`; this one has about a dozen declarations, all in `@layer force` (section 21).

## What is done

| Area | Status |
|---|---|
| Core in `@layer core`, shims for the six replaceable core sheets | done, verified through Propshaft |
| Tokens → Open Color map, light / dark via `light-dark()` | done |
| 27 schemes + any Gogh palette, picker in account menu and on My account | done (blocks copied from `main`; generator retargeted, **not re-run** — no `themes.json` here) |
| Top bar, header, project badge, tab bar, sidebar left/right, sticky bars | done |
| Lists, alignment rule, subject on one line, pagination, query form | done |
| Issue page, attribute cards, history, sticky issue header, progress bar | done |
| Forms, buttons, tabs, flash, wiki text, login | done |
| Projects grid, overview / My page boxes | done |
| Priority arrows, tracker dots, syntax colours | done |
| Context menu, jQuery UI dialog, tooltips, @mention list | done |
| Gantt palette, calendar (core's layout, theme colours) | done |
| Phones: core's header + flyout in theme colours | done, first pass |
| UX brief, the five Klar items, issue subject as heading | done (sections below) |
| Gogh browser: every palette in a side panel | done 2026-12-07 (section below) |
| Static preview on GitHub Pages, both branches | live; regenerate by hand after a visible change |

## Verified (2026-11-12, Chrome 142, local Redmine 7.0.3)

- Layer import compiles to `@import url("/assets/application-<hash>.css") layer(core)`;
  `@layer force` beats core's `!important` (probe: selected row background and
  `input.autocomplete` padding).
- `src/contrast.mjs` on issues list, issue page and project settings: **Modern light,
  Modern dark and all 27 schemes report no failure** except core's coloured avatars.
  A wider page set (edit, projects, overview, account) was run for Modern and 7 schemes.
- Phone 390×844: `bodyOverflow` 0 on issue list, issue, issue edit; flyout opens.
- Screenshots reviewed by eye: issues, issue, edit, new issue, projects, overview,
  settings, My page, My account, calendar, Gantt, context menu, watchers dialog.

RTL was only simulated (`document.documentElement.dir = 'rtl'` on the issue page: layout
mirrors, no overflow) — not tested with an RTL language set in Redmine.

Not verified: real scrollbar widths under xvfb were run but not measured; printing;
Firefox / Safari; any plugin; the roles/permissions, activity, roadmap, news, wiki, files,
repository, search and admin pages were not looked at individually.

## Decisions carried over from the Redmine 6 theme

- **Issue subjects stay on one line** (`td.subject { white-space: nowrap }`); wide lists
  scroll sideways on purpose. Ask before changing. Exception since 2026-12-02: on the issue
  list page at ≤899px rows are two-line blocks (see the UX brief section).
- **`.autoscroll` keeps a full-size scrollbar** — it is the only cue that columns continue.
- **Project board is a grid**, not core's CSS columns; descriptions are clamped.
- **Checkboxes and radios in `.tabular` are native size**, at the start of the field column.
- **Sticky bars need `#wrapper { overflow: clip }`** (desktop). `hidden` breaks sticky.
- Licences: this theme is MIT. Opale (AGPL) and gitmike (GPL) may inspire but never supply
  code. The Redmine 6 Gantt/calendar code adapted from redmine-shadcn-theme was **not**
  carried over (core 7 redraws the Gantt itself), so that attribution is gone from the
  README here.

## New decisions on this branch

- **Sidebar collapse and the phone menu are core's.** The round floating sidebar button
  and the theme's own hamburger from the 6.x theme are gone. On phones the sidebar content
  is in core's flyout. The user has not seen this yet — confirm it is acceptable.
- **Dark mode with no stored choice follows the OS** (6.x did too), now also live when the
  OS setting changes.
- **Light accent is `#0C809E`**, slightly darker than 6.x's `#0891B2`, so white text on it
  reaches 4.6:1 (it was 3.68:1).
- **Gantt rows keep core's 20px height.** The 6.x theme re-spaced them to 28px by rewriting
  inline positions in JS; that fights core's Stimulus Gantt and was not ported.
- **Browser floor is 2024** (`@layer`, `light-dark()`, nesting, `:has()`); no fallbacks.

## UX brief (`TASKS.MD` on `main`) — status on this branch

The brief was written for the Redmine 6 theme; items are ported here one at a time.

- **P1 Density — done 2026-12-02.** `html[data-density="compact"]`, key `rm-density`, set in
  the early script; control on My account (`initDensitySettings`). List rows 41px → 31px,
  journal padding 16/20 → 10/14. Table rows are tightened at ≥900px only — on a phone the
  row is the tap target. No font, width or `white-space` change.
- **P1 Filter summary — done 2026-12-02.** Core 7 already collapses the Filters fieldset
  (`toggleFieldset`); `initFilterSummary` adds the one-line summary button, makes the legend
  a keyboard button with `aria-expanded`, and remembers the state (`rm-filters-collapsed`).
  Issue list only (`controller-issues action-index`). Trap hit: core's toggle is jQuery
  `.toggle()`, which *shows* a block a stylesheet is hiding — remove the pre-paint
  `data-rm-filters` attribute before calling it. Core builds the filter rows in its own
  ready handler, so the summary is re-read by a MutationObserver on `#filters-table`.
  Remembered state overrides core's default both ways (a saved query opens collapsed in
  core; with `rm-filters-collapsed=0` it opens expanded).
- **P2 Live preview — done 2026-12-02.** "Side by side" button in the editor's tab row
  (`initSplitPreview`, key `rm-preview-split`). The theme renders nothing: it presses
  core's Preview tab (`a.tab-preview`, request made by `application-legacy.js`) 800ms
  after typing stops, one request at a time, none for empty text, none for an editor that
  is hidden until it gets focus. Two columns by container query (editor ≥ 760px), else
  stacked. Traps: at page load core binds its Preview handler *after* `init()`, so the
  first refresh is deferred with `setTimeout 0`; core's tab handlers add `.hidden` to the
  textarea and toolbar and pin the preview's height inline — `splitShowAll` undoes both.
  This is more requests than core makes on its own (one per typing pause); the brief's
  "no extra requests" was read as "only core's mechanism".
  Not checked: CKEditor-style plugins, the Ctrl+Shift+P shortcut, a failed preview request.
- **P2 Phone issue rows — done 2026-12-02, ≤899px only (user's decision).** Issue list
  page only (`.controller-issues.action-index table.list.issues`): the table is drawn as
  blocks, each `tr.issue` a wrapping flex row — subject first (wraps), then the other
  cells in query order; checkbox and "…" are absolutely placed 40px targets. The header
  row stays as a horizontally scrolling strip so sorting still works. Labels
  ("Updated: …") come from `data-rm-label`, copied from the header by
  `initIssueRowLabels`. No whole-row navigation. Desktop keeps "subjects stay on one
  line". Trap: a description column can contain tables — every selector uses `>` and
  the script reads `table.tHead.rows[0]`, not `thead th`.
  Not done: hiding a value fixed by the filter or grouping. Not seen: issue lists on
  other pages (My page, version, search) — they are unchanged tables.
- **P3 Dialogs — done 2026-12-02 (CSS only).** `.ui-dialog` is a flex column capped at
  `100dvh - 24px`; `.ui-dialog-content` scrolls (before: "New member" was 677px tall in a
  480px window). `p.buttons` is a flex row and core's Cancel link is drawn as a secondary
  button; close button 40px at ≤899px, with a focus ring. jQuery UI's focus handling is
  untouched. Seen live: watchers, new version, new member, CSV export. Not seen: new
  category, editor dialogs, plugin dialogs.
- **P3 Attachments — done 2026-12-02.** Thumbnail tiles in tokens. `initLightbox`: one
  delegated click listener; a plain click on `div.thumbnails .thumbnail a` opens a native
  `<dialog class="rm-lightbox">` (Escape, focus trap and focus return are the browser's).
  The image is the row's own download URL (`a.icon-download[href*="/attachments/download/ID/"]`);
  no such link → the click is not intercepted. Modified clicks and the file-name /
  download links are core's. Test images are attached to issue #1 in the dev database.

## From the Klar theme — 2026-12-03 (same five items on `main`)

The user compared with Klar (`stbt-de/redmine-klar-theme`, MIT) and asked for five things.
Not taken, on purpose: wrapped subjects in the list, Klar's "Select" mode, assignee
initials, a footer credit.

- **Print** (section 22, inputs in section 1): `@media print` resets the inputs to Modern
  light on `html:root:root` (outranks `html[data-scheme]`, inline Gogh `--s-*` are then
  unused), hides what the theme re-displays over core's print rule, lifts core's
  `body { min-inline-size: 900px }`, lets subjects wrap. A portrait A4 page is under
  900px wide, so **the phone layout prints** — intended; landscape prints the table.
  Checked with `page.emulateMediaType('print')` at 718px and 1047px, light / dark /
  Dracula. Not checked: a real print dialog, Firefox, Safari, page breaks on long issues.
- **Tabular figures**: `font-variant-numeric: tabular-nums` on `table.list`.
- **Nothing said twice in a phone row** (`initIssueRowSame`): cells of the grouped column,
  or of a filter with operator `=` and one value, get `data-rm-same`; hidden at ≤899px
  only. Read once at page load from `#query_form` — that is the applied query.
- **Long press** (`initLongPress`): any `tr.hascontextmenu`. Uses the browser's own
  `contextmenu` event when a touch is down (Android), else a 500ms timer (iOS); both
  click the row's `.js-contextmenu` at the finger, so menu and selection are core's.
  **Only tried in Chrome's touch emulation** (timer path with puppeteer touch, the
  `contextmenu` path with a synthetic event). On a real phone watch for: the browser's
  link menu or text selection appearing as well, and the first tap after the menu opens.
- **Dialog closes an open row menu** (`initDialogs`, jQuery `dialogopen` → `contextMenuHide`).
- **Issue subject as the page heading** (`initIssueTitle`, added later the same day, user's
  decision): `#content > h2` gets the subject, `p.rm-issue-key` under it gets "Bug #23"
  and the badges core puts after the heading; the tracker dot moved to that line. The
  card's `div.subject h3` is only clipped (and `aria-hidden`), not removed — core's
  sticky issue header observes `div.subject`; checked that it still appears on scroll
  and hides at the top. `document.title` is core's and unchanged. The README's issue
  screenshots were retaken (issue #3).
- **Subprojects inside the parent's card** on the project board: was already so in this
  theme; nothing changed.

## Gogh browser — 2026-12-07 (same on `main`)

Every Gogh palette as a card in a panel at the side (`goghBrowserBuild` / `goghBrowserOpen`
in `theme.js`, `#rm-gogh-browser` in section 17). Opened by "Browse Gogh schemes…" in the
account menu (any page) and "Browse all…" next to the search on My account.

- **A side panel, not a modal** — the point is to watch the page change with each click.
  From 1280px `body` gets a 380px end margin so nothing is covered; below 600px it is a
  bottom sheet (58dvh) and `body` gets that much bottom padding.
- Cards come from `goghCard()`, shared with the search results: the colours are the ones
  `buildGoghScheme` applies (after the contrast nudging), not the raw palette.
- The grid is one radio group: one card in the tab order, arrow keys move **and apply**.
  Cards are added 120 at a time by an IntersectionObserver on `.rm-gogh-more`.
- "Back to <scheme>" restores what was active when the panel was opened (scheme, Gogh
  palette and mode). `applyScheme` calls `goghBrowser.sync()` to enable/disable it.
- Dark / Light / All starts on the current mode. Picking a palette sets the mode, as before.

Verified in Chrome 142 on local Redmine 7.0.3: account menu and My account, light and dark,
1440 / 1024 / phone, scroll loading, arrows, filter, back, Escape (focus returns to the
opener), `bodyOverflow` 0, contrast probe clean with the panel open. Not checked: Firefox,
Safari, a real phone, a screen reader, RTL (the arrow keys are mirrored in code only).

## Fonts — 2026-12-07 (same on `main`)

My account → Fonts: the interface font and a separate headings font, **from the fonts
installed on the computer only** (the user's choice: nothing downloaded, no bundled
families, no Google Fonts). Code font and text size were offered and not wanted.

- CSS: `--rm-font: var(--rm-font-pick,) 'Inter', …` and
  `--rm-font-heading: var(--rm-heading-pick,) var(--rm-font)`; `h1…h6, .ui-dialog-title`
  use the second. The pick is *in front of* the stack, so a font missing on another
  computer changes nothing. With no pick the computed fonts and sizes are identical to
  before (measured on issue list, issue, My account at 1440px and on a phone).
- JS: `initFontSettings`, `applyFont`, `fontInstalled` in `theme.js`; the early script sets
  the two properties before the first paint. `window.rmFontValue` cleans the name (no
  quotes, backslashes, `; { } < >`, 64 chars) — it is user input that ends up in CSS.
- `fontInstalled` measures text on a canvas against three generic fallbacks;
  `document.fonts.check()` says yes to names it has never seen. The select offers only
  the entries of `FONT_CANDIDATES` found that way; "Other…" takes any name and says so
  when it is not found.
- Per browser (`localStorage`), like schemes. There is no site-wide default for all
  users; whoever wants one edits the `--rm-font` line.

Verified in Chrome 142 on local Redmine 7.0.3 (Linux fonts): picks apply and persist,
set before `DOMContentLoaded`, a hostile name does not break the page, and with Verdana
+ DejaVu Serif there is no overflow on a phone or at 1280px on issue list / show / edit /
new, My account, project settings, Gantt, calendar. Not checked: Windows and macOS (other
fonts are installed there), Firefox, Safari — Safari and Firefox with fingerprinting
protection may hide installed fonts from the canvas test, in which case the list is
short and "Other…" still works.

## Static preview (GitHub Pages) — 2026-12-03

<https://acosonic.github.io/redmine-modern-theme/> — landing page, `7/` (this branch) and
`6/` (`main`). It is the orphan branch **`gh-pages`**; Pages serves its root. Nothing there
is written by hand except `index.html`, `README.md`, `img/` and `.nojekyll`.

How it is made: `src/snapshot.mjs` logs in to the local Redmine with plain `fetch`, crawls
from `SEEDS` over links whose path matches `ALLOW` (no query strings), and writes each page
flat as `<path-with-dashes>.html` (`/projects/atlas/issues` is `index.html`). Assets go to
`assets/` under their digested names, attachments to `attachments/`. Links between saved
pages become relative; `src/preview.js` (copied next to the pages, loaded right after
jQuery) switches off the rest at run time: server links, forms, `$.ajax`, `fetch`,
`history.pushState` to a server path, and shows the bar at the bottom.

Regenerate after a visible change (both local Redmines running, `gh-pages` checked out as a
worktree, e.g. `git worktree add ../../tmp/theme-pages gh-pages`):

```bash
P=/home/aco/posao/redmine7/tmp/theme-pages
LABEL="Redmine 7" OTHER="Redmine 6=../6/" node src/snapshot.mjs $P/7
BASE=http://127.0.0.1:3001 LABEL="Redmine 6" OTHER="Redmine 7=../7/" node src/snapshot.mjs $P/6
(cd $P/.. && python3 -m http.server 8765 --bind 127.0.0.1 &)      # any static server
node src/preview-check.mjs http://127.0.0.1:8765/theme-pages/7/ $P/7   # must print 0 problems
git -C $P add -A && git -C $P commit -m "Preview: …" && git -C $P push
```

`snapshot.mjs` empties its output folder first. Every page changes on each run (relative
times, tokens), so the diff is always the whole folder.

Things that were wrong the first time, now handled in the script:
- `--rm-gogh-palettes: url(…)` is read by `theme.js` and fetched relative to the *page*;
  every other `url()` is relative to its stylesheet — including other custom properties
  (the jsToolbar icons). Treating all custom properties like the first broke those icons
  for one publish; `preview-check.mjs` caught it on the next run. Run it before pushing.
- Issue pages whose default history tab is loaded by `getRemoteTab()` on open (issues with
  spent time and no notes): the tab's HTML is fetched and put in, the call removed.
- Inline scripts run `history.replaceState('/issues/17?tab=…')` while the page loads, which
  breaks every relative link — hence `preview.js` in the head, not at the end of `body`.
- Development mode wraps every partial in `<!-- BEGIN app/views/… -->`; stripped.
- CSRF tokens are blanked. The output was grepped for home paths and real addresses: only
  the seed's `@example.test` / `@example.net` users are in it.

Not in the preview by design: filters, sorting, paging, search, the right-click menu,
saving anything; other projects have their overview only. Not checked: Firefox and Safari
(only Chrome 142 was run against the live site), real phones.

## Open

1. **Stable release** — `v2.0.0` once items 2–5 are done; until then tag betas from
   this branch (`gh release create v2.0.0-beta.N --target redmine-7 --prerelease`).
2. **Pages not yet reviewed** (see "Not verified"). Expect small gaps: roadmap, news,
   activity, wiki history/diff, repository browser (`scm.css` is only a shim), files,
   documents, search results, admin lists, workflow tables, time report.
3. **Plugins** — `stylesheets/plugins.css` covers **redmine_expert_agile 0.10.2** (added
   2026-11-13: board, cards, swimlanes, backlog planner, epics, Coloris picker; `theme.js`
   `syncCharts` feeds Chart.js the theme's colours). Checked on board and backlog with
   `src/contrast.mjs` in Modern light/dark and nine schemes, phone overflow 0. Not looked
   at: epics page (no epic tracker in the test data), swimlanes, WIP-limit colours, drag
   states, sprint completion form — styled from the plugin's CSS, not seen live.
   RedmineUP Agile (what the 6.x theme covered) is a different plugin with different
   markup and is **not** covered. Port any other plugin only after it runs on Redmine 7
   and its markup has been read live (Checklists, Testcase, DMSF, Vault, View Customize,
   Additionals, inplace editor were covered on 6.x).
4. **Re-run `src/gen-schemes.py`** against Gogh's `themes.json` to confirm it still
   reproduces the copied blocks (output format changed only in indentation).
5. **Selected state of scheme cards / side options** and the Gogh search UI were ported
   mechanically (old `--c-*` tokens renamed); looked at once in dark mode, not polished.
   `.rm-scheme-card` still has no base rule of its own on this branch — it is drawn by the
   generic button rule; the Gogh browser only adds `overflow` to it.
6. **i18n** — every string the theme adds is English ("Colour scheme", "Sidebar
   position", …), as on 6.x.
7. **README screenshots** — twenty-eight, regenerated with `node src/shot.mjs screenshots …`
   (the 6.x README had 43). Regenerate the affected ones after a visible change. The
   seven added on 2026-12-02 (`light-issues-compact`, `light-density-setting`,
   `light-editor-split`, `light-dialog`, `dark-lightbox`, `mobile-light-issues`,
   `mobile-dark-issues`) need state the tool does not set by itself: `LS` for
   `rm-density` / `rm-filters-collapsed` / `rm-preview-split`, and a `PROBE` that opens
   the dialog or clicks the second thumbnail on `/issues/1` before the shot.
   Issue #1 in the dev database carries four of the theme's own screenshots as
   attachments (`gantt-chart.png` is the one in the lightbox shot) plus `deploy.log`.
   Release notes embed images by raw URL pinned to a commit SHA — after replacing a
   screenshot, update the SHA in the release body (`gh release edit … --notes-file`).
   The two Gogh browser shots (`dark-gogh-browser`, `mobile-gogh-browser`, 2026-12-07)
   need a `PROBE` that opens the panel (click `#account .dropdown-trigger`, then the last
   `button.rm-scheme-more`; on a phone click `.rm-gogh-browse` on `/my/account`), types
   in the filter and clicks a card by its `data-gogh-name`.
8. Core throws nothing new, but watch the console on issue pages after core upgrades:
   `theme.js` reads core ids (`#account .dropdown-content`, `#account .dropdown-trigger`,
   `#pref_comments_sorting`, `#issue_tree`, `#relations`, `#sidebar-wrapper`).
9. **The static preview does not update itself.** After a visible change on either branch,
   regenerate and push `gh-pages` (commands in "Static preview"). It also needs both local
   Redmines running with the seed data — a different database gives a different site.
10. **Gogh browser, not done:** on a phone it opens only from My account (the account menu
    is in core's flyout there, without the theme's entries); no "favourites"; the list is
    alphabetical only. None of this was asked for.
11. **Never looked at outside Chrome 142:** the Gogh browser, the static preview, print,
    and the long press on a real phone. The user has not reported on any of them yet.

## Mistakes made while writing this, and the rule from each

- **A precompiled `public/assets` from the production install made every theme asset
  404 in development.** → `rake assets:clobber` and restart before trusting a 404.
- **New `theme.js` / `schemes.css` did not load until the server was restarted**, and the
  first screenshots silently showed the theme without them. → after adding a file,
  restart, then check the page source lists it.
- **A general rule overrode core's exceptions twice** (floating labels, calendar issues).
  → see "Traps" in `CLAUDE.md`; look at a page that uses the *variant* before moving on.
- **Desktop header rules broke core's phone header.** → anything `responsive.css`
  restyles belongs inside `@media (min-width: 900px)` here.
- **`MODE=dark` alone did not switch the page** once `theme.js` existed — the stored
  choice wins. → drive modes with `LS='{"rm-dark":"1"}'`.
- **(2026-12-03/07) A fix to the static preview broke something else and stayed live for
  four days.** The palette search could not find its data file; the fix rewrote every
  `url()` in a custom property and 404ed the editor toolbar icons on three pages. After
  the fix only the search was checked on the live site. → after *any* change to
  `snapshot.mjs`, run `preview-check.mjs` over every page before pushing `gh-pages`.
- **(2026-12-07) Probes written for one page reported a wrong palette name and "false".**
  Gogh names are not what one expects ("TokyoNight", not "Tokyo Night"). → have the probe
  return whether it found its target, and read that before trusting the screenshot.
