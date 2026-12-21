/* Bespoke diagrams, part 1: shared helpers + cell, dna-helix, replication-fork, central-dogma, membrane,
 * enzyme-kinetics, dose-response, cell-cycle, apoptosis.
 * Labels are deliberately conservative, textbook-standard and schematic (not to scale). */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const { h, s, clear, reducedMotion } = CBQ;
  const B = (CBQ.bespoke = CBQ.bespoke || {});
  const T = (CBQ.bespokeTitles = CBQ.bespokeTitles || {});

  /* ---------- helpers ---------- */
  const svgBox = (w, hgt, label) => s('svg', { viewBox: `0 0 ${w} ${hgt}`, class: 'bsvg', role: 'group', 'aria-label': label });
  const txt = (x, y, str, cls, anchor, extra) => s('text', Object.assign({ x, y, class: cls || 't', 'text-anchor': anchor || 'middle' }, extra || {}), str);
  function info(defaultText) {
    const el = h('div', { class: 'b-info', 'aria-live': 'polite' }, h('p', { class: 'muted' }, defaultText || 'Tap or hover a labelled part for details.'));
    el.show = (title, body) => { clear(el); el.append(h('h4', null, title), ...(Array.isArray(body) ? body : [body]).map((p) => h('p', null, p))); };
    return el;
  }
  // Makes an SVG element an accessible hotspot that fills the info panel.
  function hot(el, panel, title, body, group) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', title);
    el.classList.add('hot');
    const show = () => {
      if (group) group.forEach((g) => g.classList.remove('sel'));
      el.classList.add('sel');
      panel.show(title, body);
    };
    el.addEventListener('click', show);
    el.addEventListener('mouseenter', show);
    el.addEventListener('focus', show);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    if (group) group.push(el);
    return el;
  }
  function slider(label, min, max, step, value, fmt, onInput) {
    const id = 'sl' + Math.random().toString(36).slice(2, 8);
    const out = h('output', { for: id, class: 'sl-out' }, fmt(value));
    const inp = h('input', { type: 'range', id, min, max, step, value: String(value) });
    inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); onInput(+inp.value); });
    return h('div', { class: 'sl' }, h('label', { for: id }, label), inp, out);
  }
  function toggle(label, on, onChange, cls) {
    const b = h('button', { type: 'button', class: 'tog ' + (cls || ''), 'aria-pressed': on ? 'true' : 'false' }, label);
    b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v ? 'true' : 'false'); onChange(v); });
    return b;
  }
  // Prev/next stepper used by process diagrams. steps: [{title, text}], onStep(i)
  // Keep the active step's highlighted element in view when the diagram sits in a phone pan
  // (.b-pan, see visuals.js). target: an SVG element, or an x in the SVG's viewBox units.
  function followPan(anchor, target, instant) {
    const fig = anchor.closest && anchor.closest('figure');
    const pan = fig && fig.querySelector('.b-pan');
    if (!pan || target == null || pan.scrollWidth <= pan.clientWidth + 4) return;
    const svg = pan.querySelector('svg');
    const pr = pan.getBoundingClientRect(), sr = svg.getBoundingClientRect();
    let cx;
    if (typeof target === 'number') cx = sr.left - pr.left + pan.scrollLeft + target * sr.width / svg.viewBox.baseVal.width;
    else { const r = target.getBoundingClientRect(); if (!r.width && !r.height) return; cx = r.left - pr.left + pan.scrollLeft + r.width / 2; }
    const left = Math.max(0, Math.min(pan.scrollWidth - pan.clientWidth, cx - pan.clientWidth / 2));
    pan.scrollTo({ left, behavior: instant || CBQ.reducedMotion() ? 'auto' : 'smooth' });
  }
  function stepper(steps, onStep, focusOf) {
    let i = 0, timer = null;
    const focus = (k) => (focusOf ? focusOf(k) : steps[k].focus != null ? steps[k].focus : (steps[k].hl || [])[0]);
    const panel = h('div', { class: 'b-info', 'aria-live': 'polite' });
    const count = h('span', { class: 'muted small' });
    const prev = h('button', { class: 'btn btn-ghost', type: 'button' }, '← Prev');
    const next = h('button', { class: 'btn btn-ghost', type: 'button' }, 'Next →');
    const play = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-pressed': 'false' }, '▶ Play');
    const go = (k) => {
      i = Math.max(0, Math.min(steps.length - 1, k));
      count.textContent = `Step ${i + 1} of ${steps.length}`;
      clear(panel); panel.append(h('h4', null, `${i + 1}. ${steps[i].title}`), h('p', null, steps[i].text));
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      onStep(i);
      requestAnimationFrame(() => followPan(panel, focus(i)));
    };
    const stop = () => { if (timer) clearInterval(timer); timer = null; play.textContent = '▶ Play'; play.setAttribute('aria-pressed', 'false'); };
    prev.addEventListener('click', () => { stop(); go(i - 1); });
    next.addEventListener('click', () => { stop(); go(i + 1); });
    play.addEventListener('click', () => {
      if (timer) return stop();
      if (i === steps.length - 1) go(0);
      play.textContent = '❚❚ Pause'; play.setAttribute('aria-pressed', 'true');
      timer = CBQ.registerTimer(setInterval(() => { if (i >= steps.length - 1) stop(); else go(i + 1); }, 3200));
    });
    const controls = h('div', { class: 'visual-controls' }, prev, play, next, count);
    panel._follow = () => followPan(panel, focus(i), true); // re-centred when the pan is (re)built
    return { controls, panel, go };
  }
  const wrap = (...kids) => h('div', { class: 'bespoke' }, ...kids);
  B._helpers = { svgBox, txt, info, hot, slider, toggle, stepper, wrap };

  /* =====================================================================
   * cell — eukaryotic (animal) cell with clickable organelles
   * ===================================================================== */
  T.cell = 'A eukaryotic (animal) cell';
  B.cell = function () {
    const panel = info('Tap or hover an organelle to learn what it does. (Schematic, not to scale.)');
    const svg = svgBox(640, 420, 'Schematic animal cell with selectable organelles');
    const grp = [];
    const add = (el, title, body) => { svg.appendChild(hot(el, panel, title, body, grp)); return el; };
    // cytoskeleton (faint)
    const cyto = s('g', { class: 'c-cyto' });
    [[70, 210, 300, 60], [90, 300, 330, 380], [560, 120, 360, 210], [520, 340, 380, 250], [200, 60, 260, 150], [430, 380, 330, 260]].forEach(([a, b, c, d]) => cyto.appendChild(s('line', { x1: a, y1: b, x2: c, y2: d })));
    // membrane + cytoplasm
    add(s('ellipse', { cx: 320, cy: 210, rx: 300, ry: 195, class: 'c-membrane' }), 'Plasma membrane',
      'A phospholipid bilayer with embedded proteins that encloses the cell and controls what enters and leaves it.');
    add(cyto, 'Cytoskeleton', 'A network of actin filaments, microtubules and intermediate filaments that gives the cell its shape, moves organelles and vesicles, and separates chromosomes during cell division.');
    // rough ER
    const rer = s('g', { class: 'c-rer' });
    [0, 1, 2].forEach((k) => {
      const r = 125 + k * 18;
      rer.appendChild(s('path', { d: `M${255 + r * Math.cos(-1.1)},${215 + r * 0.8 * Math.sin(-1.1)} A${r},${r * 0.8} 0 0 1 ${255 + r * Math.cos(1.0)},${215 + r * 0.8 * Math.sin(1.0)}` }));
      for (let a = -1.05; a < 1.0; a += 0.16) rer.appendChild(s('circle', { cx: 255 + (r + 4) * Math.cos(a), cy: 215 + (r + 4) * 0.8 * Math.sin(a), r: 2.2, class: 'c-ribo' }));
    });
    add(rer, 'Rough endoplasmic reticulum (rough ER)', ['Membrane network studded with ribosomes. Proteins destined for secretion, the plasma membrane or lysosomes are made here and enter the ER as they are synthesised.', 'Protein folding and the first steps of N-linked glycosylation take place in the ER.']);
    const ser = s('g', { class: 'c-ser' });
    ser.appendChild(s('path', { d: 'M150,330 q15,-20 30,0 t30,0 t30,0 t30,0' }));
    ser.appendChild(s('path', { d: 'M160,350 q15,-20 30,0 t30,0 t30,0' }));
    add(ser, 'Smooth endoplasmic reticulum (smooth ER)', 'ER without ribosomes. Makes lipids, stores calcium ions and, in liver cells, helps detoxify drugs and other compounds.');
    // nucleus
    const nuc = s('g', { class: 'c-nucleus' },
      s('ellipse', { cx: 255, cy: 215, rx: 105, ry: 82, class: 'c-nuc-outer' }),
      s('ellipse', { cx: 255, cy: 215, rx: 98, ry: 75, class: 'c-nuc-inner' }));
    [0.3, 1.4, 2.5, 3.6, 4.7, 5.6].forEach((a) => nuc.appendChild(s('circle', { cx: 255 + 101 * Math.cos(a), cy: 215 + 78 * Math.sin(a), r: 3.5, class: 'c-pore' })));
    add(nuc, 'Nucleus', ['Holds the cell\u2019s chromosomal DNA. It is enclosed by the nuclear envelope (two membranes) with nuclear pores that control traffic in and out.', 'DNA replication, transcription and RNA processing happen here.']);
    add(s('circle', { cx: 270, cy: 200, r: 28, class: 'c-nucleolus' }), 'Nucleolus', 'A region inside the nucleus where ribosomal RNA is transcribed and ribosomal subunits are assembled. It is not membrane-bound.');
    // Golgi
    const golgi = s('g', { class: 'c-golgi' });
    [0, 1, 2, 3, 4].forEach((k) => golgi.appendChild(s('path', { d: `M${450 + k * 3},${110 + k * 13} q45,-${22 - k * 2} 90,0`, 'stroke-width': 7 })));
    add(golgi, 'Golgi apparatus', 'Stacks of flattened membrane sacs (cisternae). Proteins arriving from the ER are modified here (for example, their glycans are trimmed and extended), then sorted and packaged into vesicles for the plasma membrane, lysosomes or secretion.');
    // vesicles (animated)
    const ves = s('g', { class: 'c-vesicle' });
    const vs = [0, 1, 2].map(() => { const c = s('circle', { r: 7 }); ves.appendChild(c); return c; });
    add(ves, 'Transport vesicles', 'Small membrane-bound carriers that bud from one compartment and fuse with another, moving cargo such as newly made proteins from the Golgi to the plasma membrane.');
    // mitochondria
    const mito = (x, y, rot) => {
      const g = s('g', { class: 'c-mito', transform: `translate(${x},${y}) rotate(${rot})` },
        s('rect', { x: -45, y: -20, width: 90, height: 40, rx: 20, class: 'c-mito-outer' }),
        s('path', { d: 'M-34,0 l8,-12 l8,24 l8,-24 l8,24 l8,-24 l8,24 l8,-24 l8,12', class: 'c-cristae' }));
      return g;
    };
    const mitos = s('g', null, mito(470, 300, -15), mito(130, 140, 25), mito(380, 365, 8));
    add(mitos, 'Mitochondria', ['Double-membrane organelles where the citric acid cycle and oxidative phosphorylation take place, producing most of the cell\u2019s ATP when oxygen is available. The folded inner membrane forms cristae.', 'They carry their own small genome, and they play a central role in the intrinsic pathway of apoptosis (release of cytochrome c).']);
    // lysosomes
    const lyso = s('g', { class: 'c-lyso' }, s('circle', { cx: 560, cy: 220, r: 16 }), s('circle', { cx: 520, cy: 255, r: 11 }));
    add(lyso, 'Lysosomes', 'Acidic, membrane-bound compartments filled with hydrolytic enzymes that break down proteins, lipids, nucleic acids and carbohydrates delivered by endocytosis and autophagy.');
    const perox = s('g', { class: 'c-perox' }, s('circle', { cx: 120, cy: 260, r: 15 }), s('rect', { x: 114, y: 254, width: 12, height: 12, class: 'c-perox-core' }));
    add(perox, 'Peroxisome', 'A small membrane-bound organelle that carries out oxidation reactions, including breakdown of very-long-chain fatty acids, and destroys the hydrogen peroxide these reactions produce using the enzyme catalase.');
    const cent = s('g', { class: 'c-centro' }, s('rect', { x: 430, y: 185, width: 22, height: 8, rx: 2 }), s('rect', { x: 452, y: 175, width: 8, height: 22, rx: 2 }));
    add(cent, 'Centrosome', 'The main microtubule-organising centre in animal cells, containing a pair of centrioles. It duplicates once per cell cycle, and the two centrosomes form the poles of the mitotic spindle.');
    const free = s('g', { class: 'c-free-ribo' });
    [[420, 240], [430, 252], [440, 238], [180, 380 - 20], [200, 365], [550, 300], [540, 312], [90, 200], [100, 190]].forEach(([x, y]) => free.appendChild(s('circle', { cx: x, cy: y, r: 3 })));
    add(free, 'Ribosomes', 'Molecular machines made of RNA and protein that translate mRNA into protein. Free ribosomes in the cytosol make cytosolic proteins; ribosomes bound to the ER make secreted and membrane proteins.');
    // labels
    const lab = s('g', { class: 'c-labels', 'aria-hidden': 'true' },
      txt(255, 145, 'Nucleus', 't small'), txt(270, 204, 'Nucleolus', 't-dark xsmall'), txt(495, 95, 'Golgi', 't small'), txt(470, 335, 'Mitochondrion', 't small'),
      txt(560, 250, 'Lysosome', 't xsmall'), txt(120, 290, 'Peroxisome', 't xsmall'), txt(428, 213, 'Centrosome', 't xsmall', 'start'), txt(150, 375, 'Smooth ER', 't xsmall'),
      txt(395, 120, 'Rough ER', 't xsmall'), txt(634, 58, 'Plasma membrane', 't xsmall', 'end'));
    svg.appendChild(lab);
    // vesicle animation: Golgi -> plasma membrane
    if (!reducedMotion()) {
      CBQ.animate(svg, (t) => vs.forEach((c, k) => {
        const p = ((t / 4) + k / 3) % 1;
        c.setAttribute('cx', 545 + p * 50); c.setAttribute('cy', 140 - p * 30); c.setAttribute('opacity', p < 0.9 ? 1 : (1 - p) * 10);
      }));
    } else vs.forEach((c, k) => { c.setAttribute('cx', 550 + k * 16); c.setAttribute('cy', 140 - k * 9); });
    return wrap(svg, panel);
  };

  /* =====================================================================
   * dna-helix — rotating B-DNA double helix
   * ===================================================================== */
  T['dna-helix'] = 'The DNA double helix';
  B['dna-helix'] = function () {
    const W = 640, H = 250, cy = 120, A = 62, x0 = 50, x1 = 590;
    const turn = 210; // px per helical turn
    const k = (2 * Math.PI) / turn;
    const bpGap = turn / 10.5; // ~10.5 bp per turn in B-DNA
    const seq = 'ATGCGTACCTAGGCATTGCAACGTTAGCAT';
    const comp = { A: 'T', T: 'A', G: 'C', C: 'G' };
    const panel = info('Tap a base pair. A pairs with T (two hydrogen bonds); G pairs with C (three hydrogen bonds).');
    const svg = svgBox(W, H, 'Animated DNA double helix with antiparallel strands');
    const back = s('g'), rungs = s('g'), front = s('g');
    const s1b = s('path', { class: 'dna-s1 back' }), s2b = s('path', { class: 'dna-s2 back' });
    const s1f = s('path', { class: 'dna-s1' }), s2f = s('path', { class: 'dna-s2' });
    back.append(s1b, s2b); front.append(s1f, s2f);
    svg.append(back, rungs, front);
    const nbp = Math.floor((x1 - x0) / bpGap);
    const rungEls = [];
    for (let i = 0; i < nbp; i++) {
      const b1 = seq[i % seq.length], b2 = comp[b1];
      const g = s('g', { class: 'rung' }, s('line', { class: 'base b-' + b1 }), s('line', { class: 'base b-' + b2 }), s('text', { class: 'base-l', 'text-anchor': 'middle' }, b1), s('text', { class: 'base-l', 'text-anchor': 'middle' }, b2));
      hot(g, panel, `${b1}–${b2} base pair`, [`${b1 === 'A' || b1 === 'T' ? 'Adenine–thymine' : 'Guanine–cytosine'} pair, held by ${b1 === 'A' || b1 === 'T' ? 'two' : 'three'} hydrogen bonds.`, 'Bases pair inside the helix; the sugar–phosphate backbones run along the outside.']);
      rungs.appendChild(g);
      rungEls.push({ g, x: x0 + bpGap * (i + 0.5) });
    }
    svg.append(
      txt(x0 - 22, cy - A + 4, "5′", 't small'), txt(x1 + 22, cy - A + 4, "3′", 't small'),
      txt(x0 - 22, cy + A + 4, "3′", 't small'), txt(x1 + 22, cy + A + 4, "5′", 't small'),
      txt(W / 2, H - 44, 'Two antiparallel sugar–phosphate backbones · bases paired in the middle', 'tm xsmall'),
      txt(W / 2, H - 29, 'About 10.5 base pairs per turn (B-DNA)', 'tm xsmall'),
      s('g', { transform: `translate(${W / 2 - 150},${H - 12})` },
        ...[['A', 'Adenine'], ['T', 'Thymine'], ['G', 'Guanine'], ['C', 'Cytosine']].map(([b, n], i) => s('g', { transform: `translate(${i * 78},0)` }, s('rect', { x: 0, y: -9, width: 12, height: 10, class: 'base-sw b-' + b }), txt(16, 0, n, 'tm xsmall', 'start')))));
    const draw = (phase) => {
      const seg = (off, wantFront) => {
        let d = '', pen = false;
        for (let x = x0; x <= x1; x += 3) {
          const th = k * (x - x0) + phase + off;
          const isFront = Math.cos(th) >= 0;
          const y = cy + A * Math.sin(th);
          if (isFront === wantFront) { d += (pen ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); pen = true; } else pen = false;
        }
        return d || 'M0,0';
      };
      s1f.setAttribute('d', seg(0, true)); s1b.setAttribute('d', seg(0, false));
      s2f.setAttribute('d', seg(Math.PI, true)); s2b.setAttribute('d', seg(Math.PI, false));
      rungEls.forEach(({ g, x }) => {
        const th = k * (x - x0) + phase;
        const ya = cy + A * Math.sin(th), yb = cy - A * Math.sin(th);
        const ym = (ya + yb) / 2;
        const [l1, l2, t1, t2] = g.children;
        l1.setAttribute('x1', x); l1.setAttribute('x2', x); l1.setAttribute('y1', ya); l1.setAttribute('y2', ym);
        l2.setAttribute('x1', x); l2.setAttribute('x2', x); l2.setAttribute('y1', ym); l2.setAttribute('y2', yb);
        const wide = Math.abs(ya - yb) > 70;
        t1.setAttribute('x', x); t1.setAttribute('y', (ya + ym) / 2 + 4); t2.setAttribute('x', x); t2.setAttribute('y', (yb + ym) / 2 + 4);
        t1.style.opacity = t2.style.opacity = wide ? 1 : 0;
        g.style.opacity = 0.45 + 0.55 * Math.abs(Math.sin(th));
      });
    };
    let running = !reducedMotion(), phase = 0, last = null;
    draw(0);
    const btn = toggle(running ? 'Pause rotation' : 'Rotate', running, (v) => { running = v; btn.textContent = v ? 'Pause rotation' : 'Rotate'; });
    CBQ.animate(svg, (t) => { if (last == null) last = t; if (running) { phase += (t - last) * 0.9; draw(phase); } last = t; });
    return wrap(svg, h('div', { class: 'visual-controls' }, btn), panel);
  };

  /* =====================================================================
   * replication-fork
   * ===================================================================== */
  T['replication-fork'] = 'The replication fork';
  B['replication-fork'] = function () {
    const svg = svgBox(700, 330, 'Replication fork with leading and lagging strands');
    const g = (cls) => s('g', { class: 'rf ' + cls });
    // parental duplex (right)
    const parental = g('rf-parent');
    parental.append(s('path', { d: 'M440,150 L690,150', class: 'strand-old' }), s('path', { d: 'M440,180 L690,180', class: 'strand-old' }));
    for (let x = 450; x < 690; x += 12) parental.appendChild(s('line', { x1: x, y1: 152, x2: x, y2: 178, class: 'rf-bp' }));
    // templates diverging to the left (cubic Béziers starting at the fork). New strands are drawn as
    // true offsets *inside* the fork, so they never sit on top of their template.
    const TOP = [[440, 150], [380, 120], [300, 80], [30, 70]], BOT = [[440, 180], [380, 210], [300, 250], [30, 260]];
    const bez = (P, t) => { const u = 1 - t; const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((i) => k.reduce((sum, kk, j) => sum + kk * P[j][i], 0)); };
    const tabs = new Map(); // arc-length tables, so positions are spread evenly along each strand
    const tOf = (P, f) => {
      if (!tabs.has(P)) { const L = [0]; let [px, py] = bez(P, 0); for (let k = 1; k <= 200; k++) { const [x, y] = bez(P, k / 200); L.push(L[k - 1] + Math.hypot(x - px, y - py)); px = x; py = y; } tabs.set(P, L); }
      const L = tabs.get(P), target = f * L[200];
      let k = 1; while (k < 200 && L[k] < target) k++;
      return (k - 1 + (target - L[k - 1]) / ((L[k] - L[k - 1]) || 1)) / 200;
    };
    const at = (P, f, off) => { // point at arc-length fraction f, pushed `off` px toward the fork's centre line (y = 165)
      const t = tOf(P, f);
      const [x, y] = bez(P, t), [x2, y2] = bez(P, Math.min(1, t + 0.01)), [x0, y0] = bez(P, Math.max(0, t - 0.01));
      let nx = -(y2 - y0), ny = x2 - x0; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      if ((165 - y) * ny < 0) { nx = -nx; ny = -ny; }
      return [x + nx * (off || 0), y + ny * (off || 0)];
    };
    const along = (P, t0, t1, off) => { let dd = ''; for (let k = 0; k <= 14; k++) { const [x, y] = at(P, t0 + ((t1 - t0) * k) / 14, off); dd += (k ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); } return dd; };
    const OFF = 15;
    const tops = g('rf-top'), bots = g('rf-bot');
    tops.append(s('path', { d: along(TOP, 0, 1, 0), class: 'strand-old' }));
    bots.append(s('path', { d: along(BOT, 0, 1, 0), class: 'strand-old' }));
    // leading strand: one continuous new strand, 5′ (left) → 3′ growing toward the fork
    const leading = g('rf-leading');
    leading.append(s('path', { d: along(TOP, 0.97, 0.1, OFF), class: 'strand-new', 'marker-end': 'url(#rf-arr)' }));
    // lagging strand: Okazaki fragments, each started from an RNA primer and extended away from the fork
    const lagging = g('rf-lagging');
    const primers = g('rf-primers');
    [[0.2, 0.42], [0.47, 0.69], [0.73, 0.95]].forEach(([t0, t1]) => {
      lagging.appendChild(s('path', { d: along(BOT, t0 + 0.03, t1, OFF), class: 'strand-new', 'marker-end': 'url(#rf-arr)' }));
      primers.appendChild(s('path', { d: along(BOT, t0, t0 + 0.035, OFF), class: 'strand-rna' }));
    });
    primers.appendChild(s('path', { d: along(BOT, 0.105, 0.14, OFF), class: 'strand-rna' })); // newest primer, just laid by primase
    const defs = s('defs', null, s('marker', { id: 'rf-arr', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'rf-arrowhead' })));
    // enzymes, placed on the structures they act on
    const E = (cls, [x, y], rx, ry, label) => { const e = g('rf-enz ' + cls); e.append(s('ellipse', { cx: x, cy: y, rx, ry }), txt(x, y + 4, label, 't-dark xsmall')); return e; };
    const helicase = E('rf-helicase', [448, 165], 22, 30, 'Helicase');
    const topo = g('rf-enz rf-topo'); topo.append(s('rect', { x: 600, y: 140, width: 60, height: 50, rx: 12 }), txt(630, 169, 'Topo', 't-dark xsmall'));
    const polLead = E('rf-pol', at(TOP, 0.13, OFF / 2), 32, 17, 'DNA pol');
    const primase = E('rf-primase', at(BOT, 0.12, OFF + 16), 28, 13, 'Primase');
    const polLag = E('rf-pol', at(BOT, 0.43, OFF / 2), 32, 17, 'DNA pol');
    const ligase = E('rf-ligase', at(BOT, 0.71, OFF / 2), 26, 13, 'Ligase');
    const ssb = g('rf-ssb'); [0.035, 0.065].forEach((t) => { const [x, y] = at(BOT, t, 0); ssb.appendChild(s('circle', { cx: x, cy: y, r: 6 })); });
    [0.035, 0.065].forEach((t) => { const [x, y] = at(TOP, t, 0); ssb.appendChild(s('circle', { cx: x, cy: y, r: 6 })); });
    const labels = s('g', { 'aria-hidden': 'true' },
      txt(30, 60, "3′", 't xsmall'), txt(30, 101, "5′", 't xsmall'), txt(26, 278, "5′", 't xsmall'), txt(30, 236, "3′", 't xsmall'),
      txt(200, 124, 'Leading strand (continuous) →', 't small'), txt(200, 210, '← Lagging strand: Okazaki fragments', 't small'),
      txt(560, 135, 'Parental DNA', 'tm xsmall'), txt(560, 210, 'Fork moves this way →', 'tm xsmall'));
    svg.append(defs, parental, tops, bots, leading, lagging, primers, ssb, topo, helicase, polLead, polLag, primase, ligase, labels,
      s('g', { transform: 'translate(20,315)', 'aria-hidden': 'true' }, s('line', { x1: 0, y1: 0, x2: 20, y2: 0, class: 'strand-old' }), txt(26, 4, 'template (parental)', 'tm xsmall', 'start'),
        s('line', { x1: 160, y1: 0, x2: 180, y2: 0, class: 'strand-new' }), txt(186, 4, 'new DNA', 'tm xsmall', 'start'),
        s('line', { x1: 270, y1: 0, x2: 290, y2: 0, class: 'strand-rna' }), txt(296, 4, 'RNA primer', 'tm xsmall', 'start')));
    const parts = [helicase, topo, polLead, primase, polLag, ligase, ssb, leading, lagging, primers];
    const steps = [
      { title: 'Topoisomerase relieves twisting', text: 'Unwinding the helix over-twists the DNA ahead of the fork. Topoisomerases cut and rejoin DNA strands to relieve this supercoiling.', hl: [topo] },
      { title: 'Helicase unwinds the double helix', text: 'The replicative helicase separates the two parental strands at the fork, using energy from ATP hydrolysis.', hl: [helicase] },
      { title: 'Single-strand binding proteins', text: 'Single-strand DNA-binding proteins (RPA in eukaryotes) coat the exposed single strands and keep them from re-pairing or forming hairpins.', hl: [ssb] },
      { title: 'Primase lays down RNA primers', text: 'DNA polymerases cannot start a new chain from scratch, so primase makes a short RNA primer that provides a starting 3′ end.', hl: [primase, primers] },
      { title: 'Leading strand: continuous synthesis', text: 'DNA polymerases only add nucleotides to a 3′ end (they synthesise 5′→3′). On the leading strand, synthesis runs toward the fork, so it can continue without interruption.', hl: [polLead, leading] },
      { title: 'Lagging strand: Okazaki fragments', text: 'On the other template, 5′→3′ synthesis runs away from the fork, so this strand is made discontinuously as short Okazaki fragments, each started from a new primer.', hl: [polLag, lagging, primers] },
      { title: 'Primer removal and ligation', text: 'RNA primers are removed and the gaps filled with DNA; DNA ligase then seals the remaining nicks to join the fragments into one continuous strand.', hl: [ligase, lagging] },
    ];
    const st = stepper(steps, (i) => parts.forEach((p) => p.classList.toggle('dim', !steps[i].hl.includes(p))));
    st.go(0);
    return wrap(svg, st.controls, st.panel);
  };

  /* =====================================================================
   * central-dogma
   * ===================================================================== */
  T['central-dogma'] = 'The central dogma: DNA → RNA → protein';
  B['central-dogma'] = function () {
    const panel = info('Tap a molecule or an arrow.');
    const svg = svgBox(660, 250, 'Central dogma: DNA to RNA to protein');
    const grp = [];
    const defs = s('defs', null, s('marker', { id: 'cd-arr', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })));
    svg.appendChild(defs);
    const box = (x, label, cls) => s('g', { class: 'cd-box ' + cls, transform: `translate(${x},110)` }, s('rect', { x: -60, y: -32, width: 120, height: 64, rx: 14 }), txt(0, 7, label, 't-dark big'));
    const arrows = [
      { d: 'M155,105 L255,105', label: 'Transcription', lx: 205, ly: 92, title: 'Transcription (DNA → RNA)', body: ['RNA polymerase copies the sequence of a gene into RNA, using one DNA strand as a template. In eukaryotes this happens in the nucleus.', 'The pre-mRNA is then processed (5′ cap, splicing, poly(A) tail) before export.'] },
      { d: 'M405,105 L505,105', label: 'Translation', lx: 455, ly: 92, title: 'Translation (RNA → protein)', body: ['Ribosomes read the mRNA three nucleotides (one codon) at a time, and transfer RNAs bring the matching amino acids, which are joined into a polypeptide chain.', 'In eukaryotes this happens in the cytoplasm (free ribosomes or ribosomes on the ER).'] },
      { d: 'M70,78 C40,20 160,20 130,78', label: 'Replication', lx: 100, ly: 22, title: 'Replication (DNA → DNA)', body: 'DNA polymerases copy the whole genome before a cell divides, so each daughter cell receives a full set of DNA.' },
      { d: 'M255,128 L155,128', label: 'Reverse transcription', lx: 205, ly: 152, dashed: true, title: 'Reverse transcription (RNA → DNA)', body: 'A special case: reverse transcriptase copies RNA into DNA. It is used by retroviruses such as HIV, and telomerase uses the same principle to extend chromosome ends from its RNA template.' },
    ];
    const pulses = [];
    arrows.forEach((a) => {
      const p = s('path', { d: a.d, class: 'cd-arrow' + (a.dashed ? ' dashed' : ''), 'marker-end': 'url(#cd-arr)' });
      const hit = s('g', null, s('path', { d: a.d, class: 'hit-stroke' }), p, txt(a.lx, a.ly, a.label, 't small'));
      svg.appendChild(hot(hit, panel, a.title, a.body, grp));
      if (!a.dashed) { const c = s('circle', { r: 5, class: 'cd-pulse' }); svg.appendChild(c); pulses.push({ c, p }); }
    });
    svg.appendChild(hot(box(100, 'DNA', 'cd-dna'), panel, 'DNA', 'The long-term store of genetic information: a double-stranded polymer of nucleotides (A, T, G, C). Genes are stretches of DNA that encode RNA and, for most, proteins.', grp));
    svg.appendChild(hot(box(330, 'RNA', 'cd-rna'), panel, 'RNA', 'Usually single-stranded; uses uracil (U) instead of thymine and ribose instead of deoxyribose. Messenger RNA (mRNA) carries a gene\u2019s instructions to the ribosome; other RNAs (rRNA, tRNA and many regulatory RNAs) have their own roles.', grp));
    svg.appendChild(hot(box(560, 'Protein', 'cd-prot'), panel, 'Protein', 'A chain of amino acids, folded into a 3D shape that determines its function. Proteins do most of the work in cells and are the targets of most drugs.', grp));
    svg.appendChild(txt(330, 228, 'Information flows DNA → RNA → protein; dashed arrow = special case', 'tm xsmall'));
    if (!reducedMotion()) {
      CBQ.animate(svg, (t) => pulses.forEach(({ c, p }, i) => {
        const len = p.getTotalLength ? p.getTotalLength() : 0;
        if (!len) return;
        const pt = p.getPointAtLength(((t / 2.2 + i * 0.33) % 1) * len);
        c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
      }));
    } else pulses.forEach(({ c }) => c.remove());
    return wrap(svg, panel);
  };

  /* =====================================================================
   * membrane — bilayer + transport modes
   * ===================================================================== */
  T.membrane = 'The plasma membrane and membrane transport';
  B.membrane = function () {
    const W = 660, H = 330, top = 120, bot = 210;
    const svg = svgBox(W, H, 'Phospholipid bilayer with transport proteins');
    const panel = info();
    svg.append(txt(20, 30, 'Outside the cell (extracellular)', 'tm small', 'start'), txt(20, H - 14, 'Inside the cell (cytosol)', 'tm small', 'start'));
    const lipids = s('g', { class: 'lipids' });
    const gaps = [[150, 205], [300, 365], [445, 520]];
    const inGap = (x) => gaps.some(([a, b]) => x > a - 4 && x < b + 4);
    for (let x = 20; x < W - 10; x += 16) {
      if (inGap(x)) continue;
      lipids.append(s('circle', { cx: x, cy: top, r: 7, class: 'lip-head' }), s('path', { d: `M${x - 3},${top + 7} l0,30 M${x + 3},${top + 7} l1,30`, class: 'lip-tail' }),
        s('circle', { cx: x, cy: bot, r: 7, class: 'lip-head' }), s('path', { d: `M${x - 3},${bot - 7} l0,-30 M${x + 3},${bot - 7} l1,-30`, class: 'lip-tail' }));
    }
    svg.appendChild(lipids);
    const chol = s('g', { class: 'chol' }, s('rect', { x: 84, y: top + 8, width: 8, height: 28, rx: 3 }), s('rect', { x: 260, y: bot - 36, width: 8, height: 28, rx: 3 }));
    svg.appendChild(chol);
    const channel = s('g', { class: 'mp mp-channel' }, s('rect', { x: 150, y: top - 18, width: 20, height: bot - top + 36, rx: 8 }), s('rect', { x: 185, y: top - 18, width: 20, height: bot - top + 36, rx: 8 }), txt(177, top - 26, 'Channel', 't xsmall'));
    const carrier = s('g', { class: 'mp mp-carrier' }, s('path', { d: `M300,${top - 18} L365,${top - 18} L355,${bot + 18} L310,${bot + 18} Z`, class: 'carrier-body' }), txt(332, top - 26, 'Carrier', 't xsmall'));
    const pump = s('g', { class: 'mp mp-pump' }, s('rect', { x: 445, y: top - 18, width: 75, height: bot - top + 36, rx: 14 }), txt(482, top - 26, 'Pump', 't xsmall'), txt(482, bot + 44, 'ATP → ADP + Pi', 't xsmall'));
    const glyco = s('g', { class: 'mp mp-glyco' }, s('rect', { x: 588, y: top - 12, width: 20, height: bot - top + 24, rx: 8 }),
      s('path', { d: `M598,${top - 12} L598,${top - 40} M598,${top - 40} L585,${top - 55} M598,${top - 40} L611,${top - 55}`, class: 'glycan-stalk' }),
      s('rect', { x: 592, y: top - 46, width: 12, height: 12, class: 'snfg-glcnac' }), s('circle', { cx: 585, cy: top - 58, r: 6, class: 'snfg-man' }), s('circle', { cx: 611, cy: top - 58, r: 6, class: 'snfg-man' }),
      txt(598, top - 72, 'Glycoprotein', 't xsmall'));
    svg.append(channel, carrier, pump, glyco);
    hot(channel, panel, 'Channel protein', 'Forms a water-filled pore that lets specific ions (e.g. K⁺, Na⁺, Ca²⁺, Cl⁻) flow rapidly down their electrochemical gradient. Many channels open or close in response to signals (gated channels). Passive: no ATP needed.');
    hot(carrier, panel, 'Carrier (transporter)', 'Binds its solute (e.g. glucose via GLUT transporters), changes shape and releases it on the other side. Facilitated diffusion moves solutes down their gradient without ATP.');
    hot(pump, panel, 'Pump (active transport)', 'Uses energy from ATP hydrolysis to move solutes against their gradient. The Na⁺/K⁺-ATPase pumps 3 Na⁺ out and 2 K⁺ in for each ATP hydrolysed.');
    hot(glyco, panel, 'Glycoprotein', 'A membrane protein carrying sugar chains (glycans) on its extracellular side. Glycans on the cell surface take part in recognition, adhesion and signalling.');
    hot(chol, panel, 'Cholesterol', 'Sits between phospholipids in animal cell membranes and modulates membrane fluidity and permeability.');
    hot(lipids, panel, 'Phospholipid bilayer', 'Two layers of phospholipids: hydrophilic (water-loving) heads face the water on each side, and hydrophobic fatty-acid tails face each other in the middle. Small non-polar molecules such as O₂ and CO₂ can diffuse straight through; ions and large polar molecules cannot.');
    // particles
    const parts = s('g', { class: 'particles' });
    svg.appendChild(parts);
    const modes = {
      diffusion: { title: 'Simple diffusion', text: 'Small non-polar molecules (O₂, CO₂) cross the bilayer directly, moving from high to low concentration. No protein or energy needed.', cls: 'p-o2', n: 6, path: (k, p) => [40 + k * 22 + (p * 10), 60 + p * 230] },
      channel: { title: 'Channel (passive)', text: 'Ions pass through the channel pore down their electrochemical gradient. Very fast; no ATP.', cls: 'p-ion', n: 5, path: (k, p) => [177, 40 + p * 260] },
      carrier: { title: 'Facilitated diffusion via a carrier', text: 'The carrier binds its solute (e.g. glucose), changes conformation and releases it on the other side, down the gradient; no ATP.', cls: 'p-glc', n: 3, path: (k, p) => [332, 40 + p * 260] },
      pump: { title: 'Active transport (Na⁺/K⁺ pump)', text: 'ATP hydrolysis powers movement against the gradient: 3 Na⁺ out (up) and 2 K⁺ in (down) per cycle.', cls: 'p-na', n: 5, path: (k, p) => (k < 3 ? [470, 300 - p * 260] : [495, 40 + p * 260]) },
    };
    let mode = 'diffusion';
    const pEls = [];
    const setMode = (m) => {
      mode = m;
      clear(parts); pEls.length = 0;
      const M = modes[m];
      for (let k = 0; k < M.n; k++) { const c = s('circle', { r: 6, class: m === 'pump' && k >= 3 ? 'p-k' : M.cls }); parts.appendChild(c); pEls.push(c); }
      btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'));
      [channel, carrier, pump].forEach((e) => e.classList.toggle('dim', !e.classList.contains('mp-' + m) && m !== 'diffusion'));
      panel.show(M.title, M.text);
      place(reducedMotion() ? 0.5 : 0);
    };
    const place = (t) => pEls.forEach((c, k) => {
      const p = reducedMotion() ? (k + 0.5) / pEls.length : ((t / 4) + k / pEls.length) % 1;
      const [x, y] = modes[mode].path(k, p);
      c.setAttribute('cx', x); c.setAttribute('cy', y);
    });
    const btns = Object.entries(modes).map(([k, M]) => { const b = h('button', { type: 'button', class: 'tog', dataset: { mode: k } }, M.title.split(' (')[0]); b.addEventListener('click', () => setMode(k)); return b; });
    setMode('diffusion');
    if (!reducedMotion()) CBQ.animate(svg, place);
    return wrap(svg, h('div', { class: 'visual-controls wrap', role: 'group', 'aria-label': 'Transport mode' }, btns), panel);
  };

  /* =====================================================================
   * Shared plotting helper
   * ===================================================================== */
  function plot(opts) {
    const W = 560, H = 330, m = { l: 58, r: 18, t: 18, b: 48 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const svg = svgBox(W, H, opts.label);
    const X = (v) => m.l + (opts.xlog ? (Math.log10(v) - Math.log10(opts.xmin)) / (Math.log10(opts.xmax) - Math.log10(opts.xmin)) : (v - opts.xmin) / (opts.xmax - opts.xmin)) * pw;
    const Y = (v) => m.t + ph - ((v - opts.ymin) / (opts.ymax - opts.ymin)) * ph;
    const axes = s('g', { class: 'axes' });
    axes.append(s('line', { x1: m.l, y1: m.t + ph, x2: m.l + pw, y2: m.t + ph }), s('line', { x1: m.l, y1: m.t, x2: m.l, y2: m.t + ph }));
    opts.xticks.forEach((v) => axes.append(s('line', { x1: X(v), y1: m.t + ph, x2: X(v), y2: m.t + ph + 5 }), s('line', { x1: X(v), y1: m.t, x2: X(v), y2: m.t + ph, class: 'grid' }), txt(X(v), m.t + ph + 18, opts.xfmt(v), 'tm xsmall')));
    opts.yticks.forEach((v) => axes.append(s('line', { x1: m.l - 5, y1: Y(v), x2: m.l, y2: Y(v) }), s('line', { x1: m.l, y1: Y(v), x2: m.l + pw, y2: Y(v), class: 'grid' }), txt(m.l - 8, Y(v) + 4, opts.yfmt(v), 'tm xsmall', 'end')));
    axes.append(txt(m.l + pw / 2, H - 8, opts.xlabel, 't small'), txt(16, m.t + ph / 2, opts.ylabel, 't small', 'middle', { transform: `rotate(-90 16 ${m.t + ph / 2})` }));
    svg.appendChild(axes);
    const layer = s('g');
    svg.appendChild(layer);
    const curve = (fn, cls) => {
      let d = '';
      for (let i = 0; i <= 200; i++) {
        const v = opts.xlog ? Math.pow(10, Math.log10(opts.xmin) + (i / 200) * (Math.log10(opts.xmax) - Math.log10(opts.xmin))) : opts.xmin + (i / 200) * (opts.xmax - opts.xmin);
        const y = Math.max(opts.ymin, Math.min(opts.ymax * 1.02, fn(v)));
        d += (i ? 'L' : 'M') + X(v).toFixed(1) + ',' + Y(y).toFixed(1);
      }
      return s('path', { d, class: cls });
    };
    // hover readout
    const cross = s('g', { class: 'readout', style: 'display:none' }, s('line', { class: 'ro-line' }), s('circle', { r: 4.5, class: 'ro-dot' }), s('rect', { class: 'ro-bg', rx: 4, height: 20 }), s('text', { class: 't xsmall' }));
    svg.appendChild(cross);
    const hit = s('rect', { x: m.l, y: m.t, width: pw, height: ph, class: 'plot-hit' });
    svg.appendChild(hit);
    const invX = (px) => { const f = (px - m.l) / pw; return opts.xlog ? Math.pow(10, Math.log10(opts.xmin) + f * (Math.log10(opts.xmax) - Math.log10(opts.xmin))) : opts.xmin + f * (opts.xmax - opts.xmin); };
    hit.addEventListener('pointermove', (e) => {
      if (!opts.readout) return;
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const xv = invX(Math.max(m.l, Math.min(m.l + pw, px)));
      const yv = opts.readout.fn(xv);
      const [line, dot, bg, label] = cross.children;
      cross.style.display = '';
      line.setAttribute('x1', X(xv)); line.setAttribute('x2', X(xv)); line.setAttribute('y1', m.t); line.setAttribute('y2', m.t + ph);
      dot.setAttribute('cx', X(xv)); dot.setAttribute('cy', Y(yv));
      label.textContent = opts.readout.fmt(xv, yv);
      const tx = Math.min(X(xv) + 8, W - 170);
      label.setAttribute('x', tx + 6); label.setAttribute('y', m.t + 14);
      bg.setAttribute('x', tx); bg.setAttribute('y', m.t); bg.setAttribute('width', 162);
    });
    hit.addEventListener('pointerleave', () => (cross.style.display = 'none'));
    return { svg, layer, X, Y, curve, m, pw, ph };
  }
  const r2 = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));

  /* =====================================================================
   * enzyme-kinetics — Michaelis–Menten with inhibitors
   * ===================================================================== */
  T['enzyme-kinetics'] = 'Michaelis–Menten kinetics (interactive)';
  B['enzyme-kinetics'] = function () {
    const st = { Vmax: 100, Km: 10, I: 0, type: 'competitive' };
    const P = plot({ label: 'Reaction rate v versus substrate concentration', xmin: 0, xmax: 100, ymin: 0, ymax: 110, xticks: [0, 20, 40, 60, 80, 100], yticks: [0, 25, 50, 75, 100],
      xfmt: (v) => v, yfmt: (v) => v, xlabel: 'Substrate concentration [S] (arbitrary units)', ylabel: 'Rate v',
      readout: { fn: (S) => rate(S), fmt: (S, v) => `[S] = ${r2(S)} → v = ${r2(v)}` } });
    // apparent parameters for each reversible inhibition type ([I]/Ki = I)
    const app = () => {
      const f = 1 + st.I;
      if (st.type === 'competitive') return { V: st.Vmax, K: st.Km * f };
      if (st.type === 'noncompetitive') return { V: st.Vmax / f, K: st.Km };
      return { V: st.Vmax / f, K: st.Km / f }; // uncompetitive
    };
    const rate = (S) => { const a = app(); return (a.V * S) / (a.K + S); };
    const eq = h('div', { class: 'b-eq' });
    const draw = () => {
      clear(P.layer);
      const a = app();
      P.layer.append(
        P.curve((S) => (st.Vmax * S) / (st.Km + S), 'curve ref'),
        s('line', { x1: P.m.l, x2: P.m.l + P.pw, y1: P.Y(a.V), y2: P.Y(a.V), class: 'guide' }),
        s('line', { x1: P.m.l, x2: P.X(Math.min(100, a.K)), y1: P.Y(a.V / 2), y2: P.Y(a.V / 2), class: 'guide' }),
        a.K <= 100 ? s('line', { x1: P.X(a.K), x2: P.X(a.K), y1: P.Y(a.V / 2), y2: P.Y(0), class: 'guide', 'data-pan-focus': '' }) : null,
        P.curve(rate, 'curve main'),
        txt(P.m.l + P.pw - 4, P.Y(a.V) - 6, 'Vmax' + (st.I ? ' (apparent)' : ''), 't xsmall', 'end'),
        txt(P.m.l + 6, P.Y(a.V / 2) - 6, 'Vmax/2', 't xsmall', 'start'),
        a.K <= 100 ? txt(P.X(a.K) + 4, P.Y(0) - 8, 'Km' + (st.I ? ' (app)' : ''), 't xsmall', 'start') : null);
      clear(eq);
      eq.append(h('code', null, 'v = Vmax·[S] / (Km + [S])'),
        h('span', null, ` Apparent Vmax = ${r2(a.V)}, apparent Km = ${r2(a.K)}.`),
        st.I ? h('span', { class: 'muted' }, st.type === 'competitive' ? ' Competitive: Km rises by (1 + [I]/Ki); Vmax unchanged — enough substrate out-competes the inhibitor.'
          : st.type === 'noncompetitive' ? ' Non-competitive (pure): Vmax falls by (1 + [I]/Ki); Km unchanged.'
            : ' Uncompetitive: Vmax and Km both fall by (1 + [I]/Ki′).') : h('span', { class: 'muted' }, ' Dashed curve = no inhibitor.'));
    };
    const sel = h('select', { 'aria-label': 'Inhibition type' }, ['competitive', 'noncompetitive', 'uncompetitive'].map((t) => h('option', { value: t }, t === 'noncompetitive' ? 'non-competitive' : t)));
    sel.addEventListener('change', () => { st.type = sel.value; draw(); });
    draw();
    return wrap(P.svg, eq, h('div', { class: 'sliders' },
      slider('Vmax', 20, 100, 1, st.Vmax, (v) => v, (v) => { st.Vmax = v; draw(); }),
      slider('Km', 1, 60, 0.5, st.Km, (v) => v, (v) => { st.Km = v; draw(); }),
      slider('Inhibitor [I]/Ki', 0, 10, 0.1, 0, (v) => v.toFixed(1), (v) => { st.I = v; draw(); }),
      h('div', { class: 'sl' }, h('label', null, 'Inhibition type'), sel)));
  };

  /* =====================================================================
   * dose-response — Hill equation, log axis
   * ===================================================================== */
  T['dose-response'] = 'Dose–response curve (interactive)';
  B['dose-response'] = function () {
    const st = { lec: 0, Emax: 100, n: 1 };
    const E = (C) => CBQLogic.hill(C, Math.pow(10, st.lec), st.Emax, st.n, 0);
    const P = plot({ label: 'Response versus log drug concentration', xlog: true, xmin: 1e-3, xmax: 1e3, ymin: 0, ymax: 110, xticks: [1e-3, 1e-2, 1e-1, 1, 10, 100, 1e3], yticks: [0, 25, 50, 75, 100],
      xfmt: (v) => CBQ.fmtNum(v), yfmt: (v) => v + '%', xlabel: 'Drug concentration (log scale, arbitrary units)', ylabel: 'Response (% of system max)',
      readout: { fn: (C) => E(C), fmt: (C, y) => `[D] = ${CBQ.fmtNum(+C.toPrecision(2))} → ${y.toFixed(0)}%` } });
    const eq = h('div', { class: 'b-eq' });
    const draw = () => {
      clear(P.layer);
      const ec = Math.pow(10, st.lec);
      P.layer.append(
        P.curve((C) => CBQLogic.hill(C, 1, 100, 1, 0), 'curve ref'),
        s('line', { x1: P.m.l, x2: P.X(ec), y1: P.Y(st.Emax / 2), y2: P.Y(st.Emax / 2), class: 'guide' }),
        s('line', { x1: P.X(ec), x2: P.X(ec), y1: P.Y(st.Emax / 2), y2: P.Y(0), class: 'guide' }),
        s('line', { x1: P.m.l, x2: P.m.l + P.pw, y1: P.Y(st.Emax), y2: P.Y(st.Emax), class: 'guide' }),
        P.curve(E, 'curve main'),
        s('circle', { cx: P.X(ec), cy: P.Y(st.Emax / 2), r: 5, class: 'ro-dot', 'data-pan-focus': '' }),
        txt(P.X(ec) + 6, P.Y(0) - 8, 'EC50', 't xsmall', 'start'), txt(P.m.l + P.pw - 4, P.Y(st.Emax) - 6, 'Emax', 't xsmall', 'end'));
      clear(eq);
      eq.append(h('code', null, 'E = Emax·[D]ⁿ / (EC50ⁿ + [D]ⁿ)'),
        h('span', null, ` EC50 = ${CBQ.fmtNum(+ec.toPrecision(2))}, Emax = ${st.Emax}%, Hill slope n = ${st.n}.`),
        h('span', { class: 'muted' }, ' Dashed = reference drug (EC50 = 1, Emax = 100%, n = 1). Left-shift = more potent (lower EC50); higher plateau = greater efficacy (Emax); larger n = steeper curve.'));
    };
    draw();
    return wrap(P.svg, eq, h('div', { class: 'sliders' },
      slider('log₁₀ EC50 (potency)', -2, 2, 0.1, 0, (v) => v.toFixed(1) + ' (EC50 = ' + CBQ.fmtNum(+Math.pow(10, v).toPrecision(2)) + ')', (v) => { st.lec = v; draw(); }),
      slider('Emax (efficacy)', 10, 100, 1, 100, (v) => v + '%', (v) => { st.Emax = v; draw(); }),
      slider('Hill slope n', 0.5, 4, 0.1, 1, (v) => v.toFixed(1), (v) => { st.n = v; draw(); })));
  };

  /* =====================================================================
   * cell-cycle
   * ===================================================================== */
  T['cell-cycle'] = 'The eukaryotic cell cycle';
  B['cell-cycle'] = function () {
    const panel = info('Tap a phase or a checkpoint. Sector sizes are illustrative of a typical ~24-hour mammalian cycle.');
    const svg = svgBox(620, 400, 'Cell cycle with phases and checkpoints');
    const cx = 300, cy = 200, R = 140, r0 = 78;
    const phases = [
      { id: 'G1', frac: 0.46, cls: 'ph-g1', title: 'G1 phase (gap 1)', body: ['The cell grows and decides whether to divide. Growth-factor signalling raises cyclin D, which activates CDK4/6.', 'Drug link: CDK4/6 inhibitors (palbociclib, ribociclib, abemaciclib) block this step and are used in hormone receptor-positive breast cancer.'] },
      { id: 'S', frac: 0.33, cls: 'ph-s', title: 'S phase (synthesis)', body: 'The DNA is replicated, so each chromosome now consists of two sister chromatids. Cyclin E–CDK2 helps trigger S-phase entry and cyclin A–CDK2 drives progression.' },
      { id: 'G2', frac: 0.16, cls: 'ph-g2', title: 'G2 phase (gap 2)', body: 'The cell continues to grow and checks that DNA replication is complete and the DNA is undamaged before mitosis.' },
      { id: 'M', frac: 0.05, cls: 'ph-m', title: 'M phase (mitosis + cytokinesis)', body: 'Cyclin B–CDK1 drives entry into mitosis. Sister chromatids are separated to opposite poles (prophase, prometaphase, metaphase, anaphase, telophase), and the cell divides (cytokinesis).' },
    ];
    const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    let a0 = -Math.PI / 2;
    const grp = [];
    phases.forEach((p) => {
      const a1 = a0 + p.frac * 2 * Math.PI;
      const large = p.frac > 0.5 ? 1 : 0;
      const [x1, y1] = pt(a0, R), [x2, y2] = pt(a1, R), [x3, y3] = pt(a1, r0), [x4, y4] = pt(a0, r0);
      const mid = (a0 + a1) / 2;
      const [lx, ly] = pt(mid, (R + r0) / 2);
      const g = s('g', { class: 'ph ' + p.cls }, s('path', { d: `M${x1},${y1} A${R},${R} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 ${large} 0 ${x4},${y4} Z` }), txt(lx, ly + 6, p.id, 't-dark big'));
      svg.appendChild(hot(g, panel, p.title, p.body, grp));
      p.a0 = a0; p.a1 = a1;
      a0 = a1;
    });
    // G0
    const [gx, gy] = pt(-Math.PI / 2 + 0.46 * Math.PI, R + 70);
    const g0 = s('g', { class: 'ph ph-g0' }, s('circle', { cx: gx + 40, cy: gy, r: 30 }), txt(gx + 40, gy + 5, 'G0', 't-dark'), s('path', { d: `M${gx + 5},${gy - 18} L${pt(0.9, R)[0] + 5},${pt(0.9, R)[1] + 5}`, class: 'g0-link' }));
    svg.appendChild(hot(g0, panel, 'G0 (quiescence)', 'Cells can exit the cycle from G1 into a non-dividing resting state, G0. Many cells in the adult body are in G0; some can re-enter the cycle when stimulated.', grp));
    // checkpoints
    const cps = [
      { a: phases[0].a1, label: 'G1/S', title: 'G1/S checkpoint (restriction point)', body: ['Once past this point the cell is committed to divide. Cyclin D–CDK4/6 and then cyclin E–CDK2 phosphorylate RB, releasing E2F transcription factors that switch on S-phase genes.', 'DNA damage can halt the cycle here via p53 and its target p21. This checkpoint is disrupted in most cancers.'] },
      { a: phases[2].a1, label: 'G2/M', anchor: 'end', dx: -4, title: 'G2/M checkpoint', body: 'Mitosis is blocked until DNA replication is complete and DNA damage is repaired; the checkpoint kinases ATR–CHK1 and ATM–CHK2 restrain cyclin B–CDK1 activation.' },
      { a: phases[3].a0 + phases[3].frac * Math.PI, label: 'SAC', anchor: 'start', dx: 6, title: 'Spindle assembly checkpoint (metaphase → anaphase)', body: 'Anaphase is delayed until every chromosome is properly attached to spindle microtubules, protecting against chromosome mis-segregation (aneuploidy).' },
    ];
    cps.forEach((c) => {
      const [x, y] = pt(c.a, R + 18), [lx, ly] = pt(c.a, R + 46);
      const g = s('g', { class: 'cp' }, s('rect', { x: x - 9, y: y - 9, width: 18, height: 18, rx: 3, transform: `rotate(45 ${x} ${y})` }), txt(lx + (c.dx || 0), ly + 4, c.label, 't small', c.anchor));
      svg.appendChild(hot(g, panel, c.title, c.body, grp));
    });
    // progress marker travelling round the inner edge of the ring (keeps the hub text clear)
    const needle = s('circle', { cx, cy: cy - r0 + 3, r: 6, class: 'cc-marker' });
    svg.append(s('circle', { cx, cy, r: r0 - 6, class: 'cc-hub' }), txt(cx, cy - 4, 'Interphase = G1 + S + G2', 'tm xsmall'), txt(cx, cy + 12, '◆ = checkpoint', 'tm xsmall'), needle);
    if (!reducedMotion()) CBQ.animate(svg, (t) => { const a = ((t / 16) % 1) * 360; needle.setAttribute('transform', `rotate(${a} ${cx} ${cy})`); });
    return wrap(svg, panel);
  };

  /* =====================================================================
   * apoptosis — extrinsic & intrinsic pathways, BCL-2 + venetoclax toggle
   * ===================================================================== */
  T.apoptosis = 'Apoptosis: extrinsic and intrinsic pathways';
  B.apoptosis = function () {
    const svg = svgBox(720, 470, 'Apoptosis pathways');
    const panel = info('Toggle the triggers and drugs, or tap a node.');
    const N = {
      lig: [120, 40, 'Death ligand', 'e.g. FasL, TRAIL', 'Death ligands such as Fas ligand (FasL) and TRAIL are made by other cells (e.g. immune cells) and bind death receptors on the target cell.'],
      rec: [120, 110, 'Death receptor', 'e.g. Fas, TRAIL-R', 'Members of the TNF receptor family with a cytoplasmic death domain. Ligand binding clusters the receptors.'],
      disc: [120, 180, 'DISC', 'FADD + pro-caspase-8', 'The death-inducing signalling complex: the adaptor FADD recruits pro-caspase-8, which becomes activated by induced proximity.'],
      c8: [120, 255, 'Caspase-8', 'initiator', 'An initiator caspase. It directly activates executioner caspases, and can cleave BID to tBID, which engages the intrinsic (mitochondrial) pathway.'],
      stress: [450, 40, 'Cell stress', 'e.g. DNA damage', 'Internal damage signals such as DNA damage, oncogene stress or loss of survival signals activate the intrinsic pathway (often via p53).'],
      bh3: [450, 110, 'BH3-only proteins', 'e.g. BIM, PUMA, NOXA, BID', 'Pro-apoptotic sensors of stress. They activate BAX/BAK and/or neutralise the anti-apoptotic BCL-2 family proteins.'],
      bax: [450, 180, 'BAX / BAK', 'pore formers', 'Effector proteins that oligomerise in the outer mitochondrial membrane, causing mitochondrial outer membrane permeabilisation (MOMP).'],
      cytc: [450, 255, 'Cytochrome c release', 'MOMP', 'Cytochrome c leaves the mitochondrial intermembrane space and enters the cytosol. MOMP is usually regarded as a point of no return.'],
      apop: [450, 325, 'Apoptosome', 'Apaf-1 + caspase-9', 'Cytochrome c binds Apaf-1, which assembles into the apoptosome and activates the initiator caspase-9.'],
      bcl2: [640 - 85, 180, 'BCL-2, BCL-xL, MCL-1', 'anti-apoptotic', 'Anti-apoptotic BCL-2 family proteins bind and restrain BAX/BAK and BH3-only proteins. Many cancers over-express them to evade apoptosis (e.g. BCL-2 in chronic lymphocytic leukaemia).'],
      exec: [285, 395, 'Caspase-3 / -7', 'executioners', 'Executioner caspases cleave hundreds of cellular proteins, dismantling the cell in an orderly way.'],
    };
    // nudge BCL-2 box to the right column
    N.bcl2[0] = 632; N.bcl2[1] = 180;
    const E = [['lig', 'rec'], ['rec', 'disc'], ['disc', 'c8'], ['c8', 'exec'], ['stress', 'bh3'], ['bh3', 'bax'], ['bax', 'cytc'], ['cytc', 'apop'], ['apop', 'exec'], ['c8', 'bh3', 'tBID']];
    const defs = s('defs', null,
      s('marker', { id: 'ap-arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })),
      s('marker', { id: 'ap-bar', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 10, markerHeight: 10, orient: 'auto' }, s('path', { d: 'M5,0 L5,10', class: 'mk-bar' })));
    svg.appendChild(defs);
    const edgeEls = {};
    const BW = 160, BH = 46;
    E.forEach(([a, b, lab]) => {
      const [x1, y1] = N[a], [x2, y2] = N[b];
      let d;
      if (b === 'exec') d = `M${x1},${y1 + BH / 2} C${x1},${y2 - 20} ${x2 + (x1 < x2 ? -60 : 60)},${y2 - 40} ${x2 + (x1 < x2 ? -40 : 40)},${y2 - BH / 2 - 2}`;
      else if (lab) d = `M${x1 + BW / 2},${y1} C${x1 + BW / 2 + 60},${y1} ${x2 - BW / 2 - 60},${y2} ${x2 - BW / 2 - 2},${y2}`;
      else d = `M${x1},${y1 + BH / 2} L${x2},${y2 - BH / 2 - 3}`;
      const p = s('path', { d, class: 'ap-edge' + (lab ? ' dashed' : ''), 'marker-end': 'url(#ap-arr)' });
      svg.appendChild(p);
      if (lab) svg.appendChild(txt(285, 166, 'cleaves BID → tBID', 'tm xsmall'));
      edgeEls[a + '>' + b] = p;
    });
    const inh = s('path', { d: `M${N.bcl2[0] - 72},${N.bcl2[1]} L${N.bax[0] + BW / 2 + 6},${N.bax[1]}`, class: 'ap-edge inhib', 'marker-end': 'url(#ap-bar)' });
    svg.appendChild(inh);
    const nodeEls = {};
    const grp = [];
    Object.entries(N).forEach(([id, [x, y, l1, l2, body]]) => {
      const w = id === 'bcl2' ? 140 : BW;
      const g = s('g', { class: 'ap-node n-' + id, transform: `translate(${x - w / 2},${y - BH / 2})` }, s('rect', { width: w, height: BH, rx: 10 }), txt(w / 2, 19, l1, 't-dark small'), txt(w / 2, 35, l2, 't-dark xsmall'));
      svg.appendChild(hot(g, panel, l1, body, grp));
      nodeEls[id] = g;
    });
    const ven = s('g', { class: 'drug-badge', transform: `translate(${N.bcl2[0] - 50},${N.bcl2[1] + 30})` }, s('rect', { width: 100, height: 22, rx: 11 }), txt(50, 15, 'venetoclax', 't-dark xsmall'));
    svg.appendChild(ven);
    const outcome = s('g', { transform: 'translate(360,452)' }, s('text', { class: 't small', 'text-anchor': 'middle' }));
    svg.appendChild(outcome);
    svg.appendChild(txt(120, 15, 'Extrinsic (death receptor)', 't small'));
    svg.appendChild(txt(450, 15, 'Intrinsic (mitochondrial)', 't small'));
    const st = { ext: false, intr: true, bcl2hi: false, ven: false };
    const update = () => {
      const extOn = st.ext;
      const bh3On = st.intr || extOn; // tBID from caspase-8 also engages the intrinsic arm
      const blocked = st.bcl2hi && !st.ven;
      const baxOn = bh3On && !blocked;
      const on = { lig: extOn, rec: extOn, disc: extOn, c8: extOn, stress: st.intr, bh3: bh3On, bax: baxOn, cytc: baxOn, apop: baxOn, bcl2: st.bcl2hi && !st.ven };
      on.exec = extOn || baxOn;
      Object.entries(nodeEls).forEach(([id, g]) => g.classList.toggle('on', !!on[id]));
      Object.entries(edgeEls).forEach(([k, p]) => { const [a, b] = k.split('>'); p.classList.toggle('on', !!on[a] && !!on[b] && !(b === 'bh3' && !extOn)); });
      inh.classList.toggle('on', on.bcl2);
      inh.style.opacity = st.bcl2hi ? 1 : 0.25;
      ven.style.display = st.ven ? '' : 'none';
      nodeEls.bcl2.classList.toggle('blocked', st.ven);
      outcome.firstChild.textContent = on.exec ? '→ Apoptosis (cell shrinks, DNA fragments, membrane blebs)' : st.bcl2hi && st.intr && !st.ven ? '→ Cell survives: BCL-2 holds BAX/BAK in check' : '→ No apoptotic signal';
      outcome.firstChild.setAttribute('class', on.exec ? 't small strong' : 'tm small');
    };
    update();
    const controls = h('div', { class: 'visual-controls wrap' },
      toggle('Death ligand present', st.ext, (v) => { st.ext = v; update(); }),
      toggle('Cell stress (intrinsic)', st.intr, (v) => { st.intr = v; update(); }),
      toggle('High BCL-2 (as in some cancers)', st.bcl2hi, (v) => { st.bcl2hi = v; update(); }),
      toggle('Add venetoclax (BCL-2 inhibitor)', st.ven, (v) => { st.ven = v; update(); }, 'drug'));
    return wrap(svg, controls, panel, h('p', { class: 'muted small' }, 'Simplified teaching model. Venetoclax is a BH3 mimetic that binds BCL-2 and frees pro-apoptotic proteins.'));
  };
})();
