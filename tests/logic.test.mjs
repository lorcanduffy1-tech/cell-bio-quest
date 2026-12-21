// Unit tests for site/js/logic.js (pure logic). Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');

/* ---------------- SM-2 scheduler ---------------- */
test('newCard is first due the next day, with SM-2 defaults', () => {
  const c = L.newCard(100);
  assert.deepEqual(c, { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 101, last: null });
  assert.equal(L.isDue(c, 101), true);
  assert.equal(L.isDue(c, 100), false);
});

test('schedule: Good grows 1 → 6 → interval × ease', () => {
  let c = L.newCard(0);
  c = L.schedule(c, 2, 0);
  assert.equal(c.interval, 1); assert.equal(c.due, 1); assert.equal(c.reps, 1); assert.equal(c.ease, 2.5);
  c = L.schedule(c, 2, 1);
  assert.equal(c.interval, 6); assert.equal(c.due, 7);
  c = L.schedule(c, 2, 7);
  assert.equal(c.interval, 15); // round(6 * 2.5)
  assert.equal(c.due, 22);
  assert.equal(c.last, 7);
});

test('schedule: Easy jumps further and raises ease; Hard lowers ease', () => {
  const easy = L.schedule(L.newCard(0), 3, 0);
  assert.equal(easy.interval, 3);
  assert.ok(easy.ease > 2.5);
  const hard = L.schedule(L.newCard(0), 1, 0);
  assert.equal(hard.interval, 1);
  assert.ok(hard.ease < 2.5);
});

test('schedule: Again resets reps, counts a lapse, due today, ease floored at 1.3', () => {
  let c = { ease: 1.35, interval: 30, reps: 5, lapses: 0, due: 0, last: 0 };
  c = L.schedule(c, 0, 50);
  assert.equal(c.reps, 0); assert.equal(c.lapses, 1); assert.equal(c.interval, 0); assert.equal(c.due, 50);
  assert.equal(c.ease, 1.3);
  for (let i = 0; i < 5; i++) c = L.schedule(c, 0, 50);
  assert.equal(c.ease, 1.3);
});

test('schedule: does not mutate the input card and intervals never shrink on success', () => {
  const c0 = { ease: 1.3, interval: 2, reps: 4, lapses: 0, due: 0, last: 0 };
  const c1 = L.schedule(c0, 1, 10);
  assert.equal(c0.interval, 2);
  assert.ok(c1.interval > c0.interval);
});

/* ---------------- answer checking ---------------- */
test('mcq / tf', () => {
  const q = { type: 'mcq', options: ['a', 'b', 'c'], answer: 1 };
  assert.equal(L.checkAnswer(q, 1).correct, true);
  assert.equal(L.checkAnswer(q, 0).correct, false);
  assert.equal(L.checkAnswer(q, null).correct, false);
  const t = { type: 'tf', answer: false };
  assert.equal(L.checkAnswer(t, false).correct, true);
  assert.equal(L.checkAnswer(t, true).correct, false);
});

test('multi requires the exact set', () => {
  const q = { type: 'multi', options: ['a', 'b', 'c', 'd'], answers: [0, 2] };
  assert.equal(L.checkAnswer(q, [2, 0]).correct, true);
  assert.equal(L.checkAnswer(q, [0]).correct, false);
  assert.equal(L.checkAnswer(q, [0, 1, 2]).correct, false);
  assert.equal(L.checkAnswer(q, [0]).partial, 0.75);
});

test('cloze: case, whitespace, punctuation, dashes and spacing are forgiven', () => {
  const q = { type: 'cloze', accept: ['DNA polymerase III', 'Pol III'] };
  for (const ok of ['dna polymerase iii', '  DNA   Polymerase III. ', 'pol iii', 'Pol-III', 'polIII']) assert.equal(L.checkAnswer(q, ok).correct, true, ok);
  for (const bad of ['', 'polymerase', 'DNA polymerase I']) assert.equal(L.checkAnswer(q, bad).correct, false, bad);
  assert.equal(L.clozeMatches('p53', ['TP53', 'p53']), true);
  assert.equal(L.clozeMatches('Km', ['K_m', 'Km']), true);
});

