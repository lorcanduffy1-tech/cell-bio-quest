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

  function figure(v, cls, body, sources, cite, zoomable) {
    const fig = h('figure', { class: 'visual ' + cls });
    const expand = zoomable ? h('button', { type: 'button', class: 'btn btn-ghost sm zoom-btn', 'aria-label': 'Expand diagram to full screen (pinch or use + / − to zoom)', onclick: () => openZoom(fig, v.title) }, '⤢ ', h('span', { class: 'zoom-btn-l' }, 'Expand')) : null;
    append(fig,
      v.title || expand ? h('div', { class: 'visual-head' }, v.title ? h('figcaption', { class: 'visual-title' }, v.title, citeChips(cite, sources)) : h('span'), expand) : null,
      body,
      v.caption ? h('p', { class: 'visual-caption' }, md(v.caption, { inline: true }), v.title ? null : citeChips(cite, sources)) : null,
      !v.title && !v.caption && cite && cite.length ? h('p', { class: 'visual-caption' }, 'Sources ', citeChips(cite, sources)) : null);
    if (zoomable && /\bv-bespoke\b/.test(cls)) readableWhenConnected(fig);
    return fig;
  }

  /* ---------- round 3: readable bespoke diagrams on phones ----------
   * Under 600 px a wide SVG scaled to the card makes its labels 5-8 px. Instead the SVG keeps a
   * width at which its smallest label renders at >= READ_PX, inside a horizontally scrollable pan
   * (edge fades + a "swipe" hint), with a toggle back to a fit-to-width overview. */
  const READ_PX = 11.5;
  const NARROW = '(max-width: 600px)';
  function readableWhenConnected(fig) {
    let tries = 0;
    const wait = () => { if (fig.isConnected) { setupReadable(fig); return; } if (++tries < 120) requestAnimationFrame(wait); };
    requestAnimationFrame(wait);
  }
  const readables = new Set();
  let resizeBound = false;
  function setupReadable(fig) {
    const svg = mainSvg(fig);
    if (!svg) return;
    const head = fig.querySelector('.visual-head');
    const pan = h('div', { class: 'b-pan', tabindex: '-1' });
    const hint = h('p', { class: 'b-pan-hint muted small', 'aria-hidden': 'true' }, '↔ Swipe to explore · Fit shows it all');
    const fitBtn = h('button', { type: 'button', class: 'btn btn-ghost sm b-fit-btn', 'aria-pressed': 'false' }, 'Fit');
    fitBtn.setAttribute('aria-label', 'Shrink diagram to fit the screen width (labels get smaller)');
    let fitted = false;
    fitBtn.addEventListener('click', () => { fitted = !fitted; fitBtn.setAttribute('aria-pressed', String(fitted)); fitBtn.textContent = fitted ? 'Readable' : 'Fit'; fitBtn.setAttribute('aria-label', fitted ? 'Show diagram at readable size (swipe to pan)' : 'Shrink diagram to fit the screen width (labels get smaller)'); apply(); });
    svg.parentNode.insertBefore(pan, svg); pan.append(svg, hint);
    if (head) head.insertBefore(fitBtn, head.querySelector('.zoom-btn'));
    const edges = () => {
      const max = pan.scrollWidth - pan.clientWidth;
      pan.classList.toggle('more-r', pan.scrollLeft < max - 4);
      pan.classList.toggle('more-l', pan.scrollLeft > 4);
    };
    pan.addEventListener('scroll', edges, { passive: true });
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => pan.addEventListener(ev, () => { pan._userScrolled = true; }, { passive: true }));
    function apply() {
      if (fig.classList.contains('zoomed')) return;
      const narrow = window.matchMedia(NARROW).matches;
      svg.style.minWidth = ''; svg.style.maxHeight = '';
      fig.classList.remove('b-panning');
      if (!narrow) { fitBtn.hidden = true; edges(); return; }
      const vb = svg.viewBox.baseVal;
      let minF = 99;
      svg.querySelectorAll('text').forEach((t) => { if (!t.textContent.trim()) return; const f = parseFloat(getComputedStyle(t).fontSize); if (f >= 8 && f < minF) minF = f; });
      if (minF === 99) minF = 13;
      const need = Math.ceil(vb.width * READ_PX / minF);
      const avail = pan.clientWidth;
      fitBtn.hidden = !(need > avail + 4);
      if (need > avail + 4 && !fitted) {
        fig.classList.add('b-panning');
        svg.style.minWidth = need + 'px'; svg.style.maxHeight = 'none';
        // Charts with a key marker (e.g. EC50) open centred on it rather than at the left edge.
        const mk = !pan._userScrolled && svg.querySelector('[data-pan-focus]');
        if (mk) {
          const pr = pan.getBoundingClientRect(), r = mk.getBoundingClientRect();
          if (r.width || r.height) pan.scrollLeft = Math.max(0, Math.min(pan.scrollWidth - pan.clientWidth, r.left - pr.left + pan.scrollLeft + r.width / 2 - pan.clientWidth / 2));
        }
      }
      edges();
      fig.querySelectorAll('.b-info').forEach((p) => { if (p._follow) p._follow(); });
    }
    // Pan follows the learner's controls: after a toggle / what-if / slider changes the diagram, scroll
    // the pan to the labels that just appeared (or, failing that, whose text changed) if they are off-screen.
    const textState = () => {
      const m = new Map();
      svg.querySelectorAll('text').forEach((t) => {
        let o = 1;
        for (let el = t; el && el !== svg; el = el.parentNode) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') { o = 0; break; } o *= parseFloat(cs.opacity); }
        const r = t.getBoundingClientRect();
        m.set(t, { vis: o > 0.35 && (r.width > 0 || r.height > 0), txt: t.textContent });
      });
      return m;
    };
    let before = null, followT = null;
    const follow = () => {
      if (!before || !fig.classList.contains('b-panning') || fitted) { before = null; return; }
      const after = textState(), fresh = [], changed = [];
      after.forEach((v, t) => { const b0 = before.get(t); if (!v.vis || !t.textContent.trim()) return; if (!b0 || !b0.vis) fresh.push(t); else if (b0.txt !== v.txt) changed.push(t); });
      before = null;
      const tg = fresh.length ? fresh : changed;
      if (!tg.length) return;
      const pr = pan.getBoundingClientRect();
      const rs = tg.map((t) => t.getBoundingClientRect());
      if (rs.every((r) => r.left >= pr.left - 1 && r.right <= pr.right + 1)) return;
      let L0 = Math.min(...rs.map((r) => r.left)), R0 = Math.max(...rs.map((r) => r.right));
      if (R0 - L0 > pan.clientWidth) { L0 = rs[0].left; R0 = rs[0].right; } // too wide: show the first new label
      const want = L0 - pr.left + pan.scrollLeft + (R0 - L0) / 2 - pan.clientWidth / 2;
      pan.scrollTo({ left: Math.max(0, Math.min(pan.scrollWidth - pan.clientWidth, want)), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    const arm = (e) => {
      if (!fig.classList.contains('b-panning') || e.target === fitBtn || (e.target.closest && e.target.closest('.zoom-btn'))) return;
      if (!before) before = textState();
      clearTimeout(followT); followT = setTimeout(follow, 450); // after the diagram's transitions settle
    };
    fig.addEventListener('click', arm, true);
    fig.addEventListener('input', arm, true);
    fig.addEventListener('change', arm, true);
    fig._readable = apply;
    readables.add(fig);
    apply();
    if (!resizeBound) {
      resizeBound = true;
      let t = null;
      window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => readables.forEach((f) => { if (!f.isConnected) readables.delete(f); else f._readable(); }), 120); });
    }
  }

  /* ---------- full-screen zoom (tap ⤢ Expand): pinch, ctrl/⌘ + wheel, or the + / − buttons ---------- */
  // The live figure moves into the overlay (so its controls keep working) and returns on close.
  // It opens at a zoom where the diagram's text is at least ~12 px; drag/scroll to pan.
  function mainSvg(fig) {
    let best = null, bw = 0;
    fig.querySelectorAll('svg[viewBox]').forEach((sv) => { const w = sv.viewBox.baseVal.width; if (w > bw) { bw = w; best = sv; } });
    return best;
  }
  function openZoom(fig, title) {
    const svg = mainSvg(fig);
    if (!svg || document.querySelector('.zoom-overlay')) return;
    const vb = svg.viewBox.baseVal;
    const holder = h('div', { class: 'zoom-placeholder', style: { height: fig.offsetHeight + 'px' } });
    fig.parentNode.insertBefore(holder, fig);
    const opener = document.activeElement;
    const pan = h('div', { class: 'zoom-pan', tabindex: '0', 'aria-label': 'Diagram. Scroll to pan.' });
    const svgParent = svg.parentNode, svgNext = svg.nextSibling;
    svgParent.insertBefore(pan, svg); pan.append(svg);
    const prevStyle = svg.getAttribute('style') || '';
    let scale = 1;
    const label = h('span', { class: 'zoom-pct', 'aria-live': 'polite' });
    const setScale = (sc, cx, cy) => {
      const old = scale;
      scale = Math.max(0.3, Math.min(4, sc));
      const r = pan.getBoundingClientRect();
      const px = cx == null ? r.width / 2 : cx - r.left, py = cy == null ? r.height / 2 : cy - r.top;
      const ux = (pan.scrollLeft + px) / old, uy = (pan.scrollTop + py) / old;
      svg.setAttribute('style', `width:${vb.width * scale}px;height:${vb.height * scale}px;max-width:none;max-height:none;min-width:0`);
      pan.scrollLeft = ux * scale - px; pan.scrollTop = uy * scale - py;
      label.textContent = Math.round(scale * 100) + '%';
    };
    const fit = () => { const r = pan.getBoundingClientRect(); return Math.min((r.width - 8) / vb.width, (r.height - 8) / vb.height); };
    const minFont = () => {
      let m = 99;
      svg.querySelectorAll('text').forEach((t) => { const f = parseFloat(getComputedStyle(t).fontSize); if (f >= 9 && f < m) m = f; });
      return m === 99 ? 12 : m;
    };
    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      svg.setAttribute('style', prevStyle); if (!prevStyle) svg.removeAttribute('style');
      svgParent.insertBefore(svg, svgNext && svgNext.parentNode === svgParent ? svgNext : pan); pan.remove();
      fig.classList.remove('zoomed');
      if (holder.parentNode) holder.parentNode.replaceChild(fig, holder);
      overlay.remove(); document.body.classList.remove('zoom-open');
      if (opener && document.contains(opener)) opener.focus();
      if (fig._readable) fig._readable();
    };
    const zb = (txt, lab, fn) => h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': lab, onclick: fn }, txt);
    const closeBtn = zb('✕', 'Close full-screen view', close);
    const bar = h('div', { class: 'zoom-bar' }, h('strong', { class: 'zoom-title' }, title || 'Diagram'),
      zb('−', 'Zoom out', () => setScale(scale / 1.25)), label, zb('+', 'Zoom in', () => setScale(scale * 1.25)),
      h('button', { type: 'button', class: 'btn btn-ghost sm', onclick: () => setScale(fit()) }, 'Fit'), closeBtn);
    const overlay = h('div', { class: 'zoom-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': (title || 'Diagram') + ' (full screen)' }, bar);
    fig.classList.add('zoomed');
    overlay.append(fig);
    document.body.append(overlay); document.body.classList.add('zoom-open');
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if ((e.key === '+' || e.key === '=') && !e.target.closest('input')) { e.preventDefault(); setScale(scale * 1.25); }
      else if (e.key === '-' && !e.target.closest('input')) { e.preventDefault(); setScale(scale / 1.25); }
      else if (e.key === 'Tab') { // keep focus inside the dialog
        const f = [...overlay.querySelectorAll('button, [href], input, select, [tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    pan.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setScale(scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY); }, { passive: false });
    // two-finger pinch (one finger pans natively: touch-action pan-x pan-y)
    let pinch = null;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    pan.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = { d: dist(e.touches), s: scale }; }, { passive: true });
    pan.addEventListener('touchmove', (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      setScale(pinch.s * dist(e.touches) / pinch.d, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
    }, { passive: false });
    pan.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });
    CBQ.registerCleanup(() => { if (document.contains(overlay)) close(); });
    requestAnimationFrame(() => {
      const f = fit();
      setScale(Math.max(f, Math.min(2.5, 12 / minFont())));
      pan.scrollLeft = 0; pan.scrollTop = 0;
      closeBtn.focus();
    });
  }
  CBQ.openZoom = openZoom;

  /* ---------- steps ---------- */
  function steps(v) {
    const n = v.steps.length;
    let i = 0, timer = null;
    const dots = h('ol', { class: 'steps-dots' + (n >= 6 ? ' many' : '') });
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
  // Text is wrapped and sized by measured pixel width (canvas), not character counts, so labels
  // never spill out of their node or label plate.
  let mctx = null;
  function textW(str, px, weight) {
    if (!mctx) { try { mctx = document.createElement('canvas').getContext('2d'); } catch (e) { mctx = null; } }
    if (!mctx) return String(str).length * px * 0.56;
    const fam = (getComputedStyle(document.documentElement).getPropertyValue('--font') || '').trim() || 'system-ui, sans-serif';
    mctx.font = `${weight || 400} ${px}px ${fam}`;
    return mctx.measureText(String(str)).width;
  }
  function wrapText(label, maxPx, px, weight) {
    const words = String(label).split(/\s+/);
    const lines = [''];
    words.forEach((w) => { const cur = lines[lines.length - 1]; const next = (cur + ' ' + w).trim(); if (textW(next, px, weight) > maxPx && cur) lines.push(w); else lines[lines.length - 1] = next; });
    return lines.slice(0, 6);
  }
  // Narrow screens get a compact flow layout (narrower nodes, larger relative text) so node text
  // stays at least ~12 px on a 360 px phone.
  const narrow = () => (window.innerWidth || 1024) < 600;
  // Element.append(null) would insert the text "null" — skip empty children.
  const append = (el, ...kids) => { kids.forEach((k) => { if (k != null && k !== false) el.append(k); }); return el; };
  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  let flowUid = 0;
  function flow(v) {
    const fid = 'f' + ++flowUid;
    let edges = (v.edges || []).filter((e) => v.nodes.some((n) => n.id === e.from) && v.nodes.some((n) => n.id === e.to));
    // Feedback edges (tagged `feedback: true`) close a loop; lay the pathway out without them and
    // draw them as side arcs.
    const lay = L.flowLayout(v.nodes, edges.filter((e) => !e.feedback));
    const { layers, layerOf, back, dummies, isDummy } = lay;
    const compact = narrow();
    const FPX = compact ? 13 : 12.5, LPX = compact ? 12.5 : 11;
    const longest = Math.max(0, ...v.nodes.map((n) => Math.max(...String(n.label).split(/\s+/).map((w) => textW(w, FPX, 650)))));
    const NW = compact ? Math.min(150, Math.max(104, Math.ceil(longest + 14))) : Math.max(150, Math.min(190, Math.ceil(longest + 18)));
    const DW = compact ? 14 : 26, GX = compact ? 10 : 24, GY = compact ? 70 : 74, PAD = compact ? 12 : 24;
    const LH = compact ? 15 : 14;
    const wrapped = Object.fromEntries(v.nodes.map((n) => [n.id, wrapText(n.label, NW - 12, FPX, 650)]));
    const maxLines = Math.max(1, ...Object.values(wrapped).map((l) => l.length));
    const NH = Math.max(50, 18 + maxLines * LH);
    const wOf = (id) => (isDummy(id) ? DW : NW);
    const rowW = (ids) => ids.reduce((s2, id) => s2 + wOf(id), 0) + Math.max(0, ids.length - 1) * GX;
    // An untagged edge that closes a cycle is treated as feedback too (what-if must not loop on it).
    edges = edges.map((e) => (!e.feedback && back.has(e.from + '>' + e.to) ? Object.assign({}, e, { feedback: true }) : e));
    const isBack = (e) => e.feedback || back.has(e.from + '>' + e.to) || layerOf.get(e.to) <= layerOf.get(e.from);
    const hasBack = edges.some(isBack);
    const W = Math.max(Math.max(...layers.map(rowW)) + PAD * 2 + (hasBack ? 90 : 0), compact ? 260 : 340);
    const PADY = hasBack ? Math.max(PAD, 26) : PAD;
    const H = layers.length * (NH + GY) - GY + PADY * 2;
    const pos = {};
    layers.forEach((ids, li) => {
      let x = (W - (hasBack ? 90 : 0) - rowW(ids)) / 2;
      ids.forEach((id) => { pos[id] = { x, y: PADY + li * (NH + GY), w: wOf(id) }; x += wOf(id) + GX; });
    });
    const byId = Object.fromEntries(v.nodes.map((n) => [n.id, n]));
    // On phones the SVG may not shrink below ~92% of its natural size (it scrolls sideways instead).
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'flow-svg' + (compact ? ' compact' : ''), role: 'group', 'aria-label': (v.title || 'Pathway diagram') + '. Select a node for details.', style: `max-width:${W}px` + (compact ? `;min-width:${Math.round(W * 0.92)}px` : '') });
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
    let backK = 0;
    // Spread the ports of several forward edges on one node across its width, ordered by the x of
    // the other end, so arrows into the same node do not pile up on a single point.
    const isFwd = (e) => !isBack(e);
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
      if (isBack(e)) {
        // Loop-back (feedback) edges leave from the bottom of the source, run in the gap below its
        // row to a lane on the right, climb, and enter the target from above — never through nodes.
        const lane = W - 46 + (backK++ % 3) * 14;
        const x1 = a.x + NW / 2 + 18, y1 = a.y + NH, ya = y1 + Math.min(16, GY / 3);
        const x2 = b.x + NW / 2 + 18, yb = b.y - Math.min(16, GY / 3), y2 = b.y - 3;
        const rr = 8;
        d = `M${x1},${y1} L${x1},${ya - rr} Q${x1},${ya} ${x1 + rr},${ya} L${lane - rr},${ya} Q${lane},${ya} ${lane},${ya - rr} L${lane},${yb + rr} Q${lane},${yb} ${lane - rr},${yb} L${x2 + rr},${yb} Q${x2},${yb} ${x2},${yb + rr} L${x2},${y2}`;
        mx = lane; my = (ya + yb) / 2;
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
      const path = s('path', { d, class: 'edge edge-' + type + (e.feedback ? ' edge-feedback' : ''), 'marker-end': marker, dataset: { from: e.from, to: e.to } },
        s('title', null, `${byId[e.from].label} ${e.label || type} ${byId[e.to].label}`));
      gEdges.appendChild(path);
      edgeEls.push({ e, path });
      if (e.label && isBack(e)) {
        // loop-back edges: label runs vertically along the lane, clear of every node
        const lw = Math.min(textW(e.label, LPX) + 12, H - 8), lh = 17;
        const cy = Math.max(lw / 2 + 4, Math.min(H - lw / 2 - 4, my));
        blocked.push({ x: mx - lh / 2, y: cy - lw / 2, w: lh, h: lw });
        gLabels.appendChild(s('g', { class: 'edge-label-g', dataset: { from: e.from, to: e.to }, transform: `translate(${mx},${cy}) rotate(-90)` },
          s('rect', { x: -lw / 2, y: -lh / 2, width: lw, height: lh, rx: 4, class: 'edge-label-bg' }),
          s('text', { x: 0, y: 4.5, class: 'edge-label', 'text-anchor': 'middle' }, e.label)));
      } else if (e.label) {
        const lw = textW(e.label, LPX) + 12, lh = 17;
        const clampX = (b) => Object.assign(b, { x: Math.max(2, Math.min(W - b.w - 2, b.x)) }); // never clipped by the SVG edge
        // Try spots near the edge midpoint (closest first); if none is free, take the least-overlapping.
        const cands = [];
        for (const dy of [0, -12, 12, -22, 22, -30, 30]) for (const dx of [0, -lw / 2 - 6, lw / 2 + 6, -lw / 4, lw / 4, -lw - 4, lw + 4]) cands.push([dx, dy]);
        cands.sort((p1, p2) => Math.hypot(p1[0] * 0.6, p1[1]) - Math.hypot(p2[0] * 0.6, p2[1]));
        const area = (a, r) => Math.max(0, Math.min(a.x + a.w, r.x + r.w) - Math.max(a.x, r.x)) * Math.max(0, Math.min(a.y + a.h, r.y + r.h) - Math.max(a.y, r.y));
        let box = null, bestBox = null, best = Infinity;
        for (const [dx, dy] of cands) {
          const cand = clampX({ x: mx + dx - lw / 2, y: my + dy - lh / 2, w: lw, h: lh });
          const pad = { x: cand.x - 3, y: cand.y - 3, w: cand.w + 6, h: cand.h + 6 };
          const hit = blocked.reduce((sum, r) => sum + area(pad, r), 0);
          if (!hit) { box = cand; break; }
          const raw = blocked.reduce((sum, r) => sum + area(cand, r), 0);
          const score = raw * 1000 + hit; // touching is tolerable; overlapping is not
          if (score < best) { best = score; bestBox = cand; }
        }
        if (!box) box = bestBox;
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
      const lines = wrapped[n.id];
      // What-if badge: a coloured disc with ▲/▼ on the node's top-right corner (hidden until used).
      const tagText = s('text', { x: 0, y: 5, class: 'fx-tag', 'text-anchor': 'middle' }, '');
      const tag = s('g', { class: 'fx-badge', transform: `translate(${NW - 4},2)` }, s('circle', { r: 11 }), tagText);
      effectTags[n.id] = tagText;
      const g = s('g', { class: 'fnode g-' + group, tabindex: '0', role: 'button', 'aria-label': `${n.label} (${group})`, transform: `translate(${p.x},${p.y})` },
        s('rect', { width: NW, height: NH, rx: group === 'drug' || group === 'inhibitor' ? 25 : 10 }),
        ...lines.map((ln, k) => s('text', { x: NW / 2, y: NH / 2 + (k - (lines.length - 1) / 2) * LH + 4.5, 'text-anchor': 'middle' }, ln)), tag);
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
      Object.values(nodeEls).forEach((x) => x.classList.remove('selected'));
      edgeEls.forEach(({ path }) => path.classList.remove('hl'));
      clear(detail); detail.append(h('p', { class: 'muted' }, 'Select a node to see what it does, or press ▶ Walk through.'));
    }
    walkBtn.addEventListener('click', () => {
      if (walkTimer) return stopTimer();
      resetWhatIf(); // the walk-through and what-if both recolour nodes; only one at a time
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
    let resetWhatIf = () => {};
    let fxNote = null;
    if (toggleable.length) {
      const toggles = {};
      const note = h('div', { class: 'fx-note', 'aria-live': 'polite' });
      const labelOf = (id) => byId[id].label;
      const apply = () => {
        const fx = L.flowEffects(v.nodes, edges, toggles);
        const active = Object.values(toggles).some(Boolean);
        wrap.classList.toggle('whatif-on', active);
        v.nodes.forEach((n) => {
          const st = fx.get(n.id);
          ['fx-up', 'fx-down', 'fx-mixed', 'fx-on', 'fx-lost', 'fx-none'].forEach((c) => nodeEls[n.id].classList.remove(c));
          nodeEls[n.id].classList.add(st ? 'fx-' + st : 'fx-none');
          effectTags[n.id].textContent = st === 'up' ? '▲' : st === 'down' ? '▼' : st === 'mixed' ? '±' : st === 'lost' ? '✕' : st === 'on' ? '💊' : '';
        });
        edgeEls.forEach(({ e, path }) => path.classList.toggle('fx-cut', !e.feedback && (fx.get(e.from) === 'lost' || fx.get(e.from) === 'on' || fx.get(e.from) === 'down')));
        clear(note);
        if (!active) { note.append(h('p', { class: 'muted small' }, 'Switch a drug on (or remove a brake) to see what the arrows predict downstream.')); return; }
        const sentence = Object.keys(toggles).filter((id) => toggles[id]).map((id) => (byId[id].group === 'drug' ? `Adding ${labelOf(id)}` : `Losing ${labelOf(id)}`)).join(' and ');
        const changed = v.nodes.filter((n) => ['up', 'down', 'mixed'].includes(fx.get(n.id)));
        const row = (n) => {
          const st = fx.get(n.id);
          return h('li', { class: 'fx-li fx-li-' + st }, h('span', { class: 'fx-pill', 'aria-hidden': 'true' }, st === 'up' ? '▲' : st === 'down' ? '▼' : '±'),
            h('span', null, h('strong', null, n.label), st === 'up' ? ' goes up' : st === 'down' ? ' goes down' : ' is pushed both ways', ' — ', L.flowWhy(fx, n.id, labelOf), '.'));
        };
        append(note, h('p', { class: 'fx-head' }, changed.length ? `${sentence}: following the arrows drawn here…` : `${sentence} changes nothing further along the arrows drawn here.`),
          changed.length ? h('ol', { class: 'fx-list' }, changed.map(row)) : null,
          fx.feedback.length ? h('p', { class: 'fx-fb small' }, '↺ Feedback loop not followed: ', fx.feedback.map((e) => `${labelOf(e.from)} → ${labelOf(e.to)}` + (e.label ? ` (${e.label})` : '')).join('; '),
            '. In cells, a loop like this pushes back against the change.') : null,
          h('p', { class: 'fx-caveat muted small' }, 'Simplified: follows only the arrows drawn here — real cells also have bypass routes and doses matter.'));
      };
      const btns = toggleable.map((n) => {
        const drug = n.group === 'drug';
        const b = h('button', { type: 'button', class: 'chip fx-btn' + (drug ? ' fx-drug' : ' fx-brake'), 'aria-pressed': 'false', dataset: { id: n.id } }, drug ? `💊 Add ${n.label}` : `✂️ Remove ${n.label}`);
        b.addEventListener('click', () => { stopWalk(); toggles[n.id] = !toggles[n.id]; b.setAttribute('aria-pressed', String(!!toggles[n.id])); apply(); });
        return b;
      });
      resetWhatIf = () => { if (!Object.values(toggles).some(Boolean)) return; Object.keys(toggles).forEach((k) => { toggles[k] = false; }); btns.forEach((b) => b.setAttribute('aria-pressed', 'false')); apply(); };
      apply();
      whatIf = h('div', { class: 'flow-whatif', role: 'group', 'aria-label': 'What if?' }, h('span', { class: 'fx-title' }, 'What if…'), btns);
      fxNote = note;
    }
    const legend = h('div', { class: 'flow-legend', 'aria-label': 'Edge legend' },
      [...types].map((t) => h('span', { class: 'lg lg-' + t }, s('svg', { width: 34, height: 12, 'aria-hidden': 'true' },
        s('line', { x1: 2, y1: 6, x2: t === 'inhibits' ? 30 : 26, y2: 6, class: 'edge edge-' + t }),
        t === 'inhibits' ? s('line', { x1: 31, y1: 1, x2: 31, y2: 11, class: 'mk-bar' }) : s('path', { d: 'M24,2 L32,6 L24,10 z', class: t === 'converts' ? 'mk-conv' : 'mk-arrow' })), t)));
    append(wrap, controls, whatIf, h('div', { class: 'flow-scroll' }, svg), legend, fxNote, detail);
    return wrap;
  }

  /* ---------- cycle ---------- */
  // The ring carries large numbered stops (always legible); the stage names sit in a list beside
  // (desktop) or below (phone) the ring, so long labels never overflow a circle.
  const stripNum = (l) => String(l).replace(/^\s*\d+[.)]\s*/, '');
  let cycUid = 0;
  function cycle(v) {
    const n = v.stages.length;
    const S = 300, cx = 150, cy = 150, R = 112, r = n > 8 ? 17 : 20;
    const mid = 'cyc' + ++cycUid;
    const svg = s('svg', { viewBox: `0 0 ${S} ${S}`, class: 'cycle-svg', role: 'group', 'aria-label': (v.title || 'Cycle') + '. Select a stage for details.' });
    const ang = (k) => -Math.PI / 2 + (k / n) * Math.PI * 2;
    svg.appendChild(s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' }))));
    svg.appendChild(s('circle', { cx, cy, r: R, class: 'cycle-track' }));
    const gap = (r + 6) / R;
    for (let k = 0; k < n; k++) {
      const a1 = ang(k) + gap, a2 = ang(k + 1) - gap;
      if (a2 <= a1) continue;
      svg.appendChild(s('path', { class: 'cycle-arc', d: `M${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} A${R},${R} 0 0 1 ${cx + R * Math.cos(a2)},${cy + R * Math.sin(a2)}`, 'marker-end': `url(#${mid})` }));
    }
    const dot = s('circle', { r: 6, class: 'cycle-dot' });
    svg.appendChild(dot);
    const centre = s('text', { x: cx, y: cy + 5, class: 'cycle-centre', 'text-anchor': 'middle' }, '');
    svg.appendChild(centre);
    const detail = h('div', { class: 'flow-detail', 'aria-live': 'polite' });
    let active = 0, auto = !reducedMotion();
    const select = (k) => { auto = false; toggle.textContent = '▶ Play'; setActive(k); };
    const nodes = v.stages.map((st, k) => {
      const x = cx + R * Math.cos(ang(k)), y = cy + R * Math.sin(ang(k));
      const g = s('g', { class: 'cnode', tabindex: '-1', 'aria-hidden': 'true', transform: `translate(${x},${y})` },
        s('circle', { r }), s('text', { y: 6, 'text-anchor': 'middle' }, String(k + 1)));
      g.addEventListener('click', () => select(k));
      svg.appendChild(g);
      return g;
    });
    const items = v.stages.map((st, k) => h('li', null, h('button', { type: 'button', class: 'cyc-item', 'aria-label': `Stage ${k + 1}: ${stripNum(st.label)}`, onclick: () => select(k) },
      h('span', { class: 'cyc-num', 'aria-hidden': 'true' }, String(k + 1)), h('span', { class: 'cyc-label' }, stripNum(st.label)))));
    const list = h('ol', { class: 'cyc-list' }, items);
    const btns = items.map((li) => li.firstChild);
    function setActive(k) {
      active = k;
      nodes.forEach((g, j) => g.classList.toggle('active', j === k));
      btns.forEach((b, j) => { b.classList.toggle('active', j === k); b.setAttribute('aria-pressed', String(j === k)); });
      centre.textContent = `${k + 1} / ${n}`;
      clear(detail);
      detail.append(h('h4', null, `${k + 1}. ${stripNum(v.stages[k].label)}`), md(v.stages[k].detail || ''));
      if (!auto) { const a = ang(k); dot.setAttribute('cx', cx + R * Math.cos(a)); dot.setAttribute('cy', cy + R * Math.sin(a)); }
    }
    const toggle = h('button', { class: 'btn btn-ghost sm', type: 'button' }, auto ? '❚❚ Pause' : '▶ Play');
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
    return h('div', { class: 'cycle' }, h('div', { class: 'cycle-grid' }, h('div', { class: 'cycle-wrap' }, svg), h('div', { class: 'cyc-side' }, list, h('div', { class: 'visual-controls' }, toggle))), detail);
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
    let axisMax = useLog ? 0 : (maxV > 0 ? L.niceTicks(maxV, 4).ticks.slice(-1)[0] : 1);
    if (useLog) {
      minE = Math.floor(Math.log10(Math.min(...vals))) - 1;
      maxE = Math.ceil(Math.log10(Math.max(...vals)));
      if (maxE === minE) maxE++;
    }
    const frac = (val) => (useLog ? (Math.log10(val) - minE) / (maxE - minE) : axisMax > 0 ? Math.max(0, val) / axisMax : 0);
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
      // round-number ticks (0, 5, 10, 15 …); bars are scaled to the last tick
      const nt = L.niceTicks(maxV, 4);
      axisMax = nt.ticks[nt.ticks.length - 1];
      nt.ticks.forEach((t) => ticks.push(h('span', { class: 'tick', style: { left: (t / axisMax) * 100 + '%' } }, fmtNum(t))));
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
        case 'flow': return figure(v, 'v-flow', flow(v), sources, cite, true);
        case 'cycle': return figure(v, 'v-cycle', cycle(v), sources, cite);
        case 'compare': return figure(v, 'v-compare', compare(v), sources, cite);
        case 'timeline': return figure(v, 'v-timeline', timeline(v), sources, cite);
        case 'scale': return figure(v, 'v-scale', scale(v), sources, cite);
        case 'bespoke': {
          const fn = CBQ.bespoke && CBQ.bespoke[v.name];
          const body = fn ? fn(v) : h('p', { class: 'muted' }, `Diagram "${v.name}" is not available.`);
          return figure(Object.assign({ title: (CBQ.bespokeTitles || {})[v.name] }, v), 'v-bespoke b-' + v.name, body, sources, cite, !!fn && v.name !== 'forest-plot');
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
