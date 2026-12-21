// Unit tests for round-2 pure logic: feedback edges, what-if reasons, quiz retry draw,
// interleaved mixed review, round-number ticks, Kaplan–Meier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');

test('flowEffects skips feedback edges and reports them; flowWhy explains each change', () => {
  const nodes = [{ id: 'pten', group: 'inhibitor', label: 'PTEN' }, { id: 'pip3', label: 'PIP3' }, { id: 'akt', label: 'AKT' }, { id: 'mtor', label: 'mTORC1' }, { id: 'irs1', label: 'IRS1' }];
  const edges = [{ from: 'irs1', to: 'pip3', type: 'activates' }, { from: 'pten', to: 'pip3', type: 'inhibits' }, { from: 'pip3', to: 'akt', type: 'activates' },
    { from: 'akt', to: 'mtor', type: 'activates' }, { from: 'mtor', to: 'irs1', type: 'inhibits', feedback: true }];
  const fx = L.flowEffects(nodes, edges, { pten: true });
  assert.deepEqual(['pip3', 'akt', 'mtor'].map((id) => fx.get(id)), ['up', 'up', 'up']);
  assert.equal(fx.has('irs1'), false, 'feedback edge not followed');
  assert.equal(fx.feedback.length, 1);
  const lab = (id) => nodes.find((n) => n.id === id).label;
  assert.equal(L.flowWhy(fx, 'pip3', lab), 'no longer held back by PTEN');
  assert.equal(L.flowWhy(fx, 'akt', lab), 'PIP3 is up and activates it');
  const n2 = [{ id: 'ven', group: 'drug', label: 'venetoclax' }, { id: 'bcl2', label: 'BCL-2' }, { id: 'bax', label: 'BAX' }];
  const fx2 = L.flowEffects(n2, [{ from: 'ven', to: 'bcl2', type: 'inhibits' }, { from: 'bcl2', to: 'bax', type: 'inhibits' }], { ven: true });
  const lab2 = (id) => n2.find((n) => n.id === id).label;
  assert.equal(L.flowWhy(fx2, 'bcl2', lab2), 'blocked by venetoclax');
  assert.equal(L.flowWhy(fx2, 'bax', lab2), 'its inhibitor BCL-2 is down');
});

test('quizDraw: first attempt prefers boss-quiz items over lesson checks', () => {
  const pool = [...Array(12)].map((_, i) => ({ key: 'q' + i, fromQuiz: true })).concat([...Array(5)].map((_, i) => ({ key: 'c' + i, fromQuiz: false })));
  const keys = L.quizDraw(pool, 12, null, L.seeded(3));
  assert.equal(keys.length, 12);
  assert.ok(keys.every((k) => k.startsWith('q')));
});

test('quizDraw: retry brings back missed items (capped) and otherwise avoids last attempt', () => {
  const pool = [...Array(20)].map((_, i) => ({ key: 'q' + i, fromQuiz: true })).concat([...Array(6)].map((_, i) => ({ key: 'c' + i, fromQuiz: false })));
  const seen = ['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11'];
  const wrong = ['q1', 'q4', 'q7'];
  const keys = L.quizDraw(pool, 12, { seen, wrong }, L.seeded(5));
  assert.equal(keys.length, 12);
  assert.equal(new Set(keys).size, 12);
  wrong.forEach((k) => assert.ok(keys.includes(k), 'missed item ' + k + ' comes back'));
  const repeatedCorrect = keys.filter((k) => seen.includes(k) && !wrong.includes(k));
  assert.equal(repeatedCorrect.length, 0, 'no correctly answered repeats while fresh items exist');
  assert.ok(keys.filter((k) => k.startsWith('q') && !seen.includes(k)).length === 8, 'all 8 unseen quiz items used before lesson checks');
});

test('quizDraw: small pool still fills from seen items', () => {
  const pool = [...Array(10)].map((_, i) => ({ key: 'q' + i, fromQuiz: true }));
  const keys = L.quizDraw(pool, 10, { seen: pool.map((p) => p.key), wrong: ['q0'] }, L.seeded(1));
  assert.equal(keys.length, 10);
});

test('mixedDraw interleaves modules round-robin', () => {
  const keys = L.mixedDraw({ a: ['a1', 'a2', 'a3'], b: ['b1', 'b2'], c: ['c1'] }, 5, L.seeded(9));
  assert.equal(keys.length, 5);
  for (let i = 1; i < 3; i++) assert.notEqual(keys[i][0], keys[i - 1][0], 'first round has no two from the same module');
  assert.equal(L.mixedDraw({ a: ['a1'] }, 5).length, 1);
});

test('niceTicks uses round numbers', () => {
  assert.deepEqual(L.niceTicks(12.4).ticks, [0, 5, 10, 15]);
  assert.deepEqual(L.niceTicks(100).ticks, [0, 25, 50, 75, 100]);
  assert.deepEqual(L.niceTicks(0.8).ticks, [0, 0.2, 0.4, 0.6, 0.8]);
});

test('kaplanMeier: product-limit steps, censoring and median', () => {
  const km = L.kaplanMeier([{ t: 1, event: true }, { t: 2, event: false }, { t: 3, event: true }, { t: 4, event: true }]);
  assert.deepEqual(km.steps.map((s) => +s.s.toFixed(4)), [1, 0.75, 0.375, 0]);
  assert.equal(km.censored.length, 1);
  assert.equal(km.median, 3);
  assert.equal(km.atRisk(0), 4); assert.equal(km.atRisk(2.5), 2);
  assert.equal(km.survAt(3.5), 0.375);
});

test('simulateArm: deterministic, and a lower HR lengthens the median', () => {
  const a = L.simulateArm({ hr: 1, seed: 11 }), b = L.simulateArm({ hr: 1, seed: 11 });
  assert.deepEqual(a, b);
  const ctl = L.kaplanMeier(L.simulateArm({ n: 200, hr: 1, seed: 4 }));
  const trt = L.kaplanMeier(L.simulateArm({ n: 200, hr: 0.5, seed: 4 }));
  assert.ok(ctl.median > 8 && ctl.median < 16, 'control median near 12: ' + ctl.median);
  assert.ok(trt.median > ctl.median * 1.5);
});
