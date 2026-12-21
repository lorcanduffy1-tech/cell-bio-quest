// Round 4: skill-tree edge routing never crosses a node or its label, also with extra pharma modules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../site/js/logic.js');
const real = JSON.parse(fs.readFileSync(new URL('../content/curriculum.json', import.meta.url), 'utf8'));
const O = { colW: 156, rowH: 176, padX: 100, padY: 70 };
const BOX = { half: 62, top: 36, bottom: 96 }; // node + label footprint around (x, y), as drawn in app.js

// Sample points along the M/L/Q path and check none falls inside a node box other than its own ends.
function crossings(cur) {
  const lay = L.treeLayout(cur, O);
  const routes = L.treeRoutes(lay, { colW: O.colW, rowH: O.rowH, top: BOX.top, bottom: BOX.bottom });
  const bad = [];
  for (const r of routes) {
    const nums = r.d.match(/-?\d+(\.\d+)?/g).map(Number);
    const pts = []; for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.05) {
      const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
      for (const [id, p] of Object.entries(lay.pos)) {
        if (id === r.from || id === r.to) continue;
        if (x > p.x - BOX.half && x < p.x + BOX.half && y > p.y - BOX.top && y < p.y + BOX.bottom) bad.push(`${r.from}>${r.to} hits ${id}`);
      }
    }
  }
  return [...new Set(bad)];
}

test('treeRoutes: no edge passes through another module or its label (real curriculum)', () => {
  assert.deepEqual(crossings(real), []);
});

test('treeRoutes: still clean with three extra pharma modules', () => {
  const c = structuredClone(real);
  const ids = new Set(c.modules.map((m) => m.id));
  const pre = (xs) => xs.filter((x) => ids.has(x));
  c.modules.push(
    { id: 'zp1-test', title: 'Extra pharma 1', track: 'pharma', tier: 3, prereqs: pre(['d1-pharmacology-basics', 'x0-clinical-trial-stats']) },
    { id: 'zp2-test', title: 'Extra pharma 2', track: 'pharma', tier: 4, prereqs: pre(['zp1-test', 'd1-pharmacology-basics']) },
    { id: 'zp3-test', title: 'Extra pharma 3', track: 'pharma', tier: 5, prereqs: pre(['d3-targeted-therapy', 'zp2-test']) });
  assert.deepEqual(crossings(c), []);
  const lay = L.treeLayout(c, O);
  lay.edges.forEach((e) => assert.ok(lay.pos[e.from].y < lay.pos[e.to].y));
});
