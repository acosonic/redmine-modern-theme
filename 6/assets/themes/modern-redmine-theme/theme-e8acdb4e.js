/* ============================================================
   MODERN REDMINE THEME — theme.js
   Auto-loaded by Redmine's heads_for_theme in <head>.

   IMPORTANT: The early dark-mode block runs SYNCHRONOUSLY so the
   html.dark-mode class is set before the body renders — no flash.
   ============================================================ */

/* ── EARLY DARK MODE (synchronous — must stay at top level) ── */
(function () {
  var stored = localStorage.getItem('rm-dark');
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (stored === '1' || (stored === null && prefersDark)) {
    document.documentElement.classList.add('dark-mode');
  }
  // Colour scheme (see initSchemePicker). rm-dark is kept in step with the
  // scheme's variant when one is picked, so the class above already matches.
  var scheme = localStorage.getItem('rm-scheme');
  if (scheme) document.documentElement.setAttribute('data-scheme', scheme);
  // A scheme picked from the full Gogh list carries its own computed --s-* values
  if (scheme === 'gogh') {
    try {
      var vars = JSON.parse(localStorage.getItem('rm-scheme-gogh')).vars;
      for (var k in vars) document.documentElement.style.setProperty(k, vars[k]);
    } catch (e) {}
  }
  // Sidebar side (see initSidebarSettings) — desktop only, the CSS ignores it on mobile
  if (localStorage.getItem('rm-sidebar-side') === 'right') document.documentElement.setAttribute('data-sidebar', 'right');
  // Density (see initDensitySettings): rows are tighter before the first paint
  if (localStorage.getItem('rm-density') === 'compact') document.documentElement.setAttribute('data-density', 'compact');
  // Issue filters remembered as collapsed (see initFilterSummary): the CSS hides them
  // until the script collapses core's fieldset properly, so the page does not jump
  if (localStorage.getItem('rm-filters-collapsed') === '1') document.documentElement.setAttribute('data-rm-filters', 'collapsed');
  // Fonts (see initFontSettings): a picked name goes in front of the theme's own stack,
  // so a font that is not on this computer changes nothing.
  // The name is user input: no quotes, backslashes or anything that ends a declaration.
  var fontValue = window.rmFontValue = function (name) {
    var clean = String(name || '').replace(/["'\\;{}<>\u0000-\u001f]/g, '').trim().slice(0, 64);
    if (!clean) return '';
    return (/^(system-ui|ui-sans-serif|ui-serif|ui-rounded|serif|sans-serif)$/.test(clean) ? clean : '"' + clean + '"') + ',';
  };
  [['rm-font-ui', '--rm-font-pick'], ['rm-font-heading', '--rm-heading-pick']].forEach(function (f) {
    var value = fontValue(localStorage.getItem(f[0]));
    if (value) document.documentElement.style.setProperty(f[1], value);
  });
}());

/* ── REST runs after DOM is ready ──────────────────────────── */
(function () {
  'use strict';

  var qs  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var qsa = function (sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); };
  var root = document.documentElement;
  // localStorage that cannot throw (private mode, blocked storage)
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  };

  /* ── LAYOUT: measure fixed headers and push #main down ───── */
  function adjustLayout() {
    var topMenu = qs('#top-menu');
    var header  = qs('#header');
    var main    = qs('#main');
    if (!main) return;

    var topH    = topMenu ? topMenu.getBoundingClientRect().height : 44;
    var headerH = header  ? header.getBoundingClientRect().height  : 90;
    var total   = Math.ceil(topH + headerH);

    var root = document.documentElement;
    root.style.setProperty('--topbar-h',  topH    + 'px');
    root.style.setProperty('--header-h',  headerH + 'px');
    root.style.setProperty('--total-top', total   + 'px');
    main.style.marginTop = total + 'px';

    // keep sidebar toggle below the fixed header
    var toggleBtn = qs('#rm-sidebar-toggle');
    if (toggleBtn) toggleBtn.style.top = (total + 16) + 'px';
  }

  // Run once on DOMContentLoaded, again after fonts/images settle, and whenever the
  // header changes height (a narrow window wraps the project tabs onto two rows)
  var headerObserver = null;  // kept referenced: an unreferenced observer can be collected
  function scheduleLayoutAdjust() {
    var header = qs('#header');
    if (header && window.ResizeObserver && !headerObserver) {
      headerObserver = new ResizeObserver(function () { adjustLayout(); });
      headerObserver.observe(header);
    }
    adjustLayout();
    requestAnimationFrame(function () {
      adjustLayout();
      setTimeout(adjustLayout, 300); // catch late-loading elements
    });
  }

  /* ── SIDEBAR TOGGLE ─────────────────────────────────────── */
  // The collapse button points the way the sidebar will move: towards its own edge to
  // hide it, away from it to bring it back. Mobile always uses the left-hand overlay.
  function sidebarOnRight() {
    return document.documentElement.getAttribute('data-sidebar') === 'right' && window.innerWidth > 899;
  }
  function sidebarArrow(collapsed) {
    return (collapsed !== sidebarOnRight()) ? '›' : '‹';
  }
  // The arrow for the current state: on mobile the overlay is open or not (the desktop
  // collapsed setting does not apply there), on desktop the sidebar is collapsed or not.
  function sidebarToggleArrow() {
    if (window.innerWidth <= 899) return document.body.classList.contains('sidebar-open') ? '‹' : '›';
    return sidebarArrow(document.body.classList.contains('sidebar-collapsed'));
  }

  function initSidebar() {
    var main    = qs('#main');
    var sidebar = qs('#sidebar');
    if (!main || !sidebar || !main.classList.contains('collapsiblesidebar')) return;

    // Inject button at the top of sidebar-wrapper
    var btn = document.createElement('button');
    btn.id = 'rm-sidebar-toggle';
    btn.setAttribute('aria-label', 'Toggle sidebar');
    btn.title = 'Toggle sidebar';
    btn.className = 'no-tooltip';  // Redmine's jQuery UI tooltip opened on tap and stayed over the page on phones
    btn.textContent = '‹';
    document.body.appendChild(btn); // must be outside sidebar so overflow:hidden can't clip it

    var collapsed = localStorage.getItem('rm-sidebar') === '0';
    if (collapsed) {
      main.classList.add('sidebar-collapsed');
      document.body.classList.add('sidebar-collapsed');
    }
    btn.textContent = sidebarToggleArrow();
    window.addEventListener('resize', function () { btn.textContent = sidebarToggleArrow(); });

    btn.addEventListener('click', function () {
      if (window.innerWidth <= 899) {
        // Mobile: overlay mode — toggle body.sidebar-open
        document.body.classList.toggle('sidebar-open');
        btn.textContent = sidebarToggleArrow();
      } else {
        // Desktop: collapse mode
        var isCollapsed = main.classList.toggle('sidebar-collapsed');
        document.body.classList.toggle('sidebar-collapsed', isCollapsed);
        btn.textContent = sidebarToggleArrow();
        localStorage.setItem('rm-sidebar', isCollapsed ? '0' : '1');
      }
    });

    // Close sidebar on outside tap (mobile)
    document.addEventListener('click', function (e) {
      if (window.innerWidth <= 899 && document.body.classList.contains('sidebar-open')) {
        var sidebar = qs('#sidebar');
        if (sidebar && !sidebar.contains(e.target) && e.target !== btn) {
          document.body.classList.remove('sidebar-open');
          btn.textContent = sidebarToggleArrow();
        }
      }
    });
  }

  /* ── DARK MODE ───────────────────────────────────────────── */
  function initDarkMode() {
    var isDark = localStorage.getItem('rm-dark') === '1';
    var btn = document.createElement('button');
    btn.id = 'rm-darkmode-toggle';
    btn.setAttribute('aria-label', 'Toggle dark mode');
    btn.title = 'Toggle dark mode';
    btn.textContent = isDark ? '☀️' : '🌙';
    document.body.appendChild(btn);

    btn.addEventListener('click', function () {
      var root = document.documentElement;
      // Remember what this mode had (also migrates a scheme picked before per-mode slots)
      rememberModeScheme(root.classList.contains('dark-mode'), findScheme(currentSchemeId()));
      var nowDark = root.classList.toggle('dark-mode');
      btn.textContent = nowDark ? '☀️' : '🌙';
      localStorage.setItem('rm-dark', nowDark ? '1' : '0');
      // A scheme fixes its own variant, so switch to the one last used in the new mode
      var scheme = modeScheme(nowDark);
      applyScheme(scheme.id);
      rmToast((nowDark ? 'Dark mode' : 'Light mode') + ' — ' + scheme.name, 'info', 2000);
    });
  }

  /* ── COLOUR SCHEMES ──────────────────────────────────────── */
  // Palettes live in application.css (section 2b); swatch = [background, text, accent].
  // dark: null keeps whatever light/dark state the user already has.
  // The account menu shows the RECENT_MAX most recently used schemes; the full
  // picker is on My account. Everything is per browser (localStorage), like dark mode.
  // The last scheme used in each mode is kept (rm-scheme-dark / rm-scheme-light), so
  // the dark-mode toggle switches between the user's dark and light scheme.
  var SCHEMES = [
    { id: '', name: 'Modern', dark: null, swatch: ['#F0F4F8', '#0F1923', '#0891B2'] },
    // @schemes:begin — generated by src/gen-schemes.py, do not edit
    { id: 'ayu-dark', name: 'Ayu Dark', dark: true, swatch: ['#0A0E14', '#B3B1AD', '#59C2FF'] },
    { id: 'ayu-mirage', name: 'Ayu Mirage', dark: true, swatch: ['#1F2430', '#CCCAC2', '#6DCBFA'] },
    { id: 'catppuccin-macchiato', name: 'Catppuccin Macchiato', dark: true, swatch: ['#24273A', '#CAD3F5', '#8AADF4'] },
    { id: 'catppuccin-mocha', name: 'Catppuccin Mocha', dark: true, swatch: ['#1E1E2E', '#CDD6F4', '#89B4FA'] },
    { id: 'dracula', name: 'Dracula', dark: true, swatch: ['#282A36', '#F8F8F2', '#C098F9'] },
    { id: 'everforest-dark', name: 'Everforest Dark', dark: true, swatch: ['#2D353B', '#E5DDCC', '#85BEB7'] },
    { id: 'github-dark', name: 'GitHub Dark', dark: true, swatch: ['#101216', '#A8AFB6', '#6CA4F8'] },
    { id: 'github-dark-dimmed', name: 'GitHub Dark Dimmed', dark: true, swatch: ['#22272E', '#BDC8D2', '#64A5F6'] },
    { id: 'gruvbox-dark', name: 'Gruvbox Dark', dark: true, swatch: ['#282828', '#EBDBB2', '#D79921'] },
    { id: 'kanagawa-wave', name: 'Kanagawa Wave', dark: true, swatch: ['#1F1F28', '#DCD7BA', '#7E9CD8'] },
    { id: 'material-ocean', name: 'Material Ocean', dark: true, swatch: ['#0F111A', '#ABAEB9', '#82AAFF'] },
    { id: 'monokai-pro', name: 'Monokai Pro', dark: true, swatch: ['#2D2A2E', '#FCFCFA', '#FC9867'] },
    { id: 'nord', name: 'Nord', dark: true, swatch: ['#2E3440', '#D8DEE9', '#88C0D0'] },
    { id: 'one-dark', name: 'One Dark', dark: true, swatch: ['#282C34', '#CDD1D9', '#61AFEF'] },
    { id: 'ros-pine', name: 'Rosé Pine', dark: true, swatch: ['#191724', '#E0DEF4', '#C4A7E7'] },
    { id: 'ros-pine-moon', name: 'Rosé Pine Moon', dark: true, swatch: ['#232136', '#E0DEF4', '#C4A7E7'] },
    { id: 'tokyo-night', name: 'Tokyo Night', dark: true, swatch: ['#1A1B26', '#C0CAF5', '#7AA2F7'] },
    { id: 'ayu-light', name: 'Ayu Light', dark: false, swatch: ['#F8F9FA', '#4E5257', '#2573A9'] },
    { id: 'catppuccin-latte', name: 'Catppuccin Latte', dark: false, swatch: ['#EFF1F5', '#4C4F69', '#1C61E9'] },
    { id: 'everforest-light', name: 'Everforest Light', dark: false, swatch: ['#FDF6E3', '#4A555B', '#2E769E'] },
    { id: 'github-light', name: 'GitHub Light', dark: false, swatch: ['#FFFFFF', '#1F2328', '#0969DA'] },
    { id: 'gruvbox-light', name: 'Gruvbox Light', dark: false, swatch: ['#FBF1C7', '#3C3836', '#3B7174'] },
    { id: 'kanagawa-lotus', name: 'Kanagawa Lotus', dark: false, swatch: ['#F2ECBC', '#4C4C5A', '#4D699B'] },
    { id: 'one-light', name: 'One Light', dark: false, swatch: ['#F8F8F8', '#2A2B32', '#315EEE'] },
    { id: 'ros-pine-dawn', name: 'Rosé Pine Dawn', dark: false, swatch: ['#FAF4ED', '#534E73', '#7A6890'] },
    { id: 'solarized-light', name: 'Solarized Light', dark: false, swatch: ['#FCF4DC', '#42535A', '#1F70BD'] },
    { id: 'tokyo-night-day', name: 'Tokyo Night Day', dark: false, swatch: ['#E1E2E7', '#264386', '#225EAF'] },
    // @schemes:end
  ];
  var RECENT_MAX = 4;
  var RECENT_DEFAULT = ['', 'dracula', 'nord', 'github-light'];

  // Any of Gogh's ~1250 palettes, picked on My account. Its --s-* values are computed
  // in the browser (buildGoghScheme) and set inline on <html>; only one at a time.
  var GOGH_ID = 'gogh';
  var S_VARS = ['--s-bg', '--s-fg', '--s-muted', '--s-accent', '--s-on-accent',
                '--s-red', '--s-green', '--s-yellow', '--s-blue'];

  function goghScheme() {
    var g = null;
    try { g = JSON.parse(localStorage.getItem('rm-scheme-gogh')); } catch (e) {}
    return g && g.vars ? { id: GOGH_ID, name: g.name, dark: g.dark, swatch: g.swatch, gogh: g } : null;
  }

  function findScheme(id) {
    if (id === GOGH_ID) return goghScheme();
    return SCHEMES.filter(function (s) { return s.id === id; })[0];
  }

  function schemesSupported() {
    return !!(window.CSS && CSS.supports('color', 'color-mix(in srgb, red, white)'));
  }

  function currentSchemeId() {
    return document.documentElement.getAttribute('data-scheme') || '';
  }

  function recentSchemeIds() {
    var ids = null;
    try { ids = JSON.parse(localStorage.getItem('rm-scheme-recent')); } catch (e) {}
    if (!Array.isArray(ids)) ids = RECENT_DEFAULT;
    // Current first, then history, then defaults to fill up — known ids only
    var out = [];
    [currentSchemeId()].concat(ids, RECENT_DEFAULT).forEach(function (id) {
      if (out.length < RECENT_MAX && out.indexOf(id) === -1 && findScheme(id)) out.push(id);
    });
    return out;
  }

  function rememberScheme(id) {
    var ids = [id].concat(recentSchemeIds().filter(function (x) { return x !== id; }));
    try { localStorage.setItem('rm-scheme-recent', JSON.stringify(ids.slice(0, RECENT_MAX))); } catch (e) {}
  }

  function modeKey(dark) { return dark ? 'dark' : 'light'; }

  // Store scheme as the one to come back to in the given mode
  function rememberModeScheme(dark, scheme) {
    if (!scheme) return;
    try {
      localStorage.setItem('rm-scheme-' + modeKey(dark), scheme.id);
      if (scheme.gogh) localStorage.setItem('rm-scheme-gogh-' + modeKey(dark), JSON.stringify(scheme.gogh));
    } catch (e) {}
  }

  // Scheme last used in the given mode; Modern when none, or when it no longer fits that mode
  function modeScheme(dark) {
    var id = localStorage.getItem('rm-scheme-' + modeKey(dark)) || '';
    if (id === GOGH_ID) {
      var g = localStorage.getItem('rm-scheme-gogh-' + modeKey(dark));
      if (!g) return SCHEMES[0];
      try { localStorage.setItem('rm-scheme-gogh', g); } catch (e) {}
    }
    var scheme = findScheme(id);
    return scheme && (scheme.dark === null || scheme.dark === dark) ? scheme : SCHEMES[0];
  }

  function applyScheme(id) {
    var root = document.documentElement;
    var scheme = findScheme(id) || SCHEMES[0];
    S_VARS.forEach(function (k) { root.style.removeProperty(k); });
    if (scheme.gogh) {
      Object.keys(scheme.gogh.vars).forEach(function (k) { root.style.setProperty(k, scheme.gogh.vars[k]); });
    }
    if (scheme.id) {
      root.setAttribute('data-scheme', scheme.id);
      localStorage.setItem('rm-scheme', scheme.id);
    } else {
      root.removeAttribute('data-scheme');
      localStorage.removeItem('rm-scheme');
    }
    if (scheme.dark !== null) {
      root.classList.toggle('dark-mode', scheme.dark);
      localStorage.setItem('rm-dark', scheme.dark ? '1' : '0');
      var toggle = qs('#rm-darkmode-toggle');
      if (toggle) toggle.textContent = scheme.dark ? '☀️' : '🌙';
    }
    rememberModeScheme(root.classList.contains('dark-mode'), scheme);
    rememberScheme(scheme.id);
    qsa('.rm-scheme-recent').forEach(renderRecentSchemes);
    qsa('[data-scheme-id]').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-scheme-id') === scheme.id ? 'true' : 'false');
    });
    qsa('.rm-gogh-current').forEach(renderGoghCurrent);
    qsa('.rm-gogh-results [data-gogh-name]').forEach(function (b) {
      b.setAttribute('aria-checked', scheme.gogh && scheme.gogh.name === b.getAttribute('data-gogh-name') ? 'true' : 'false');
    });
    if (goghBrowser) goghBrowser.sync();
  }

  /* Gogh palette → --s-* values. Mirrors src/gen-schemes.py (same surfaces as CSS
     section 2b, same WCAG targets, same nudging) except that nothing is dropped:
     a low-contrast palette is pulled further and the user is told. */
  var WHITE = [1, 1, 1], BLACK = [0, 0, 0];
  var ACCENT_SLOTS = [[5, 'Blue'], [7, 'Cyan'], [6, 'Magenta'], [3, 'Green'], [4, 'Yellow'], [2, 'Red']];

  function hexRgb(h) {
    return [0, 2, 4].map(function (i) { return parseInt(h.replace('#', '').substr(i, 2), 16) / 255; });
  }
  function rgbHex(c) {
    return '#' + c.map(function (v) {
      var n = Math.round(Math.max(0, Math.min(1, v)) * 255);
      return (n < 16 ? '0' : '') + n.toString(16).toUpperCase();
    }).join('');
  }
  function mixRgb(a, b, pa) { return a.map(function (x, i) { return x * pa + b[i] * (1 - pa); }); }
  function luminance(c) {
    var l = c.map(function (v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  function contrast(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function worstContrast(c, bgs) {
    return Math.min.apply(null, bgs.map(function (b) { return contrast(c, b); }));
  }

  // row = [name, dark, background, foreground, color_01 … color_08] from gogh/palettes.json
  function buildGoghScheme(row, accentSlot) {
    var dark = !!row[1], bg0 = hexRgb(row[2]), bg = bg0, fg0 = hexRgb(row[3]);
    var toward = dark ? WHITE : BLACK, adjusted = [];
    var slot = function (n) { return hexRgb(row[3 + n]); };
    var backgrounds = function (fg) {   // --c-bg, --c-surface, --c-surface-2
      return dark ? [bg, mixRgb(fg, bg, 0.06), mixRgb(fg, bg, 0.10)]
                  : [bg, mixRgb(WHITE, bg, 0.65), mixRgb(WHITE, bg, 0.35)];
    };
    var nudge = function (c0, bgs) {     // 5% steps towards white/black until AA
      for (var st = 0; st <= 100; st += 5) {
        var c = mixRgb(toward, c0, st / 100);
        if (worstContrast(c, bgs) >= 4.5 || st === 100) return { c: c, step: st };
      }
    };
    // Text first; only if even pure white/black text cannot reach 7:1 (a mid-grey
    // background, e.g. Nep) does the background move too — the generator never needs this
    var fg, bgs, fgStep, bgStep;
    for (bgStep = 0; bgStep <= 100; bgStep += 5) {
      bg = mixRgb(dark ? BLACK : WHITE, bg0, bgStep / 100);
      for (fgStep = 0; fgStep <= 100; fgStep += 5) {
        fg = mixRgb(toward, fg0, fgStep / 100);
        bgs = backgrounds(fg);
        if (worstContrast(fg, bgs) >= 7) break;
      }
      if (worstContrast(fg, bgs) >= 7) break;
    }
    if (bgStep) adjusted.push('background');
    if (fgStep) adjusted.push('text');
    var muted;
    for (var pct = 72; pct <= 100; pct += 2) {
      muted = mixRgb(fg, bg, pct / 100);
      if (worstContrast(muted, bgs) >= 4.5) break;
    }
    var accent = nudge(slot(accentSlot || 5), bgs), red = nudge(slot(2), bgs);
    if (accent.step) adjusted.push('accent');
    if (red.step) adjusted.push('red');
    var cands = dark ? [bg, WHITE, BLACK] : [WHITE, bg, BLACK];
    var on = cands.filter(function (c) { return contrast(c, accent.c) >= 4.5; })[0] ||
             cands.sort(function (a, b) { return contrast(b, accent.c) - contrast(a, accent.c); })[0];
    return {
      name: row[0], dark: dark, accentSlot: accentSlot || 5, row: row,
      adjusted: adjusted, strong: fgStep > 40 || bgStep > 0,
      swatch: [rgbHex(bg), rgbHex(fg), rgbHex(accent.c)],
      vars: {
        '--s-bg': rgbHex(bg), '--s-fg': rgbHex(fg), '--s-muted': rgbHex(muted),
        '--s-accent': rgbHex(accent.c), '--s-on-accent': rgbHex(on), '--s-red': rgbHex(red.c),
        '--s-green': '#' + row[6], '--s-yellow': '#' + row[7], '--s-blue': '#' + row[8]
      }
    };
  }
  window.rmGoghScheme = buildGoghScheme;  // for tests: must match src/gen-schemes.py

  function applyGoghScheme(row, accentSlot) {
    var g = buildGoghScheme(row, accentSlot);
    try { localStorage.setItem('rm-scheme-gogh', JSON.stringify(g)); } catch (e) {}
    applyScheme(GOGH_ID);
  }

  // palettes.json is ~50 KB gzipped, so it is fetched only when someone searches.
  // Its digested URL comes from CSS: Propshaft rewrites url() in --rm-gogh-palettes.
  var goghPalettes = null;
  function loadGoghPalettes() {
    if (goghPalettes) return goghPalettes;
    var m = getComputedStyle(document.documentElement).getPropertyValue('--rm-gogh-palettes')
      .match(/url\(\s*["']?([^"')]+)/);
    goghPalettes = !m ? Promise.reject(new Error('--rm-gogh-palettes not set')) :
      fetch(m[1], { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (d) { return d.schemes; });
    goghPalettes.catch(function () { goghPalettes = null; }); // let the next search retry
    return goghPalettes;
  }

  function schemeButton(s, className) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.title = s.name;
    b.setAttribute('role', 'radio');
    b.setAttribute('data-scheme-id', s.id);
    b.setAttribute('aria-checked', s.id === currentSchemeId() ? 'true' : 'false');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      applyScheme(s.id);
    });
    return b;
  }

  function renderRecentSchemes(row) {
    row.innerHTML = '';
    recentSchemeIds().forEach(function (id) {
      var s = findScheme(id);
      var dot = schemeButton(s, 'rm-scheme-dot');
      dot.setAttribute('aria-label', s.name);
      dot.style.background = 'linear-gradient(135deg, ' + s.swatch[0] + ' 50%, ' + s.swatch[2] + ' 50%)';
      row.appendChild(dot);
    });
  }

  // Account menu: recent schemes + link to the full picker on My account
  function initSchemePicker() {
    var panel = qs('.rm-account-panel');
    if (!panel || qs('.rm-scheme-recent', panel)) return; // idempotent
    if (!schemesSupported()) return;
    var myAccount = qs('a.my-account', panel);

    var sep = document.createElement('div');
    sep.className = 'rm-account-panel-sep';
    var label = document.createElement('div');
    label.className = 'rm-scheme-label';
    label.textContent = 'Colour scheme';
    var row = document.createElement('div');
    row.className = 'rm-scheme-recent';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', 'Recent colour schemes');
    renderRecentSchemes(row);

    panel.appendChild(sep);
    panel.appendChild(label);
    panel.appendChild(row);
    if (myAccount) {
      var more = document.createElement('a');
      more.className = 'rm-scheme-more';
      more.href = myAccount.getAttribute('href') + '#rm-schemes';
      more.textContent = 'All colour schemes…';
      panel.appendChild(more);
    }
    // The panel is mounted on <body>, so the menu's own outside-click handler closes it
    var browse = document.createElement('button');
    browse.type = 'button';
    browse.className = 'rm-scheme-more';
    browse.textContent = 'Browse Gogh schemes…';
    browse.addEventListener('click', function () { goghBrowserOpen(qs('.rm-account-trigger')); });
    panel.appendChild(browse);
  }

  function schemePreview(swatch) {
    var pv = document.createElement('span');
    pv.className = 'rm-scheme-preview';
    pv.setAttribute('aria-hidden', 'true');
    pv.style.setProperty('--p-bg', swatch[0]);
    pv.style.setProperty('--p-fg', swatch[1]);
    pv.style.setProperty('--p-accent', swatch[2]);
    pv.innerHTML = '<i></i><i></i><i></i>';
    return pv;
  }

  // Current Gogh pick: its name, an accent chooser and what was changed for contrast
  function renderGoghCurrent(el) {
    el.innerHTML = '';
    var cur = findScheme(currentSchemeId());
    if (!cur || !cur.gogh) { el.hidden = true; return; }
    el.hidden = false;
    var g = cur.gogh;
    var title = document.createElement('div');
    title.className = 'rm-gogh-title';
    title.textContent = g.name;
    el.appendChild(title);
    var row = document.createElement('div');
    row.className = 'rm-scheme-recent rm-gogh-accents';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', 'Accent colour');
    ACCENT_SLOTS.forEach(function (a) {
      var built = buildGoghScheme(g.row, a[0]);
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'rm-scheme-dot';
      dot.title = a[1] + ' accent';
      dot.setAttribute('role', 'radio');
      dot.setAttribute('aria-label', a[1] + ' accent');
      dot.setAttribute('aria-checked', a[0] === g.accentSlot ? 'true' : 'false');
      dot.style.background = built.vars['--s-accent'];
      dot.addEventListener('click', function () { applyGoghScheme(g.row, a[0]); });
      row.appendChild(dot);
    });
    el.appendChild(row);
    // Red is nudged for most palettes and nobody notices; say so only for what shows
    var shown = g.adjusted.filter(function (a) { return a !== 'red'; });
    if (shown.length) {
      var note = document.createElement('p');
      note.className = 'rm-scheme-hint rm-gogh-note';
      note.textContent = (g.strong ? 'This palette has low contrast, so its colours were changed noticeably' :
        'Adjusted for readability') + ' (' + shown.join(', ') + ').';
      el.appendChild(note);
    }
  }

  // One palette as a card. The colours are the ones buildGoghScheme would apply, not the
  // raw palette, so the card and the result of clicking it agree.
  function goghCard(r, cur) {
    var built = buildGoghScheme(r, 5);
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'rm-scheme-card';
    card.title = r[0] + (r[1] ? ' (dark)' : ' (light)') +
      (built.strong ? ' — low contrast, colours changed noticeably' : '');
    card.setAttribute('role', 'radio');
    card.setAttribute('data-gogh-name', r[0]);
    card.setAttribute('aria-checked', currentSchemeId() === GOGH_ID && cur && cur.name === r[0] ? 'true' : 'false');
    card.appendChild(schemePreview(built.swatch));
    var dots = document.createElement('span');
    dots.className = 'rm-gogh-dots';
    dots.setAttribute('aria-hidden', 'true');
    ['--s-red', '--s-yellow', '--s-green', '--s-blue'].forEach(function (k) {
      var d = document.createElement('b');
      d.style.background = built.vars[k];
      dots.appendChild(d);
    });
    card.appendChild(dots);
    card.appendChild(document.createTextNode(r[0]));
    card.addEventListener('click', function () { applyGoghScheme(r, 5); });
    return card;
  }

  function goghSearch() {
    var wrap = document.createElement('div');
    wrap.className = 'rm-gogh';
    var head = document.createElement('div');
    head.className = 'rm-scheme-group';
    head.textContent = 'Any Gogh scheme';
    var input = document.createElement('input');
    input.type = 'search';
    input.className = 'rm-gogh-search';
    input.placeholder = 'Search all Gogh schemes by name…';
    input.setAttribute('aria-label', 'Search Gogh colour schemes');
    var status = document.createElement('p');
    status.className = 'rm-scheme-hint rm-gogh-status';
    status.setAttribute('aria-live', 'polite');
    var current = document.createElement('div');
    current.className = 'rm-gogh-current';
    var results = document.createElement('div');
    results.className = 'rm-scheme-grid rm-gogh-results';
    results.setAttribute('role', 'radiogroup');
    results.setAttribute('aria-label', 'Matching Gogh schemes');
    var row = document.createElement('div');
    row.className = 'rm-gogh-row';
    var browse = document.createElement('button');
    browse.type = 'button';
    browse.className = 'rm-gogh-browse';
    browse.textContent = 'Browse all…';
    browse.addEventListener('click', function () { goghBrowserOpen(browse); });
    row.appendChild(input);
    row.appendChild(browse);
    [head, current, row, status, results].forEach(function (n) { wrap.appendChild(n); });
    renderGoghCurrent(current);

    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim().toLowerCase();
        if (!q) { results.innerHTML = ''; status.textContent = ''; return; }
        if (!goghPalettes) status.textContent = 'Loading…';
        loadGoghPalettes().then(function (rows) {
          if (input.value.trim().toLowerCase() !== q) return; // a newer search is running
          // Swap the old results out only now, so the list does not flash empty per keystroke
          results.innerHTML = '';
          var hits = rows.filter(function (r) { return r[0].toLowerCase().indexOf(q) !== -1; });
          var cur = goghScheme();
          hits.slice(0, 24).forEach(function (r) { results.appendChild(goghCard(r, cur)); });
          status.textContent = hits.length === 0 ? 'No scheme matches “' + input.value.trim() + '”.' :
            hits.length > 24 ? 'Showing 24 of ' + hits.length + ' matches — type more to narrow it down.' :
            hits.length + (hits.length === 1 ? ' match.' : ' matches.');
        }, function () {
          status.textContent = 'Could not load the Gogh palettes.';
        });
      }, 150);
    });
    return wrap;
  }

  /* ── GOGH BROWSER: EVERY PALETTE, SCROLL AND CLICK ───────── */
  /* A panel at the side, not a modal: the page stays in view, so each click shows what
     the palette does to it. Opened from the account menu (any page) and from My account.
     The grid is one radio group: Tab reaches it once, the arrow keys move and apply.
     Cards are added GOGH_CHUNK at a time as the list is scrolled. */
  var GOGH_CHUNK = 120;
  var goghBrowser = null;

  function goghIsDark() { return document.documentElement.classList.contains('dark-mode'); }
  function goghSetMode(dark) {
    document.documentElement.classList.toggle('dark-mode', dark);
    store.set('rm-dark', dark ? '1' : '0');
    var toggle = qs('#rm-darkmode-toggle');
    if (toggle) toggle.textContent = dark ? '☀️' : '🌙';
  }

  function goghBrowserBuild() {
    var mk = function (tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      if (tag === 'button') e.type = 'button';
      return e;
    };
    var el = mk('div');
    el.id = 'rm-gogh-browser';
    el.hidden = true;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'rm-gogh-browser-title');

    var head = mk('div', 'rm-gogh-head');
    var title = mk('h2', '', 'Gogh colour schemes');
    title.id = 'rm-gogh-browser-title';
    var close = mk('button', 'rm-gogh-close');
    close.setAttribute('aria-label', 'Close');
    close.title = 'Close';
    head.appendChild(title);
    head.appendChild(close);

    var tools = mk('div', 'rm-gogh-tools');
    var input = mk('input', 'rm-gogh-search');
    input.type = 'search';
    input.placeholder = 'Filter by name…';
    input.setAttribute('aria-label', 'Filter Gogh colour schemes by name');
    var kinds = mk('div', 'rm-gogh-kind');
    kinds.setAttribute('role', 'group');
    kinds.setAttribute('aria-label', 'Show');
    var kindButtons = [['dark', 'Dark'], ['light', 'Light'], ['all', 'All']].map(function (k) {
      var b = mk('button', '', k[1]);
      b.setAttribute('data-kind', k[0]);
      kinds.appendChild(b);
      return b;
    });
    tools.appendChild(input);
    tools.appendChild(kinds);

    var status = mk('p', 'rm-gogh-status');
    status.setAttribute('aria-live', 'polite');
    var body = mk('div', 'rm-gogh-body');
    var grid = mk('div', 'rm-scheme-grid rm-gogh-results');
    grid.setAttribute('role', 'radiogroup');
    grid.setAttribute('aria-label', 'Gogh colour schemes');
    var sentinel = mk('div', 'rm-gogh-more');
    body.appendChild(grid);
    body.appendChild(sentinel);

    var foot = mk('div', 'rm-gogh-foot');
    var undo = mk('button', 'rm-gogh-undo');
    foot.appendChild(undo);
    [head, tools, status, body, foot].forEach(function (n) { el.appendChild(n); });
    document.body.appendChild(el);

    var b = { el: el, input: input, rows: null, list: [], shown: 0, kind: 'dark', before: null, opener: null };

    var cards = function () { return qsa('.rm-scheme-card', grid); };
    // Exactly one card is in the tab order: the chosen one, or the first.
    var rove = function (card) {
      cards().forEach(function (c) { c.tabIndex = c === card ? 0 : -1; });
    };
    var more = function () {
      var cur = goghScheme();
      b.list.slice(b.shown, b.shown + GOGH_CHUNK).forEach(function (r) {
        var card = goghCard(r, cur);
        card.tabIndex = -1;
        grid.appendChild(card);
      });
      b.shown = Math.min(b.list.length, b.shown + GOGH_CHUNK);
      if (!qs('.rm-scheme-card[tabindex="0"]', grid)) {
        rove(qs('.rm-scheme-card[aria-checked="true"]', grid) || cards()[0]);
      }
    };
    b.refresh = function () {
      if (!b.rows) return;
      var q = input.value.trim().toLowerCase();
      b.list = b.rows.filter(function (r) {
        return (b.kind === 'all' || !!r[1] === (b.kind === 'dark')) && (!q || r[0].toLowerCase().indexOf(q) !== -1);
      });
      grid.innerHTML = '';
      b.shown = 0;
      body.scrollTop = 0;
      more();
      var what = b.kind === 'all' ? '' : b.kind + ' ';
      status.textContent = !b.list.length ? 'No ' + what + 'scheme matches “' + input.value.trim() + '”.' :
        b.list.length + ' ' + what + (b.list.length === 1 ? 'scheme' : 'schemes') + (q ? ' match.' : '. Click one to try it.');
      kindButtons.forEach(function (k) {
        k.setAttribute('aria-pressed', k.getAttribute('data-kind') === b.kind ? 'true' : 'false');
      });
    };
    // Called after every applyScheme: the way back is offered once something changed
    b.sync = function () {
      if (!b.before) return;
      var cur = findScheme(currentSchemeId()) || SCHEMES[0];
      var same = cur.id === b.before.id && goghIsDark() === b.before.dark &&
        (cur.id !== GOGH_ID || store.get('rm-scheme-gogh') === b.before.gogh);
      undo.disabled = same;
      undo.textContent = 'Back to ' + b.before.name;
    };

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && b.shown < b.list.length) more();
      }, { root: body, rootMargin: '400px' }).observe(sentinel);
    } else {
      GOGH_CHUNK = 5000; // no observer: everything at once
    }

    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(b.refresh, 150);
    });
    kinds.addEventListener('click', function (e) {
      var k = e.target.closest('button[data-kind]');
      if (!k) return;
      b.kind = k.getAttribute('data-kind');
      b.refresh();
    });
    grid.addEventListener('focusin', function (e) {
      var card = e.target.closest('.rm-scheme-card');
      if (card) rove(card);
    });
    grid.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 'row', ArrowUp: '-row' }[e.key];
      var list = cards(), at = list.indexOf(document.activeElement);
      if (!step || at === -1) return;
      e.preventDefault();
      var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 1;
      if (document.documentElement.dir === 'rtl' && typeof step === 'number') step = -step;
      var to = at + (step === 'row' ? cols : step === '-row' ? -cols : step);
      if (to >= list.length && b.shown < b.list.length) { more(); list = cards(); }
      if (to < 0 || to >= list.length) return;
      list[to].focus();
      list[to].click();
    });
    undo.addEventListener('click', function () {
      var was = b.before;
      if (was.gogh) { try { store.set('rm-scheme-gogh', was.gogh); } catch (e) {} }
      goghSetMode(was.dark);
      applyScheme(was.id);
    });
    close.addEventListener('click', goghBrowserClose);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); goghBrowserClose(); }
    });
    return b;
  }

  function goghBrowserOpen(opener) {
    if (!schemesSupported()) return;
    var b = goghBrowser || (goghBrowser = goghBrowserBuild());
    var cur = findScheme(currentSchemeId()) || SCHEMES[0];
    b.opener = opener || null;
    b.before = { id: cur.id, name: cur.name, dark: goghIsDark(), gogh: cur.id === GOGH_ID ? store.get('rm-scheme-gogh') : null };
    b.kind = goghIsDark() ? 'dark' : 'light';
    b.el.hidden = false;
    document.documentElement.classList.add('rm-gogh-open');
    b.sync();
    b.el.focus();
    if (b.rows) { b.refresh(); return; }
    var status = qs('.rm-gogh-status', b.el);
    status.textContent = 'Loading…';
    loadGoghPalettes().then(function (rows) {
      b.rows = rows;
      b.refresh();
    }, function () {
      status.textContent = 'Could not load the Gogh palettes.';
    });
  }

  function goghBrowserClose() {
    var b = goghBrowser;
    if (!b || b.el.hidden) return;
    b.el.hidden = true;
    document.documentElement.classList.remove('rm-gogh-open');
    if (b.opener && document.contains(b.opener)) b.opener.focus();
  }

  // My account: sidebar on the left (default) or right — desktop only, per browser
  function initSidebarSettings() {
    if (!document.body.classList.contains('controller-my') ||
        !document.body.classList.contains('action-account')) return;
    if (qs('#rm-layout')) return; // idempotent
    var prefs = qs('#pref_comments_sorting');
    var prefsBox = prefs && prefs.closest('fieldset');
    if (!prefsBox) return;

    var box = document.createElement('fieldset');
    box.className = 'box';
    box.id = 'rm-layout';
    var legend = document.createElement('legend');
    legend.textContent = 'Sidebar position';
    box.appendChild(legend);
    var row = document.createElement('div');
    row.className = 'rm-side-options';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', 'Sidebar position');
    var current = document.documentElement.getAttribute('data-sidebar') === 'right' ? 'right' : 'left';
    [['left', 'Left'], ['right', 'Right']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rm-side-option';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-side', o[0]);
      b.setAttribute('aria-checked', o[0] === current ? 'true' : 'false');
      b.innerHTML = '<span class="rm-side-preview rm-side-' + o[0] + '" aria-hidden="true"><i></i><b></b></span>';
      b.appendChild(document.createTextNode(o[1]));
      b.addEventListener('click', function () {
        if (o[0] === 'right') document.documentElement.setAttribute('data-sidebar', 'right');
        else document.documentElement.removeAttribute('data-sidebar');
        try { localStorage.setItem('rm-sidebar-side', o[0]); } catch (e) {}
        qsa('.rm-side-option').forEach(function (x) {
          x.setAttribute('aria-checked', x.getAttribute('data-side') === o[0] ? 'true' : 'false');
        });
        var toggle = qs('#rm-sidebar-toggle');
        if (toggle) toggle.textContent = sidebarToggleArrow();
      });
      row.appendChild(b);
    });
    box.appendChild(row);
    var hint = document.createElement('p');
    hint.className = 'rm-scheme-hint';
    hint.textContent = 'Desktop only — on small screens the sidebar always opens from the left. Saved in this browser only.';
    box.appendChild(hint);
    prefsBox.parentNode.insertBefore(box, prefsBox.nextSibling);
  }

  /* ── DENSITY ─────────────────────────────────────────────── */
  // My account: Comfortable (default) or Compact rows in lists and issue history
  function initDensitySettings() {
    if (!document.body.classList.contains('controller-my') ||
        !document.body.classList.contains('action-account')) return;
    if (qs('#rm-density')) return; // idempotent
    var prefs = qs('#pref_comments_sorting');
    var prefsBox = prefs && prefs.closest('fieldset');
    if (!prefsBox) return;

    var box = document.createElement('fieldset');
    box.className = 'box';
    box.id = 'rm-density';
    var legend = document.createElement('legend');
    legend.textContent = 'Density';
    box.appendChild(legend);
    var row = document.createElement('div');
    row.className = 'rm-side-options';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', 'Density');
    var current = document.documentElement.getAttribute('data-density') === 'compact' ? 'compact' : 'comfortable';
    [['comfortable', 'Comfortable'], ['compact', 'Compact']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rm-side-option rm-density-option';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-density-value', o[0]);
      b.setAttribute('aria-checked', o[0] === current ? 'true' : 'false');
      var pv = document.createElement('span');
      pv.className = 'rm-density-preview rm-density-' + o[0];
      pv.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < (o[0] === 'compact' ? 5 : 3); i++) pv.appendChild(document.createElement('i'));
      b.appendChild(pv);
      b.appendChild(document.createTextNode(o[1]));
      b.addEventListener('click', function () {
        if (o[0] === 'compact') {
          document.documentElement.setAttribute('data-density', 'compact');
          store.set('rm-density', 'compact');
        } else {
          document.documentElement.removeAttribute('data-density');
          store.del('rm-density');
        }
        qsa('.rm-density-option').forEach(function (x) {
          x.setAttribute('aria-checked', x.getAttribute('data-density-value') === o[0] ? 'true' : 'false');
        });
      });
      row.appendChild(b);
    });
    box.appendChild(row);
    var hint = document.createElement('p');
    hint.className = 'rm-scheme-hint';
    hint.textContent = 'Compact tightens rows in lists and the issue history; text size stays the same. Saved in this browser only.';
    box.appendChild(hint);
    prefsBox.parentNode.insertBefore(box, prefsBox.nextSibling);
  }

  /* ── FONTS: INTERFACE AND HEADINGS ───────────────────────── */
  /* My account → Fonts. Only fonts installed on the computer: nothing is downloaded.
     The pick is stored as a name (rm-font-ui, rm-font-heading) and set on <html> as
     --rm-font-pick / --rm-heading-pick, which application.css puts in front of --font-sans
     and --font-heading. Headings are Redmine's Noto Sans unless one is picked. The early script does the same before the first paint. */
  var FONT_KINDS = {
    ui:      { key: 'rm-font-ui',      prop: '--rm-font-pick',    label: 'Interface', none: 'Default (Inter)' },
    heading: { key: 'rm-font-heading', prop: '--rm-heading-pick', label: 'Headings',  none: 'Default (Noto Sans)' }
  };
  // Offered only when found on this computer (fontInstalled); anything else via "Other…"
  var FONT_CANDIDATES = ['Arial', 'Atkinson Hyperlegible', 'Calibri', 'Cambria', 'Cantarell', 'Candara',
    'DejaVu Sans', 'DejaVu Serif', 'Fira Sans', 'Georgia', 'Helvetica Neue', 'IBM Plex Sans', 'Lato',
    'Liberation Sans', 'Liberation Serif', 'Noto Sans', 'Noto Serif', 'Open Sans', 'Palatino Linotype',
    'Roboto', 'SF Pro Text', 'Segoe UI', 'Source Sans 3', 'Tahoma', 'Times New Roman', 'Trebuchet MS',
    'Ubuntu', 'Verdana'];
  var FONT_OTHER = '__other';

  // Is this family on the computer? Its text must measure differently from at least one
  // generic fallback. (document.fonts.check() answers true for names it has never seen.)
  var fontCanvas = null;
  function fontInstalled(name) {
    var clean = window.rmFontValue(name).replace(/,$/, '');
    if (!clean) return false;
    if (clean.charAt(0) !== '"') return true; // a generic keyword
    try {
      fontCanvas = fontCanvas || document.createElement('canvas').getContext('2d');
      var text = 'mmmmmmmmlliWW0Oo@#Ћж';
      return ['monospace', 'serif', 'sans-serif'].some(function (base) {
        fontCanvas.font = '72px ' + base;
        var plain = fontCanvas.measureText(text).width;
        fontCanvas.font = '72px ' + clean + ', ' + base;
        return fontCanvas.measureText(text).width !== plain;
      });
    } catch (e) { return true; } // cannot measure: do not claim it is missing
  }

  function applyFont(kind, name) {
    var k = FONT_KINDS[kind], value = window.rmFontValue(name);
    if (value) {
      document.documentElement.style.setProperty(k.prop, value);
      store.set(k.key, value.replace(/^"|",?$|,$/g, ''));
    } else {
      document.documentElement.style.removeProperty(k.prop);
      store.del(k.key);
    }
  }

  function initFontSettings() {
    if (!document.body.classList.contains('controller-my') ||
        !document.body.classList.contains('action-account')) return;
    if (qs('#rm-fonts')) return; // idempotent
    var after = qs('#rm-density') || (qs('#pref_comments_sorting') && qs('#pref_comments_sorting').closest('fieldset'));
    if (!after) return;

    var box = document.createElement('fieldset');
    box.className = 'box';
    box.id = 'rm-fonts';
    var legend = document.createElement('legend');
    legend.textContent = 'Fonts';
    box.appendChild(legend);

    var installed = FONT_CANDIDATES.filter(fontInstalled);
    Object.keys(FONT_KINDS).forEach(function (kind) {
      var k = FONT_KINDS[kind], current = store.get(k.key) || '';
      var row = document.createElement('div');
      row.className = 'rm-font-row';
      var label = document.createElement('label');
      label.textContent = k.label;
      label.htmlFor = 'rm-font-' + kind;
      var select = document.createElement('select');
      select.id = 'rm-font-' + kind;
      var known = [['', k.none], ['system-ui', 'System font']].concat(installed.map(function (n) { return [n, n]; }));
      known.concat([[FONT_OTHER, 'Other…']]).forEach(function (o) {
        var opt = document.createElement('option');
        opt.value = o[0];
        opt.textContent = o[1];
        select.appendChild(opt);
      });
      var other = document.createElement('input');
      other.type = 'text';
      other.maxLength = 64;
      other.placeholder = 'Name of an installed font';
      other.setAttribute('aria-label', k.label + ' font name');
      other.autocomplete = 'off';
      other.spellcheck = false;
      var missing = document.createElement('p');
      missing.className = 'rm-scheme-hint rm-font-missing';
      missing.setAttribute('aria-live', 'polite');

      var isKnown = known.some(function (o) { return o[0] === current; });
      select.value = isKnown ? current : FONT_OTHER;
      other.value = isKnown ? '' : current;
      var sync = function () {
        var custom = select.value === FONT_OTHER;
        var name = custom ? other.value.trim() : select.value;
        other.hidden = !custom;
        applyFont(kind, name);
        missing.textContent = custom && name && !fontInstalled(name) ?
          '“' + name + '” was not found on this computer — the default is used.' : '';
      };
      select.addEventListener('change', function () {
        sync();
        if (select.value === FONT_OTHER) other.focus();
      });
      var timer = null;
      other.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(sync, 300);
      });
      other.hidden = isKnown;
      if (!isKnown && !fontInstalled(current)) {
        missing.textContent = '“' + current + '” was not found on this computer — the default is used.';
      }
      [label, select, other].forEach(function (n) { row.appendChild(n); });
      box.appendChild(row);
      box.appendChild(missing);
    });

    var sample = document.createElement('p');
    sample.className = 'rm-font-sample';
    sample.setAttribute('aria-hidden', 'true');
    var head = document.createElement('b');
    head.textContent = 'Document the deployment runbook';
    sample.appendChild(head);
    sample.appendChild(document.createTextNode('The quick brown fox jumps over the lazy dog — čćžšđ ČĆŽŠĐ — Ћирилица — 0123456789'));
    box.appendChild(sample);
    var hint = document.createElement('p');
    hint.className = 'rm-scheme-hint';
    hint.textContent = 'Uses fonts installed on this computer; nothing is downloaded. Saved in this browser only.';
    box.appendChild(hint);
    after.parentNode.insertBefore(box, after.nextSibling);
  }

  /* ── ISSUE FILTERS: SUMMARY WHEN COLLAPSED ───────────────── */
  /* Core's Filters fieldset already collapses (toggleFieldset on its legend). Collapsed,
     it says nothing about what is filtered; this adds a one-line summary that reopens
     it, makes the legend keyboard-operable, and remembers the state per browser. */
  var NO_VALUE_OPS = ['o', 'c', '*', '!*', 't', 'ld', 'nd', 'w', 'lw', 'nw', 'l2w', 'm', 'lm', 'nm', 'y', '!p', '*o', '!o'];
  function filterSummaryText(table) {
    var parts = [];
    qsa('.filter', table).forEach(function (row) {
      var cb = qs('.field input[type="checkbox"]', row);
      var label = qs('.field label', row);
      if (!cb || !cb.checked || !label) return;
      var name = label.textContent.trim();
      var op = qs('.operator select', row);
      var opValue = op ? op.value : '=';
      var opText = op && op.selectedOptions[0] ? op.selectedOptions[0].textContent.trim() : '';
      var values = [];
      qsa('.values .value', row).forEach(function (el) {
        if (el.disabled) return;
        if (el.tagName === 'SELECT') {
          Array.from(el.selectedOptions).forEach(function (o) {
            var t = o.textContent.trim();
            if (t) values.push(t);
          });
        } else if (el.value) {
          values.push(el.value);
        }
      });
      if (values.length > 3) values = values.slice(0, 3).concat('+' + (values.length - 3));
      var text;
      if (NO_VALUE_OPS.indexOf(opValue) !== -1 || !values.length) {
        if (!opText) return;
        text = name + ': ' + opText;
      } else if (opValue === '=') {
        text = name + ': ' + values.join(', ');
      } else {
        text = name + ' ' + opText + ' ' + values.join(', ');
      }
      parts.push(text);
    });
    return parts.length ? parts.join(' · ') : 'No filters selected';
  }

  function initFilterSummary() {
    var root = document.documentElement;
    var done = function () { root.removeAttribute('data-rm-filters'); };
    var body = document.body;
    if (!body.classList.contains('controller-issues') || !body.classList.contains('action-index')) return done();
    var fieldset = qs('#query_form fieldset#filters.collapsible');
    var legend = fieldset && qs('legend', fieldset);
    var content = fieldset && qs(':scope > div', fieldset);
    var table = fieldset && qs('#filters-table', fieldset);
    if (!legend || !content || !table || typeof window.toggleFieldset !== 'function') return done();
    if (qs('.rm-filter-summary', fieldset)) return done(); // idempotent

    if (!content.id) content.id = 'rm-filters-content';
    var collapsed = function () { return fieldset.classList.contains('collapsed'); };

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rm-filter-summary rm-plain';
    btn.setAttribute('aria-controls', content.id);
    btn.title = 'Show filters';
    fieldset.insertBefore(btn, content);

    legend.setAttribute('role', 'button');
    legend.setAttribute('tabindex', '0');
    legend.setAttribute('aria-controls', content.id);

    var sync = function () {
      var c = collapsed();
      legend.setAttribute('aria-expanded', c ? 'false' : 'true');
      btn.setAttribute('aria-expanded', c ? 'false' : 'true');
      btn.hidden = !c;
      if (c) btn.textContent = filterSummaryText(table);
    };

    // Let the CSS go first — core's toggle is jQuery's, which would *show* a block the
    // stylesheet is hiding — then apply the remembered state through core's own toggle.
    // Both happen in this task, so nothing is painted in between.
    done();
    var stored = store.get('rm-filters-collapsed');
    if ((stored === '1' && !collapsed()) || (stored === '0' && collapsed())) window.toggleFieldset(legend);
    sync();

    // Core builds the filter rows in its own ready handler, and adds or removes rows
    // later; the observer watches this one table only
    new MutationObserver(function () { if (collapsed()) sync(); })
      .observe(table, { childList: true });

    // Core toggles in the legend's inline onclick, which runs before this listener
    legend.addEventListener('click', function () {
      store.set('rm-filters-collapsed', collapsed() ? '1' : '0');
      sync();
    });
    legend.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      legend.click();
    });
    btn.addEventListener('click', function () {
      legend.click();
      legend.focus();
    });
  }

  /* ── EDITOR: PREVIEW NEXT TO THE TEXT ────────────────────── */
  /* Core's editor has Edit / Preview tabs; Preview posts the text to Redmine and shows
     the rendered HTML. "Side by side" keeps both panes on screen and refreshes the
     preview by pressing core's own Preview tab after a pause in typing — the theme
     renders nothing itself and makes no request of its own. One request at a time:
     a newer text waits for the answer to the older one. */
  var SPLIT_KEY = 'rm-preview-split';
  var SPLIT_DELAY = 800;
  function splitParts(block) {
    return {
      area: qs('.jstEditor textarea', block),
      preview: qs('.jstEditor .wiki-preview', block),
      tools: qs('.jstElements', block),
      edit: qs('.jstTabs a.tab-edit', block),
      tab: qs('.jstTabs a.tab-preview', block)
    };
  }
  // Core's tab handlers hide one pane; in split mode all three stay.
  function splitShowAll(block) {
    var p = splitParts(block);
    [p.area, p.preview, p.tools].forEach(function (el) { if (el) el.classList.remove('hidden'); });
    if (p.preview) p.preview.removeAttribute('style'); // core pins it to the textarea's height
  }
  function splitRefresh(block) {
    var p = splitParts(block);
    if (!p.area || !p.tab || !block.classList.contains('rm-split')) return;
    if (block.rmPending) { block.rmDirty = true; return; }
    if (block.rmSent === p.area.value) return;
    if (!p.area.value.trim()) { // nothing to render: no request
      block.rmSent = p.area.value;
      p.preview.textContent = '';
      return;
    }
    block.rmSent = p.area.value;
    block.rmPending = true;
    // Safety net if the answer never comes (and the only timer without jQuery events)
    clearTimeout(block.rmGuard);
    block.rmGuard = setTimeout(function () { splitAnswered(block); }, 10000);
    p.tab.click();
    splitShowAll(block);
  }
  function splitAnswered(block) {
    clearTimeout(block.rmGuard);
    block.rmPending = false;
    if (block.rmDirty) { block.rmDirty = false; splitRefresh(block); }
  }
  function splitApply(block, on) {
    var p = splitParts(block);
    var btn = qs('.rm-split-toggle', block);
    if (!p.area || !p.preview || !btn) return;
    block.classList.toggle('rm-split', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) {
      splitShowAll(block);
      // Deferred: at page load core binds its Preview request after this script runs.
      // A hidden editor waits for focus.
      setTimeout(function () { if (p.area.offsetParent) splitRefresh(block); }, 0);
    } else {
      clearTimeout(block.rmTimer);
      block.rmSent = null;
      if (p.edit && !p.edit.classList.contains('selected')) p.edit.click();
      else p.preview.classList.add('hidden');
    }
  }
  function splitSetup(block) {
    if (!block || qs('.rm-split-toggle', block)) return; // idempotent
    var p = splitParts(block);
    var list = qs('.jstTabs ul', block);
    if (!p.area || !p.preview || !p.tab || !p.tab.getAttribute('data-url') || !list) return;
    var li = document.createElement('li');
    li.className = 'rm-split-tab';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rm-split-toggle rm-plain';
    btn.textContent = 'Side by side';
    btn.title = 'Show the preview next to the text';
    btn.setAttribute('aria-pressed', 'false');
    li.appendChild(btn);
    list.insertBefore(li, qs('li.tab-elements', list));
    btn.addEventListener('click', function () {
      var on = !block.classList.contains('rm-split');
      if (on) store.set(SPLIT_KEY, '1'); else store.del(SPLIT_KEY);
      qsa('.jstBlock').forEach(function (b) { splitSetup(b); splitApply(b, on); });
      p.area.focus();
    });
    p.area.addEventListener('input', function () {
      if (!block.classList.contains('rm-split')) return;
      clearTimeout(block.rmTimer);
      block.rmTimer = setTimeout(function () { splitRefresh(block); }, SPLIT_DELAY);
    });
    // A keyboard shortcut of core's can still press the tabs: keep both panes
    qs('.jstTabs', block).addEventListener('click', function () {
      if (block.classList.contains('rm-split')) splitShowAll(block);
    });
    if (store.get(SPLIT_KEY) === '1') splitApply(block, true);
  }
  function initSplitPreview() {
    qsa('.jstBlock').forEach(splitSetup);
    if (document.documentElement.rmSplitBound) return;
    document.documentElement.rmSplitBound = true;
    // Editors that appear later (edit a note, quote, inline description) or were hidden
    document.addEventListener('focusin', function (e) {
      var block = e.target.closest && e.target.matches('textarea') && e.target.closest('.jstBlock');
      if (!block) return;
      splitSetup(block);
      if (block.classList.contains('rm-split')) splitRefresh(block);
    });
    var $ = window.jQuery;
    if ($) {
      $(document).on('ajaxComplete', function (ev, xhr, opts) {
        qsa('.jstBlock.rm-split').forEach(function (block) {
          var tab = qs('.jstTabs a.tab-preview', block);
          if (block.rmPending && tab && opts && opts.url === tab.getAttribute('data-url')) splitAnswered(block);
        });
      });
    }
  }

  /* ── ATTACHMENTS: ENLARGE A THUMBNAIL IN PLACE ───────────── */
  /* A thumbnail links to the attachment's own page. A plain click opens the image in a
     native <dialog> instead (Escape, focus trap and focus return come with it); any
     modified click, and the file name / download links, behave as in core. The image
     shown is the file's own download URL, read from the row above the thumbnails —
     without that link the click is left alone. */
  var lightbox = null;
  function lightboxItems(group) {
    var scope = group.closest('.attachments') || group;
    return qsa('.thumbnail a', group).map(function (a) {
      var m = /\/attachments\/(\d+)(?:[/?#]|$)/.exec(a.getAttribute('href') || '');
      var dl = m && qs('a.icon-download[href*="/attachments/download/' + m[1] + '/"]', scope);
      var img = qs('img', a);
      return dl ? { link: a, page: a.href, src: dl.href, name: (img && img.alt) || a.parentNode.title || '' } : null;
    }).filter(Boolean);
  }
  function lightboxBuild() {
    var d = document.createElement('dialog');
    d.className = 'rm-lightbox';
    d.setAttribute('aria-labelledby', 'rm-lightbox-name');
    var bar = document.createElement('div');
    bar.className = 'rm-lightbox-bar';
    var name = document.createElement('span');
    name.className = 'rm-lightbox-name';
    name.id = 'rm-lightbox-name';
    var count = document.createElement('span');
    count.className = 'rm-lightbox-count';
    var mk = function (tag, cls, text, label) {
      var e = document.createElement(tag);
      e.className = cls;
      if (tag === 'button') e.type = 'button';
      if (text) e.textContent = text;
      if (label) { e.setAttribute('aria-label', label); e.title = label; }
      return e;
    };
    var prev = mk('button', 'rm-lightbox-prev', '‹', 'Previous image');
    var next = mk('button', 'rm-lightbox-next', '›', 'Next image');
    var page = mk('a', 'rm-lightbox-page', 'Details');
    var dl = mk('a', 'rm-lightbox-dl', 'Download');
    var close = mk('button', 'rm-lightbox-close', '', 'Close');
    [name, count, prev, next, page, dl, close].forEach(function (e) { bar.appendChild(e); });
    var stage = document.createElement('div');
    stage.className = 'rm-lightbox-stage';
    var img = document.createElement('img');
    stage.appendChild(img);
    d.appendChild(bar);
    d.appendChild(stage);
    document.body.appendChild(d);
    var box = { el: d, items: [], at: 0 };
    box.show = function (i) {
      box.at = i;
      var it = box.items[i];
      img.alt = it.name;
      img.src = it.src;
      name.textContent = it.name;
      page.href = it.page;
      dl.href = it.src;
      var many = box.items.length > 1;
      count.textContent = many ? (i + 1) + ' / ' + box.items.length : '';
      prev.hidden = next.hidden = !many;
      prev.disabled = i === 0;
      next.disabled = i === box.items.length - 1;
    };
    var step = function (n) {
      var i = box.at + n;
      if (i >= 0 && i < box.items.length) box.show(i);
    };
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    close.addEventListener('click', function () { d.close(); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });
    // A click on the dimmed area around the dialog closes it
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { img.removeAttribute('src'); });
    return box;
  }
  function initLightbox() {
    if (document.documentElement.rmLightboxBound) return; // one delegated listener
    document.documentElement.rmLightboxBound = true;
    if (!window.HTMLDialogElement) return;
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('div.thumbnails .thumbnail a');
      if (!a) return;
      var items = lightboxItems(a.closest('div.thumbnails'));
      var at = items.findIndex(function (it) { return it.link === a; });
      if (at === -1) return;
      e.preventDefault();
      if (!lightbox) lightbox = lightboxBuild();
      lightbox.items = items;
      lightbox.show(at);
      lightbox.el.showModal();
      qs('.rm-lightbox-close', lightbox.el).focus(); // never disabled, unlike Previous / Next
    });
  }

  /* ── ISSUE LIST: COLUMN NAMES ON THE CELLS ───────────────── */
  /* On a phone the issue list is drawn as two-line rows (application.css) and the
     header no longer sits above each value; the cell carries its column's name so the
     stylesheet can print "Updated: …". Text comes from the header cell, nothing else. */
  function initIssueRowLabels() {
    var body = document.body;
    if (!body.classList.contains('controller-issues') || !body.classList.contains('action-index')) return;
    qsa('table.list.issues').forEach(function (table) {
      // The table's own header and rows only: a description column can hold tables too
      var heads = table.tHead && table.tHead.rows[0] ? Array.from(table.tHead.rows[0].cells) : [];
      qsa('tr.issue', table).forEach(function (row) {
        if (row.closest('table') !== table) return;
        if (row.children.length !== heads.length) return; // not the same columns: leave it
        Array.from(row.children).forEach(function (td, i) {
          var text = heads[i].textContent.trim();
          if (text && !td.hasAttribute('data-rm-label')) td.setAttribute('data-rm-label', text);
        });
      });
    });
  }

  /* ── ISSUE PAGE: THE SUBJECT IS THE HEADING ──────────────── */
  /* Core heads the page with "Bug #23" and shows the subject inside the card. Here the
     subject becomes the heading; "Bug #23" and the badges move to a small line under it
     (.rm-issue-key). The card's own subject stays in the page — core's sticky header
     watches it — and is hidden in application.css. Idea from the Klar theme (MIT, stbt.de). */
  function initIssueTitle() {
    var body = document.body;
    if (!body.classList.contains('controller-issues') || !body.classList.contains('action-show')) return;
    var title = qs('#content > h2');
    var card = qs('#content > div.issue.details');
    var subject = card && qs('div.subject h3', card);
    if (!title || !subject || !subject.textContent.trim() || title.hasAttribute('data-rm-issue-title')) return;
    var key = document.createElement('p');
    key.className = 'rm-issue-key';
    var label = document.createElement('span');
    label.textContent = title.textContent.trim();
    key.appendChild(label);
    // The badges core puts right after the heading: open / closed, private
    var next = title.nextElementSibling;
    while (next && next.classList.contains('badge')) {
      var after = next.nextElementSibling;
      key.appendChild(next);
      next = after;
    }
    title.textContent = subject.textContent.trim();
    title.setAttribute('data-rm-issue-title', '');
    title.insertAdjacentElement('afterend', key);
    subject.setAttribute('aria-hidden', 'true');
    card.setAttribute('data-rm-subject-promoted', '');
  }

  /* ── ISSUE LIST ON A PHONE: NOTHING SAID TWICE ───────────── */
  /* What the query fixes for every row — the grouping, or a filter on exactly one value
     such as "Assignee: << me >>" — is not repeated in each two-line row. The cells are
     only marked here (data-rm-same); the phone rules in application.css hide them, the
     desktop table keeps every column. Idea from the Klar theme (MIT, stbt.de). */
  var SAME_FILTERS = { status_id: 'status', assigned_to_id: 'assigned_to', project_id: 'project',
    tracker_id: 'tracker', priority_id: 'priority', author_id: 'author', category_id: 'category',
    fixed_version_id: 'fixed_version' };
  function sameColumns(form) {
    var cols = [];
    var group = qs('#group_by', form);
    if (group && /^[a-z0-9_]+$/.test(group.value)) cols.push(group.value);
    // Redmine 7: div.filter, Redmine 6: tr.filter — the ids are the same
    qsa('#filters-table .filter', form).forEach(function (row) {
      var col = SAME_FILTERS[row.id.replace(/^tr_/, '')];
      var on = qs('.field input[type="checkbox"]', row);
      var op = qs('.operator select', row);
      var values = qs('.values select', row);
      if (col && on && on.checked && op && op.value === '=' && values && values.selectedOptions.length === 1 &&
          cols.indexOf(col) < 0) cols.push(col);
    });
    return cols;
  }
  function initIssueRowSame() {
    var body = document.body;
    if (!body.classList.contains('controller-issues') || !body.classList.contains('action-index')) return;
    var form = qs('#query_form');
    var table = qs('#content table.list.issues');
    if (!form || !table) return;
    var mark = function () {
      sameColumns(form).forEach(function (col) {
        qsa('tr.issue > td.' + col, table).forEach(function (td) {
          if (td.closest('table') === table) td.setAttribute('data-rm-same', '');
        });
      });
    };
    // Core builds the filter rows in its own jQuery ready handler; run after it
    if (window.jQuery) window.jQuery(mark); else mark();
  }

  /* ── TOUCH: A LONG PRESS ON A ROW OPENS ITS MENU ─────────── */
  /* Core opens the row menu on a right click or on the row's "…" link. On a touch
     screen a long press does the same: where the browser reports it as `contextmenu`
     (Android) that event is used, elsewhere (iOS) a 500ms timer. Either way the row's
     own "…" link is clicked at the finger, so the menu and the selection are core's.
     Long press from the Klar theme (MIT, stbt.de). */
  function initLongPress() {
    var PRESS_MS = 500, MOVE_PX = 10, SWALLOW_MS = 700;
    var timer = null, origin = null, row = null, touching = false, opened = false, openedAt = 0;
    var cancel = function () { clearTimeout(timer); timer = null; };
    var open = function (x, y) {
      cancel();
      var trigger = row && qs('.js-contextmenu', row);
      if (!trigger || opened) return;
      opened = true;
      openedAt = Date.now();
      trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
    };
    document.addEventListener('touchstart', function (e) {
      cancel();
      opened = false;
      touching = true;
      row = e.touches.length === 1 && e.target.closest ? e.target.closest('tr.hascontextmenu') : null;
      if (!row || e.target.closest('input, select, textarea, .js-contextmenu')) { row = null; return; }
      origin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      timer = setTimeout(function () { open(origin.x, origin.y); }, PRESS_MS);
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (timer && origin && Math.hypot(t.clientX - origin.x, t.clientY - origin.y) > MOVE_PX) cancel();
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      cancel();
      // Lifting the finger must not click what is now under it (a menu entry, the row's link)
      if (opened && e.cancelable) e.preventDefault();
      setTimeout(function () { touching = false; }, 0);
    });
    document.addEventListener('touchcancel', function () { cancel(); touching = false; });
    // The browser's own long-press report: use it instead of its link / selection menu
    document.addEventListener('contextmenu', function (e) {
      if (!touching || !row) return;
      e.preventDefault();
      e.stopPropagation();
      open(e.clientX, e.clientY);
    }, true);
    // If the browser still clicks after the long press, drop that click
    document.addEventListener('click', function (e) {
      if (e.isTrusted && opened && Date.now() - openedAt < SWALLOW_MS) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  /* ── DIALOGS: AN OPEN ROW MENU CLOSES ────────────────────── */
  // "Add watchers" from the list's row menu left that menu open over the dialog (as in Klar)
  function initDialogs() {
    var $ = window.jQuery;
    if (!$) return;
    $(document).on('dialogopen', function () {
      if (typeof window.contextMenuHide === 'function') window.contextMenuHide();
    });
  }

  /* ── PRINT: PAPER IS WHITE ───────────────────────────────── */
  // Dark mode and colour schemes are for the screen. They are taken off while the page
  // prints and put back afterwards; the layout for paper is in application.css (40).
  function initPrint() {
    var saved = null;
    window.addEventListener('beforeprint', function () {
      if (saved) return;
      saved = { dark: root.classList.contains('dark-mode'), scheme: root.getAttribute('data-scheme') };
      root.classList.remove('dark-mode');
      root.removeAttribute('data-scheme');
    });
    window.addEventListener('afterprint', function () {
      if (!saved) return;
      if (saved.dark) root.classList.add('dark-mode');
      if (saved.scheme) root.setAttribute('data-scheme', saved.scheme);
      saved = null;
    });
  }

  // My account: every scheme as a preview card, next to Redmine's own Preferences
  function initSchemeSettings() {
    if (!document.body.classList.contains('controller-my') ||
        !document.body.classList.contains('action-account')) return;
    if (qs('#rm-schemes')) return; // idempotent
    var prefs = qs('#pref_comments_sorting');
    var prefsBox = prefs && prefs.closest('fieldset');
    if (!prefsBox) return;

    var box = document.createElement('fieldset');
    box.className = 'box';
    box.id = 'rm-schemes';
    var legend = document.createElement('legend');
    legend.textContent = 'Colour scheme';
    box.appendChild(legend);

    if (!schemesSupported()) {
      var na = document.createElement('p');
      na.className = 'rm-scheme-hint';
      na.textContent = 'This browser does not support colour schemes (needs CSS color-mix()).';
      box.appendChild(na);
    } else {
      [['Default', null], ['Dark', true], ['Light', false]].forEach(function (g) {
        var list = SCHEMES.filter(function (s) { return g[1] === null ? s.dark === null : s.dark === g[1]; });
        var head = document.createElement('div');
        head.className = 'rm-scheme-group';
        head.textContent = g[0];
        var grid = document.createElement('div');
        grid.className = 'rm-scheme-grid';
        grid.setAttribute('role', 'radiogroup');
        grid.setAttribute('aria-label', g[0] + ' colour schemes');
        list.forEach(function (s) {
          var card = schemeButton(s, 'rm-scheme-card');
          card.appendChild(schemePreview(s.swatch));
          card.appendChild(document.createTextNode(s.name));
          grid.appendChild(card);
        });
        box.appendChild(head);
        box.appendChild(grid);
      });
      box.appendChild(goghSearch());
      var hint = document.createElement('p');
      hint.className = 'rm-scheme-hint';
      hint.textContent = 'Applies immediately and is saved in this browser only, separately for dark and light mode. Palettes from Gogh (github.com/Gogh-Co/Gogh).';
      box.appendChild(hint);
    }
    prefsBox.parentNode.insertBefore(box, prefsBox.nextSibling);
    if (location.hash === '#rm-schemes') box.scrollIntoView();
  }

  /* ── TOASTS ──────────────────────────────────────────────── */
  var toastEl = null;

  function getToastContainer() {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'rm-toast-container';
      document.body.appendChild(toastEl);
    }
    return toastEl;
  }

  window.rmToast = function (message, type, duration) {
    type     = type     || 'info';
    duration = duration === undefined ? 3000 : duration;
    var icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };

    var toast = document.createElement('div');
    toast.className = 'rm-toast rm-toast-' + type;
    var iconSpan = document.createElement('span');
    iconSpan.className = 'rm-toast-icon';
    iconSpan.textContent = icons[type] || icons.info;
    var textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(iconSpan);
    toast.appendChild(textSpan);

    getToastContainer().appendChild(toast);

    setTimeout(function () {
      toast.classList.add('rm-toast-out');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, duration);
  };

  /* ── COLLAPSIBLE SECTIONS ────────────────────────────────── */
  function makeCollapsible(sectionId, label) {
    var section = document.getElementById(sectionId);
    if (!section) return;
    // Scope to main content — sidebar-hosted sections (e.g. sidebar #watchers)
    // have their own spatial grouping and layout assumptions that the wrapper
    // breaks (Add link, delete icons, new-watcher form).
    if (!section.closest('#content')) return;

    var heading = qs('h3, h4, p strong, .subtitle', section);
    var title   = label || (heading ? heading.textContent.trim() : sectionId);
    var key     = 'rm-open-' + sectionId;
    var isOpen  = localStorage.getItem(key) !== '0';

    // Build header as button for keyboard + screen reader support
    var header = document.createElement('button');
    header.type = 'button';
    header.className = 'rm-collapsible-header' + (isOpen ? '' : ' is-collapsed');
    header.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

    var titleSpan = document.createElement('span');
    titleSpan.style.cssText = 'font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--c-text-subtle)';
    titleSpan.textContent = title;
    var toggleSpan = document.createElement('span');
    toggleSpan.className = 'rm-collapsible-toggle';
    toggleSpan.textContent = '▼';
    toggleSpan.setAttribute('aria-hidden', 'true');
    header.appendChild(titleSpan);
    header.appendChild(toggleSpan);

    // Wrap existing children in body
    var body = document.createElement('div');
    body.className = 'rm-collapsible-body' + (isOpen ? '' : ' is-collapsed');
    body.id = 'rm-collapsible-body-' + sectionId;
    header.setAttribute('aria-controls', body.id);
    while (section.firstChild) body.appendChild(section.firstChild);

    section.appendChild(header);
    section.appendChild(body);

    header.addEventListener('click', function () {
      var nowCollapsed = header.classList.toggle('is-collapsed');
      body.classList.toggle('is-collapsed', nowCollapsed);
      header.setAttribute('aria-expanded', nowCollapsed ? 'false' : 'true');
      localStorage.setItem(key, nowCollapsed ? '0' : '1');
    });

    // AJAX robustness: Redmine may re-render the section via XHR and append
    // fresh DOM directly to #section, outside our body. Catch those and move
    // them into .rm-collapsible-body so collapse still hides them.
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node === header || node === body) return;
          if (node.nodeType === 1 || node.nodeType === 3) body.appendChild(node);
        });
      });
    }).observe(section, { childList: true });
  }

  function initCollapsible() {
    makeCollapsible('issue_tree', 'Subtasks');
    makeCollapsible('relations',  'Related Issues');
    makeCollapsible('watchers',   'Watchers');
  }

  /* ── HIGHLIGHT ACTIVE NAV ────────────────────────────────── */
  function highlightNav() {
    var path = window.location.pathname;
    qsa('#top-menu ul li a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href && href !== '/' && path.indexOf(href) === 0) {
        a.classList.add('active');
        var li = a.closest('li');
        if (li) li.classList.add('selected');
      }
    });
  }

  /* ── RECONSOLIDATE SIDEBAR ──────────────────────────────
     Redmine's responsive.js detects "mobile" and moves #sidebar > *
     into .js-sidebar (flyout). Our theme shows #sidebar as a slide-in
     overlay instead of the flyout, so we need to move content back.
     Observe .js-sidebar so we handle late detaches (DOMContentLoaded
     ordering, window resize) without timing guesses. */
  function reconsolidateSidebar() {
    var src = qs('.js-sidebar');
    var dst = qs('#sidebar');
    if (!src || !dst) return;
    while (src.firstChild) dst.appendChild(src.firstChild);
  }
  /* ── SIDEBAR FIT: sticky only while it fits ───────────────────
     The sidebar is sticky and viewport-tall so it stays in view on long lists. When
     its content is taller than the viewport (many tags, Grafana iframes…) that gave it
     a second, independent scrollbar (#13) — then it scrolls with the page instead.
     A ResizeObserver catches content that grows later (iframes loading, AJAX). */
  function fitSidebar() {
    var main = qs('#main'), wrap = qs('#sidebar-wrapper');
    if (!main || !wrap) return;
    var top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--total-top')) || 0;
    var tall = window.innerWidth > 899 && wrap.getBoundingClientRect().height > window.innerHeight - top;
    main.classList.toggle('rm-sidebar-tall', tall);
  }
  var sidebarFitObserver = null;  // kept referenced: an unreferenced observer can be collected
  function initSidebarFit() {
    var wrap = qs('#sidebar-wrapper');
    if (!wrap) return;
    fitSidebar();
    window.addEventListener('resize', fitSidebar);
    if (window.ResizeObserver) {
      sidebarFitObserver = new ResizeObserver(function () { fitSidebar(); });
      sidebarFitObserver.observe(wrap);
    }
  }

  function watchSidebar() {
    var src = qs('.js-sidebar');
    if (!src) return;
    new MutationObserver(reconsolidateSidebar).observe(src, { childList: true });
    reconsolidateSidebar();
  }

  /* ── GANTT: taller rows, timeline fitted to the card ───────────
     Adapted from redmine-shadcn-theme (MIT, © 2026 Techolve). Redmine places every
     gantt element with an inline top/left in 20px rows and px-per-day widths. Rows are
     re-spaced to GANTT_ROW px (collapse/expand reads top_increment from
     data-collapse-expand, so that is rewritten too), and when the timeline is narrower
     than the card it is stretched to fill it; relations and progress lines are redrawn
     with core's drawGanttHandler(). Idempotent; a no-op without a gantt. */
  var GANTT_ROW = 28, GANTT_CORE_ROW = 20, GANTT_PAD = (GANTT_ROW - 16) / 2;
  function ganttPos(el, prop) { return parseFloat(el.style.getPropertyValue(prop)); }
  function expandGanttRows() {
    var table = qs('table.gantt-table');
    if (!table || table.getAttribute('data-rm-rows')) return;
    var rows = table.querySelectorAll('[data-collapse-expand]');
    var subjects = table.querySelectorAll('.gantt_subjects form > div');
    var start = Infinity, i;
    for (i = 0; i < subjects.length; i++) {
      var v = ganttPos(subjects[i], 'top');
      if (!isNaN(v) && v < start) start = v;
    }
    if (start === Infinity) return;
    var scale = GANTT_ROW / GANTT_CORE_ROW;
    for (i = 0; i < rows.length; i++) {
      var el = rows[i], top = ganttPos(el, 'top');
      if (!isNaN(top) && top >= start) el.style.top = (start + (top - start) * scale) + 'px';
      var json = el.getAttribute('data-collapse-expand');
      if (json && json.indexOf('top_increment') !== -1) {
        el.setAttribute('data-collapse-expand', json.replace(/"top_increment":\s*\d+/, '"top_increment":' + GANTT_ROW));
        if (window.jQuery) window.jQuery.removeData(el);   // jQuery caches data-* on first read
      }
    }
    var delta = subjects.length * (GANTT_ROW - GANTT_CORE_ROW);
    var tall = table.querySelectorAll('[style*="height"]');
    for (i = 0; i < tall.length; i++) {
      var h = parseFloat(tall[i].style.height);
      if (h > 100) tall[i].style.height = (h + delta) + 'px';
    }
    table.style.setProperty('--gantt-row-start', start + 'px');
    table.style.setProperty('--gantt-row-height', GANTT_ROW + 'px');
    table.style.setProperty('--gantt-row-padding', GANTT_PAD + 'px');
    table.setAttribute('data-rm-rows', '1');
  }
  function fitGanttWidth() {
    var area = qs('#gantt_area'), draw = qs('#gantt_draw_area');
    if (!area || !draw) return;
    var items = area.querySelectorAll('[style*="left"], [style*="width"]'), i, el;
    for (i = 0; i < items.length; i++) {
      el = items[i];
      if (el.hasAttribute('data-rm-left')) continue;
      el.setAttribute('data-rm-left', ganttPos(el, 'left'));
      el.setAttribute('data-rm-width', el.style.width);
    }
    var contentWidth = parseFloat(draw.getAttribute('data-rm-width'));
    if (!contentWidth) return;
    var scale = Math.max(1, (area.clientWidth - 1) / contentWidth);
    for (i = 0; i < items.length; i++) {
      el = items[i];
      var left = parseFloat(el.getAttribute('data-rm-left')), width = parseFloat(el.getAttribute('data-rm-width'));
      if (!isNaN(left)) el.style.left = (left * scale) + 'px';
      if (!isNaN(width)) el.style.width = (width * scale) + 'px';
    }
  }
  function redrawGantt() {
    var draw = qs('#gantt_draw_area');
    if (!draw || typeof window.drawGanttHandler !== 'function') return;
    if (window.draw_gantt) window.draw_gantt.setSize(draw.offsetWidth, draw.offsetHeight);
    window.drawGanttHandler();
  }
  var ganttFittedWidth = null, ganttObserver = null;
  function refitGantt() {
    var area = qs('#gantt_area');
    if (!area || area.clientWidth === ganttFittedWidth) return;
    ganttFittedWidth = area.clientWidth;
    fitGanttWidth();
    redrawGantt();
  }
  function initGantt() {
    var area = qs('#gantt_area');
    if (!area) return;
    expandGanttRows();
    refitGantt();
    // core's gantt.js draws relations on load; the sidebar toggle and window resizes
    // change the area's width, so refit then (debounced)
    window.addEventListener('load', function () { refitGantt(); redrawGantt(); });
    if (window.ResizeObserver) {
      var timer = null;
      ganttObserver = new ResizeObserver(function () { clearTimeout(timer); timer = setTimeout(refitGantt, 100); });
      ganttObserver.observe(area);
    }
  }

  /* ── LIST HEADERS ALIGNED WITH THEIR COLUMNS ─────────────────
     The theme left-aligns every table.list header, while core centres most cells (and
     right-aligns hours), so "Open / Closed / Total", "#", "Status"… sat left of their
     numbers. Many headers carry no class saying how their column is aligned, so each
     header copies the alignment of the first full row's cell below it. Re-run after AJAX
     (My page blocks, etc.). */
  function alignListHeaders() {
    qsa('table.list').forEach(function (table) {
      var head = table.tHead && table.tHead.rows[table.tHead.rows.length - 1];
      if (!head) return;
      var ths = head.cells, row = null;
      for (var i = 0; i < table.tBodies.length && !row; i++) {
        var rows = table.tBodies[i].rows;
        for (var j = 0; j < rows.length; j++) {
          if (rows[j].cells.length === ths.length && !rows[j].classList.contains('group')) { row = rows[j]; break; }
        }
      }
      if (!row) return;
      for (var k = 0; k < ths.length; k++) {
        var a = getComputedStyle(row.cells[k]).textAlign;
        a = a === 'start' ? 'left' : a === 'end' ? 'right' : a.replace('-webkit-', '');
        ths[k].style.setProperty('text-align', a, 'important');
      }
    });
  }
  function initListHeaders() {
    alignListHeaders();
    if (window.jQuery) window.jQuery(document).ajaxComplete(function () { setTimeout(alignListHeaders, 0); });
  }

  /* ── SELECTION CARET ───────────────────────────────────────
     While text is selected in a field, browsers draw no caret, so you cannot tell which
     end of the selection Shift+arrows will move. A thin blinking line in the accent
     colour marks that end (selectionDirection 'backward' → start, else end), placed with
     a hidden mirror of the field (same font, padding, width and wrapping). Removed as
     soon as the selection collapses, so the browser's own caret takes over again. */
  var SEL_CARET_TYPES = /^(text|search|email|url|tel|number)$/;
  var SEL_MIRROR_PROPS = ['boxSizing', 'width', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth',
    'borderLeftWidth', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'fontStyle', 'fontVariant',
    'fontWeight', 'fontStretch', 'fontSize', 'lineHeight', 'fontFamily', 'textAlign', 'textTransform',
    'textIndent', 'letterSpacing', 'wordSpacing', 'tabSize', 'overflowWrap', 'wordBreak'];
  var selCaret = null, selMirror = null;
  function selCaretField(el) {
    if (!el) return null;
    if (el.tagName === 'TEXTAREA') return el;
    if (el.tagName === 'INPUT' && SEL_CARET_TYPES.test(el.type || 'text')) return el;
    return null;
  }
  function hideSelCaret() { if (selCaret) selCaret.style.display = 'none'; }
  function updateSelCaret() {
    var el = selCaretField(document.activeElement);
    var start, end;
    try { start = el && el.selectionStart; end = el && el.selectionEnd; } catch (e) { start = end = null; }
    if (!el || start == null || start === end) { hideSelCaret(); return; }
    var pos = el.selectionDirection === 'backward' ? start : end;
    var cs = getComputedStyle(el), isArea = el.tagName === 'TEXTAREA';
    if (!selMirror) {
      selMirror = document.createElement('div');
      selMirror.setAttribute('aria-hidden', 'true');
      selMirror.style.cssText = 'position:absolute;top:0;left:-9999px;visibility:hidden;overflow:hidden;';
      document.body.appendChild(selMirror);
    }
    SEL_MIRROR_PROPS.forEach(function (prop) { selMirror.style[prop] = cs[prop]; });
    selMirror.style.whiteSpace = isArea ? 'pre-wrap' : 'pre';
    if (!isArea) selMirror.style.width = 'auto';
    // text before the caret, a one-character marker, then the rest (it decides the wrapping)
    selMirror.textContent = el.value.substring(0, pos);
    var mark = document.createElement('span');
    mark.textContent = el.value.charAt(pos) && el.value.charAt(pos) !== '\n' ? el.value.charAt(pos) : '.';
    selMirror.appendChild(mark);
    selMirror.appendChild(document.createTextNode(el.value.substring(pos + 1)));
    var lineH = mark.getBoundingClientRect().height || parseFloat(cs.fontSize) * 1.3;
    var r = el.getBoundingClientRect();
    // offsetLeft/Top are measured from the mirror's padding edge; the field's rect is its border box
    var x = mark.offsetLeft + parseFloat(cs.borderLeftWidth) - el.scrollLeft;
    var y = mark.offsetTop + parseFloat(cs.borderTopWidth) - el.scrollTop;
    // only while the caret's spot is inside the field's visible box
    var inside = x >= 0 && x <= r.width && y + lineH > 0 && y < r.height;
    if (!selCaret) {
      selCaret = document.createElement('div');
      selCaret.id = 'rm-sel-caret';
      selCaret.setAttribute('aria-hidden', 'true');
      document.body.appendChild(selCaret);
    }
    if (!inside) { hideSelCaret(); return; }
    selCaret.style.display = 'block';
    selCaret.style.left = (r.left + window.scrollX + x - 1) + 'px';
    selCaret.style.top = (r.top + window.scrollY + y) + 'px';
    selCaret.style.height = Math.round(lineH) + 'px';
    // restart the blink so the line is visible right after every move
    selCaret.style.animation = 'none'; void selCaret.offsetWidth; selCaret.style.animation = '';
  }
  function initSelectionCaret() {
    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; updateSelCaret(); });
    }
    // for inputs and textareas selectionchange is fired at the field itself: listen in capture
    document.addEventListener('selectionchange', schedule, true);
    ['select', 'keyup', 'mouseup', 'input', 'focusin'].forEach(function (t) { document.addEventListener(t, schedule, true); });
    document.addEventListener('scroll', schedule, true);   // the page or the field itself
    document.addEventListener('focusout', hideSelCaret, true);
    window.addEventListener('resize', schedule);
  }

  /* ── PROJECT HEADER BADGE ───────────────────────────────── */
  function initProjectBadge() {
    var h1 = qs('#header h1');
    if (!h1) return;
    var curr = qs('.current-project', h1);
    if (!curr) return;
    if (qs('.rm-project-badge', h1)) return; // idempotent
    var words = (curr.textContent.match(/[A-Za-z0-9]+/g) || [curr.textContent]);
    var initials = words.slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    var badge = document.createElement('span');
    badge.className = 'rm-project-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = initials || '·';
    h1.insertBefore(badge, h1.firstChild);
  }

  /* ── ACCOUNT DROPDOWN ────────────────────────────────────
     Wrap the bare #account <ul> into a proper button + panel: avatar
     with user initials + name + caret, panel opens on click / hover. */
  function initAccountDropdown() {
    var account = qs('#account');
    if (!account) return;
    if (qs('.rm-account-trigger', account)) return; // idempotent
    // Logged-out state: show plain login link, nothing else
    if (qs('a.login', account)) return;

    var ul = qs('ul', account);
    if (!ul) return;

    var loggedas = qs('#loggedas');
    var userLink = loggedas && qs('a', loggedas);
    var username = userLink ? userLink.textContent.trim() : 'Account';
    var profileHref = userLink ? userLink.getAttribute('href') : '#';

    // Initials: first letters of up to 2 words (e.g. "Aleksandar Pavić" → "AP").
    // Fall back to first char or first two of a single-word login.
    var words = (username.match(/[\p{L}\p{N}]+/gu) || [username]);
    var initials;
    if (words.length >= 2) {
      initials = (words[0][0] + words[1][0]).toUpperCase();
    } else {
      initials = words[0].slice(0, 2).toUpperCase();
    }

    var wrapper = document.createElement('div');
    wrapper.className = 'rm-account-dropdown';

    var trigger = document.createElement('button');
    trigger.className = 'rm-account-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-haspopup', 'menu');

    var badge = document.createElement('span');
    badge.className = 'rm-account-avatar';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = initials;
    var nameSpan = document.createElement('span');
    nameSpan.className = 'rm-account-name';
    nameSpan.textContent = username;
    var caret = document.createElement('span');
    caret.className = 'rm-account-caret';
    caret.setAttribute('aria-hidden', 'true');
    caret.innerHTML = '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3.5l3 3 3-3" stroke-linecap="round"/></svg>';
    trigger.appendChild(badge);
    trigger.appendChild(nameSpan);
    trigger.appendChild(caret);

    var panel = document.createElement('div');
    panel.className = 'rm-account-panel';
    panel.setAttribute('role', 'menu');

    // Header with full name + profile link
    var head = document.createElement('a');
    head.className = 'rm-account-panel-head';
    head.href = profileHref;
    head.setAttribute('role', 'menuitem');
    head.innerHTML = '<span class="rm-account-avatar rm-account-avatar-lg" aria-hidden="true">' + initials + '</span>' +
                    '<span><span class="rm-account-panel-name">' + username + '</span>' +
                    '<span class="rm-account-panel-view">View profile</span></span>';
    panel.appendChild(head);
    // Divider
    var sep = document.createElement('div');
    sep.className = 'rm-account-panel-sep';
    panel.appendChild(sep);
    // Clone the original ul so Redmine's links (My account / Sign out /
    // administration shortcut) are preserved. Hide original.
    panel.appendChild(ul.cloneNode(true));
    ul.setAttribute('data-rm-original', 'true');
    ul.style.display = 'none';

    wrapper.appendChild(trigger);
    account.insertBefore(wrapper, account.firstChild);
    // Mount the panel on <body> so it escapes #top-menu's cascade (white
    // text from #top-menu ul li a) and its overflow:hidden clip.
    document.body.appendChild(panel);
    if (loggedas) loggedas.style.display = 'none';

    function open() {
      // Track trigger position so the fixed panel aligns under it.
      var r = trigger.getBoundingClientRect();
      panel.style.top = (r.bottom + 6) + 'px';
      panel.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
      panel.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
    }
    function close() {
      panel.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
    }
    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      panel.classList.contains('is-open') ? close() : open();
    });
    document.addEventListener('click', function (e) {
      if (!wrapper.contains(e.target)) close();
    });
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); trigger.focus(); }
    });
  }

  /* ── SEARCH WIDGET: magnifier icon inline ───────────────── */
  function initSearchWidget() {
    var form = qs('#quick-search form');
    var input = qs('#quick-search #q');
    if (!form || !input) return;
    if (qs('.rm-search-icon', form)) return; // idempotent
    input.setAttribute('placeholder', input.getAttribute('placeholder') || 'Search');
    // Hide the "Search:" label's visible text but keep the element for a11y.
    // Redmine renders <label for="q">Search:</label> as a stray text node
    // that otherwise collides with the magnifier.
    var label = qs('label', form);
    if (label) label.classList.add('rm-visually-hidden');
    // Also strip any loose text nodes inside the form ("Search:" lives
    // sometimes as raw text outside the label).
    Array.from(form.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && n.textContent.trim()) n.textContent = '';
    });
    var icon = document.createElement('span');
    icon.className = 'rm-search-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="4.5"/><path d="M10 10l3 3" stroke-linecap="round"/></svg>';
    input.parentNode.insertBefore(icon, input);
  }

  /* ── HAMBURGER MENU (mobile) ─────────────────────────────── */
  function initHamburger() {
    var topMenu = qs('#top-menu');
    if (!topMenu) return;

    var btn = document.createElement('button');
    btn.id = 'rm-hamburger';
    btn.setAttribute('aria-label', 'Toggle menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span></span><span></span><span></span>';
    topMenu.insertBefore(btn, topMenu.firstChild);

    function close() {
      document.body.classList.remove('nav-open');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = document.body.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // close on outside tap
    document.addEventListener('click', function (e) {
      if (document.body.classList.contains('nav-open') && !topMenu.contains(e.target)) {
        close();
      }
    });

    // close when a nav link is tapped
    topMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', close);
    });

    // close on resize to desktop
    window.addEventListener('resize', function () {
      if (window.innerWidth > 899) close();
    });
  }

  /* ── INIT ─────────────────────────────────────────────────── */
  function init() {
    scheduleLayoutAdjust();
    initSidebar();
    initDarkMode();
    initCollapsible();
    highlightNav();
    initHamburger();
    initProjectBadge();
    initSearchWidget();
    initAccountDropdown();
    // A stored scheme that was since removed would leave the page without colours
    if (currentSchemeId() && !findScheme(currentSchemeId())) applyScheme('');
    initSchemePicker();
    initSchemeSettings();
    initSidebarSettings();
    initDensitySettings();
    initFontSettings();
    initFilterSummary();
    initSplitPreview();
    initLightbox();
    initIssueTitle();
    initIssueRowLabels();
    initIssueRowSame();
    initLongPress();
    initDialogs();
    initPrint();
    watchSidebar();
    initSidebarFit();
    initGantt();
    initSelectionCaret();
    initListHeaders();
    window.addEventListener('resize', adjustLayout);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
