// Reads the newest Japanese and English month for the questions on the site, and the Korean answers of the same week.
import { writeFile } from 'node:fs/promises';
import { QUESTIONS } from '../src/questions.js';
import { DATA, exact, left, newest } from './api.mjs';
const status = new URL('status.json', DATA);
try {
  const week = await newest('ja');
  let got = 0;
  for (const lang of ['ja', 'en', 'ko']) got += await exact(lang, week, QUESTIONS.flatMap(q => q.slugs[lang] ?? []));
  await writeFile(status, JSON.stringify({ ok: true, week }));
  console.log(`site questions: week ${week}, ${got} new, ${left.today} requests left today`);
} catch (e) { // the last good numbers stay on the site, and every page says so
  await writeFile(status, JSON.stringify({ ok: false }));
  console.error(e.message); process.exitCode = 1;
}
