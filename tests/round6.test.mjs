// Round 6: learning routes (curriculum.routes) and stable first-show option order. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');

const cur = {
  modules: [
    { id: 'a', prereqs: [] }, { id: 'b', prereqs: ['a'] }, { id: 'c', prereqs: ['b', 'x'] }, { id: 'x', prereqs: [] },
  ],
};

test('routeProblems: absent routes are fine; valid route passes', () => {
  assert.deepEqual(L.routeProblems(cur), []);
  assert.deepEqual(L.routeProblems({ ...cur, routes: [{ id: 'r', name: 'R', modules: ['a', 'b', 'c'] }] }), []);
});

test('routeProblems: unknown ids, duplicates, prerequisite order, malformed', () => {
  const errs = L.routeProblems({ ...cur, routes: [
    { id: 'r', name: 'R', modules: ['b', 'a', 'zz', 'a'] },
    { id: 'r', name: '', modules: [] },
  ] });
  assert.ok(errs.some((e) => /"zz" not in curriculum/.test(e)));
  assert.ok(errs.some((e) => /"a" listed twice/.test(e)));
  assert.ok(errs.some((e) => /"b" comes before its prerequisite "a"/.test(e)));
  assert.ok(errs.some((e) => /duplicate route id/.test(e)));
  assert.ok(errs.some((e) => /missing name/.test(e)));
  assert.ok(errs.some((e) => /non-empty array/.test(e)));
  assert.deepEqual(L.routeProblems({ ...cur, routes: {} }), ['routes must be an array']);
});

test('routesOf: tolerates absence and drops unknown ids', () => {
  assert.deepEqual(L.routesOf(cur), []);
  const r = L.routesOf({ ...cur, routes: [{ id: 'r', modules: ['a', 'nope', 'b'] }, { id: 'empty', modules: ['nope'] }, null] });
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].modules, ['a', 'b']);
  assert.equal(r[0].name, 'r');
});

test('routeNext: first unpassed module, with off-route prerequisites reported', () => {
  const route = { id: 'r', name: 'R', modules: ['a', 'b', 'c'] };
  const ids = new Set(['a', 'b', 'c', 'x']);
  let n = L.routeNext(route, cur, ids, { modules: {} });
  assert.equal(n.id, 'a'); assert.equal(n.index, 0); assert.equal(n.state, 'available'); assert.equal(n.done, 0);
  n = L.routeNext(route, cur, ids, { modules: { a: { passed: true }, b: { passed: true } } });
  assert.equal(n.id, 'c'); assert.deepEqual(n.missing, ['x']); assert.equal(n.state, 'locked'); assert.equal(n.done, 2);
  n = L.routeNext(route, cur, ids, { modules: { a: { passed: true }, b: { passed: true }, c: { passed: true } } });
  assert.equal(n.id, null); assert.equal(n.total, 3);
});

test('shipped curriculum routes (if any) validate', () => {
  const c = JSON.parse(fs.readFileSync(new URL('../content/curriculum.json', import.meta.url), 'utf8'));
  assert.deepEqual(L.routeProblems(c), []);
});

test('stable seeded permutation is deterministic and keeps the answer text', () => {
  const q = { type: 'mcq', q: 'Which?', options: ['w', 'x', 'y', 'z'], answer: 1 };
  const seed = () => L.seeded(parseInt(L.hash(L.questionKey(q)), 36));
  const a = L.permuteOptions(q, seed()), b = L.permuteOptions(q, seed());
  assert.deepEqual(a.options, b.options);
  assert.equal(a.options[a.answer], 'x');
});

test('flashcard reveal drops role=button (no nested interactive elements)', () => {
  const src = fs.readFileSync(new URL('../site/js/app.js', import.meta.url), 'utf8');
  assert.match(src, /dd\.classList\.add\('shown'\); asTile\(dd, false\)/);
});
