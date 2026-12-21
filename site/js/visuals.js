/* Generic visual renderers: steps, flow, cycle, compare, timeline, scale (+ dispatch to bespoke diagrams). */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const L = window.CBQLogic;
  const { h, s, md, clear, citeChips, reducedMotion } = CBQ;

  // Timers registered here are cleared on every route change (see app.js).
  const timers = new Set();
  CBQ.registerTimer = (id) => { timers.add(id); return id; };
  CBQ.registerCleanup = (fn) => { timers.add(fn); return fn; };
  CBQ.clearTimers = () => {
    timers.forEach((t) => { if (typeof t === 'function') { try { t(); } catch (e) { /* ignore */ } } else { clearInterval(t); clearTimeout(t); cancelAnimationFrame(t); } });
    timers.clear();
  };
  // requestAnimationFrame loop that stops itself on navigation / when element leaves the DOM.
  CBQ.animate = (el, fn) => {
    let stopped = false;
    let start = null;
    const loop = (t) => {
      if (stopped || !document.contains(el)) return;
      if (start == null) start = t;
      fn((t - start) / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    CBQ.registerCleanup(() => { stopped = true; });
    return () => { stopped = true; };
  };

  const fmtNum = (v) => {
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e5 || a < 1e-2) {
      const e = Math.floor(Math.log10(a));
      const m = v / Math.pow(10, e);
      const sup = String(e).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
      return (Math.abs(m - 1) < 1e-9 ? '' : +m.toFixed(2) + ' × ') + '10' + sup;
    }
    return String(+v.toPrecision(4)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  CBQ.fmtNum = fmtNum;

  function figure(v, cls, body, sources, cite) {
    return h('figure', { class: 'visual ' + cls },
      v.title ? h('figcaption', { class: 'visual-title' }, v.title, citeChips(cite, sources)) : null,
      body,
      v.caption ? h('p', { class: 'visual-caption' }, md(v.caption, { inline: true }), v.title ? null : citeChips(cite, sources)) : null,
      !v.title && !v.caption && cite && cite.length ? h('p', { class: 'visual-caption' }, 'Sources ', citeChips(cite, sources)) : null);
  }

  /* ---------- steps ---------- */
  function steps(v) {
    const n = v.steps.length;
    let i = 0, timer = null;
    const dots = h('ol', { class: 'steps-dots' });
    const panel = h('div', { class: 'steps-panel', 'aria-live': 'polite' });
    const prev = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': 'Previous step' }, '← Prev');
    const next = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': 'Next step' }, 'Next →');
    const play = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-pressed': 'false' }, '▶ Play');
    const btns = v.steps.map((st, k) => {
      const b = h('button', { type: 'button', class: 'step-dot', 'aria-label': `Step ${k + 1}: ${st.label}`, onclick: () => { stop(); go(k); } }, String(k + 1));
      dots.appendChild(h('li', null, b, h('span', { class: 'step-dot-label' }, st.label)));
      return b;
    });
    function go(k) {
      i = (k + n) % n;
      btns.forEach((b, j) => { b.classList.toggle('active', j === i); b.classList.toggle('past', j < i); b.setAttribute('aria-current', j === i ? 'step' : 'false'); });
      clear(panel);
      panel.appendChild(h('div', { class: 'steps-card' + (reducedMotion() ? '' : ' anim-in') },
        h('div', { class: 'steps-count' }, `Step ${i + 1} of ${n}`),
        h('h4', null, v.steps[i].label), md(v.steps[i].detail || '')));
      prev.disabled = i === 0 && !timer;
      next.disabled = i === n - 1 && !timer;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } play.textContent = '▶ Play'; play.setAttribute('aria-pressed', 'false'); go(i); }
    prev.addEventListener('click', () => { stop(); go(i - 1); });
    next.addEventListener('click', () => { stop(); go(i + 1); });
    play.addEventListener('click', () => {
      if (timer) return stop();
      if (i === n - 1) go(0);
      play.textContent = '❚❚ Pause'; play.setAttribute('aria-pressed', 'true');
      timer = CBQ.registerTimer(setInterval(() => { if (i === n - 1) stop(); else go(i + 1); }, 3500));
    });
    go(0);
    return h('div', { class: 'steps' }, dots, panel, h('div', { class: 'visual-controls' }, prev, play, next));
  }

  /* ---------- flow ---------- */
  const GROUPS = ['ligand', 'receptor', 'kinase', 'tf', 'drug', 'metabolite', 'process', 'outcome', 'inhibitor'];
  function wrapText(label, max) {
    const words = String(label).split(/\s+/);
    const lines = [''];
    words.forEach((w) => { const cur = lines[lines.length - 1]; if ((cur + ' ' + w).trim().length > max && cur) lines.push(w); else lines[lines.length - 1] = (cur + ' ' + w).trim(); });
    return lines.slice(0, 3);
  }
  // Element.append(null) would insert the text "null" — skip empty children.
  const append = (el, ...kids) => { kids.forEach((k) => { if (k != null && k !== false) el.append(k); }); return el; };
  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  let flowUid = 0;
  function flow(v) {
    const fid = 'f' + ++flowUid;
    const edges = (v.edges || []).filter((e) => v.nodes.some((n) => n.id === e.from) && v.nodes.some((n) => n.id === e.to));
    const lay = L.flowLayout(v.nodes, edges);
    const { layers, layerOf, back, dummies, isDummy } = lay;
    const NW = 150, NH = 50, DW = 26, GX = 24, GY = 74, PAD = 24;
    const wOf = (id) => (isDummy(id) ? DW : NW);
    const rowW = (ids) => ids.reduce((s2, id) => s2 + wOf(id), 0) + Math.max(0, ids.length - 1) * GX;
    const hasBack = edges.some((e) => back.has(e.from + '>' + e.to) || layerOf.get(e.to) <= layerOf.get(e.from));
    const W = Math.max(Math.max(...layers.map(rowW)) + PAD * 2 + (hasBack ? 90 : 0), 340);
    const H = layers.length * (NH + GY) - GY + PAD * 2;
    const pos = {};
    layers.forEach((ids, li) => {
      let x = (W - (hasBack ? 90 : 0) - rowW(ids)) / 2;
      ids.forEach((id) => { pos[id] = { x, y: PAD + li * (NH + GY), w: wOf(id) }; x += wOf(id) + GX; });
    });
    const byId = Object.fromEntries(v.nodes.map((n) => [n.id, n]));
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'flow-svg', role: 'group', 'aria-label': (v.title || 'Pathway diagram') + '. Select a node for details.', style: `max-width:${W}px` });
    svg.appendChild(s('defs', null,
      s('marker', { id: fid + '-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })),
      s('marker', { id: fid + '-conv', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto' }, s('path', { d: 'M0,1 L10,5 L0,9 L3,5 z', class: 'mk-conv' })),
      s('marker', { id: fid + '-bar', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 9, markerHeight: 9, orient: 'auto' }, s('path', { d: 'M5,0 L5,10', class: 'mk-bar' }))));
    const gEdges = s('g', { class: 'edges' });
    const gLabels = s('g', { class: 'edge-labels' });
    const types = new Set();
    // Node rectangles (real nodes only) — edge labels must never sit on top of these.
    const blocked = v.nodes.map((n) => ({ x: pos[n.id].x - 4, y: pos[n.id].y - 4, w: NW + 8, h: NH + 8 }));
    const curve = (x1, y1, x2, y2) => { const c = (y2 - y1) / 2; return `C${x1},${y1 + c} ${x2},${y2 - c} ${x2},${y2}`; };
    const edgeEls = [];
    // Spread the ports of several forward edges on one node across its width, ordered by the x of
    // the other end, so arrows into the same node do not pile up on a single point.
    const isFwd = (e) => !(back.has(e.from + '>' + e.to) || layerOf.get(e.to) <= layerOf.get(e.from));
    const firstHop = (e) => { const d = dummies[e.from + '>' + e.to]; return d && d.length ? d : null; };
    const otherX = (e, end) => { const d = firstHop(e); const id = end === 'in' ? (d ? d[d.length - 1] : e.from) : (d ? d[0] : e.to); return pos[id].x + pos[id].w / 2; };
    const port = {};
    v.nodes.forEach((n) => {
      [['in', edges.filter((e) => e.to === n.id && isFwd(e))], ['out', edges.filter((e) => e.from === n.id && isFwd(e))]].forEach(([end, list]) => {
        list.slice().sort((a, b) => otherX(a, end) - otherX(b, end)).forEach((e, k) => {
          const span = Math.min(NW - 40, 28 * (list.length - 1));
          port[end + ':' + e.from + '>' + e.to] = pos[n.id].x + NW / 2 + (list.length > 1 ? -span / 2 + (span * k) / (list.length - 1) : 0);
        });
      });
    });
    edges.forEach((e) => {
      const a = pos[e.from], b = pos[e.to];
      const type = ['activates', 'inhibits', 'converts', 'leads'].includes(e.type) ? e.type : 'activates';
      types.add(type);
      let d, mx, my;
      const key = e.from + '>' + e.to;
      if (back.has(key) || layerOf.get(e.to) <= layerOf.get(e.from)) {
        const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x + NW, y2 = b.y + NH / 2;
        const bulge = Math.max(x1, x2) + 60;
        d = `M${x1},${y1} C${bulge},${y1} ${bulge},${y2} ${x2 + 4},${y2}`;
        mx = bulge - 15; my = (y1 + y2) / 2;
      } else {
        const x1 = port['out:' + key], y1 = a.y + NH, x2 = port['in:' + key], y2 = b.y - (type === 'inhibits' ? 3 : 2);
        const via = (dummies[key] || []).map((id) => pos[id]);
        d = `M${x1},${y1}`;
        let px = x1, py = y1;
        via.forEach((p) => { const cx = p.x + DW / 2; d += ' ' + curve(px, py, cx, p.y) + ` L${cx},${p.y + NH}`; px = cx; py = p.y + NH; });
        d += ' ' + curve(px, py, x2, y2);
        const nx = via.length ? via[0].x + DW / 2 : x2, ny = via.length ? via[0].y : y2;
        mx = (x1 + nx) / 2; my = (y1 + ny) / 2;
      }
      const marker = type === 'inhibits' ? `url(#${fid}-bar)` : type === 'converts' ? `url(#${fid}-conv)` : `url(#${fid}-arrow)`;
      const path = s('path', { d, class: 'edge edge-' + type, 'marker-end': marker, dataset: { from: e.from, to: e.to } },
        s('title', null, `${byId[e.from].label} ${e.label || type} ${byId[e.to].label}`));
      gEdges.appendChild(path);
      edgeEls.push({ e, path });
      if (e.label) {
        const lw = e.label.length * 6.6 + 10, lh = 17;
        let box = null;
        for (const [dx, dy] of [[0, 0], [0, -13], [0, 13], [-lw / 2 - 6, 0], [lw / 2 + 6, 0], [0, -24], [0, 24]]) {
          const cand = { x: mx + dx - lw / 2, y: my + dy - lh / 2, w: lw, h: lh };
          if (!blocked.some((r) => overlaps(cand, r))) { box = cand; break; }
        }
        if (!box) box = { x: mx - lw / 2, y: my - lh / 2, w: lw, h: lh };
        blocked.push(box);
        const lab = s('g', { class: 'edge-label-g', dataset: { from: e.from, to: e.to } },
          s('rect', { x: box.x, y: box.y, width: box.w, height: box.h, rx: 4, class: 'edge-label-bg' }),
          s('text', { x: box.x + box.w / 2, y: box.y + 12.5, class: 'edge-label', 'text-anchor': 'middle' }, e.label));
        gLabels.appendChild(lab);
      }
    });
    svg.append(gEdges);
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Select a node to see what it does, or press ▶ Walk through.'));
    const nodeEls = {};
    const effectTags = {};
    v.nodes.forEach((n) => {
      const p = pos[n.id];
      const group = GROUPS.includes(n.group) ? n.group : 'process';
      const lines = wrapText(n.label, 19);
      const tag = s('text', { x: NW - 6, y: 13, class: 'fx-tag', 'text-anchor': 'end' }, '');
      effectTags[n.id] = tag;
      const g = s('g', { class: 'fnode g-' + group, tabindex: '0', role: 'button', 'aria-label': `${n.label} (${group})`, transform: `translate(${p.x},${p.y})` },
        s('rect', { width: NW, height: NH, rx: group === 'drug' || group === 'inhibitor' ? 25 : 10 }),
        ...lines.map((ln, k) => s('text', { x: NW / 2, y: NH / 2 + (k - (lines.length - 1) / 2) * 14 + 4.5, 'text-anchor': 'middle' }, ln)), tag);
      const select = () => { stopWalk(); showNode(n.id); };
      g.addEventListener('click', select);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); } });
      nodeEls[n.id] = g;
      svg.appendChild(g);
    });
    svg.append(gLabels); // labels on top of edges and nodes, but positioned to avoid nodes
    function showNode(id, stepInfo) {
      const n = byId[id];
      const group = GROUPS.includes(n.group) ? n.group : 'process';
      Object.values(nodeEls).forEach((x) => x.classList.remove('selected'));
      nodeEls[id].classList.add('selected');
      edgeEls.forEach(({ e, path }) => path.classList.toggle('hl', e.from === id || e.to === id));
      clear(detail);
      const ins = edges.filter((e) => e.to === id).map((e) => `${byId[e.from].label} → ${e.label || e.type || ''}`);
      const outs = edges.filter((e) => e.from === id).map((e) => `${e.label || e.type || ''} → ${byId[e.to].label}`);
      append(detail, stepInfo ? h('p', { class: 'steps-count' }, stepInfo) : null,
        h('h4', null, n.label, ' ', h('span', { class: 'chip g-' + group }, group)), md(n.detail || ''),
        ins.length || outs.length ? h('p', { class: 'muted small' }, [...ins.map((x) => 'In: ' + x), ...outs.map((x) => 'Out: ' + x)].join(' · ')) : null);
    }

    /* walk-through: visit nodes in pathway order, lighting up the arrows that lead into each */
    const order = L.flowWalkOrder(lay);
    let walkI = -1, walkTimer = null;
    const wrap = h('div', { class: 'flow' });
    const walkBtn = h('button', { type: 'button', class: 'btn btn-ghost sm', 'aria-pressed': 'false' }, '▶ Walk through');
    const prevBtn = h('button', { type: 'button', class: 'btn btn-ghost sm', 'aria-label': 'Previous step', hidden: true }, '←');
    const nextBtn = h('button', { type: 'button', class: 'btn btn-ghost sm', 'aria-label': 'Next step', hidden: true }, '→');
    function walkTo(k) {
      walkI = Math.max(0, Math.min(order.length - 1, k));
      const seen = new Set(order.slice(0, walkI + 1));
      wrap.classList.add('walking');
      order.forEach((id, j) => { nodeEls[id].classList.toggle('walk-done', j < walkI); nodeEls[id].classList.toggle('walk-now', j === walkI); nodeEls[id].classList.toggle('walk-later', j > walkI); });
      edgeEls.forEach(({ e, path }) => { path.classList.toggle('walk-lit', seen.has(e.from) && seen.has(e.to)); path.classList.toggle('walk-later', !(seen.has(e.from) && seen.has(e.to))); });
      gLabels.querySelectorAll('.edge-label-g').forEach((g) => g.classList.toggle('walk-later', !(seen.has(g.dataset.from) && seen.has(g.dataset.to))));
      showNode(order[walkI], `Step ${walkI + 1} of ${order.length}`);
      prevBtn.disabled = walkI === 0; nextBtn.disabled = walkI === order.length - 1;
    }
    function stopTimer() { if (walkTimer) { clearInterval(walkTimer); walkTimer = null; } walkBtn.textContent = walkI >= 0 ? '▶ Play' : '▶ Walk through'; walkBtn.setAttribute('aria-pressed', 'false'); }
    function stopWalk() {
      stopTimer();
      if (walkI < 0) return;
      walkI = -1; wrap.classList.remove('walking');
      Object.values(nodeEls).forEach((g) => g.classList.remove('walk-done', 'walk-now', 'walk-later'));
      edgeEls.forEach(({ path }) => path.classList.remove('walk-lit', 'walk-later'));
      gLabels.querySelectorAll('.walk-later').forEach((g) => g.classList.remove('walk-later'));
      prevBtn.hidden = nextBtn.hidden = true; walkBtn.textContent = '▶ Walk through';
    }
    walkBtn.addEventListener('click', () => {
      if (walkTimer) return stopTimer();
      prevBtn.hidden = nextBtn.hidden = false;
      walkTo(walkI < 0 || walkI === order.length - 1 ? 0 : walkI + 1);
      if (reducedMotion()) return;
      walkBtn.textContent = '❚❚ Pause'; walkBtn.setAttribute('aria-pressed', 'true');
      walkTimer = CBQ.registerTimer(setInterval(() => { if (walkI >= order.length - 1) stopTimer(); else walkTo(walkI + 1); }, 2600));
    });
    prevBtn.addEventListener('click', () => { stopTimer(); walkTo(walkI - 1); });
    nextBtn.addEventListener('click', () => { stopTimer(); walkTo(walkI + 1); });
    const controls = h('div', { class: 'visual-controls flow-controls' }, walkBtn, prevBtn, nextBtn);

    /* "what if" toggles for drug / inhibitor nodes */
    const toggleable = L.flowToggleable(v.nodes, edges);
    let whatIf = null;
    if (toggleable.length) {
      const toggles = {};
      const note = h('p', { class: 'muted small fx-note', 'aria-live': 'polite' });
      const apply = () => {
        const fx = L.flowEffects(v.nodes, edges, toggles);
        v.nodes.forEach((n) => {
          const st = fx.get(n.id);
          ['fx-up', 'fx-down', 'fx-mixed', 'fx-on', 'fx-lost'].forEach((c) => nodeEls[n.id].classList.remove(c));
          if (st) nodeEls[n.id].classList.add('fx-' + st);
          effectTags[n.id].textContent = st === 'up' ? '▲' : st === 'down' ? '▼' : st === 'mixed' ? '±' : st === 'lost' ? '✕' : st === 'on' ? '●' : '';
        });
        edgeEls.forEach(({ e, path }) => path.classList.toggle('fx-cut', fx.get(e.from) === 'lost' || (fx.get(e.from) === 'down')));
        const ups = v.nodes.filter((n) => fx.get(n.id) === 'up').map((n) => n.label);
        const downs = v.nodes.filter((n) => fx.get(n.id) === 'down').map((n) => n.label);
        clear(note);
        if (!Object.values(toggles).some(Boolean)) { note.textContent = 'Switch a drug on (or remove a brake) to see what the arrows predict downstream.'; return; }
        append(note, downs.length ? h('span', { class: 'fx-l fx-l-down' }, '▼ goes down: ' + downs.join(', ')) : null, ' ',
          ups.length ? h('span', { class: 'fx-l fx-l-up' }, '▲ goes up: ' + ups.join(', ')) : null,
          h('span', { class: 'fx-caveat' }, ' Simplified: follows only the arrows drawn here — real cells have feedback and bypass routes.'));
      };
      const btns = toggleable.map((n) => {
        const drug = n.group === 'drug';
        const b = h('button', { type: 'button', class: 'chip fx-btn' + (drug ? ' fx-drug' : ' fx-brake'), 'aria-pressed': 'false' }, drug ? `💊 Add ${n.label}` : `✂️ Remove ${n.label}`);
        b.addEventListener('click', () => { toggles[n.id] = !toggles[n.id]; b.setAttribute('aria-pressed', String(!!toggles[n.id])); apply(); });
        return b;
      });
      apply();
      whatIf = h('div', { class: 'flow-whatif', role: 'group', 'aria-label': 'What if?' }, h('span', { class: 'fx-title' }, 'What if…'), btns, note);
    }
    const legend = h('div', { class: 'flow-legend', 'aria-label': 'Edge legend' },
      [...types].map((t) => h('span', { class: 'lg lg-' + t }, s('svg', { width: 34, height: 12, 'aria-hidden': 'true' },
        s('line', { x1: 2, y1: 6, x2: t === 'inhibits' ? 30 : 26, y2: 6, class: 'edge edge-' + t }),
        t === 'inhibits' ? s('line', { x1: 31, y1: 1, x2: 31, y2: 11, class: 'mk-bar' }) : s('path', { d: 'M24,2 L32,6 L24,10 z', class: t === 'converts' ? 'mk-conv' : 'mk-arrow' })), t)));
    append(wrap, controls, whatIf, h('div', { class: 'flow-scroll' }, svg), legend, detail);
    return wrap;
  }

  /* ---------- cycle ---------- */
  function cycle(v) {
    const n = v.stages.length;
    const S = 360, cx = 180, cy = 180, R = 125;
    const svg = s('svg', { viewBox: `0 0 ${S} ${S}`, class: 'cycle-svg', role: 'group', 'aria-label': (v.title || 'Cycle') + '. Select a stage for details.' });
    const ang = (k) => -Math.PI / 2 + (k / n) * Math.PI * 2;
    svg.appendChild(s('circle', { cx, cy, r: R, class: 'cycle-track' }));
    for (let k = 0; k < n; k++) {
      const a1 = ang(k) + 0.22, a2 = ang(k + 1) - 0.22;
      svg.appendChild(s('path', { class: 'cycle-arc', d: `M${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} A${R},${R} 0 0 1 ${cx + R * Math.cos(a2)},${cy + R * Math.sin(a2)}`, 'marker-end': 'url(#cyc-arrow)' }));
    }
    svg.insertBefore(s('defs', null, s('marker', { id: 'cyc-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' }))), svg.firstChild);
    const dot = s('circle', { r: 7, class: 'cycle-dot' });
    svg.appendChild(dot);
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' });
    let active = 0, auto = !reducedMotion();
    const nodes = v.stages.map((st, k) => {
      const x = cx + R * Math.cos(ang(k)), y = cy + R * Math.sin(ang(k));
      const lines = wrapText(st.label, 14);
      const g = s('g', { class: 'cnode', tabindex: '0', role: 'button', 'aria-label': `Stage ${k + 1}: ${st.label}`, transform: `translate(${x},${y})` },
        s('circle', { r: 36 }), ...lines.map((ln, j) => s('text', { y: (j - (lines.length - 1) / 2) * 12 + 4, 'text-anchor': 'middle' }, ln)));
      const sel = () => { auto = false; toggle.textContent = '▶ Play'; setActive(k); };
      g.addEventListener('click', sel);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(); } });
      svg.appendChild(g);
      return g;
    });
    function setActive(k) {
      active = k;
      nodes.forEach((g, j) => g.classList.toggle('active', j === k));
      clear(detail);
      detail.append(h('h4', null, `${k + 1}. ${v.stages[k].label}`), md(v.stages[k].detail || ''));
      if (!auto) { const a = ang(k); dot.setAttribute('cx', cx + R * Math.cos(a)); dot.setAttribute('cy', cy + R * Math.sin(a)); }
    }
    const toggle = h('button', { class: 'btn btn-ghost', type: 'button' }, auto ? '❚❚ Pause' : '▶ Play');
    toggle.addEventListener('click', () => { auto = !auto; toggle.textContent = auto ? '❚❚ Pause' : '▶ Play'; if (auto) t0 = null; else setActive(active); });
    setActive(0);
    let t0 = null;
    const per = 3; // seconds per stage
    CBQ.animate(svg, (t) => {
      if (!auto) { t0 = null; return; }
      if (t0 == null) t0 = t - active * per;
      const p = ((t - t0) / per) % n;
      const a = ang(p);
      dot.setAttribute('cx', cx + R * Math.cos(a)); dot.setAttribute('cy', cy + R * Math.sin(a));
      const k = Math.floor(p + 0.0001) % n;
      if (k !== active) setActive(k);
    });
    return h('div', { class: 'cycle' }, h('div', { class: 'cycle-wrap' }, svg), h('div', { class: 'visual-controls' }, toggle), detail);
  }

  /* ---------- compare ---------- */
  function compare(v) {
    const table = h('table', { class: 'compare-table' },
      h('thead', null, h('tr', null, v.columns.map((c) => h('th', { scope: 'col' }, md(c, { inline: true }))))),
      h('tbody', null, v.rows.map((r) => h('tr', null, r.map((cell, i) => (i === 0
        ? h('th', { scope: 'row' }, md(cell, { inline: true }))
        : h('td', { 'data-label': v.columns[i] }, md(cell, { inline: true }))))))));
    return h('div', { class: 'compare-scroll', tabindex: '0', role: 'region', 'aria-label': v.title || 'Comparison table' }, table);
  }

  /* ---------- timeline ---------- */
  function timeline(v) {
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' });
    const btns = [];
    const list = h('ol', { class: 'tl-list' }, v.events.map((ev, k) => {
      const b = h('button', { type: 'button', class: 'tl-event', 'aria-label': `${ev.year}: ${ev.label}`, onclick: () => sel(k) },
        h('span', { class: 'tl-year' }, ev.year), h('span', { class: 'tl-dot', 'aria-hidden': 'true' }), h('span', { class: 'tl-label' }, ev.label));
      btns.push(b);
      return h('li', null, b);
    }));
    function sel(k) {
      btns.forEach((b, j) => { b.classList.toggle('active', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
      clear(detail);
      detail.append(h('h4', null, v.events[k].year + ' — ' + v.events[k].label), md(v.events[k].detail || ''));
    }
    sel(0);
    return h('div', { class: 'timeline' }, h('div', { class: 'tl-scroll', tabindex: '0', role: 'region', 'aria-label': (v.title || 'Timeline') + ' (scrolls horizontally)' }, list), detail);
  }

  /* ---------- scale ---------- */
  function scale(v) {
    const items = v.items;
    const useLog = !!v.log && items.every((i) => i.value > 0);
    const vals = items.map((i) => i.value);
    let minE = 0, maxE = 1, maxV = Math.max(...vals, 0);
    if (useLog) {
      minE = Math.floor(Math.log10(Math.min(...vals))) - 1;
      maxE = Math.ceil(Math.log10(Math.max(...vals)));
      if (maxE === minE) maxE++;
    }
    const frac = (val) => (useLog ? (Math.log10(val) - minE) / (maxE - minE) : maxV > 0 ? Math.max(0, val) / maxV : 0);
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Select a bar for details.'));
    const rows = items.map((it) => {
      const b = h('button', { type: 'button', class: 'scale-row', 'aria-label': `${it.label}: ${fmtNum(it.value)} ${v.unit || ''}` },
        h('span', { class: 'scale-label' }, it.label),
        h('span', { class: 'scale-bar-track' }, h('span', { class: 'scale-bar', style: { width: Math.max(1.5, frac(it.value) * 100) + '%' } })),
        h('span', { class: 'scale-val' }, fmtNum(it.value)));
      b.addEventListener('click', () => {
        rowsEls.forEach((r) => r.classList.remove('active')); b.classList.add('active');
        clear(detail); detail.append(h('h4', null, `${it.label}: ${fmtNum(it.value)} ${v.unit || ''}`), it.detail ? md(it.detail) : null);
      });
      return b;
    });
    const rowsEls = rows;
    const ticks = [];
    if (useLog) {
      const step = Math.ceil((maxE - minE) / 8);
      for (let e = minE; e <= maxE; e += step) ticks.push(h('span', { class: 'tick', style: { left: ((e - minE) / (maxE - minE)) * 100 + '%' } }, fmtNum(Math.pow(10, e))));
    } else {
      for (let k = 0; k <= 4; k++) ticks.push(h('span', { class: 'tick', style: { left: k * 25 + '%' } }, fmtNum((maxV * k) / 4)));
    }
    return h('div', { class: 'scale' },
      h('div', { class: 'scale-axis-note muted small' }, (useLog ? 'Logarithmic axis' : 'Linear axis') + (v.unit ? ` · unit: ${v.unit}` : '')),
      h('div', { class: 'scale-rows' }, rows),
      h('div', { class: 'scale-ticks', 'aria-hidden': 'true' }, h('span', { class: 'scale-label' }), h('span', { class: 'scale-ticks-track' }, ticks), h('span', { class: 'scale-val' })),
      detail);
  }

  function renderVisual(v, sources, cite) {
    try {
      switch (v.kind) {
        case 'steps': return figure(v, 'v-steps', steps(v), sources, cite);
        case 'flow': return figure(v, 'v-flow', flow(v), sources, cite);
        case 'cycle': return figure(v, 'v-cycle', cycle(v), sources, cite);
        case 'compare': return figure(v, 'v-compare', compare(v), sources, cite);
        case 'timeline': return figure(v, 'v-timeline', timeline(v), sources, cite);
        case 'scale': return figure(v, 'v-scale', scale(v), sources, cite);
        case 'bespoke': {
          const fn = CBQ.bespoke && CBQ.bespoke[v.name];
          const body = fn ? fn(v) : h('p', { class: 'muted' }, `Diagram "${v.name}" is not available.`);
          return figure(Object.assign({ title: (CBQ.bespokeTitles || {})[v.name] }, v), 'v-bespoke b-' + v.name, body, sources, cite);
        }
        default: return figure(v, 'v-unknown', h('p', { class: 'muted' }, 'Unsupported visual: ' + v.kind), sources, cite);
      }
    } catch (e) {
      console.error('Visual failed to render', v, e);
      return figure(v, 'v-error', h('p', { class: 'muted' }, 'This diagram could not be drawn.'), sources, cite);
    }
  }
  CBQ.renderVisual = renderVisual;
  CBQ.wrapText = wrapText;
})();
