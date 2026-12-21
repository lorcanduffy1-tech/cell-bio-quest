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
  let flowUid = 0;
  function flow(v) {
    const fid = 'f' + ++flowUid;
    const { layers, layerOf, back } = L.flowLayout(v.nodes, v.edges || []);
    const NW = 150, NH = 50, GX = 24, GY = 70, PAD = 24;
    const maxW = Math.max(...layers.map((l) => l.length));
    const W = Math.max(maxW * (NW + GX) - GX + PAD * 2, 340);
    const H = layers.length * (NH + GY) - GY + PAD * 2;
    const pos = {};
    layers.forEach((ids, li) => {
      const rowW = ids.length * (NW + GX) - GX;
      ids.forEach((id, k) => { pos[id] = { x: (W - rowW) / 2 + k * (NW + GX), y: PAD + li * (NH + GY) }; });
    });
    const byId = Object.fromEntries(v.nodes.map((n) => [n.id, n]));
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'flow-svg', role: 'group', 'aria-label': (v.title || 'Pathway diagram') + '. Select a node for details.', style: `max-width:${W}px` });
    const defs = s('defs', null,
      s('marker', { id: fid + '-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })),
      s('marker', { id: fid + '-conv', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto' }, s('path', { d: 'M0,1 L10,5 L0,9 L3,5 z', class: 'mk-conv' })),
      s('marker', { id: fid + '-bar', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 9, markerHeight: 9, orient: 'auto' }, s('path', { d: 'M5,0 L5,10', class: 'mk-bar' })));
    svg.appendChild(defs);
    const gEdges = s('g', { class: 'edges' });
    const gLabels = s('g', { class: 'edge-labels' });
    const types = new Set();
    (v.edges || []).forEach((e) => {
      const a = pos[e.from], b = pos[e.to];
      if (!a || !b) return;
      const type = ['activates', 'inhibits', 'converts', 'leads'].includes(e.type) ? e.type : 'activates';
      types.add(type);
      let d, mx, my;
      if (back.has(e.from + '>' + e.to) || layerOf.get(e.to) <= layerOf.get(e.from)) {
        const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x + NW, y2 = b.y + NH / 2;
        const bulge = Math.max(x1, x2) + 60;
        d = `M${x1},${y1} C${bulge},${y1} ${bulge},${y2} ${x2 + 4},${y2}`;
        mx = bulge - 15; my = (y1 + y2) / 2;
      } else {
        const x1 = a.x + NW / 2, y1 = a.y + NH, x2 = b.x + NW / 2, y2 = b.y - (type === 'inhibits' ? 3 : 2);
        const cy = (y2 - y1) / 2;
        d = `M${x1},${y1} C${x1},${y1 + cy} ${x2},${y2 - cy} ${x2},${y2}`;
        mx = (x1 + x2) / 2; my = (y1 + y2) / 2;
      }
      const marker = type === 'inhibits' ? `url(#${fid}-bar)` : type === 'converts' ? `url(#${fid}-conv)` : `url(#${fid}-arrow)`;
      gEdges.appendChild(s('path', { d, class: 'edge edge-' + type, 'marker-end': marker, dataset: { from: e.from, to: e.to } },
        s('title', null, `${byId[e.from].label} ${e.label || type} ${byId[e.to].label}`)));
      if (e.label) {
        const t = s('text', { x: mx, y: my + 4, class: 'edge-label', 'text-anchor': 'middle' }, e.label);
        gLabels.append(s('rect', { x: mx - e.label.length * 3.4 - 4, y: my - 9, width: e.label.length * 6.8 + 8, height: 17, rx: 4, class: 'edge-label-bg' }), t);
      }
    });
    svg.append(gEdges, gLabels);
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Select a node to see what it does.'));
    const nodeEls = [];
    v.nodes.forEach((n) => {
      const p = pos[n.id];
      const group = GROUPS.includes(n.group) ? n.group : 'process';
      const lines = wrapText(n.label, 19);
      const g = s('g', { class: 'fnode g-' + group, tabindex: '0', role: 'button', 'aria-label': `${n.label} (${group})`, transform: `translate(${p.x},${p.y})` },
        s('rect', { width: NW, height: NH, rx: group === 'drug' || group === 'inhibitor' ? 25 : 10 }),
        ...lines.map((ln, k) => s('text', { x: NW / 2, y: NH / 2 + (k - (lines.length - 1) / 2) * 14 + 4.5, 'text-anchor': 'middle' }, ln)));
      const select = () => {
        nodeEls.forEach((x) => x.classList.remove('selected'));
        g.classList.add('selected');
        svg.querySelectorAll('.edge').forEach((ed) => ed.classList.toggle('hl', ed.dataset.from === n.id || ed.dataset.to === n.id));
        clear(detail);
        const ins = (v.edges || []).filter((e) => e.to === n.id).map((e) => `${byId[e.from].label} → ${e.label || e.type || ''}`);
        const outs = (v.edges || []).filter((e) => e.from === n.id).map((e) => `${e.label || e.type || ''} → ${byId[e.to].label}`);
        detail.append(h('h4', null, n.label, ' ', h('span', { class: 'chip g-' + group }, group)), md(n.detail || ''),
          ins.length || outs.length ? h('p', { class: 'muted small' }, [...ins.map((x) => 'In: ' + x), ...outs.map((x) => 'Out: ' + x)].join(' · ')) : null);
      };
      g.addEventListener('click', select);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); } });
      nodeEls.push(g);
      svg.appendChild(g);
    });
    const legend = h('div', { class: 'flow-legend', 'aria-label': 'Edge legend' },
      [...types].map((t) => h('span', { class: 'lg lg-' + t }, s('svg', { width: 34, height: 12, 'aria-hidden': 'true' },
        s('line', { x1: 2, y1: 6, x2: t === 'inhibits' ? 30 : 26, y2: 6, class: 'edge edge-' + t }),
        t === 'inhibits' ? s('line', { x1: 31, y1: 1, x2: 31, y2: 11, class: 'mk-bar' }) : s('path', { d: 'M24,2 L32,6 L24,10 z', class: t === 'converts' ? 'mk-conv' : 'mk-arrow' })), t)));
    return h('div', { class: 'flow' }, h('div', { class: 'flow-scroll' }, svg), legend, detail);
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
