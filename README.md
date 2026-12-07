# Modern Redmine Theme

A clean, modern UI theme for Redmine 6 with dark mode, 27 colour schemes (plus any of ~1,250 Gogh palettes), collapsible sidebar, and design tokens.

> **Redmine 7?** Use the [`redmine-7`](https://github.com/acosonic/redmine-modern-theme/tree/redmine-7) branch — a rewrite for Redmine 7, currently in beta (see the `v2.0.0-beta.N` [releases](https://github.com/acosonic/redmine-modern-theme/releases)):
> `git clone -b redmine-7 https://github.com/acosonic/redmine-modern-theme`
> This branch (`main`, v1.x) is for **Redmine 6**.

**[Try it in your browser →](https://acosonic.github.io/redmine-modern-theme/6/)** — a static, click-through preview with made-up data (nothing is saved; filters and forms are switched off).

Made by **Aleksandar Pavic**, author of the [Redmine Cookbook](https://www.packtpub.com/en-us/product/redmine-cookbook-9781785285264) (Packt Publishing).

<p align="center">
  <a href="#screenshots"><img src="screenshots/dark-issue-detail.png" alt="An issue page in dark mode"></a>
</p>

| Light | Dark |
|---|---|
| ![Issue list — light mode](screenshots/light-issues.png) | ![Issue list — dark mode](screenshots/dark-issues.png) |

**27 colour schemes**, each checked for readable contrast, or any of ~1,250 Gogh palettes:

| Dracula | Tokyo Night | Solarized Light |
|---|---|---|
| ![Dracula](screenshots/scheme-dracula.png) | ![Tokyo Night](screenshots/scheme-tokyo-night.png) | ![Solarized Light](screenshots/scheme-solarized-light.png) |

**Gantt chart, and the same theme on a phone:**

| Gantt (dark) | Phone |
|---|---|
| ![Gantt chart in dark mode](screenshots/dark-gantt.png) | <img src="screenshots/mobile-dark-issue-detail.png" width="150" alt="Issue page on a phone, dark mode"> <img src="screenshots/mobile-light-menu.png" width="150" alt="Menu open on a phone"> |

[Install](#install) · [Features](#features) · [All screenshots](#screenshots) · [Technical details](#technical-details)

## Install

Copy (or symlink) this directory into your Redmine's `themes/` folder:

```bash
cp -r modern-redmine-theme /path/to/redmine/themes/
```

Or clone directly:

```bash
cd /path/to/redmine/themes
git clone https://github.com/acosonic/redmine-modern-theme modern-redmine-theme
```

Then restart Redmine and go to **Administration → Settings → Display → Theme**, select **Modern redmine theme**, and save.

## Uninstall

Select a different theme (or "Default") in Admin settings, then delete the folder:

```bash
rm -rf /path/to/redmine/themes/modern-redmine-theme
```

## Features

- Dark / light mode toggle (persisted per browser, no flash on load) — remembers your colour scheme for each mode, so it switches between your dark and your light scheme
- 27 colour schemes from [Gogh](https://github.com/Gogh-Co/Gogh) — Dracula, Nord, Gruvbox, Catppuccin, Rosé Pine, Tokyo Night, Solarized Light, GitHub and more, each contrast-checked to WCAG AA. Pick one on **My account**; the four you used last sit in the account menu. Or search **all ~1,250 Gogh palettes** by name and pick an accent; any palette is adjusted in the browser until it passes WCAG AA, and you are told when that changed it noticeably. Saved per browser, needs a browser with CSS `color-mix()`
- **Browse Gogh schemes…** in the account menu opens every palette in a panel at the side: the page stays in view and changes with each click (a bottom sheet on a phone). Dark / Light / All, filter by name, arrow keys, and a way back to what you had
- Collapsible sidebar on the left or the right — pick the side on **My account** (desktop; on mobile it opens from the left). Both settings are persisted per browser
- Gradient top bar and project tab bar on desktop, following the palette
- Priority arrows (⇈ ↑ = ↓ ⇊) in issue lists and on the issue page, and a colour dot per tracker (the colour is stable per tracker id, it carries no meaning)
- Redesigned Gantt chart (taller rows, rounded bars, timeline stretched to the card, relations redrawn) and calendar (issue chips in start / end colours)
- Syntax highlighting coloured from the active scheme, AA-checked in every scheme
- Project list as a card grid that reads left to right
- Plugin pages styled for dark mode too: RedmineUP Agile and Checklists, Redmineflux Testcase, DMSF, Vault, View Customize
- Design tokens — change the entire palette by editing 3 lines
- Inter font (self-hosted woff2, no CDN), modern card layout, smooth transitions
- Toast notifications, collapsible issue sections
- Works on phones — below 899px: hamburger menu, sidebar as an overlay, stacked forms, larger tap targets, no sideways page scrolling (see [Mobile](#mobile))
- Properly styled jQuery UI modals (watchers, etc.) with full-page overlay; a dialog never outgrows the window — the title stays and the content scrolls
- Fonts: pick the **interface** font and a separate **headings** font on **My account**, from the fonts installed on your computer — nothing is downloaded. A font that is missing on another machine falls back to the default. Saved per browser
- Density: **Comfortable** (default) or **Compact** on **My account** — Compact tightens rows in lists and the issue history on desktop; text size stays the same
- Collapsed issue filters say what is filtered — `Status: open · Assignee: << me >>` — and the line reopens them; open or collapsed is remembered
- **Side by side** in every text editor: the text next to Redmine's own rendered preview, refreshed after a pause in typing; stacked on a phone
- On a phone the issue list is two-line rows (subject first, then number, tracker, priority, status and the query's other columns) with no sideways scrolling; what the query fixes for every row (the grouping, or a filter on one value such as "Assignee: me") is not repeated in each row
- On an issue page the subject is the heading; tracker, number and the open / closed badge sit on a line under it
- On a touch screen a long press on a list row opens its menu
- Print: light colours whatever mode or scheme is on screen, no menus or buttons, whole subjects — portrait prints the issue list as rows, landscape as the table
- Attachment thumbnails open enlarged in place — Escape or the close button to leave, arrow keys for the next image
- **Zero layout changes required** — drop in and select in Admin settings

## Screenshots

### Colour schemes

Pick a scheme on **My account** — 27 curated ones, or search all ~1,250 Gogh palettes. The four you used last sit in the account menu. **Browse Gogh schemes…** in the account menu opens every palette in a side panel: the page stays in view and changes with each click.

| My account | Account menu |
|-------|------|
| ![Colour scheme picker on My account](screenshots/light-scheme-picker.png) | ![Recent schemes in the account menu](screenshots/light-account-menu.png) |
| ![Searching every Gogh palette, with accent choice](screenshots/dark-gogh-search.png) | ![Browsing every Gogh palette in a side panel](screenshots/dark-gogh-browser.png) |

| | | |
|---|---|---|
| ![Dracula](screenshots/scheme-dracula.png) | ![Gruvbox Dark](screenshots/scheme-gruvbox-dark.png) | ![Tokyo Night](screenshots/scheme-tokyo-night.png) |
| Dracula | Gruvbox Dark | Tokyo Night |
| ![Gruvbox Light](screenshots/scheme-gruvbox-light.png) | ![Solarized Light](screenshots/scheme-solarized-light.png) | ![Rosé Pine Dawn](screenshots/scheme-rose-pine-dawn.png) |
| Gruvbox Light | Solarized Light | Rosé Pine Dawn |

### Mobile

Below 899px the theme switches to a phone layout. The same theme files are used, with no separate mobile site.

- **Hamburger menu.** The top bar folds into one button that opens Home, My page, Projects, Administration, Help and your account.
- **Sidebar as an overlay.** The round button at the bottom left slides the sidebar in from the left, over the page, and the same button closes it. Tapping outside it closes it too. The dark/light button sits at the bottom right. The sidebar's left/right position and its collapsed state apply to desktop only.
- **Nothing scrolls the page sideways.** Project tabs stay in one row and scroll horizontally. Wide tables scroll inside their own card.
- **The issue list is two-line rows.** Subject first, then number, tracker, priority, status and the query's other columns — no sideways scrolling.
- **Forms are stacked.** Each label sits above a full-width field, and issue attributes are shown in one column.
- **Larger tap targets.** Icon-only buttons grow to 36×36px, and the wiki toolbar wraps instead of overflowing.

| Issues | Issues (dark) | Menu | New issue | Sidebar (dark) | Issue (dark) |
|---|---|---|---|---|---|
| <img src="screenshots/mobile-light-issues.png" width="140" alt="Issue list on a phone: two-line rows"> | <img src="screenshots/mobile-dark-issues.png" width="140" alt="Issue list on a phone, dark mode"> | <img src="screenshots/mobile-light-menu.png" width="140" alt="Hamburger menu open"> | <img src="screenshots/mobile-light-new-issue.png" width="140" alt="New issue form, stacked"> | <img src="screenshots/mobile-dark-sidebar.png" width="140" alt="Sidebar overlay open, dark mode"> | <img src="screenshots/mobile-dark-issue-detail.png" width="140" alt="Issue detail, dark mode"> |

Screenshots are 390×844 (a current iPhone). Desktop screenshots below are 1440×900.

### Density, filter summary, editor, dialogs & attachments

| Compact rows, collapsed filters summarised | Density on My account |
|-------|------|
| ![Compact issue list with the filter summary line](screenshots/light-issues-compact.png) | ![Density setting on My account](screenshots/light-density-setting.png) |

| Fonts on My account (here Georgia with Ubuntu headings) |
|---|
| ![Fonts setting on My account](screenshots/light-fonts-setting.png) |

| Side by side: text and rendered preview | Attachment enlarged in place (dark) |
|-------|------|
| ![Editor with the preview next to the text](screenshots/light-editor-split.png) | ![Attachment image enlarged in a dialog, dark mode](screenshots/dark-lightbox.png) |

![New member dialog](screenshots/light-dialog.png)

### Gantt & Calendar

| Light | Dark |
|-------|------|
| ![Gantt — light](screenshots/light-gantt.png) | ![Gantt — dark](screenshots/dark-gantt.png) |
| ![Calendar — light](screenshots/light-calendar.png) | ![Calendar — dark](screenshots/dark-calendar.png) |

### Projects & Dashboard

| Light | Dark |
|-------|------|
| ![My page — light](screenshots/light-my-page.png) | ![My page — dark](screenshots/dark-my-page.png) |
| ![Projects list — light](screenshots/light-projects.png) | ![Projects list — dark](screenshots/dark-projects.png) |

### Issues & Filters

| Light | Dark |
|-------|------|
| ![Issues list — light](screenshots/light-issues.png) | ![Issues list — dark](screenshots/dark-issues.png) |
| ![Issues with filters — light](screenshots/light-filters.png) | |

### Issue Detail & Edit

| Light | Dark |
|-------|------|
| ![Issue detail — light](screenshots/light-issue-detail.png) | ![Issue detail — dark](screenshots/dark-issue-detail.png) |
| ![Issue edit — light](screenshots/light-issue-edit.png) | ![Issue edit — dark](screenshots/dark-issue-edit.png) |

### Watchers Modal

| Light | Dark |
|-------|------|
| ![Add watchers — light](screenshots/light-watchers-modal.png) | ![Add watchers — dark](screenshots/dark-watchers-modal.png) |

### Activity & News

| Light | Dark |
|-------|------|
| ![Activity — light](screenshots/light-activity.png) | ![Activity — dark](screenshots/dark-activity.png) |
| ![News — light](screenshots/light-news.png) | |

### Project Settings & Administration

| Light | Dark |
|-------|------|
| ![Project settings — light](screenshots/light-project-settings.png) | ![Project settings — dark](screenshots/dark-project-settings.png) |
| ![Administration — light](screenshots/light-admin.png) | ![Administration — dark](screenshots/dark-admin.png) |
| ![Admin users — light](screenshots/light-admin-users.png) | |

## Technical details

### Performance

The theme is built for speed — it adds **zero render-blocking resources** and imposes no measurable overhead on Redmine's response times:

- **No JavaScript frameworks** — theme.js is plain vanilla JS (52 KB raw, ~15 KB gzipped)
- **No runtime CSS-in-JS** — everything is static CSS delivered in a single file
- **No external requests** — Inter is self-hosted and split by `unicode-range`, so a Latin-only page downloads one ~48 KB woff2 and never touches a CDN
- **Dark mode initialised synchronously** before first paint — no flash of unstyled content, no layout shift
- **CSS custom properties** (design tokens) let the browser resolve the entire palette in one pass — no cascade recalculations at runtime
- **Transitions use `transform` and `opacity`** wherever possible — GPU-composited, never triggering layout or paint

### Customise colours

Open `stylesheets/application.css` and edit the tokens near the top of `:root`:

```css
--c-primary:       #0891B2;  /* accent colour (light mode) */
--c-primary-hover: #0E7490;
--c-topbar-bg:     #083344;  /* top navigation bar */
```

Dark-mode overrides live in the `html.dark-mode { … }` block directly below.

Colour schemes, fonts, density and the sidebar side are each user's own choice, kept in their browser. To change the font **for everyone**, edit the two font tokens in the same block; the font has to be installed on the users' computers or loaded by your own stylesheet:

```css
--font-sans:    'IBM Plex Sans', system-ui, sans-serif;  /* interface (default: Inter) */
--font-heading: Georgia, serif;                         /* headings (default: Redmine's Noto Sans) */
```

### Compatibility

Tested on Redmine 6.x with Propshaft asset pipeline.

### How it works

Redmine's theme system auto-loads:

| File | How it loads |
|------|-------------|
| `stylesheets/application.css` | Replaces default `application.css` via `stylesheet_link_tag` override |
| `javascripts/theme.js` | Auto-included in `<head>` via `heads_for_theme` helper |

The CSS starts with `@import url('../../application.css')` which pulls in Redmine's default styles before applying overrides, so no Redmine source files are modified.

### Built with / References

| Technology | Purpose |
|-----------|---------|
| [Gogh](https://github.com/Gogh-Co/Gogh) | Source palettes for the colour schemes (MIT / Apache-2.0), turned into theme tokens by `src/gen-schemes.py` |
| [Inter](https://rsms.me/inter/) | UI typeface — self-hosted woff2 in `stylesheets/fonts/`, weights 400/500/600/700, Latin + Cyrillic subsets |
| [jQuery UI](https://jqueryui.com/) | Dialog/modal system (bundled with Redmine) |
| [Redmine 6 Theme API](https://www.redmine.org/projects/redmine/wiki/Theme_Development) | `heads_for_theme`, `stylesheet_link_tag` override |
| [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties) | Design token system |
| [Puppeteer](https://pptr.dev/) | Screenshot automation for README images, and the static [preview](https://acosonic.github.io/redmine-modern-theme/6/) — the newer tools are in `src/` on the `redmine-7` branch (`shot.mjs`, `snapshot.mjs`), run against a local Redmine with seed data |
| [Tailwind CSS](https://tailwindcss.com/) | Design token methodology and spacing/colour scale inspiration |
| [redmine-shadcn-theme](https://github.com/techolve/redmine-shadcn-theme) | Gantt and calendar design and the Gantt row/width script, adapted from it (MIT, © 2026 Techolve), which follows [ReUI](https://reui.io/)'s Gantt and Event Calendar |
| [Klar](https://github.com/stbt-de/redmine-klar-theme) | Long press on a list row, leaving out what the query fixes for every row, closing the row menu when a dialog opens — adapted from it (MIT, © 2026 Tim Binder) |
| [Opale](https://github.com/gagnieray/opale), [gitmike](https://github.com/makotokw/redmine-theme-gitmike) | Ideas only — priority icons and tracker colours (Opale), gradient menu bars (gitmike). No code was taken: both are GPL/AGPL |

Design inspired by modern SaaS dashboards (Linear, GitHub, Notion).

## Contributing

Contributions are welcome. Please follow these guidelines:

**Bug reports**
- Open an issue and include your Redmine version, browser, and a screenshot.

**Pull requests**
1. Fork the repo and create a branch: `git checkout -b fix/my-fix`
2. Edit only `stylesheets/application.css` and/or `javascripts/theme.js` — do not modify Redmine core files.
3. Test in both light and dark mode.
4. Test at 1280px and 1440px viewport widths, and below 899px (mobile breakpoint).
5. Keep CSS changes scoped — prefer specific selectors over broad resets.
6. Open a PR with a short description and before/after screenshots if visual.

**Token / colour changes**
- New colour variables belong in the `:root { }` block at the top of `application.css`.
- Dark-mode overrides go in the `html.dark-mode { }` block.
- Do not use hardcoded hex values outside of those two blocks.

**JS changes**
- `theme.js` must keep the synchronous dark-mode early-init block at the very top (before `DOMContentLoaded`) to prevent flash of light mode.

## License

MIT