test('order: response is original indices in learner order; duplicates interchangeable', () => {
  const q = { type: 'order', items: ['G1', 'S', 'G2', 'M'] };
  assert.equal(L.checkAnswer(q, [0, 1, 2, 3]).correct, true);
  assert.equal(L.checkAnswer(q, [1, 0, 2, 3]).correct, false);
  assert.equal(L.checkAnswer(q, [0, 1, 2]).correct, false);
  const d = { type: 'order', items: ['x', 'y', 'x'] };
  assert.equal(L.checkAnswer(d, [2, 1, 0]).correct, true);
});

test('match: r[left] = right original index; identical right texts interchangeable', () => {
  const q = { type: 'match', pairs: [['A', '1'], ['B', '2'], ['C', '3']] };
  assert.equal(L.checkAnswer(q, [0, 1, 2]).correct, true);
  const r = L.checkAnswer(q, [1, 0, 2]);
  assert.equal(r.correct, false);
  assert.ok(Math.abs(r.partial - 1 / 3) < 1e-9);
  const dup = { type: 'match', pairs: [['A', 'same'], ['B', 'same']] };
  assert.equal(L.checkAnswer(dup, [1, 0]).correct, true);
});

test('correctAnswerText covers every type', () => {
  assert.equal(L.correctAnswerText({ type: 'tf', answer: true }), 'True');
  assert.equal(L.correctAnswerText({ type: 'order', items: ['a', 'b'] }), 'a → b');
  assert.equal(L.correctAnswerText({ type: 'multi', options: ['a', 'b', 'c'], answers: [0, 2] }), 'a; c');
});

test('shuffledIndices never returns the identity for n > 1', () => {
  let seed = 1;
  const rnd = () => 0; // worst case: a deterministic RNG that would otherwise keep order
  for (let n = 2; n < 8; n++) {
    const s = L.shuffledIndices(n, rnd);
    assert.equal(s.length, n);
    assert.deepEqual([...s].sort((a, b) => a - b), [...Array(n).keys()]);
    assert.ok(s.some((v, i) => v !== i));
  }
  assert.ok(seed);
});

/* ---------------- unlock rules ---------------- */
const cur = {
  tracks: [{ id: 't1' }, { id: 't2' }],
  modules: [
    { id: 'a', tier: 0, track: 't1', prereqs: [] },
    { id: 'b', tier: 1, track: 't1', prereqs: ['a'] },
    { id: 'c', tier: 1, track: 't2', prereqs: ['a'] },
    { id: 'd', tier: 2, track: 't2', prereqs: ['b', 'c'] },
    { id: 'e', tier: 2, track: 't2', prereqs: ['b'] },
  ],
};
const content = new Set(['a', 'b', 'c', 'd']); // e has no JSON yet

test('moduleState: available / locked / soon / inprogress / completed', () => {
  const p0 = { modules: {} };
  assert.equal(L.moduleState('a', cur, content, p0), 'available');
  assert.equal(L.moduleState('b', cur, content, p0), 'locked');
  assert.equal(L.moduleState('e', cur, content, p0), 'soon');
  assert.equal(L.moduleState('zzz', cur, content, p0), 'unknown');
  const p1 = { modules: { a: { passed: true }, b: { started: true } } };
  assert.equal(L.moduleState('a', cur, content, p1), 'completed');
  assert.equal(L.moduleState('b', cur, content, p1), 'inprogress');
  assert.equal(L.moduleState('c', cur, content, p1), 'available');
  assert.equal(L.moduleState('d', cur, content, p1), 'locked');
});

test('missingPrereqs and newlyUnlocked (needs ALL prerequisites passed)', () => {
  const p = { modules: { a: { passed: true }, b: { passed: true } } };
  assert.deepEqual(L.missingPrereqs('d', cur, p), ['c']);
  assert.deepEqual(L.newlyUnlocked('b', cur, content, p).map((x) => x.id), ['e']);
  const e = L.newlyUnlocked('b', cur, content, p)[0];
  assert.equal(e.ready, false);
  p.modules.c = { passed: true };
  assert.deepEqual(L.newlyUnlocked('c', cur, content, p).map((x) => x.id), ['d']);
});

