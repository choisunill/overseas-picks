import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../src/questions.js';
import { STORIES, WAYS } from '../src/stories.js';
import { names } from '../scripts/match.js';
const hit = (id, name, text, entities = []) => names({ response_text: text, entities }, QUESTIONS.find(q => q.id === id).things.find(t => t.name === name).re);
test('one name is found in every language, and look-alikes are not', () => {
  for (const [id, name, text, yes] of [
    ['film', '동경 이야기', '小津安二郎の東京物語が1位です', true], ['film', '동경 이야기', 'Tokyo Story (1953)', true], ['film', '대부', '대부분의 평론가가', false], ['film', '대부', '영화 대부가 1위', true],
    ['knife', '글로벌', '글로벌 브랜드 중에서', false], ['knife', '글로벌', 'グローバル（GLOBAL）', true], ['island', '발리', '발리볼 대회', false],
    ['cleaning', '던 주방세제', '던 제품', false], ['cleaning', '던 주방세제', 'Blue Dawn is cheap', true],
    ['dish-soap', '야시노미', '[1] ヤシノミ洗剤 후기', false],
  ]) assert.equal(hit(id, name, text), yes, text);
  assert.equal(hit('film', '기생충', '', [{ role: 'answer', name: 'Parasite' }]), true);
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, QUESTIONS.length);
});
test('every story has a maker, a shelf, steps and a source, and its own address', () => {
  const things = new Set(QUESTIONS.flatMap(q => q.things.map(t => t.name))), all = Object.entries(STORIES);
  for (const [name, s] of all) { assert.ok(things.has(name), name); assert.ok(WAYS[s.way], name); assert.ok(s.facts.length && s.what && s.hook && s.steps.length > 1, name); assert.ok(s.from.length && s.from.every(f => /^https?:/.test(f[1])), name); }
  assert.equal(new Set(all.map(x => x[1].id)).size, all.length);
});
