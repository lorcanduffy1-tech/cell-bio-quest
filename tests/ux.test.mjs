// Unit tests for the round-1 UX logic in site/js/logic.js: glossary matching, flow layout fixes,
// flow "what if" effects, walk-through order and next-module recommendation. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');

const G = [
  { term: 'PCNA', aliases: ['proliferating cell nuclear antigen'], definition: 'Sliding clamp.', module: 'm1-dna-replication' },
  { term: 'kinase', aliases: ['protein kinase'], definition: 'Adds phosphate.', module: 'f4-proteins-enzymes' },
  { term: 'Km', aliases: [], definition: 'Michaelis constant.', module: 'f4-proteins-enzymes' },
  { term: 'CDK', aliases: ['cyclin-dependent kinase'], definition: 'Cell-cycle kinase.', module: 's3-cell-cycle' },
  { term: 'apoptosis', aliases: [], definition: 'Programmed cell death.', module: 's4-cell-death' },
];
const terms = (segs) => segs.filter((x) => x.t === 'term').map((x) => x.v);

test('isCaseSensitiveTerm: acronyms and short symbols are case-sensitive', () => {
  for (const t of ['PCNA', 'PI3K', 'mTOR', 'BCL-2', 'Km', 'p53']) assert.equal(L.isCaseSensitiveTerm(t), true, t);
  for (const t of ['kinase', 'Apoptosis', 'telomerase']) assert.equal(L.isCaseSensitiveTerm(t), false, t);
});

test('glossarySegments: whole words, first occurrence only, text preserved', () => {
  const m = L.buildGlossaryMatcher(G);
  const text = 'PCNA loads; PCNA again. A kinase and kinases. Apoptosis!';
  const seen = new Set();
  const segs = L.glossarySegments(text, m, seen);
  assert.equal(segs.map((x) => x.v).join(''), text);
  assert.deepEqual(terms(segs), ['PCNA', 'kinase', 'Apoptosis']);
  // Shared `seen` across a card: nothing is re-marked in the next paragraph.
  assert.deepEqual(terms(L.glossarySegments('PCNA and kinase', m, seen)), []);
});

test('glossarySegments: acronyms are case-sensitive; no matches inside words', () => {
  const m = L.buildGlossaryMatcher(G);
  assert.deepEqual(terms(L.glossarySegments('the pcna gene, 5 km away, Kmax', m, new Set())), []);
  assert.deepEqual(terms(L.glossarySegments('The Km of the enzyme', m, new Set())), ['Km']);
  assert.deepEqual(terms(L.glossarySegments('reapoptosisx kinasey', m, new Set())), []);
  assert.deepEqual(terms(L.glossarySegments('CDKs drive the cycle', m, new Set())), ['CDKs']);
});

test('glossarySegments: longest form wins and aliases map to the entry', () => {
  const m = L.buildGlossaryMatcher(G);
  const segs = L.glossarySegments('A cyclin-dependent kinase binds proliferating cell nuclear antigen.', m, new Set());
  const t = segs.filter((x) => x.t === 'term');
  assert.deepEqual(t.map((x) => x.v), ['cyclin-dependent kinase', 'proliferating cell nuclear antigen']);
  assert.equal(t[0].entry.term, 'CDK');
  assert.equal(t[1].entry.term, 'PCNA');
});

test('glossary helpers tolerate empty input', () => {
  assert.equal(L.buildGlossaryMatcher([]), null);
  assert.deepEqual(L.glossarySegments('abc', null, new Set()), [{ t: 'text', v: 'abc' }]);
  const idx = L.glossaryIndex(G.concat([{ term: '5-FU', definition: 'x', module: 'd2' }]));
  assert.equal(idx[0][0], '#');
  assert.deepEqual(idx.map((x) => x[0]), ['#', 'A', 'C', 'K', 'P']);
});

