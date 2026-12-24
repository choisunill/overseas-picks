// Writes the whole site as static HTML into dist/. SITE_URL sets canonical links and the base path.
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { QUESTIONS } from '../src/questions.js';
import { STORIES, WAYS } from '../src/stories.js';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
const SITE = (process.env.SITE_URL ?? 'http://localhost:4175').replace(/\/$/, ''), BASE = new URL(SITE + '/').pathname.replace(/\/$/, ''), NAME = '해외에선 뭐가 유명할까?';
const json = f => readFile(new URL(f, root)).then(JSON.parse), counts = await json('data/counts.json'), status = await json('data/status.json').catch(() => ({ ok: true }));
const LANG = {
  ja: { name: '일본', edition: 'ja-jp' },
  en: { name: '미국', edition: 'en-us' },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = w => `${+w.slice(5, 7)}월 ${+w.slice(8)}일`, u = p => BASE + p, link = (href, text) => `<a href="${esc(href)}">${text}</a>`;
const qLink = (l, c, text) => link(`https://www.genrank.com/${LANG[l].edition}/q/${encodeURIComponent(c.slug)}`, text);
const all = QUESTIONS.filter(q => counts[q.id]).map(q => ({ ...q, c: counts[q.id], langs: Object.keys(LANG).filter(l => counts[q.id][l]) }));
if (!all.length) throw new Error('No question to show. Run npm run count first.');
// At most five, each said in two answers or more. Counts, sites and the week stay in data/, not on the page.
const things = (q, l) => q.things.map(t => ({ ...t, hit: q.c[l].hits[t.name], ko: q.c.ko?.hits[t.name] })).filter(t => t.hit > 1).sort((a, b) => b.hit - a.hit || (a.ko ?? 0) - (b.ko ?? 0)).slice(0, 5);
const teaser = q => q.langs.map(l => things(q, l).slice(0, 3).map(t => t.name).join(', ')).filter((x, i, a) => a.indexOf(x) === i).join(' / ');
const photo = name => `https://www.google.com/search?${new URLSearchParams({ udm: 2, hl: 'ko', q: name })}`;
const item = (q, l, t) => { const o = q.c[l].local[t.name]; const s = STORIES[t.name]; return `<li><div><b>${t.name}</b>${t.ko === 0 && !q.asked ? '<em>한국 추천엔 없어요</em>' : ''}<span class="local" lang="${l}">${esc(o)}</span>${t.why?.[l] ? `<p>${t.why[l]}</p>` : ''}${s ? `<a class="tale" href="${u(`/about/${s.id}/`)}">${s.hook}</a>` : ''}</div><div class="do"><a href="${esc(photo(o))}" target="_blank" rel="noopener" aria-label="${t.name} 사진 보기, 구글에서 새 창으로">사진 보기</a><button type="button" data-l="${l}" data-n="${esc(t.name)}" data-o="${esc(o)}" aria-pressed="false">담기</button></div></li>`; };
const panel = (q, l) => `<div class="panel" id="${q.id}-${l}" data-panel="${l}"><ol class="things">${things(q, l).map(t => item(q, l, t)).join('')}</ol><p class="src">${qLink(l, q.c[l], '출처 GenRank.com')}</p></div>`;
const machine = q => `<section class="machine" data-machine><h1>${q.ask}</h1>
${q.langs.length > 1 ? `<div class="keys" role="group" aria-label="나라 고르기">${q.langs.map((l, i) => `<button type="button" class="key ${l}" data-key="${l}" aria-pressed="${!i}">${LANG[l].name}</button>`).join('')}</div>` : ''}
<div class="screen" aria-live="polite">${q.langs.map(l => panel(q, l)).join('')}</div></section>`;
const KO = '해외에서 유명한 한국 것', GROUPS = ['먹을 것', '쓸 것', '바를 것', '갈 곳', '볼 것'];
const chip = (q, l) => `<a href="${u(`/${q.id}/`)}#${q.langs.includes(l) ? l : q.langs[0]}" data-langs="${q.langs.join(' ')}">${q.short}</a>`;
// Three doors fill the first screen. Each shows a few real names from inside, and opens onto its topics.
const DOORS = [
  { id: 'ja', name: '일본', signs: ['じゃがりこ', '茅乃舎だし', '堅あげポテト', 'ルルルン'], groups: GROUPS, has: (q, g) => q.group === g && q.langs.includes('ja') },
  { id: 'en', name: '미국', signs: ['Cholula', 'Takis Fuego', 'Darn Tough', 'Goodles'], groups: GROUPS, has: (q, g) => q.group === g && q.langs.includes('en') },
  { id: 'ko', name: '한국 것', signs: ['Beauty of Joseon', '愛の不時着', 'Jongga', 'Train to Busan'], groups: [KO], has: (q, g) => q.group === g },
];
const door = d => `<section class="door ${d.id}"><h2><button type="button" data-door="${d.id}" aria-expanded="false" aria-controls="in-${d.id}">${d.name}</button></h2>
<p class="signs" aria-hidden="true">${d.signs.map(s => `<span${/[ぁ-んァ-ン一-龥]/.test(s) ? ' lang="ja"' : ''}>${s}</span>`).join('')}</p>
<div class="inside" id="in-${d.id}">${d.groups.map(g => [g, all.filter(q => d.has(q, g))]).filter(x => x[1].length).map(([g, qs]) => `<h3>${g}</h3><div class="chips">${qs.map(q => chip(q, d.id)).join('')}</div>`).join('')}</div></section>`;

const latest = all.flatMap(q => q.langs.map(l => q.c[l].week)).sort().at(-1), pages = [];
const shell = ({ path, title, desc, body, home, hide }) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
${hide ? '<meta name="robots" content="noindex">' : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image"><meta property="og:url" content="${SITE}${path}">
<meta name="theme-color" content="#ffcf33"><link rel="icon" href="${u('/icon.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${u('/style.css')}"><script>document.documentElement.classList.add('js')</script><script type="module" src="${u('/app.js')}"></script>
</head><body${home ? ' class="home"' : ''}><header>${home ? '<span></span>' : `<a href="${u('/')}">${NAME}</a>`}<a class="mine" href="${u('/stories/')}">이야기</a><a class="mine" href="${u('/list/')}" data-count>담은 것</a></header><main>${status.ok === false ? '<p class="stale">새 답을 아직 받지 못했어요. 지난번에 받은 답으로 보여 드려요.</p>' : ''}${body}</main>
<footer><p>AI가 일본어와 영어로 추천한 것을 모았어요. 판매 순위는 아니에요. ${day(latest)} 기준, 출처 ${link('https://www.genrank.com', 'GenRank.com')}</p></footer></body></html>`;
const add = async (path, page) => { const f = new URL('.' + path + 'index.html', dist); await mkdir(new URL('.', f), { recursive: true }); await writeFile(f, shell({ path, ...page })); if (!page.hide) pages.push(path); };
await rm(dist, { recursive: true, force: true }); await mkdir(dist, { recursive: true });
for (const f of ['style.css', 'app.js', 'icon.svg', 'og.png', 'fonts']) await cp(new URL('src/' + f, root), new URL(f, dist), { recursive: true });

for (const q of all) await add(`/${q.id}/`, { title: `${q.ask} 추천 이유까지`, desc: `${teaser(q)}. 왜 추천하는지 한국어로 짧게 정리했어요.`, body: `${machine(q)}<section class="more"><h2>${q.group === KO ? KO : q.group} 더 보기</h2><div class="chips">${all.filter(x => x.group === q.group && x !== q).map(x => chip(x, q.langs[0])).join('')}<a class="all" href="${u('/')}#${q.group === KO ? 'ko' : q.langs[0]}">전부 보기</a></div></section>` });
const told = [];
for (const [name, s] of Object.entries(STORIES)) {
  const at = all.flatMap(q => q.langs.map(l => [q, l])).filter(([q, l]) => things(q, l).some(t => t.name === name)); if (!at.length) { console.warn(`${name}: has a story but is on no list`); continue; }
  const [q, l] = at[0], o = q.c[l].local[name]; told.push({ name, ...s });
  await add(`/about/${s.id}/`, { title: `${name}, 어떻게 유명해졌을까?`, desc: `${s.what} ${s.hook}`, body: `<article class="story" data-panel="${l}"><h1>${name}</h1><p class="local" lang="${l}">${esc(o)}</p><p class="what">${s.what}</p><dl>${s.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="do"><a href="${esc(photo(o))}" target="_blank" rel="noopener">사진 보기</a><button type="button" data-l="${l}" data-n="${esc(name)}" data-o="${esc(o)}" aria-pressed="false">담기</button></div>
<h2>${s.hook}</h2><ol>${s.steps.map(([w, x]) => `<li><b>${w}</b><p>${x}</p></li>`).join('')}</ol><p class="src">참고한 글: ${s.from.map(([n, h]) => link(h, n)).join(', ')}</p></article>
<section class="more"><h2>함께 추천하는 것</h2><div class="chips">${at.map(([q, l]) => `<a href="${u(`/${q.id}/`)}#${l}">${LANG[l].name} ${q.short}</a>`).join('')}<a class="all" data-random href="${u('/stories/')}">다른 이야기 하나 보기</a></div></section>` });
}
const shelves = Object.entries(WAYS).map(([id, way]) => [id, way, told.filter(s => s.way === id)]).filter(x => x[2].length);
await add('/stories/', { title: `어떻게 유명해졌을까? 제품과 여행지 이야기 ${told.length}가지`, desc: '해외에서 유명한 제품, 여행지, 드라마가 어떻게 알려졌는지 짧게 정리했어요.', body: `<div class="tales" data-tales><h1>어떻게 유명해졌을까?</h1><p class="do"><a data-random href="${u(`/about/${told[0].id}/`)}">아무거나 하나 보기</a></p><div class="chips">${shelves.map(([id, way]) => `<a href="#${id}">${way}</a>`).join('')}</div>
${shelves.map(([id, way, list]) => `<section id="${id}"><h2>${way}</h2><ul>${list.map(s => `<li><a href="${u(`/about/${s.id}/`)}"><b>${s.name}</b><span>${s.hook}</span></a></li>`).join('')}</ul></section>`).join('')}<p class="src">추천에 나온 이름은 ${link('https://www.genrank.com', 'GenRank.com')}에서, 이야기는 쪽마다 적은 글에서 확인했어요.</p></div>` });
await add('/', { home: true, title: `${NAME} 일본과 미국에서 꼽는 제품, 여행지, 영화`, desc: `일본과 미국에서 뭘 쓰고 어디로 가는지, AI 답 ${all.length}가지를 한국어로 정리했어요.`, body: `<h1>${NAME}</h1><div class="doors">${DOORS.map(door).join('')}</div>` });
await add('/list/', { hide: true, title: `담은 것 | ${NAME}`, desc: '가게에서 그대로 보여 줄 수 있게 현지 이름으로 크게 보여 드려요.', body: `<section class="carry"><h1>담은 것</h1><p data-empty>아직 담은 것이 없어요. ${link(u('/'), '둘러보고 담기')}</p><div data-list></div><button type="button" data-copy hidden>목록 복사하기</button><p class="src">이 기기에만 저장돼요.</p></section>` });
await writeFile(new URL('404.html', dist), shell({ path: '/404.html', title: `없는 쪽이에요 | ${NAME}`, desc: '찾는 쪽이 없어요.', body: `<section class="intro"><h1>이 질문은 여기 없어요</h1><p>${link(u('/'), '다른 질문 고르기')}</p></section>` }));
await writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${SITE}${p}</loc><lastmod>${latest}</lastmod></url>`).join('')}</urlset>`);
await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`); await writeFile(new URL('.nojekyll', dist), '');
console.log(`${pages.length} pages, ${SITE}`);
