// Dev tool: open every page of a static preview and report what does not load.
//
//   node src/preview-check.mjs http://127.0.0.1:8765/redmine-modern-theme/7/ DIR
//
// DIR is the folder that URL serves; its *.html files are the pages to open.
import puppeteer from 'puppeteer-core';
import { readdirSync } from 'node:fs';

const [base, dir] = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox'], defaultViewport: { width: 1440, height: 900 },
});
const page = await browser.newPage();
let bad = [];
page.on('pageerror', (e) => bad.push('JS ' + String(e.message || e).slice(0, 160)));
page.on('requestfailed', (r) => bad.push('FAIL ' + r.url().replace(base, '')));
page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(base, '')); });
const seen = new Map();
let pages = 0;
for (const f of readdirSync(dir).filter((n) => n.endsWith('.html')).sort()) {
  bad = [];
  await page.goto(base + f, { waitUntil: 'networkidle2' });
  pages++;
  for (const b of new Set(bad)) seen.set(b, (seen.get(b) || []).concat(f));
}
for (const [b, files] of seen) console.log(`${String(files.length).padStart(4)}×  ${b}   (${files.slice(0, 3).join(', ')})`);
console.log(`${pages} pages, ${seen.size} distinct problems`);
await browser.close();