test('pass mark is 80%', () => assert.equal(L.PASS_MARK, 0.8));

test('mastery: 0 unpassed, 1 passed, +1 for ≥90%, +1 when 80% of items are mature', () => {
  assert.equal(L.mastery({ passed: false }, [], 0), 0);
  assert.equal(L.mastery({ passed: true, bestScore: 0.8 }, [], 0), 1);
  assert.equal(L.mastery({ passed: true, bestScore: 0.9 }, [], 0), 2);
  const mature = Array.from({ length: 5 }, () => ({ interval: 12 }));
  assert.equal(L.mastery({ passed: true, bestScore: 1 }, mature, 0), 3);
  assert.equal(L.mastery({ passed: true, bestScore: 1 }, [...mature.slice(0, 3), { interval: 1 }, { interval: 2 }], 0), 2);
});

test('finishedTracks only counts tracks where every module has content and is passed', () => {
  const p = { modules: { a: { passed: true }, b: { passed: true } } };
  assert.deepEqual(L.finishedTracks(cur, content, p), ['t1']);
  assert.deepEqual(L.finishedTracks(cur, content, { modules: { a: { passed: true } } }), []);
});

/* ---------------- XP, streak ---------------- */
test('levelFromXp thresholds 0, 100, 300, 600', () => {
  assert.equal(L.levelFromXp(0).level, 1);
  assert.equal(L.levelFromXp(99).level, 1);
  assert.equal(L.levelFromXp(100).level, 2);
  assert.equal(L.levelFromXp(300).level, 3);
  const l = L.levelFromXp(450);
  assert.deepEqual([l.level, l.into, l.needed], [3, 150, 300]);
});

test('streaks continue on consecutive days and reset after a gap', () => {
  let s = L.updateStreak(null, 10);
  assert.equal(s.count, 1);
  s = L.updateStreak(s, 10); assert.equal(s.count, 1);
  s = L.updateStreak(s, 11); assert.equal(s.count, 2);
  s = L.updateStreak(s, 14); assert.equal(s.count, 1); assert.equal(s.best, 2);
  assert.equal(L.currentStreak(s, 15), 1);
  assert.equal(L.currentStreak(s, 16), 0);
});

/* ---------------- layout ---------------- */
test('treeLayout: one row per tier, no overlapping nodes, edges for every prerequisite', () => {
  const lay = L.treeLayout(cur, { colW: 150, rowH: 170, padX: 90, padY: 70 });
  assert.equal(lay.tiers.length, 3);
  assert.equal(lay.edges.length, 5);
  for (const m of cur.modules) {
    const p = lay.pos[m.id];
    assert.equal(p.y, 70 + m.tier * 170); // no same-tier prerequisites here, so rows == tiers
    assert.ok(p.x >= 90 && p.x <= lay.width - 90);
  }
  const ids = Object.keys(lay.pos);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = lay.pos[ids[i]], b = lay.pos[ids[j]];
    assert.ok(a.y !== b.y || Math.abs(a.x - b.x) >= 150, `${ids[i]} overlaps ${ids[j]}`);
  }
  // every edge goes downwards (prereq in an earlier tier)
  lay.edges.forEach((e) => assert.ok(lay.pos[e.from].y < lay.pos[e.to].y));
});

test('treeLayout on the real curriculum: prerequisites always sit in an earlier tier', async () => {
  const fs = await import('node:fs');
  const real = JSON.parse(fs.readFileSync(new URL('../content/curriculum.json', import.meta.url), 'utf8'));
  const lay = L.treeLayout(real);
  assert.equal(Object.keys(lay.pos).length, real.modules.length);
  lay.edges.forEach((e) => assert.ok(lay.pos[e.from].y < lay.pos[e.to].y, `${e.from} → ${e.to}`));
});

test('flowLayout layers a DAG and survives cycles', () => {
  const nodes = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const r = L.flowLayout(nodes, [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'c' }, { from: 'c', to: 'd' }]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((id) => r.layerOf.get(id)), [0, 1, 2, 3]);
  const cyc = L.flowLayout(nodes.slice(0, 3), [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }]);
  assert.equal(cyc.back.size, 1);
  assert.equal(cyc.layers.flat().length, 3);
});

