/* Static preview (GitHub Pages) — copied next to the saved pages by src/snapshot.mjs.
   There is no Redmine behind these pages, so everything that would talk to a server is
   switched off here and answered with a short notice. The theme itself is untouched. */
(function () {
  'use strict';
  var cfg = window.rmPreview || {};
  var here = location.pathname.replace(/[^/]*$/, '');

  function notice(text) {
    if (window.rmToast) { window.rmToast(text, 'info', 2600); return; }
    var n = document.getElementById('rm-preview-note');
    if (!n) {
      n = document.createElement('div');
      n.id = 'rm-preview-note';
      n.setAttribute('role', 'status');
      document.body.appendChild(n);
    }
    n.textContent = text;
    n.hidden = false;
    clearTimeout(notice.t);
    notice.t = setTimeout(function () { n.hidden = true; }, 2600);
  }
  var NOT_HERE = 'This page is not part of the static preview.';
  var NO_SERVER = 'Static preview: nothing is sent or saved.';

  function serverLink(a) {
    var href = a.getAttribute('href') || '';
    return href.charAt(0) === '/';
  }

  // Links rails-ujs would turn into a request: stop them before it sees them.
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-method], a[data-remote]');
    if (!a) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    notice(NO_SERVER);
  }, true);

  // Any other link that still points at the server, unless a script already handled it
  // (tabs, the lightbox, toggles).
  function onLink(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || !serverLink(a)) return;
    e.preventDefault();
    notice(NOT_HERE);
  }
  window.addEventListener('click', onLink);
  window.addEventListener('auxclick', onLink);

  // Forms.
  window.addEventListener('submit', function (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    notice(NO_SERVER);
  }, true);
  HTMLFormElement.prototype.submit = function () { notice(NO_SERVER); };

  // Requests from scripts: fail at once instead of asking github.io for /issues/….
  function outside(url) {
    try {
      var u = new URL(url, location.href);
      return u.origin === location.origin && u.pathname.indexOf(here) !== 0;
    } catch (err) { return false; }
  }
  if (window.jQuery) {
    window.jQuery.ajaxPrefilter(function (options, original, xhr) {
      if (outside(options.url)) xhr.abort();
    });
  }
  var realFetch = window.fetch;
  window.fetch = function (input) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (outside(url)) return Promise.reject(new TypeError('static preview'));
    return realFetch.apply(this, arguments);
  };

  // Scripts that put a server path in the address bar would break every relative link.
  ['pushState', 'replaceState'].forEach(function (name) {
    var real = history[name];
    history[name] = function (state, title, url) {
      if (url != null && outside(url)) return;
      return real.apply(this, arguments);
    };
  });

  /* ── The bar ─────────────────────────────────────────────── */
  var css = document.createElement('style');
  css.textContent =
    '#rm-preview-bar{position:fixed;inset-inline-start:50%;inset-block-end:10px;transform:translateX(-50%);z-index:2147483000;' +
    'display:flex;align-items:center;gap:10px;max-inline-size:calc(100vw - 20px);box-sizing:border-box;padding:6px 8px 6px 14px;' +
    'border-radius:999px;background:#16181d;color:#f3f4f6;font:500 12.5px/1.3 Inter,system-ui,sans-serif;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14)}' +
    '#rm-preview-bar span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#rm-preview-bar a{color:#9ec5ff;text-decoration:none;white-space:nowrap}' +
    '#rm-preview-bar a:hover{text-decoration:underline}' +
    '#rm-preview-bar button{all:unset;cursor:pointer;inline-size:22px;block-size:22px;border-radius:50%;text-align:center;' +
    'line-height:22px;font-size:15px;color:#c9ccd3}' +
    '#rm-preview-bar button:hover{background:rgba(255,255,255,.14)}' +
    '#rm-preview-bar button:focus-visible{outline:2px solid #9ec5ff}' +
    '#rm-preview-note{position:fixed;inset-inline-start:50%;inset-block-end:54px;transform:translateX(-50%);z-index:2147483000;' +
    'padding:8px 14px;border-radius:8px;background:#16181d;color:#f3f4f6;font:13px/1.3 system-ui,sans-serif}' +
    '@media (max-width:599px){#rm-preview-bar .rm-preview-long{display:none}' +
    '#rm-preview-bar{inset-inline-start:10px;transform:none;max-inline-size:calc(100vw - 80px)}}' +
    '@media print{#rm-preview-bar,#rm-preview-note{display:none}}';
  document.head.appendChild(css);

  function bar() {
    try { if (sessionStorage.getItem('rm-preview-bar') === '0') return; } catch (err) { /* no storage */ }
    var b = document.createElement('div');
    b.id = 'rm-preview-bar';
    var text = document.createElement('span');
    text.textContent = 'Static preview · ' + (cfg.label || 'Redmine');
    var long = document.createElement('span');
    long.className = 'rm-preview-long';
    long.textContent = '· nothing is saved';
    b.appendChild(text);
    b.appendChild(long);
    if (cfg.otherHref) {
      var o = document.createElement('a');
      o.href = cfg.otherHref;
      o.textContent = cfg.otherName;
      b.appendChild(o);
    }
    var g = document.createElement('a');
    g.href = 'https://github.com/acosonic/redmine-modern-theme';
    g.textContent = 'GitHub';
    b.appendChild(g);
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'Hide this bar');
    x.textContent = '×';
    x.addEventListener('click', function () {
      b.remove();
      try { sessionStorage.setItem('rm-preview-bar', '0'); } catch (err) { /* no storage */ }
    });
    b.appendChild(x);
    document.body.appendChild(b);
  }
  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
})();
