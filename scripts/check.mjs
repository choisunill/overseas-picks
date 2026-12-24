// Walks the built site in Chrome like a visitor. Needs `npm run build` and `npm start` running. Captures go to docs/.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { open } from './chrome.mjs';
const B = 'http://localhost:4175', c = await open(), docs = new URL('../docs/', import.meta.url);
const wait = ms => new Promise(r => setTimeout(r, ms)), save = async n => { await wait(700); await writeFile(new URL(n + '.png', docs), await c.shot()); };
const click = s => c.run(`document.querySelector(${JSON.stringify(s)}).click()`), text = s => c.run(`document.querySelector(${JSON.stringify(s)})?.innerText`), fits = () => c.run('document.documentElement.scrollWidth<=innerWidth');
const inside = () => c.run(`[...document.querySelectorAll('.inside')].filter(p=>p.offsetHeight).map(p=>p.id)`);

const paths = [...(await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')).matchAll(/<loc>https?:\/\/[^/]+(.*?)<\/loc>/g)].map(m => m[1]), links = new Set();
const fitsIn = c => c.run('document.documentElement.scrollWidth<=innerWidth');
// Three browsers share the pages while a fourth plays the visitor.
const walk = Promise.all([0, 1, 2].map(async k => { const c = await open();
  await c.size(320, 640, 1); for (const p of paths.filter((_, i) => i % 3 === k)) {
  await c.go(B + p);
  for (const l of await c.run(`[...document.querySelectorAll('.machine .key')].map(k=>k.dataset.key)`)) { await c.run(`document.querySelector('[data-key=${l}]').click()`); assert.ok(await fitsIn(c), `${p} ${l} scrolls sideways`); }
  for (const l of await c.run(`[...document.querySelectorAll('[data-door]')].map(k=>k.dataset.door)`)) { await c.run(`document.querySelector('[data-door=${l}]').click()`); assert.ok(await fitsIn(c), `door ${l} scrolls sideways`); }
  assert.ok(await fitsIn(c), p);
  const r = await c.run(`({h:document.querySelectorAll('h1').length,g:document.querySelectorAll('a[href*="genrank.com"]').length,o:[...document.querySelectorAll('.local')].filter(e=>!e.textContent).length,l:[...document.querySelectorAll('a')].filter(a=>a.origin===location.origin).map(a=>a.pathname)})`);
  assert.equal(r.h, 1, p); assert.ok(r.g > 0, p); assert.equal(r.o, 0, `${p} has an empty shelf name`); r.l.forEach(l => links.add(l));
}
  assert.deepEqual(c.errors, []); await c.close();
}));

for (const [w, h, s, n] of [[1280, 800, 1, '1280'], [375, 740, 2, '375']]) {
  await c.size(w, h, s); await c.go(B + '/'); assert.deepEqual(await inside(), []); await save(n + '-home');
  await click('[data-door=ja]'); assert.deepEqual(await inside(), ['in-ja']); await save(n + '-open'); assert.ok(await fits());
  await click('[data-door=ja]'); assert.deepEqual(await inside(), []); await click('[data-door=en]');
  await click('#in-en a[href*="/snack/"]'); await wait(900); assert.equal(await c.run(`document.querySelector('.panel.show').id`), 'snack-en'); await save(n + '-topic');
}
// Carry two things, see them in the shop view, put one back.
await click('.panel.show [data-n]'); await click('[data-key=ja]'); await click('.panel.show [data-n]'); assert.equal(await text('[data-count]'), '담은 것 2');
await c.go(B + '/list/'); assert.equal(await c.run(`document.querySelectorAll('.carry li').length`), 2); await save('375-list');
await click('.carry li button'); assert.equal(await text('[data-count]'), '담은 것 1'); await click('.carry li button'); assert.ok(await c.run(`!document.querySelector('[data-empty]').hidden`));

await c.size(375, 740, 2); await c.go(B + '/about/stanley/'); await save('375-story');
await c.go(B + '/stories/'); await save('375-stories'); await click('[data-random]'); await wait(900); assert.match(await c.run('location.pathname'), /\/about\/.+/);
await walk;
await Promise.all([...links, '/og.png'].map(async l => assert.equal((await fetch(B + l)).status, 200, l)));
assert.deepEqual(c.errors, []); await c.close(); console.log(`ok, ${paths.length} pages`);
