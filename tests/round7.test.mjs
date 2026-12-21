// Round 7: route path geometry for the skill tree. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');

const pos = { a: { x: 100, y: 70 }, b: { x: 260, y: 70 }, c: { x: 100, y: 270 }, d: { x: 400, y: 470 } };

test('routePath: one segment per consecutive pair, in route order', () => {
  const segs = L.routePath({ modules: ['a', 'b', 'c', 'd'] }, pos, { dy: -2 });
  assert.deepEqual(segs.map((s) => [s.from, s.to, s.i]), [['a', 'b', 0], ['b', 'c', 1], ['c', 'd', 2]]);
  assert.ok(segs[0].d.startsWith('M100,68 C'), segs[0].d);
  assert.ok(segs[0].d.endsWith('260,68'));
  // Same-row hop bows above the row
  const ctrlY = Number(segs[0].d.split(' ')[1].split(',')[1]);
  assert.ok(ctrlY < 68);
});

test('routePath: modules without a position are skipped, neighbours joined', () => {
  const segs = L.routePath({ modules: ['a', 'zz', 'c'] }, pos);
  assert.deepEqual(segs.map((s) => [s.from, s.to, s.i]), [['a', 'c', 1]]);
  assert.deepEqual(L.routePath({ modules: ['a'] }, pos), []);
});

test('shipped routes produce a path on the real layout', () => {
  const c = JSON.parse(require('node:fs').readFileSync(new URL('../content/curriculum.json', import.meta.url)));
  const lay = L.treeLayout(c, { colW: 150, rowH: 200, padX: 90, padY: 76 });
  for (const r of L.routesOf(c)) {
    const segs = L.routePath(r, lay.pos, { dy: -2 });
    assert.equal(segs.length, r.modules.filter((id) => lay.pos[id]).length - 1);
    for (const s of segs) assert.match(s.d, /^M[\d.-]+,[\d.-]+ C/);
  }
});