/* ---------------- markdown subset ---------------- */
test('parseMarkdown: inline styles, lists, and raw HTML stays as text', () => {
  const b = L.parseMarkdown('Hello **bold** and *it* `x`\n\n- one\n- two\n\n1. first');
  assert.deepEqual(b.map((x) => x.type), ['p', 'ul', 'ol']);
  assert.deepEqual(b[0].lines[0].map((t) => t.t), ['text', 'b', 'text', 'i', 'text', 'code']);
  const h = L.parseMarkdown('<script>alert(1)</script>');
  assert.equal(h[0].lines[0].length, 1);
  assert.equal(h[0].lines[0][0].t, 'text');
  assert.equal(h[0].lines[0][0].v, '<script>alert(1)</script>');
});

/* ---------------- ids, search, maths ---------------- */
test('itemId is stable and distinguishes kinds', () => {
  const q = { type: 'mcq', q: 'Q?', options: ['a', 'b'] };
  assert.equal(L.itemId('m', 'q', q), L.itemId('m', 'q', { ...q }));
  assert.notEqual(L.itemId('m', 'q', q), L.itemId('m', 'q', { ...q, options: ['a', 'c'] }));
  assert.match(L.itemId('m', 'fc', { front: 'f', back: 'b' }), /^m::fc::/);
});

test('search finds lesson text and flashcards, requiring every term', () => {
  const idx = L.buildSearchIndex({ modules: { m: { id: 'm', title: 'Mod', lessons: [{ title: 'L', blocks: [{ type: 'text', md: 'DNA **polymerase** adds nucleotides' }] }], flashcards: [{ front: 'PARP', back: 'repair enzyme' }] } } });
  assert.equal(L.search(idx, 'dna polymerase').length, 1);
  assert.equal(L.search(idx, 'dna kinase').length, 0);
  assert.equal(L.search(idx, 'parp')[0].kind, 'flashcard');
});

test('Michaelis–Menten and Hill helpers', () => {
  assert.equal(L.michaelisMenten(10, 100, 10), 50);
  assert.ok(Math.abs(L.michaelisMenten(10, 100, 10, 10, 10) - 100 / 3) < 1e-9); // competitive: apparent Km doubles
  assert.equal(L.hill(1, 1, 100, 1), 50);
  assert.ok(L.hill(10, 1, 100, 2) > L.hill(10, 1, 100, 1));
});

test('treeLayout pushes a module below a same-tier prerequisite', () => {
  const c = { tracks: [{ id: 't' }], modules: [
    { id: 'p', tier: 0, track: 't', prereqs: [] }, { id: 'q', tier: 0, track: 't', prereqs: ['p'] },
    { id: 'r', tier: 0, track: 't', prereqs: ['q'] }, { id: 's', tier: 1, track: 't', prereqs: [] }] };
  const lay = L.treeLayout(c, { rowH: 100, padY: 0 });
  assert.deepEqual(['p', 'q', 'r', 's'].map((id) => lay.pos[id].row), [0, 1, 2, 3]);
  assert.deepEqual(lay.tiers, [{ tier: 0, y: 0 }, { tier: 1, y: 300 }]);
});

/* ---------------- quiz option permutation ---------------- */
test('permuteOptions keeps the correct answer attached to the same option text', () => {
  const q = { type: 'mcq', q: 'x', options: ['a', 'b', 'c', 'd'], answer: 2 };
  for (let k = 0; k < 20; k++) {
    const p = L.permuteOptions(q);
    assert.equal(p.options[p.answer], 'c');
    assert.deepEqual([...p.options].sort(), ['a', 'b', 'c', 'd']);
  }
  const m = { type: 'multi', q: 'x', options: ['a', 'b', 'c', 'd'], answers: [0, 3] };
  const pm = L.permuteOptions(m);
  assert.deepEqual(pm.answers.map((i) => pm.options[i]).sort(), ['a', 'd']);
  const pos = { type: 'mcq', q: 'x', options: ['a', 'b', 'All of the above'], answer: 2 };
  assert.equal(L.permuteOptions(pos), pos);
});