test('flowLayout: a source feeding mid-pathway sits next to its target (PTEN case)', () => {
  const nodes = ['rtk', 'pi3k', 'pip3', 'pten', 'growth'].map((id) => ({ id }));
  const edges = [{ from: 'rtk', to: 'pi3k' }, { from: 'pi3k', to: 'pip3' }, { from: 'pten', to: 'pip3', type: 'inhibits' }, { from: 'pip3', to: 'growth' }];
  const r = L.flowLayout(nodes, edges);
  assert.equal(r.layerOf.get('pten'), r.layerOf.get('pi3k'));
  assert.deepEqual(Object.keys(r.dummies), []);
});

test('flowLayout: long edges get one dummy slot per crossed layer', () => {
  const nodes = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const r = L.flowLayout(nodes, [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd' }, { from: 'a', to: 'd' }]);
  assert.equal(r.dummies['a>d'].length, 2);
  assert.ok(r.dummies['a>d'].every(r.isDummy));
  assert.deepEqual(L.flowWalkOrder(r), ['a', 'b', 'c', 'd']);
});

test('flowEffects: drug inhibition dims target and downstream; tumour-suppressor loss raises', () => {
  const nodes = [{ id: 'egfr' }, { id: 'ras' }, { id: 'erk' }, { id: 'drug', group: 'drug' }, { id: 'pten', group: 'inhibitor' }, { id: 'pip3' }, { id: 'akt' }];
  const edges = [{ from: 'egfr', to: 'ras', type: 'activates' }, { from: 'ras', to: 'erk', type: 'activates' }, { from: 'drug', to: 'egfr', type: 'inhibits' },
    { from: 'pten', to: 'pip3', type: 'inhibits' }, { from: 'pip3', to: 'akt', type: 'leads' }];
  const e1 = L.flowEffects(nodes, edges, { drug: true });
  assert.equal(e1.get('drug'), 'on');
  assert.deepEqual(['egfr', 'ras', 'erk'].map((id) => e1.get(id)), ['down', 'down', 'down']);
  assert.equal(e1.has('akt'), false);
  const e2 = L.flowEffects(nodes, edges, { pten: true });
  assert.equal(e2.get('pten'), 'lost');
  assert.deepEqual(['pip3', 'akt'].map((id) => e2.get(id)), ['up', 'up']);
  assert.equal(L.flowEffects(nodes, edges, {}).size, 0);
  // Signed propagation: venetoclax lowers BCL-2, which releases BAX.
  const n2 = [{ id: 'ven', group: 'drug' }, { id: 'bcl2', group: 'inhibitor' }, { id: 'bax' }, { id: 'death' }];
  const e2b = [{ from: 'ven', to: 'bcl2', type: 'inhibits' }, { from: 'bcl2', to: 'bax', type: 'inhibits' }, { from: 'bax', to: 'death', type: 'leads' }];
  const e3 = L.flowEffects(n2, e2b, { ven: true });
  assert.deepEqual(['bcl2', 'bax', 'death'].map((id) => e3.get(id)), ['down', 'up', 'up']);
  assert.deepEqual(L.flowToggleable(n2, e2b).map((n) => n.id), ['ven', 'bcl2']);
});

test('recommendNext: continue last in-progress module, else first available by tier', () => {
  const cur = { modules: [{ id: 'a', tier: 0, prereqs: [] }, { id: 'b', tier: 1, prereqs: ['a'] }, { id: 'c', tier: 0, prereqs: [] }] };
  const ids = new Set(['a', 'b', 'c']);
  assert.deepEqual(L.recommendNext(cur, ids, { modules: {} }), { id: 'a', reason: 'start' });
  assert.deepEqual(L.recommendNext(cur, ids, { modules: { c: { started: true } }, last: { module: 'c' } }), { id: 'c', reason: 'continue' });
  assert.deepEqual(L.recommendNext(cur, ids, { modules: { a: { passed: true }, c: { passed: true } } }), { id: 'b', reason: 'start' });
  assert.equal(L.recommendNext(cur, ids, { modules: { a: { passed: true }, b: { passed: true }, c: { passed: true } } }), null);
});
