/* Cell Bio Quest — pure logic (no DOM). Loaded as a classic script in the browser
 * (window.CBQLogic) and via require() in Node tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CBQLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PASS_MARK = 0.8;
  const MATURE_DAYS = 10; // an item whose interval is >= this counts as "strong" for mastery

  /* ---------- dates ---------- */
  // Local calendar day number (days since epoch in the user's timezone).
  function dayNumber(date) {
    const d = date instanceof Date ? date : new Date(date == null ? Date.now() : date);
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  }

  /* ---------- hashing (stable item ids) ---------- */
  function hash(str) {
    let h = 2166136261 >>> 0; // FNV-1a
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  function questionKey(q) {
    const body = q.q || '';
    const extra = q.options ? q.options.join('|') : q.items ? q.items.join('|') : q.pairs ? q.pairs.map((p) => p.join('=')).join('|') : '';
    return hash(q.type + '::' + body + '::' + extra);
  }
  function itemId(moduleId, kind, obj) {
    return moduleId + '::' + kind + '::' + (kind === 'fc' ? hash(obj.front + '::' + obj.back) : questionKey(obj));
  }

  /* ---------- answer checking ---------- */
  function normalize(s) {
    return String(s == null ? '' : s)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[.!?;,]+$/, '')
      .trim();
  }
  const squash = (s) => normalize(s).replace(/[\s\-]/g, '');
  function clozeMatches(input, accept) {
    const n = normalize(input);
    if (!n) return false;
    return (accept || []).some((a) => normalize(a) === n || squash(a) === squash(input));
  }

  // response formats:
  //  mcq: index; multi: array of indices; tf: boolean; cloze: string;
  //  order: array of ORIGINAL item indices in the learner's order; match: array where r[leftIdx] = rightIdx (original indices)
  function checkAnswer(q, response) {
    switch (q.type) {
      case 'mcq': return { correct: response === q.answer, score: response === q.answer ? 1 : 0 };
      case 'tf': return { correct: response === q.answer, score: response === q.answer ? 1 : 0 };
      case 'multi': {
        const want = new Set(q.answers);
        const got = new Set(response || []);
        let right = 0;
        q.options.forEach((_, i) => { if (want.has(i) === got.has(i)) right++; });
        const correct = right === q.options.length;
        return { correct, score: correct ? 1 : 0, partial: right / q.options.length };
      }
      case 'cloze': { const ok = clozeMatches(response, q.accept); return { correct: ok, score: ok ? 1 : 0 }; }
      case 'order': {
        const r = response || [];
        let right = 0;
        q.items.forEach((_, i) => { if (r[i] === i) right++; });
        // items with identical text are interchangeable
        const correct = r.length === q.items.length && r.every((orig, pos) => q.items[orig] === q.items[pos]);
        return { correct, score: correct ? 1 : 0, partial: right / q.items.length };
      }
      case 'match': {
        const r = response || [];
        let right = 0;
        q.pairs.forEach((p, i) => { const j = r[i]; if (j != null && q.pairs[j] && q.pairs[j][1] === p[1]) right++; });
        const correct = right === q.pairs.length;
        return { correct, score: correct ? 1 : 0, partial: right / q.pairs.length };
      }
      default: return { correct: false, score: 0 };
    }
  }
  function correctAnswerText(q) {
    switch (q.type) {
      case 'mcq': return q.options[q.answer];
      case 'multi': return q.answers.map((i) => q.options[i]).join('; ');
      case 'tf': return q.answer ? 'True' : 'False';
      case 'cloze': return q.accept[0];
      case 'order': return q.items.join(' → ');
      case 'match': return q.pairs.map((p) => p[0] + ' — ' + p[1]).join('; ');
      default: return '';
    }
  }

  /* ---------- shuffling ---------- */
  function shuffle(arr, rnd) {
    const r = rnd || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Shuffle indices 0..n-1, guaranteeing the result is not already the identity (when n > 1).
  function shuffledIndices(n, rnd) {
    const idx = Array.from({ length: n }, (_, i) => i);
    if (n < 2) return idx;
    for (let tries = 0; tries < 20; tries++) {
      const s = shuffle(idx, rnd);
      if (s.some((v, i) => v !== i)) return s;
    }
    return idx.slice(1).concat(idx[0]);
  }

  /* ---------- SM-2 style scheduler ---------- */
  // grade: 0 Again, 1 Hard, 2 Good, 3 Easy
  // New items are first reviewed one day after they were learned (not the same day: the learner
  // has just seen them in the lesson/quiz, so a same-day review is mostly short-term memory).
  function newCard(today) { return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today + 1, last: null }; }
  function schedule(card, grade, today) {
    const c = Object.assign({}, card);
    const q = [1, 3, 4, 5][grade]; // SM-2 quality
    c.ease = Math.max(1.3, +(c.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(3));
    if (grade === 0) {
      c.reps = 0;
      c.lapses = (c.lapses || 0) + 1;
      c.interval = 0; // relearn: due again today
    } else {
      c.reps += 1;
      if (c.reps === 1) c.interval = grade === 3 ? 3 : 1;
      else if (c.reps === 2) c.interval = grade === 1 ? 3 : grade === 3 ? 8 : 6;
      else {
        const mult = grade === 1 ? 1.2 : grade === 3 ? c.ease * 1.3 : c.ease;
        c.interval = Math.max(c.interval + 1, Math.round(c.interval * mult));
      }
    }
    c.due = today + c.interval;
    c.last = today;
    return c;
  }
  function isDue(card, today) { return card && card.due <= today; }

  /* ---------- unlock rules / module state ---------- */
  function moduleState(id, curriculum, contentIds, progress) {
    const m = curriculum.modules.find((x) => x.id === id);
    if (!m) return 'unknown';
    const p = (progress.modules || {})[id] || {};
    if (p.passed) return 'completed';
    const missing = missingPrereqs(id, curriculum, progress);
    if (missing.length) return contentIds.has(id) ? 'locked' : 'soon';
    if (!contentIds.has(id)) return 'soon';
    if (p.started) return 'inprogress';
    return 'available';
  }
  function missingPrereqs(id, curriculum, progress) {
    const m = curriculum.modules.find((x) => x.id === id);
    if (!m) return [];
    return (m.prereqs || []).filter((pid) => !((progress.modules || {})[pid] || {}).passed);
  }
  // Dependants that become available now that `id` is passed.
  function newlyUnlocked(id, curriculum, contentIds, progress) {
    return curriculum.modules.filter((m) => (m.prereqs || []).includes(id) && missingPrereqs(m.id, curriculum, progress).length === 0)
      .map((m) => ({ id: m.id, title: m.title, ready: contentIds.has(m.id) }));
  }

  /* ---------- mastery (0-3 crowns) ---------- */
  function mastery(moduleProgress, srsCards, today) {
    const p = moduleProgress || {};
    if (!p.passed) return 0;
    let crowns = 1;
    if ((p.bestScore || 0) >= 0.9) crowns++;
    const cards = srsCards || [];
    if (cards.length) {
      const strong = cards.filter((c) => c.interval >= MATURE_DAYS).length / cards.length;
      if (strong >= 0.8) crowns++;
    }
    return crowns;
  }
  function strength(srsCards) {
    const cards = srsCards || [];
    if (!cards.length) return 0;
    return cards.reduce((s, c) => s + Math.min(1, (c.interval || 0) / MATURE_DAYS), 0) / cards.length;
  }

  /* ---------- XP & levels ---------- */
  // Level L requires 50 * L * (L - 1) cumulative XP (L1: 0, L2: 100, L3: 300, L4: 600 ...)
  function levelFromXp(xp) {
    let L = 1;
    while (50 * (L + 1) * L <= xp) L++;
    const base = 50 * L * (L - 1);
    const next = 50 * (L + 1) * L;
    return { level: L, into: xp - base, needed: next - base, next };
  }
  function updateStreak(streak, today) {
    const s = Object.assign({ count: 0, lastDay: null, best: 0 }, streak);
    if (s.lastDay === today) return s;
    s.count = s.lastDay === today - 1 ? s.count + 1 : 1;
    s.lastDay = today;
    s.best = Math.max(s.best || 0, s.count);
    return s;
  }
  function currentStreak(streak, today) {
    if (!streak || streak.lastDay == null) return 0;
    return streak.lastDay >= today - 1 ? streak.count : 0;
  }

  /* ---------- skill-tree layout ---------- */
  // Rows follow tiers; a module whose prerequisite sits in the same tier is pushed down to a later
  // row so every prerequisite line points downwards. Within a row, order by barycentre of
  // prerequisites (fewer crossings), then track order. `tiers` gives the y of each tier's first row.
  function treeLayout(curriculum, opts) {
    const o = Object.assign({ colW: 150, rowH: 170, padX: 90, padY: 70 }, opts);
    const trackOrder = new Map(curriculum.tracks.map((t, i) => [t.id, i]));
    const byId = new Map(curriculum.modules.map((m) => [m.id, m]));
    const tierKeys = [...new Set(curriculum.modules.map((m) => m.tier || 0))].sort((a, b) => a - b);
    const rowOf = new Map();
    const tierStart = new Map();
    let next = 0;
    for (const t of tierKeys) {
      tierStart.set(t, next);
      const ms = curriculum.modules.filter((m) => (m.tier || 0) === t);
      let maxRow = next;
      // relax until stable (prereqs inside the same tier push a module down); bounded for safety
      for (let pass = 0; pass <= ms.length; pass++) {
        let changed = false;
        for (const m of ms) {
          let r = next;
          for (const pid of m.prereqs || []) {
            if (!byId.has(pid) || pid === m.id) continue;
            if (rowOf.has(pid)) r = Math.max(r, rowOf.get(pid) + 1);
          }
          if (rowOf.get(m.id) !== r) { rowOf.set(m.id, r); changed = true; }
          maxRow = Math.max(maxRow, r);
        }
        if (!changed) break;
      }
      next = maxRow + 1;
    }
    const rows = [];
    curriculum.modules.forEach((m, i) => { const r = rowOf.get(m.id); (rows[r] = rows[r] || []).push({ m, i }); });
    const maxCount = Math.max(1, ...rows.filter(Boolean).map((v) => v.length));
    const width = o.padX * 2 + (maxCount - 1) * o.colW;
    const pos = {};
    rows.forEach((items, row) => {
      if (!items) return;
      items.forEach((it) => {
        const ps = (it.m.prereqs || []).map((p) => pos[p]).filter(Boolean);
        it.bary = ps.length ? ps.reduce((sum, p) => sum + p.x, 0) / ps.length : null;
        it.track = trackOrder.has(it.m.track) ? trackOrder.get(it.m.track) : 99;
      });
      items.sort((a, b) => {
        if (a.bary != null && b.bary != null && Math.abs(a.bary - b.bary) > 1) return a.bary - b.bary;
        if (a.track !== b.track) return a.track - b.track;
        return a.i - b.i;
      });
      // Snap every row to one shared column grid (so the gaps between columns form clear vertical
      // channels for edge routing), placing each module as close to its prerequisites as order allows.
      const n = items.length, start = Math.floor((maxCount - n) / 2);
      const slot = [];
      items.forEach((it, k) => {
        const want = it.bary != null ? Math.round((it.bary - o.padX) / o.colW) : start + k;
        slot[k] = Math.max(want, k ? slot[k - 1] + 1 : 0);
      });
      for (let k = n - 1; k >= 0; k--) slot[k] = Math.min(slot[k], maxCount - n + k);
      items.forEach((it, k) => { pos[it.m.id] = { x: o.padX + slot[k] * o.colW, y: o.padY + row * o.rowH, tier: it.m.tier || 0, row }; });
    });
    const edges = [];
    curriculum.modules.forEach((m) => (m.prereqs || []).forEach((p) => { if (pos[p]) edges.push({ from: p, to: m.id }); }));
    return { pos, edges, width, height: o.padY * 2 + Math.max(0, next - 1) * o.rowH, rows: next,
      tiers: tierKeys.map((t) => ({ tier: t, y: o.padY + tierStart.get(t) * o.rowH })) };
  }

  /* ---------- skill-tree edge routing ----------
   * Orthogonal routes that never cross a node or its label: leave the source straight down into the
   * gap below its row, run sideways inside that gap, drop down the empty channel between two columns,
   * then run sideways in the gap above the target's row and drop into the target. Edges from one source
   * share a lane (they read as one bundled trunk), so a module with many dependants draws one line.
   * o: { colW, rowH, top (badge top offset above y), bottom (label bottom offset below y), r }. */
  function treeRoutes(lay, opts) {
    const o = Object.assign({ colW: 150, rowH: 170, top: 36, bottom: 92, r: 8 }, opts);
    const gapTop = o.bottom + 6, gapH = Math.max(8, o.rowH - o.top - o.bottom - 12);
    const srcs = [...new Set(lay.edges.map((e) => e.from))];
    const tgts = [...new Set(lay.edges.map((e) => e.to))];
    const LANES = 5;
    const laneY = (row, k) => lay.pos[srcs[0]].y - lay.pos[srcs[0]].row * o.rowH + row * o.rowH + gapTop + ((k % LANES) + 0.5) * gapH / LANES;
    const chOff = (k) => ((k % 5) - 2) * 4;
    const rounded = (pts) => {
      const q = pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
      let d = `M${q[0][0]},${q[0][1]}`;
      for (let i = 1; i < q.length; i++) {
        const [x, y] = q[i];
        if (i === q.length - 1) { d += ` L${x},${y}`; break; }
        const [px, py] = q[i - 1], [nx, ny] = q[i + 1];
        const r1 = Math.min(o.r, Math.hypot(x - px, y - py) / 2), r2 = Math.min(o.r, Math.hypot(nx - x, ny - y) / 2);
        const ux = Math.sign(x - px), uy = Math.sign(y - py), vx = Math.sign(nx - x), vy = Math.sign(ny - y);
        d += ` L${x - ux * r1},${y - uy * r1} Q${x},${y} ${x + vx * r2},${y + vy * r2}`;
      }
      return d;
    };
    return lay.edges.map((e) => {
      const a = lay.pos[e.from], b = lay.pos[e.to];
      const si = srcs.indexOf(e.from), ti = tgts.indexOf(e.to);
      const y0 = a.y + o.bottom, y3 = b.y - o.top;
      let pts;
      if (b.row === a.row + 1) {
        const yh = laneY(a.row, si);
        pts = a.x === b.x ? [[a.x, y0], [b.x, y3]] : [[a.x, y0], [a.x, yh], [b.x, yh], [b.x, y3]];
      } else {
        const side = a.x < b.x ? -1 : a.x > b.x ? 1 : (si % 2 ? 1 : -1);
        const cx = b.x + side * o.colW / 2 + chOff(si);
        const y1 = laneY(a.row, si), y2 = laneY(b.row - 1, ti + 2);
        pts = [[a.x, y0], [a.x, y1], [cx, y1], [cx, y2], [b.x, y2], [b.x, y3]];
      }
      return { from: e.from, to: e.to, d: rounded(pts) };
    });
  }

  /* ---------- flow (DAG) layout: longest-path layering ---------- */
  function flowLayout(nodes, edges) {
    const ids = nodes.map((n) => n.id);
    const preds = new Map(ids.map((id) => [id, []]));
    const succs = new Map(ids.map((id) => [id, []]));
    (edges || []).forEach((e) => {
      if (preds.has(e.to) && succs.has(e.from) && e.from !== e.to) { preds.get(e.to).push(e.from); succs.get(e.from).push(e.to); }
    });
    // Drop back-edges (DFS) so cycles cannot cause infinite recursion.
    const state = new Map();
    const back = new Set();
    const dfs = (u) => {
      state.set(u, 1);
      for (const v of succs.get(u)) {
        if (state.get(v) === 1) back.add(u + '>' + v);
        else if (!state.get(v)) dfs(v);
      }
      state.set(u, 2);
    };
    ids.forEach((id) => { if (!state.get(id)) dfs(id); });
    const layer = new Map();
    const getLayer = (id) => {
      if (layer.has(id)) return layer.get(id);
      layer.set(id, 0);
      let l = 0;
      for (const p of preds.get(id)) if (!back.has(p + '>' + id)) l = Math.max(l, getLayer(p) + 1);
      layer.set(id, l);
      return l;
    };
    ids.forEach(getLayer);
    // Pull pure source nodes (e.g. a drug or a tumour suppressor feeding into the middle of a pathway)
    // down to sit just above their highest successor, so their edges do not run behind other nodes.
    ids.forEach((id) => {
      const ins = preds.get(id).filter((p) => !back.has(p + '>' + id));
      const outs = succs.get(id).filter((v) => !back.has(id + '>' + v));
      if (ins.length || !outs.length) return;
      const target = Math.min(...outs.map((v) => layer.get(v))) - 1;
      if (target > layer.get(id)) layer.set(id, target);
    });
    const layers = [];
    ids.forEach((id) => { const l = layer.get(id); (layers[l] = layers[l] || []).push(id); });
    // Edges that still span more than one layer get a narrow "dummy" slot in each layer they cross,
    // so the renderer can route them through a gap instead of behind a node (Sugiyama-style).
    const dummies = {};
    const pred2 = new Map(), succ2 = new Map();
    ids.forEach((id) => { pred2.set(id, preds.get(id).slice()); succ2.set(id, succs.get(id).slice()); });
    (edges || []).forEach((e) => {
      if (!layer.has(e.from) || !layer.has(e.to) || back.has(e.from + '>' + e.to)) return;
      const a = layer.get(e.from), b = layer.get(e.to);
      if (b - a < 2) return;
      const key = e.from + '>' + e.to;
      if (dummies[key]) return;
      const chain = [];
      let prev = e.from;
      for (let l = a + 1; l < b; l++) {
        const d = '~d' + l + ':' + key;
        chain.push(d); layer.set(d, l);
        (layers[l] = layers[l] || []).push(d);
        pred2.set(d, [prev]); succ2.set(d, []);
        succ2.get(prev).push(d);
        prev = d;
      }
      succ2.get(prev).push(e.to); pred2.get(e.to).push(prev);
      dummies[key] = chain;
    });
    for (let i = 0; i < layers.length; i++) if (!layers[i]) layers[i] = [];
    // barycentre ordering: forward then backward sweep
    const order = new Map();
    layers.forEach((L) => L.forEach((id, i) => order.set(id, i)));
    const sweep = (range, neigh) => {
      for (const li of range) {
        const L = layers[li];
        const bc = new Map(L.map((id) => {
          const ns = (neigh.get(id) || []).filter((n) => layer.get(n) !== li);
          return [id, ns.length ? ns.reduce((s, n) => s + order.get(n), 0) / ns.length : order.get(id)];
        }));
        L.sort((a, b) => bc.get(a) - bc.get(b));
        L.forEach((id, i) => order.set(id, i));
      }
    };
    sweep([...layers.keys()].slice(1), pred2);
    sweep([...layers.keys()].reverse().slice(1), succ2);
    sweep([...layers.keys()].slice(1), pred2);
    return { layers, layerOf: layer, back, dummies, isDummy: (id) => String(id).startsWith('~d') };
  }

  /* ---------- search ---------- */
  function stripMd(s) { return String(s || '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim(); }
  function buildSearchIndex(content) {
    const out = [];
    for (const m of Object.values(content.modules || {})) {
      (m.lessons || []).forEach((l, li) => {
        l.blocks.forEach((b) => {
          let text = '';
          if (b.md) text = b.md;
          else if (b.type === 'visual' && b.visual) {
            const v = b.visual;
            text = [v.title, v.caption, ...(v.steps || []).map((s) => s.label + ' ' + s.detail), ...(v.nodes || []).map((n) => n.label + ' ' + (n.detail || '')),
              ...(v.stages || []).map((s) => s.label + ' ' + s.detail), ...(v.events || []).map((e) => e.year + ' ' + e.label + ' ' + (e.detail || '')),
              ...(v.items || []).map((i) => i.label + ' ' + (i.detail || '')), ...(v.rows || []).map((r) => r.join(' '))].filter(Boolean).join(' · ');
          }
          if (text) out.push({ kind: 'lesson', moduleId: m.id, moduleTitle: m.title, lesson: li, lessonTitle: l.title, text: stripMd(text) });
        });
      });
      (m.flashcards || []).forEach((f) => out.push({ kind: 'flashcard', moduleId: m.id, moduleTitle: m.title, text: stripMd(f.front + ' — ' + f.back), front: f.front, back: f.back }));
    }
    return out;
  }
  function search(index, query, limit) {
    const terms = normalize(query).split(' ').filter((t) => t.length > 1);
    if (!terms.length) return [];
    const res = [];
    for (const e of index) {
      const t = e.text.toLowerCase();
      if (!terms.every((x) => t.includes(x))) continue;
      let score = 0;
      terms.forEach((x) => { score += (t.split(x).length - 1); if (e.moduleTitle.toLowerCase().includes(x)) score += 2; });
      const first = Math.min(...terms.map((x) => t.indexOf(x)));
      const start = Math.max(0, first - 60);
      const snippet = (start > 0 ? '…' : '') + e.text.slice(start, start + 200) + (start + 200 < e.text.length ? '…' : '');
      res.push(Object.assign({}, e, { score, snippet, terms }));
    }
    res.sort((a, b) => b.score - a.score);
    return res.slice(0, limit || 50);
  }

  /* ---------- markdown subset tokenizer (render happens in the DOM layer) ---------- */
  // Returns [{type:'p'|'ul'|'ol', lines:[[inline tokens]] }] — inline tokens {t:'text'|'b'|'i'|'code'|'br', v}
  function parseInline(s) {
    const out = [];
    const re = /(`[^`]+`)|(\*\*[^*]+?\*\*)|(__[^_]+?__)|(\*[^*\s][^*]*?\*)|(_[^_\s][^_]*?_)/g;
    let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) out.push({ t: 'text', v: s.slice(last, m.index) });
      const tok = m[0];
      if (m[1]) out.push({ t: 'code', v: tok.slice(1, -1) });
      else if (m[2] || m[3]) out.push({ t: 'b', v: parseInline(tok.slice(2, -2)) });
      else out.push({ t: 'i', v: parseInline(tok.slice(1, -1)) });
      last = m.index + tok.length;
    }
    if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
    return out;
  }
  function parseMarkdown(md) {
    const blocks = [];
    const paras = String(md || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/);
    for (const para of paras) {
      const lines = para.split('\n').filter((l) => l.trim() !== '');
      if (!lines.length) continue;
      let cur = null;
      for (const line of lines) {
        const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
        const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
        const type = ul ? 'ul' : ol ? 'ol' : 'p';
        const text = ul ? ul[1] : ol ? ol[1] : line;
        if (!cur || cur.type !== type) { cur = { type, lines: [] }; blocks.push(cur); }
        cur.lines.push(parseInline(text));
      }
    }
    return blocks;
  }

  /* ---------- achievements ---------- */
  const ACHIEVEMENTS = [
    { id: 'first-lesson', name: 'First steps', desc: 'Complete your first lesson', icon: '👣' },
    { id: 'first-module', name: 'Module master', desc: 'Pass your first module quiz', icon: '🏆' },
    { id: 'perfect', name: 'Flawless', desc: 'Score 100% on a module quiz', icon: '💎' },
    { id: 'streak-3', name: 'Warming up', desc: 'Reach a 3-day streak', icon: '🔥' },
    { id: 'streak-5', name: 'On fire', desc: 'Reach a 5-day streak', icon: '🌋' },
    { id: 'streak-30', name: 'Unstoppable', desc: 'Reach a 30-day streak', icon: '☄️' },
    { id: 'review-50', name: 'Memory athlete', desc: 'Complete 50 spaced reviews', icon: '🧠' },
    { id: 'goal', name: 'Goal getter', desc: 'Hit your daily XP goal', icon: '🎯' },
    { id: 'track', name: 'Trailblazer', desc: 'Finish every module in a track', icon: '🗺️' },
    { id: 'five-modules', name: 'Polymath', desc: 'Pass 5 modules', icon: '📚' },
    { id: 'level-5', name: 'Level 5', desc: 'Reach level 5', icon: '⭐' },
    { id: 'crowns', name: 'Crowned', desc: 'Earn 3 crowns on a module', icon: '👑' },
  ];
  // Returns ids of achievements whose conditions are met. `ctx` is computed by the app.
  function earnedAchievements(ctx) {
    const e = [];
    if (ctx.lessonsDone >= 1) e.push('first-lesson');
    if (ctx.modulesPassed >= 1) e.push('first-module');
    if (ctx.perfect) e.push('perfect');
    if (ctx.bestStreak >= 3) e.push('streak-3');
    if (ctx.bestStreak >= 5) e.push('streak-5');
    if (ctx.bestStreak >= 30) e.push('streak-30');
    if (ctx.reviews >= 50) e.push('review-50');
    if (ctx.goalHit) e.push('goal');
    if (ctx.trackDone) e.push('track');
    if (ctx.modulesPassed >= 5) e.push('five-modules');
    if (ctx.level >= 5) e.push('level-5');
    if (ctx.maxCrowns >= 3) e.push('crowns');
    return e;
  }
  // A track counts as finished only when it has content for every module and all are passed.
  function finishedTracks(curriculum, contentIds, progress) {
    return curriculum.tracks.filter((t) => {
      const ms = curriculum.modules.filter((m) => m.track === t.id && !m.fixture);
      return ms.length > 0 && ms.every((m) => contentIds.has(m.id) && ((progress.modules || {})[m.id] || {}).passed);
    }).map((t) => t.id);
  }

  // Return a copy of an mcq/multi question with its options in a new order and the answer
  // indices remapped. Options that refer to their neighbours ("all of the above") stay put.
  const POSITIONAL = /\b(above|below|both|none of|all of|neither)\b/i;
  function permuteOptions(q, rnd) {
    if (!q || (q.type !== 'mcq' && q.type !== 'multi') || !Array.isArray(q.options)) return q;
    if (q.options.some((o) => POSITIONAL.test(String(o)))) return q;
    const perm = shuffle(q.options.map((_, i) => i), rnd); // perm[newIndex] = oldIndex
    const newOf = {}; perm.forEach((oldI, newI) => { newOf[oldI] = newI; });
    const out = Object.assign({}, q, { options: perm.map((i) => q.options[i]) });
    if (q.type === 'mcq') out.answer = newOf[q.answer];
    else out.answers = q.answers.map((a) => newOf[a]).sort((a, b) => a - b);
    return out;
  }


  /* ---------- flow diagram helpers: walk-through order and "what if" effects ---------- */
  // Reading order for a pathway walk-through: by layer, then left-to-right (dummies excluded).
  function flowWalkOrder(layout) {
    return layout.layers.flat().filter((id) => !layout.isDummy(id));
  }
  const POSITIVE = new Set(['activates', 'converts', 'leads', undefined, '']);
  // Drug/inhibitor nodes that can be switched in "what if" mode: those with an `inhibits` edge.
  function flowToggleable(nodes, edges) {
    return nodes.filter((n) => (n.group === 'drug' || n.group === 'inhibitor') && (edges || []).some((e) => e.from === n.id && e.type === 'inhibits'));
  }
  // toggles: { nodeId: true }. A toggled `drug` node is ADDED: its `inhibits` edges lower their
  // targets. A toggled `inhibitor` node (e.g. a tumour suppressor such as PTEN) is LOST: its
  // `inhibits` edges no longer act, so their targets rise. Changes then propagate along the arrows
  // actually drawn: activates/converts/leads keep the direction, inhibits flips it. This is a
  // signed-graph teaching simplification (no feedback, dose or bypass routes).
  // Returns Map nodeId -> 'down' | 'up' | 'mixed', plus toggled nodes as 'on' (drug) / 'lost'.
  function flowEffects(nodes, edges, toggles) {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const out = new Map();
    const why = new Map(); // nodeId -> { from, type, dir, fromState } (first cause found, breadth-first)
    const marks = new Map();
    const add = (id, dir) => { if (!marks.has(id)) marks.set(id, new Set()); const st = marks.get(id); if (st.has(dir)) return false; st.add(dir); return true; };
    const flip = (d) => (d === 'up' ? 'down' : 'up');
    // Edges tagged `feedback: true` close a loop back up the pathway. Following them in a signed
    // graph makes every node "mixed", so they are left out here and reported separately.
    const live = (edges || []).filter((e) => !e.feedback);
    const queue = [];
    Object.keys(toggles || {}).forEach((id) => { if (toggles[id] && byId.has(id)) out.set(id, byId.get(id).group === 'drug' ? 'on' : 'lost'); });
    out.forEach((state, id) => {
      live.filter((e) => e.from === id && e.type === 'inhibits' && !out.has(e.to)).forEach((e) => {
        const dir = state === 'on' ? 'down' : 'up';
        if (!why.has(e.to)) why.set(e.to, { from: id, type: e.type, dir, fromState: state });
        if (add(e.to, dir)) queue.push([e.to, dir]);
      });
    });
    while (queue.length) {
      const [id, dir] = queue.shift();
      live.filter((e) => e.from === id && !out.has(e.to)).forEach((e) => {
        const d = e.type === 'inhibits' ? flip(dir) : POSITIVE.has(e.type) ? dir : null;
        if (!d) return;
        if (!why.has(e.to)) why.set(e.to, { from: id, type: e.type, dir: d, fromState: dir });
        if (add(e.to, d)) queue.push([e.to, d]);
      });
    }
    marks.forEach((set, id) => out.set(id, set.size > 1 ? 'mixed' : [...set][0]));
    out.why = why;
    out.feedback = (edges || []).filter((e) => e.feedback && (marks.has(e.from) || out.has(e.from)));
    return out;
  }
  // Plain-English reason for one node's change, e.g. "blocked by venetoclax" or
  // "its inhibitor BCL-2 is down". labelOf: id -> display label.
  function flowWhy(fx, id, labelOf) {
    const w = fx.why && fx.why.get(id);
    const st = fx.get(id);
    if (!w) return '';
    const from = labelOf(w.from);
    if (w.fromState === 'on') return `blocked by ${from}`;
    if (w.fromState === 'lost') return `no longer held back by ${from}`;
    const moved = w.fromState === 'up' ? 'up' : 'down';
    const base = w.type === 'inhibits' ? `its inhibitor ${from} is ${moved}` : `${from} is ${moved} and ${w.type === 'converts' ? 'feeds into it' : w.type === 'leads' ? 'leads to it' : 'activates it'}`;
    return st === 'mixed' ? base + ', but another route pushes the other way' : base;
  }

  /* ---------- boss-quiz draw: fresh questions on a retry ---------- */
  // pool: [{ key, fromQuiz }]; last: { seen: [key], wrong: [key] } from the previous attempt.
  // Returns n keys. Missed questions come back (up to a third of the slots, reshuffled by the
  // caller), then questions NOT seen last time (boss-quiz items before lesson checks), and only
  // then questions seen last time. rnd: optional seeded random.
  function quizDraw(pool, n, last, rnd) {
    const seen = new Set((last && last.seen) || []);
    const wrong = new Set((last && last.wrong) || []);
    const sh = (a) => shuffle(a, rnd);
    const missed = sh(pool.filter((p) => wrong.has(p.key)));
    const fresh = pool.filter((p) => !seen.has(p.key) && !wrong.has(p.key));
    const freshQ = sh(fresh.filter((p) => p.fromQuiz)), freshC = sh(fresh.filter((p) => !p.fromQuiz));
    const seenOK = pool.filter((p) => seen.has(p.key) && !wrong.has(p.key));
    const seenQ = sh(seenOK.filter((p) => p.fromQuiz)), seenC = sh(seenOK.filter((p) => !p.fromQuiz));
    const size = Math.min(n, pool.length);
    const capMissed = last && last.seen && last.seen.length ? Math.max(1, Math.round(size / 3)) : size;
    const out = missed.slice(0, capMissed);
    for (const p of freshQ.concat(freshC, seenQ, seenC, missed.slice(capMissed))) { if (out.length >= size) break; if (!out.includes(p)) out.push(p); }
    return sh(out).map((p) => p.key);
  }

  /* ---------- interleaved mixed review across modules ---------- */
  // groups: { moduleId: [itemKey] }. Round-robin across shuffled modules so consecutive questions
  // come from different modules (interleaving). Returns up to n keys.
  function mixedDraw(groups, n, rnd) {
    const mods = shuffle(Object.keys(groups).filter((k) => (groups[k] || []).length), rnd);
    const qs = Object.fromEntries(mods.map((m) => [m, shuffle(groups[m], rnd)]));
    const out = [];
    for (let round = 0; out.length < n; round++) {
      let any = false;
      for (const m of mods) { if (out.length >= n) break; if (qs[m][round] != null) { out.push(qs[m][round]); any = true; } }
      if (!any) break;
    }
    return out;
  }

  /* ---------- axis ticks with round numbers ---------- */
  function niceStep(raw) {
    const e = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }
  // Round-number ticks from 0 covering max: niceTicks(12.4) -> { step: 5, ticks: [0,5,10,15] }.
  function niceTicks(max, target) {
    if (!(max > 0)) return { step: 1, ticks: [0, 1] };
    const step = niceStep(max / (target || 4));
    const ticks = [];
    for (let v = 0; v < max + step * 0.999; v += step) ticks.push(+v.toPrecision(12));
    return { step, ticks };
  }

  /* ---------- Kaplan–Meier (illustrative, simulated data) ---------- */
  // Deterministic pseudo-random generator so the simulated trial is the same every time.
  function seeded(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  // Simulate one arm: exponential event times with the given median, random drop-out and an
  // administrative cut-off. Common random numbers (same seed) make a lower HR stretch the same
  // patients' times, so the curves separate smoothly as the slider moves.
  function simulateArm(opts) {
    const o = Object.assign({ n: 60, median: 12, hr: 1, followUp: 36, dropMedian: 80, seed: 7 }, opts);
    const rnd = seeded(o.seed);
    const lam = (Math.LN2 / o.median) * o.hr, lamC = Math.LN2 / o.dropMedian;
    const pts = [];
    for (let i = 0; i < o.n; i++) {
      const T = -Math.log(1 - rnd()) / lam, Cd = -Math.log(1 - rnd()) / lamC;
      const t = Math.min(T, Cd, o.followUp);
      pts.push({ t: +t.toFixed(3), event: T <= Math.min(Cd, o.followUp) });
    }
    return pts.sort((a, b) => a.t - b.t);
  }
  // Kaplan–Meier product-limit estimate. pts: [{t, event}]. Returns steps [{t, s}] (s just after t),
  // censor marks [{t, s}], the median (first t with s <= 0.5, or null) and atRisk(t).
  function kaplanMeier(pts) {
    const data = pts.slice().sort((a, b) => a.t - b.t || (b.event ? 1 : 0) - (a.event ? 1 : 0));
    let s = 1, nRisk = data.length, median = null;
    const steps = [{ t: 0, s: 1 }], censored = [];
    for (let i = 0; i < data.length;) {
      const t = data[i].t;
      let d = 0, c = 0;
      while (i < data.length && data[i].t === t) { if (data[i].event) d++; else c++; i++; }
      if (d) { s *= 1 - d / nRisk; steps.push({ t, s }); if (median == null && s <= 0.5) median = t; }
      for (let k = 0; k < c; k++) censored.push({ t, s });
      nRisk -= d + c;
    }
    const atRisk = (t) => data.filter((p) => p.t >= t).length;
    const survAt = (t) => { let v = 1; for (const st of steps) { if (st.t <= t) v = st.s; else break; } return v; };
    return { steps, censored, median, atRisk, survAt, events: data.filter((p) => p.event).length };
  }

  /* ---------- glossary term matching ---------- */
  // A term is matched case-sensitively when it looks like an acronym/symbol: it has an upper-case
  // letter after the first character (PCNA, PI3K, mTOR, BCL-2) or is 3 characters or shorter (Km, p53).
  function isCaseSensitiveTerm(t) { return /\S[A-Z]/.test(t) || t.length <= 3; }
  const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // glossary: [{ term, aliases[], definition, module }] -> matcher used by glossarySegments().
  function buildGlossaryMatcher(glossary) {
    const forms = []; // { form, lower, entry, cs }
    (glossary || []).forEach((entry, idx) => {
      if (!entry || typeof entry.term !== 'string') return;
      [entry.term].concat(Array.isArray(entry.aliases) ? entry.aliases : []).forEach((f) => {
        const form = String(f || '').trim();
        if (form.length < 2) return;
        forms.push({ form, lower: form.toLowerCase(), entry, idx, cs: isCaseSensitiveTerm(form) });
      });
    });
    if (!forms.length) return null;
    forms.sort((a, b) => b.form.length - a.form.length);
    const byLower = new Map();
    forms.forEach((f) => { if (!byLower.has(f.lower)) byLower.set(f.lower, []); byLower.get(f.lower).push(f); });
    const alt = [...byLower.keys()].map(escRe).join('|');
    // Whole words only; an optional plural "s"/"es" is allowed (CDKs, kinases).
    const re = new RegExp('(?<![\\p{L}\\p{N}])(?:' + alt + ')(?:e?s)?(?![\\p{L}\\p{N}])', 'giu');
    return { re, byLower, size: forms.length };
  }
  // Split text into [{t:'text', v}] / [{t:'term', v, entry}] segments, marking only the first
  // occurrence of each glossary entry (tracked in `seen`, a Set shared across a card).
  function glossarySegments(text, matcher, seen) {
    const s = String(text || '');
    if (!matcher || !s) return [{ t: 'text', v: s }];
    const out = [];
    let last = 0, m;
    matcher.re.lastIndex = 0;
    while ((m = matcher.re.exec(s))) {
      const word = m[0];
      const lw = word.toLowerCase();
      const cands = matcher.byLower.get(lw) || matcher.byLower.get(lw.replace(/es$/, '')) || matcher.byLower.get(lw.replace(/s$/, '')) || [];
      const hit = cands.find((f) => !f.cs || word.startsWith(f.form));
      if (!hit) { matcher.re.lastIndex = m.index + 1; continue; }
      if (seen && seen.has(hit.entry)) continue;
      if (seen) seen.add(hit.entry);
      if (m.index > last) out.push({ t: 'text', v: s.slice(last, m.index) });
      out.push({ t: 'term', v: word, entry: hit.entry });
      last = m.index + word.length;
    }
    if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
    return out.length ? out : [{ t: 'text', v: s }];
  }
  // Group glossary entries A–Z (non-letters under '#'), sorted case-insensitively.
  function glossaryIndex(glossary) {
    const groups = new Map();
    (glossary || []).filter((g) => g && g.term).slice().sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
      .forEach((g) => { const c = g.term.trim().charAt(0).toUpperCase(); const k = /[A-Z]/.test(c) ? c : '#'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(g); });
    return [...groups.entries()].sort((a, b) => (a[0] === '#' ? -1 : b[0] === '#' ? 1 : a[0].localeCompare(b[0])));
  }

  /* ---------- "what next" recommendation ---------- */
  // Recommends the module to work on next: the most recently touched unfinished module, otherwise
  // the first available one in curriculum (tier) order. Returns { id, reason } or null.
  function recommendNext(curriculum, contentIds, progress) {
    const p = progress || {};
    const last = p.last && p.last.module;
    if (last && contentIds.has(last) && moduleState(last, curriculum, contentIds, p) === 'inprogress') return { id: last, reason: 'continue' };
    const ordered = curriculum.modules.slice().sort((a, b) => (a.tier || 0) - (b.tier || 0));
    const inprog = ordered.find((m) => moduleState(m.id, curriculum, contentIds, p) === 'inprogress');
    if (inprog) return { id: inprog.id, reason: 'continue' };
    const avail = ordered.find((m) => moduleState(m.id, curriculum, contentIds, p) === 'available');
    return avail ? { id: avail.id, reason: 'start' } : null;
  }

  /* ---------- learning routes: curated ordered paths through the tree ---------- */
  // Sanitises curriculum.routes (tolerates absence): drops unknown module ids and malformed routes.
  function routesOf(curriculum) {
    const known = new Set((curriculum.modules || []).map((m) => m.id));
    return (Array.isArray(curriculum.routes) ? curriculum.routes : [])
      .filter((r) => r && typeof r.id === 'string' && Array.isArray(r.modules))
      .map((r) => Object.assign({}, r, { name: r.name || r.id, modules: r.modules.filter((id) => known.has(id)) }))
      .filter((r) => r.modules.length);
  }
  // Problems with curriculum.routes: unknown ids, duplicates, and prerequisites that come later in the route.
  function routeProblems(curriculum) {
    const errs = [];
    if (curriculum.routes === undefined) return errs;
    if (!Array.isArray(curriculum.routes)) return ['routes must be an array'];
    const byId = new Map((curriculum.modules || []).map((m) => [m.id, m]));
    const seenRoute = new Set();
    curriculum.routes.forEach((r, i) => {
      const w = `route ${r && r.id ? '"' + r.id + '"' : i + 1}`;
      if (!r || typeof r !== 'object') return errs.push(`${w}: not an object`);
      if (typeof r.id !== 'string' || !r.id.trim()) errs.push(`${w}: missing id`);
      else if (seenRoute.has(r.id)) errs.push(`${w}: duplicate route id`); else seenRoute.add(r.id);
      if (typeof r.name !== 'string' || !r.name.trim()) errs.push(`${w}: missing name`);
      if (!Array.isArray(r.modules) || !r.modules.length) return errs.push(`${w}: modules must be a non-empty array`);
      const at = new Map();
      r.modules.forEach((id, k) => {
        if (!byId.has(id)) errs.push(`${w}: module "${id}" not in curriculum`);
        else if (at.has(id)) errs.push(`${w}: module "${id}" listed twice`);
        else at.set(id, k);
      });
      r.modules.forEach((id, k) => {
        const m = byId.get(id);
        (m && m.prereqs || []).forEach((pid) => { if (at.has(pid) && at.get(pid) > k) errs.push(`${w}: "${id}" comes before its prerequisite "${pid}"`); });
      });
    });
    return errs;
  }
  /* Route path through the tree: one curve per consecutive pair of route modules (badge centre to
   * badge centre). pos: lay.pos; opts.dy: offset from pos.y to the badge centre. Modules without a
   * position are skipped (the path joins the neighbours either side). Returns [{ from, to, i, d }],
   * where i is the 0-based index of the segment's target step minus one. */
  function routePath(route, pos, opts) {
    const dy = (opts && opts.dy) || 0;
    const pts = route.modules.map((id, k) => ({ id, k, p: pos[id] })).filter((q) => q.p);
    const out = [];
    const r1 = (v) => Math.round(v * 10) / 10;
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], b = pts[j];
      const x1 = a.p.x, y1 = a.p.y + dy, x2 = b.p.x, y2 = b.p.y + dy;
      let d;
      if (Math.abs(y2 - y1) < 10) {
        // Same row: an arc that bows above the row, higher for longer hops.
        const lift = 46 + Math.min(70, Math.abs(x2 - x1) * 0.12);
        d = `M${r1(x1)},${r1(y1)} C${r1(x1)},${r1(y1 - lift)} ${r1(x2)},${r1(y2 - lift)} ${r1(x2)},${r1(y2)}`;
      } else {
        const m = (y2 - y1) / 2;
        d = `M${r1(x1)},${r1(y1)} C${r1(x1)},${r1(y1 + m)} ${r1(x2)},${r1(y2 - m)} ${r1(x2)},${r1(y2)}`;
      }
      out.push({ from: a.id, to: b.id, i: b.k - 1, d });
    }
    return out;
  }
  // First module on the route not yet passed (with its state and any unmet prerequisites), or null when done.
  function routeNext(route, curriculum, contentIds, p) {
    const pm = p.modules || {};
    const done = route.modules.filter((id) => (pm[id] || {}).passed).length;
    const id = route.modules.find((x) => !(pm[x] || {}).passed);
    if (!id) return { id: null, done, total: route.modules.length };
    return { id, index: route.modules.indexOf(id), done, total: route.modules.length, state: moduleState(id, curriculum, contentIds, p), missing: missingPrereqs(id, curriculum, p) };
  }

  /* ---------- math helpers for bespoke diagrams ---------- */
  const michaelisMenten = (S, Vmax, Km, I, Ki) => (Vmax * S) / (Km * (1 + (I || 0) / (Ki || 1)) + S);
  const hill = (C, EC50, Emax, n, E0) => (E0 || 0) + (Emax * Math.pow(C, n)) / (Math.pow(EC50, n) + Math.pow(C, n));

  return {
    PASS_MARK, MATURE_DAYS, dayNumber, hash, itemId, questionKey, normalize, clozeMatches, checkAnswer, correctAnswerText,
    shuffle, shuffledIndices, permuteOptions, newCard, schedule, isDue, moduleState, missingPrereqs, newlyUnlocked, mastery, strength,
    levelFromXp, updateStreak, currentStreak, treeLayout, treeRoutes, flowLayout, buildSearchIndex, search, parseMarkdown, parseInline,
    ACHIEVEMENTS, earnedAchievements, finishedTracks, michaelisMenten, hill,
    flowWalkOrder, flowEffects, flowWhy, flowToggleable, quizDraw, mixedDraw, niceTicks, seeded, simulateArm, kaplanMeier, isCaseSensitiveTerm, buildGlossaryMatcher, glossarySegments, glossaryIndex, recommendNext, routesOf, routeProblems, routeNext, routePath,
  };
});
