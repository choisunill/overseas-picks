// GenRank.com API v2 with the key from the environment. Waits when a minute is full, stops when the day is.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export const DATA = process.env.DATA ? pathToFileURL(process.env.DATA + '/') : new URL('../data/', import.meta.url);
const BASE = process.env.GENRANK_API ?? 'https://www.genrank.com/api/v2', KEY = process.env.GENRANK_API_KEY?.trim();
export const left = { today: Infinity };
export async function get(path) {
  if (!KEY) throw new Error('GENRANK_API_KEY is not set');
  for (let n = 0; n < 6; n++) {
    const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` } });
    if (r.headers.get('x-quota-remaining')) left.today = Number(r.headers.get('x-quota-remaining'));
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    const e = await r.json().catch(() => ({}));
    if (e.code === 'QUOTA_EXCEEDED' || /today's|this month/.test(e.error ?? '') || (r.status !== 429 && r.status !== 503)) throw Object.assign(new Error(e.error ?? `HTTP ${r.status}`), { status: r.status });
    await new Promise(ok => setTimeout(ok, 1000 * Math.min(65, Number(r.headers.get('retry-after') ?? 20))));
  }
  throw new Error(`${path}: gave up after 6 tries`);
}
const raw = new URL('raw/', DATA);
export const newest = async lang => (await get('/runs?language=' + lang)).runs.filter(r => r.status === 'completed' && r.scope === 'national').map(r => r.week_start).sort().at(-1);
export const saved = async () => { await mkdir(raw, { recursive: true }); return new Set(await readdir(raw)); };
const slim = x => JSON.stringify({ question: { slug: x.question.slug, text: x.question.text }, week_start: x.week_start, responses: x.responses.map(r => ({ model_id: r.model_id, response_text: r.response_text, entities: (r.entities ?? []).map(e => ({ name: e.name, role: e.role })), citations: (r.citations ?? []).map(c => ({ url: c.url, domain: c.domain ?? '', title: c.title })) })) });
const save = (lang, x) => writeFile(new URL(`${lang}_${x.week_start}_${x.question.slug}.json`, raw), slim(x));
// One chosen week, one question per call. For the questions on the site.
export async function exact(lang, week, slugs) {
  const have = await saved(); let got = 0;
  for (const s of new Set(slugs)) {
    if (have.has(`${lang}_${week}_${s}.json`)) continue;
    const d = await get(`/questions/${s}/results?language=${lang}&week=${week}`);
    if (d) { await save(lang, d); got++; } else console.warn(`no ${lang} answers for ${s} in ${week}`);
  }
  return got;
}
// The newest week, 50 questions per call (this call ignores a week). Each question still counts as one request of the day's 1,000.
export async function newestAnswers(lang, slugs, { max = Infinity, keep = 60 } = {}) {
  const have = new Set([...await saved()].filter(f => f.startsWith(lang + '_')).map(f => f.slice(lang.length + 12, -5)));
  const todo = [...new Set(slugs)].filter(s => !have.has(s)).slice(0, max); let got = 0;
  for (let i = 0; i < todo.length; i += 50) {
    const part = todo.slice(i, i + Math.min(50, Math.max(0, left.today - keep)));
    if (!part.length) { console.warn(`stopped with ${left.today} requests left today`); break; }
    for (const x of (await get(`/questions/results?language=${lang}&slugs=${part.map(encodeURIComponent).join(',')}`))?.results ?? []) { await save(lang, x); got++; }
  }
  return got;
}
