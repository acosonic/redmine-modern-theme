// Dev tool: save the local Redmine as a static, click-through preview (GitHub Pages).
//
//   node src/snapshot.mjs OUT_DIR
//
// Logs in, crawls the pages matched by ALLOW below starting from SEEDS, and writes each
// one as a flat OUT_DIR/<name>.html with every asset it needs under OUT_DIR/assets and
// attachments under OUT_DIR/attachments. Links between saved pages become relative;
// everything else (forms, filters, links to pages that were not saved) is switched off
// at run time by src/preview.js, which is copied next to the pages.
//
// Env: BASE (http://127.0.0.1:3000), RM_USER / RM_PW (admin / admin1234),
//      LABEL (text for the preview bar, e.g. "Redmine 7"), OTHER ("Redmine 6=../6/"),
//      MAX (600, safety limit on the number of pages).
import { mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = process.env;
const BASE = (env.BASE || 'http://127.0.0.1:3000').replace(/\/$/, '');
const OUT = process.argv[2];
if (!OUT) { console.error('usage: node src/snapshot.mjs OUT_DIR'); process.exit(2); }
const MAX = Number(env.MAX || 600);
const HERE = dirname(fileURLToPath(import.meta.url));

// The page the preview opens on.
const INDEX = '/projects/atlas/issues';
const SEEDS = [INDEX, '/', '/projects', '/projects/atlas', '/issues', '/my/page', '/my/account',
  '/admin', '/projects/atlas/issues/new', '/projects/atlas/settings', '/issues/1'];
// A link is followed only when its path (no query) matches one of these.
const ALLOW = [
  /^\/$/, /^\/projects$/, /^\/projects\/[\w-]+$/,
  /^\/projects\/atlas\/(issues|issues\/new|issues\/gantt|issues\/calendar|activity|roadmap|news|documents|files|time_entries|settings|boards|wiki|wiki\/index|wiki\/date_index)$/,
  /^\/projects\/atlas\/wiki\/[\w-]+$/,
  /^\/projects\/atlas\/(agile|expert_agile|sprints|backlog|epics)[\w/-]*$/,
  /^\/issues$/, /^\/issues\/\d+$/, /^\/issues\/(gantt|calendar)$/,
  /^\/(activity|news|time_entries|search)$/, /^\/news\/\d+$/, /^\/versions\/\d+$/, /^\/users\/\d+$/,
  /^\/documents\/\d+$/, /^\/boards\/\d+$/,
  /^\/my\/(page|account)$/,
  /^\/(admin|admin\/projects|admin\/plugins|users|groups|roles|roles\/permissions|trackers|issue_statuses|workflows\/edit|custom_fields|enumerations|settings)$/,
];
// Never saved, whatever links to them.
const DENY = [/\/(edit|destroy|delete|copy|quote|new)$/, /^\/projects\/new$/, /^\/logout$/, /^\/admin\/info$/];
const allowed = (p) => (p === '/projects/atlas/issues/new' || !DENY.some((r) => r.test(p))) && ALLOW.some((r) => r.test(p));

/* ── HTTP with one session cookie ─────────────────────────── */
const jar = new Map();
async function get(path, opts = {}) {
  const res = await fetch(BASE + path, {
    redirect: 'manual', ...opts,
    headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(opts.headers || {}) },
  });
  // Node 18 has no getSetCookie(); get() joins several cookies with a comma.
  const set = res.headers.getSetCookie?.() || (res.headers.get('set-cookie') || '').split(/,(?=\s*[^;,=\s]+=)/);
  for (const c of set) {
    const m = /^\s*([^=]+)=([^;]*)/.exec(c);
    if (m) jar.set(m[1], m[2]);
  }
  return res;
}
async function login() {
  const html = await (await get('/login')).text();
  const token = /name="authenticity_token" value="([^"]+)"/.exec(html)[1];
  const body = new URLSearchParams({ authenticity_token: token, username: env.RM_USER || 'admin', password: env.RM_PW || 'admin1234' });
  const res = await get('/login', { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  if (res.status !== 302) throw new Error(`login failed: HTTP ${res.status}`);
}

/* ── Names ────────────────────────────────────────────────── */
const fileOf = (p) => (p === INDEX ? 'index.html' : p === '/' ? 'home.html' : p.slice(1).replace(/\//g, '-') + '.html');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const encode = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
// Queries that do not change which page it is.
function split(href) {
  const [rest, hash = ''] = href.split('#');
  const [path, query = ''] = rest.split('?');
  const keep = query.split('&').filter((q) => q && q !== 'set_filter=1' && !q.startsWith('jump='));
  return { path: path.length > 1 ? path.replace(/\/$/, '') : path, query: keep.join('&'), hash: hash ? '#' + hash : '' };
}

/* ── Assets ───────────────────────────────────────────────── */
const assets = new Map(); // url path → Promise
const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'image/webp': '.webp' };
const attachments = new Map(); // url path → local relative path
function wantAsset(p) {
  p = p.split(/[?#]/)[0];
  if (!p.startsWith('/assets/') || assets.has(p)) return;
  assets.set(p, (async () => {
    const res = await get(p);
    if (res.status !== 200) { if (!/%22|\/img\/resizer\.png$/.test(p)) console.warn(`  ! asset ${res.status} ${p}`); return; }
    const file = join(OUT, p.slice(1));
    mkdirSync(dirname(file), { recursive: true });
    if (/\.(css|js|json|svg)$/.test(p)) {
      let text = await res.text();
      // Absolute asset paths become relative to this file; relative ones are followed.
      const rel = (to) => { const r = posix.relative(posix.dirname(p), to); return r.startsWith('.') ? r : './' + r; };
      const more = [];
      if (p.endsWith('.css')) {
        text = text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u, at) => {
          if (/^(data:|https?:|#)/.test(u)) return m;
          const abs = u.startsWith('/') ? u : posix.join(posix.dirname(p), u);
          more.push(abs);
          // --rm-gogh-palettes is read by theme.js and fetched relative to the *page*
          // (pages are in OUT). Other custom properties are used in CSS and stay
          // relative to the stylesheet that declares them.
          if (/--rm-gogh-palettes\s*:\s*$/.test(text.slice(Math.max(0, at - 80), at))) return `url(${q}./${abs.slice(1)}${q})`;
          return `url(${q}${rel(abs.split(/[?#]/)[0])}${u.includes('#') ? '#' + u.split('#')[1] : ''}${q})`;
        }).replace(/@import\s+(['"])([^'"]+)\1/g, (m, q, u) => {
          const abs = u.startsWith('/') ? u : posix.join(posix.dirname(p), u);
          more.push(abs);
          return `@import ${q}${rel(abs)}${q}`;
        });
      } else {
        for (const m of text.matchAll(/["'`](\/assets\/[^"'`\s)]+)["'`]/g)) more.push(m[1]);
      }
      writeFileSync(file, text);
      await Promise.all(more.map((u) => { wantAsset(u); return assets.get(u.split(/[?#]/)[0]); }));
    } else {
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
  })());
}
async function attachment(p) {
  if (attachments.has(p)) return attachments.get(p);
  const res = await get(p);
  if (res.status !== 200) { console.warn(`  ! attachment ${res.status} ${p}`); attachments.set(p, null); return null; }
  const type = (res.headers.get('content-type') || '').split(';')[0];
  let local = decodeURIComponent(p.slice(1));
  if (!/\.\w+$/.test(local)) local += EXT[type] || '';
  const file = join(OUT, local);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  attachments.set(p, './' + local.split('/').map(encodeURIComponent).join('/'));
  return attachments.get(p);
}

/* ── Crawl ────────────────────────────────────────────────── */
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
await login();

const pages = new Map(); // path → html
const queue = [...SEEDS];
while (queue.length && pages.size < MAX) {
  const path = queue.shift();
  if (pages.has(path)) continue;
  const res = await get(path);
  if (res.status !== 200) { console.warn(`  ! page ${res.status} ${path}`); pages.set(path, null); continue; }
  const html = await res.text();
  pages.set(path, html);
  for (const m of html.matchAll(/<a\b[^>]*?\bhref="(\/[^"]*)"/g)) {
    const { path: p, query } = split(decode(m[1]));
    if (!query && allowed(p) && !pages.has(p) && !queue.includes(p)) queue.push(p);
  }
}
for (const [p, h] of pages) if (h === null) pages.delete(p);
if (queue.length) console.warn(`  ! stopped at MAX=${MAX}, ${queue.length} pages left out`);

/* ── Rewrite and write ────────────────────────────────────── */
const label = env.LABEL || 'Redmine';
const [otherName, otherHref] = (env.OTHER || '').split('=');
const tail = `<script>window.rmPreview=${JSON.stringify({ label, otherName: otherName || '', otherHref: otherHref || '' })}</script>\n<script src="./preview.js"></script>\n`;

for (const [path, raw] of pages) {
  let html = raw;
  // Session-bound tokens are useless in a static copy.
  html = html.replace(/(name="csrf-token" content=")[^"]*/g, '$1').replace(/(name="authenticity_token" value=")[^"]*/g, '$1');

  // Development mode marks every partial with its file name.
  html = html.replace(/<!-- (BEGIN|END) [^>]*-->/g, '');

  // A history tab the page loads from the server as it opens: put its content in.
  const tab = /^getRemoteTab\('([\w-]+)', '([^']+)'[^\n]*$/m.exec(html);
  if (tab) {
    const res = await get(tab[2], { headers: { 'x-requested-with': 'XMLHttpRequest', accept: 'text/html' } });
    const box = `<div id="tab-content-${tab[1]}" class="tab-content"></div>`;
    if (res.status === 200 && html.includes(box)) {
      const inner = (await res.text()).replace(/<!-- (BEGIN|END) [^>]*-->/g, '');
      html = html.replace(box, () => box.replace('></div>', '>' + inner + '</div>')).replace(tab[0], '');
    } else console.warn(`  ! tab ${res.status} ${tab[2]}`);
  }

  // Attachments (thumbnails, downloads, inline images).
  const atts = new Set();
  for (const m of html.matchAll(/\b(?:href|src)="(\/attachments\/(?:download|thumbnail)\/[^"]+)"/g)) atts.add(m[1]);
  for (const a of atts) {
    const local = await attachment(decode(a).split(/[?#]/)[0]);
    if (local) html = html.split(`="${a}"`).join(`="${encode(local)}"`);
  }

  // Links to saved pages.
  html = html.replace(/(<a\b[^>]*?\bhref=")(\/[^"]*)(")/g, (m, a, href, z) => {
    if (/\bdata-(method|remote)=/.test(m)) return m;
    const { path: p, query, hash } = split(decode(href));
    if (!pages.has(p)) return m;
    if (query && !/^tab=[\w-]+$/.test(query)) return m;
    return a + encode('./' + fileOf(p) + (query ? '?' + query : '') + hash) + z;
  });

  // Assets.
  for (const m of html.matchAll(/["'(](\/assets\/[^"'\s)]+)/g)) wantAsset(m[1]);
  html = html.replace(/(["'(])\/assets\//g, '$1./assets/');
  html = html.replace(/href="\/favicon\.ico[^"]*"/g, 'href="data:,"');

  // preview.js must run before the page's own inline scripts (they call history and
  // $.ajax while the page is still loading), so it goes right after jQuery.
  html = html.replace('</head>', '<meta name="robots" content="noindex">\n</head>');
  const jq = /<script src="\.\/assets\/jquery[^"]*"><\/script>/.exec(html);
  html = jq ? html.replace(jq[0], jq[0] + '\n' + tail) : html.replace('</head>', tail + '</head>');
  writeFileSync(join(OUT, fileOf(path)), html);
}
await Promise.all(assets.values());
copyFileSync(join(HERE, 'preview.js'), join(OUT, 'preview.js'));

console.log(`${pages.size} pages, ${assets.size} assets, ${[...attachments.values()].filter(Boolean).length} attachments → ${relative(process.cwd(), OUT) || OUT}`);
console.log([...pages.keys()].sort().join('\n'));
