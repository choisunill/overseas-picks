// The front doors, the country keys, and the list a visitor carries into the shop. Everything reads fine without this file.
const $ = (s, el = document) => [...el.querySelectorAll(s)], KEY = 'carry';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch { return false; } };
const same = (a, b) => a.l === b.l && a.n === b.n;
const badge = () => $('[data-count]').forEach(e => { const n = load().length; e.textContent = n ? `담은 것 ${n}` : '담은 것'; });

for (const d of $('.doors')) {
  const buttons = $('button[data-door]', d);
  const open = l => { d.dataset.open = l ?? ''; buttons.forEach(b => { const on = b.dataset.door === l; b.setAttribute('aria-expanded', on); b.closest('.door').classList.toggle('open', on); }); history.replaceState(null, '', l ? '#' + l : location.pathname); };
  buttons.forEach(b => b.addEventListener('click', () => { open(d.dataset.open === b.dataset.door ? null : b.dataset.door); if (d.dataset.open && innerWidth < 760) b.closest('.door').scrollIntoView({ block: 'start' }); }));
  const at = location.hash.slice(1); open(buttons.some(b => b.dataset.door === at) ? at : null);
}
for (const m of $('[data-machine]')) {
  const keys = $('[data-key]', m), panels = $('[data-panel]', m);
  const show = l => {
    keys.forEach(k => k.setAttribute('aria-pressed', k.dataset.key === l)); panels.forEach(p => p.classList.toggle('show', p.dataset.panel === l));
    $('a[data-langs]').forEach(a => { const c = a.dataset.langs.split(' '); a.hash = c.includes(l) ? l : c[0]; });
  };
  keys.forEach(k => k.addEventListener('click', () => { show(k.dataset.key); history.replaceState(null, '', '#' + k.dataset.key); }));
  const at = location.hash.slice(1); show(panels.some(p => p.dataset.panel === at) ? at : panels[0].dataset.panel);
}
const paint = b => { const on = load().some(x => same(x, b.dataset)); b.setAttribute('aria-pressed', on); b.textContent = on ? '담았어요' : '담기'; };
for (const b of $('[data-n]')) {
  paint(b);
  b.addEventListener('click', () => { const { l, n, o } = b.dataset, a = load(), rest = a.filter(x => !same(x, b.dataset)); save(rest.length < a.length ? rest : [...a, { l, n, o }]); paint(b); badge(); });
}
for (const box of $('[data-list]')) {
  const draw = () => {
    const a = load(); box.replaceChildren(); $('[data-empty]').forEach(e => { e.hidden = a.length > 0; }); $('[data-copy]').forEach(e => { e.hidden = !a.length; });
    for (const [l, name] of [['ja', '일본'], ['en', '미국']]) {
      const mine = a.filter(x => x.l === l); if (!mine.length) continue;
      const h = document.createElement('h2'), ul = document.createElement('ul'); h.textContent = name;
      for (const x of mine) {
        const li = document.createElement('li'), big = document.createElement('b'), small = document.createElement('span'), del = document.createElement('button');
        big.lang = l; big.textContent = x.o; small.textContent = x.n; del.type = 'button'; del.textContent = '빼기'; del.setAttribute('aria-label', x.n + ' 빼기');
        del.addEventListener('click', () => { save(load().filter(y => !same(x, y))); draw(); badge(); });
        li.append(big, small, del); ul.append(li);
      }
      box.append(h, ul);
    }
  };
  draw();
  $('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const text = load().map(x => `${x.n} ${x.o}`).join('\n');
    try { await navigator.clipboard.writeText(text); b.textContent = '복사했어요'; } catch { b.textContent = '복사가 안 돼요. 화면을 캡처해 주세요'; }
  }));
}
// One story by chance. The stories page is the list, so nothing has to be kept twice.
for (const a of $('[data-random]')) a.addEventListener('click', async e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  try {
    const r = await fetch(new URL('stories/', new URL('.', import.meta.url))), page = new DOMParser().parseFromString(await r.text(), 'text/html');
    const urls = $('.tales li a', page).map(x => x.getAttribute('href')).filter(h => h !== location.pathname);
    location.href = urls[Math.floor(Math.random() * urls.length)] ?? a.href;
  } catch { location.href = a.href; }
});
badge();
