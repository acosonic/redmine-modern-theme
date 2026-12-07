# Modern Redmine Theme — Redmine 7

A clean, modern UI theme for **Redmine 7** with dark mode, 27 colour schemes (plus any of
~1,250 Gogh palettes), a sidebar on the left or right, and design tokens.

> This is the `redmine-7` branch, written from scratch for Redmine 7.
> For Redmine 6 use the [`main`](https://github.com/acosonic/redmine-modern-theme/tree/main) branch.

**[Try it in your browser →](https://acosonic.github.io/redmine-modern-theme/7/)** — a static, click-through
preview with made-up data (nothing is saved; filters and forms are switched off).

| Light | Dark |
|---|---|
| ![Issue list, light](screenshots/light-issues.png) | ![Issue list, dark](screenshots/dark-issues.png) |
| ![Issue, light](screenshots/light-issue-detail.png) | ![Issue, dark](screenshots/dark-issue-detail.png) |

More screenshots are in the [gallery](#screenshots) below.

## How it is built

Redmine 7 changed what a theme can lean on, and this branch is built around that:

- **Core's stylesheet sits in a cascade layer.** `application.css` starts with
  `@import url(/application.css) layer(core)`. Theme rules are unlayered, so they win over
  core whatever its specificity — the theme has **no `!important`** outside one short block
  that answers core's own `!important` rules. (The Redmine 6 branch needed 2,195 of them.)
- **Colours go through core's own variables.** Redmine 7 paints with the Open Color scale
  (`--oc-*`). The theme sets about a dozen inputs (`--rm-bg`, `--rm-fg`, `--rm-accent`, …)
  and re-derives that scale from them with `color-mix()`. Dark mode and every colour scheme
  are just different inputs; core, plugins that use `--oc-*`, and the theme all follow.
- **Core's own components are used, not replaced.** The account menu, the mobile flyout
  menu, the sidebar collapse button and the Gantt chart are Redmine 7's; the theme styles
  them. `theme.js` only adds what core has not got.

## Status

Beta — the newest one is at the top of the
[releases](https://github.com/acosonic/redmine-modern-theme/releases) (`v2.0.0-beta.N`).
The core pages are done and contrast-checked (WCAG AA) in light, dark and all 27 schemes.
Of plugins, only [redmine_expert_agile](https://github.com/expertZentrale/redmine_expert_agile)
is styled so far; the plugin styling of the Redmine 6 theme has not been ported. Some
less-used pages (repository browser, roadmap, wiki history, admin tables) have only had
the general treatment, and everything has been checked in Chrome only. Reports and
screenshots are welcome in the [issues](https://github.com/acosonic/redmine-modern-theme/issues).

## Features

- Light / dark mode: follows the operating system until you choose, then remembered per
  browser, with no flash on load. It also remembers your colour scheme for each mode.
- 27 colour schemes from [Gogh](https://github.com/Gogh-Co/Gogh) — Dracula, Nord, Gruvbox,
  Catppuccin, Rosé Pine, Tokyo Night, Solarized Light, GitHub and more — each
  contrast-checked to WCAG AA. Pick one on **My account**; the four used last sit in the
  account menu. Or search **all ~1,250 Gogh palettes** by name and pick an accent.
- **Browse Gogh schemes…** in the account menu opens every palette in a panel at the side:
  the page stays in view and changes with each click (a bottom sheet on a phone).
  Dark / Light / All, filter by name, arrow keys, and a way back to what you had.
- Sidebar on the left (default) or the right — choose on **My account**; collapse it with
  Redmine's own button.
- Fonts: pick the **interface** font and a separate **headings** font on **My account**,
  from the fonts installed on your computer — nothing is downloaded. A font that is missing
  on another machine falls back to the default. Saved per browser.
- Density: **Comfortable** (default) or **Compact** on **My account** — Compact tightens
  rows in lists and the issue history on desktop; text size stays the same. Saved per browser.
- Collapsed issue filters say what is filtered — `Status: open · Assignee: << me >>` —
  and the line reopens them; open or collapsed is remembered per browser.
- **Side by side** in every text editor: the text and Redmine's own rendered preview
  together — next to each other when there is room, stacked on a phone. The preview
  refreshes after a pause in typing. Remembered per browser.
- Dialogs (watchers, new version, new member, CSV export…) never outgrow the window: the
  title stays and the content scrolls; larger close button on phones.
- Attachment thumbnails open enlarged in place — Escape or the close button to leave,
  arrow keys for the next image, with **Details** and **Download** links.
- On a phone the issue list is two-line rows — subject first, then number, tracker,
  priority, status and the other columns of the query — with no sideways scrolling;
  the header stays as a strip of sort links. What the query fixes for every row (the
  grouping, or a filter on one value such as "Assignee: me") is not repeated in each row.
- On an issue page the subject is the heading; tracker, number and the open / closed badge sit on a line under it
- On a touch screen a long press on a list row opens its menu.
- Print: light colours whatever mode or scheme is on screen, no menus or buttons, whole
  subjects. Portrait prints the issue list as rows, landscape as the table.
- Sticky top bar, header and project tab bar on desktop; sticky sidebar that falls back to
  scrolling with the page when it is taller than the window.
- Priority arrows and a colour dot per tracker in issue lists and on the issue page.
- Syntax highlighting, Gantt bars and the calendar coloured from the active palette.
- Project list as a card grid that reads left to right.
- Collapsible Subtasks / Related issues sections, toast notifications
  (`window.rmToast(message, type, duration)`).
- Phones (below 900px): Redmine 7's own header and flyout menu in the theme's colours.
- Written with logical properties throughout, so right-to-left languages mirror as in core.
- Self-hosted Inter font, no external requests.

## Install

```bash
cd /path/to/redmine/themes
git clone -b redmine-7 https://github.com/acosonic/redmine-modern-theme
```

Restart Redmine (in production it recompiles assets on boot), then choose
**Administration → Settings → Display → Theme → Redmine modern theme**.

Updating: `git pull` in the theme folder and restart Redmine.

## Requirements

- Redmine **7.0** or later.
- A browser from 2024 or later: the theme relies on cascade layers, `color-mix()`,
  `light-dark()`, CSS nesting and `:has()` (Chrome/Edge 123+, Firefox 120+, Safari 17.5+).

## Customising

Change the palette by overriding the inputs at the top of `stylesheets/application.css`
(section 1) — for example in a custom stylesheet loaded after the theme:

```css
:root {
  --rm-accent: light-dark(#7C3AED, #A78BFA);
  --rm-topbar: light-dark(#2E1065, #1E1B4B);
}
```

Everything else — hover shades, tints, focus rings, the Open Color scale core uses — is
derived from those.

Colour schemes, fonts, density and the sidebar side are each user's own choice, kept in
their browser. To change the font **for everyone**, override the stack the same way; the
font has to be installed on the users' computers or loaded by your stylesheet:

```css
:root {
  --rm-font: 'IBM Plex Sans', system-ui, sans-serif;   /* interface */
  --rm-font-heading: Georgia, serif;                  /* headings; defaults to --rm-font */
}
```

## Development

See [CLAUDE.md](CLAUDE.md) and [HANDOFF.md](HANDOFF.md). Tools live in `src/` (Redmine
does not publish that folder): `gen-schemes.py` builds the scheme blocks from Gogh,
`shot.mjs` takes screenshots and runs probes, `contrast.mjs` audits WCAG contrast,
`seed.rb` fills a local development database, and `snapshot.mjs` saves a local Redmine as
the static [preview](https://acosonic.github.io/redmine-modern-theme/) on the `gh-pages`
branch (`preview.js` switches off what needs a server, `preview-check.mjs` opens every
page and reports what does not load).

## Screenshots

All taken on Redmine 7.0.3 with the theme's test data.

**Light**

| Projects | Edit issue |
|---|---|
| ![Projects](screenshots/light-projects.png) | ![Edit issue](screenshots/light-issue-edit.png) |

| Calendar | My page |
|---|---|
| ![Calendar](screenshots/light-calendar.png) | ![My page](screenshots/light-my-page.png) |

**Dark**

| Projects | Project settings |
|---|---|
| ![Projects, dark](screenshots/dark-projects.png) | ![Project settings, dark](screenshots/dark-project-settings.png) |

| Gantt | Scheme picker on My account |
|---|---|
| ![Gantt, dark](screenshots/dark-gantt.png) | ![Scheme picker](screenshots/dark-scheme-picker.png) |

| Browsing every Gogh palette | On a phone |
|---|---|
| ![Gogh browser: a side panel, the page changes with each click](screenshots/dark-gogh-browser.png) | <img src="screenshots/mobile-gogh-browser.png" width="220" alt="Gogh browser as a bottom sheet on a phone"> |

**Working with issues and text**

| Compact density, collapsed filters with a summary | Density on My account |
|---|---|
| ![Compact issue list with filter summary](screenshots/light-issues-compact.png) | ![Density setting](screenshots/light-density-setting.png) |

| Fonts on My account (here Georgia with Ubuntu headings) |
|---|
| ![Fonts setting](screenshots/light-fonts-setting.png) |

| Editor: text and preview side by side | Attachment enlarged in place |
|---|---|
| ![Side-by-side editor preview](screenshots/light-editor-split.png) | ![Attachment lightbox, dark](screenshots/dark-lightbox.png) |

A dialog (new member):

![New member dialog](screenshots/light-dialog.png)

**Colour schemes**

| Dracula | Nord |
|---|---|
| ![Dracula](screenshots/scheme-dracula.png) | ![Nord](screenshots/scheme-nord.png) |

| Solarized Light | Gruvbox Light |
|---|---|
| ![Solarized Light](screenshots/scheme-solarized-light.png) | ![Gruvbox Light](screenshots/scheme-gruvbox-light.png) |

The four schemes used last sit in the account menu:

![Account menu with recent colour schemes](screenshots/light-account-menu.png)

**Phone**

| Issue | Issue list | Issue list, dark | Menu, dark |
|---|---|---|---|
| ![Issue on a phone](screenshots/mobile-light-issue.png) | ![Issue list on a phone](screenshots/mobile-light-issues.png) | ![Issue list on a phone, dark](screenshots/mobile-dark-issues.png) | ![Flyout menu on a phone](screenshots/mobile-dark-menu.png) |

## Author

Made by **Aleksandar Pavic**, author of the
[Redmine Cookbook](https://www.packtpub.com/en-us/product/redmine-cookbook-9781785285264)
(Packt Publishing).

## Credits

- Palettes: [Gogh](https://github.com/Gogh-Co/Gogh) (MIT)
- Font: [Inter](https://rsms.me/inter/) (OFL)
- Ideas (no code): priority arrows and tracker dots from Opale, gradient bars from gitmike
- From [Klar](https://github.com/stbt-de/redmine-klar-theme) (MIT, © 2026 Tim Binder): the
  long press on a list row, leaving out what the query fixes for every row, closing the
  row menu when a dialog opens — adapted, not copied

## Licence

MIT
