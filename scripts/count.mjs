// Counts, for every question and language, how many answers name each thing. Writes data/counts.json.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { QUESTIONS } from '../src/questions.js';
import { LOCAL } from '../src/local.js';
import { names, plain } from './match.js';
// The spelling most answers use, without the brackets and quotes around it.
const local = (answers, re) => { const n = {}; for (const r of answers) for (const e of new Set(r.entities.filter(e => e.role === 'answer' && re.test(e.name)).map(e => e.name))) n[e] = (n[e] ?? 0) + 1; const top = Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]?.[0] ?? answers.map(r => plain(r.response_text ?? '').match(re)?.[0]).find(Boolean) ?? ''; return top.replace(/\s*[(（][^)）]*[)）]\s*/g, ' ').replace(/[「」]/g, ' ').replace(/\s+/g, ' ').trim(); };
const dir = new URL('../data/raw/', import.meta.url), files = (await readdir(dir)).sort(), out = {};
for (const q of QUESTIONS) {
  const langs = {}, of = (lang, slug) => files.filter(f => f.startsWith(lang + '_') && f.slice(lang.length + 12, -5) === slug);
  const week = Object.entries(q.slugs).filter(([l]) => l !== 'ko').flatMap(([l, s]) => of(l, s)).map(f => f.slice(3, 13)).sort().at(-1);
  for (const [lang, slug] of Object.entries(q.slugs)) {
    const mine = of(lang, slug), f = mine.find(f => f.slice(3, 13) === week) ?? mine.at(-1); // the same week in every language, when it is there
    if (!f) continue;
    const d = JSON.parse(await readFile(new URL(f, dir))), answers = d.responses.filter(r => r.response_text || r.entities.some(e => e.role === 'answer')), read = {}, rest = {};
    for (const r of answers) {
      for (const h of new Set((r.citations ?? []).map(c => c.domain.replace(/^(www|m)\./, '')))) read[h] = (read[h] ?? 0) + 1;
      for (const e of new Set(r.entities.filter(e => e.role === 'answer').map(e => e.name))) if (!q.things.some(t => t.re.test(e))) rest[e] = (rest[e] ?? 0) + 1;
    }
    langs[lang] = { text: d.question.text, slug, week: d.week_start, n: answers.length, hits: Object.fromEntries(q.things.map(t => [t.name, answers.filter(r => names(r, t.re)).length])), local: Object.fromEntries(q.things.map(t => [t.name, LOCAL[lang]?.[t.name] ?? local(answers, t.re)])), read: Object.entries(read).sort((a, b) => b[1] - a[1]).slice(0, 5) };
    const left = Object.entries(rest).filter(x => x[1] >= answers.length / 2).map(x => x.join(' '));
    if (left.length) console.warn(`${q.id} ${lang}: often named but not in src/questions.js: ${left.join(', ')}`);
  }
  if (Object.keys(langs).some(l => l !== 'ko') && q.things.length) out[q.id] = langs;
  else console.warn(`${q.id}: stays off the site, ${q.things.length ? 'answers are missing' : 'things is empty'}`);
}
await writeFile(new URL('../data/counts.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`${Object.keys(out).length} questions ready`);
