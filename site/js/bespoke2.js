/* Bespoke diagrams, part 2: rtk-cascade, warburg, n-glycan, antibody, adc, protac, checkpoint, car-t,
 * synthetic-lethality. Schematic teaching models with conservative, textbook-standard labels (not to scale). */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const { h, s, clear, reducedMotion } = CBQ;
  const B = (CBQ.bespoke = CBQ.bespoke || {});
  const T = (CBQ.bespokeTitles = CBQ.bespokeTitles || {});
  const { svgBox, txt, info, hot, toggle, stepper, wrap } = B._helpers;
  let uid = 0;
  const nid = (p) => p + '-' + ++uid;

  function arrowDefs(prefix) {
    const a = nid(prefix + 'a'), b = nid(prefix + 'b'), w = nid(prefix + 'w');
    const defs = s('defs', null,
      s('marker', { id: a, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })),
      // for thick strokes: marker size scales with stroke width, so use a smaller multiplier
      s('marker', { id: w, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 2.4, markerHeight: 2.4, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'mk-arrow' })),
      s('marker', { id: b, viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 10, markerHeight: 10, orient: 'auto' }, s('path', { d: 'M5,0 L5,10', class: 'mk-bar' })));
    return { defs, arrow: `url(#${a})`, arrowWide: `url(#${w})`, bar: `url(#${b})` };
  }
  // Rounded box with one or two text lines.
  function box(x, y, w, hgt, l1, l2, cls) {
    return s('g', { class: 'nb ' + (cls || ''), transform: `translate(${x - w / 2},${y - hgt / 2})` },
      s('rect', { width: w, height: hgt, rx: 10 }),
      txt(w / 2, l2 ? hgt / 2 - 2 : hgt / 2 + 4, l1, 't-dark small'),
      l2 ? txt(w / 2, hgt / 2 + 13, l2, 't-dark xsmall') : null);
  }
  // Dots travelling along paths. flows(): [{ path, n }]
  function particles(svg, layer, cls) {
    let items = [];
    const rebuild = (flows) => {
      clear(layer); items = [];
      flows.forEach((f) => { for (let k = 0; k < f.n; k++) { const c = s('circle', { r: f.r || 4, class: f.cls || cls }); layer.appendChild(c); items.push({ c, p: f.path, k, n: f.n, speed: f.speed || 1 }); } });
      place(reducedMotion() ? null : 0);
    };
    const place = (t) => items.forEach((it) => {
      const len = it.p.getTotalLength ? it.p.getTotalLength() : 0;
      if (!len) return;
      const f = t == null ? (it.k + 0.5) / it.n : ((t * 0.35 * it.speed) + it.k / it.n) % 1;
      const pt = it.p.getPointAtLength(f * len);
      it.c.setAttribute('cx', pt.x); it.c.setAttribute('cy', pt.y);
    });
    if (!reducedMotion()) CBQ.animate(svg, place);
    return rebuild;
  }
  const mini = (cls) => s('g', { class: 'mini-ab ' + (cls || '') },
    s('path', { d: 'M0,0 L0,14 M0,0 L-9,-11 M0,0 L9,-11', class: 'ab-line' }));

  /* =====================================================================
   * rtk-cascade — EGFR → RAS → RAF → MEK → ERK with drug/mutation toggles
   * ===================================================================== */
  T['rtk-cascade'] = 'Receptor tyrosine kinase signalling: the RAS–MAPK cascade';
  B['rtk-cascade'] = function () {
    const W = 560, H = 596, X = 200;
    const svg = svgBox(W, H, 'Growth factor receptor signalling cascade from receptor to nucleus');
    const panel = info('Tap a component for details. Try: RAS mutation + EGFR inhibitor: a drug acting upstream of an always-on component cannot switch the pathway off.');
    const D = arrowDefs('rtk');
    svg.appendChild(D.defs);
    svg.append(s('rect', { x: 0, y: 103, width: W, height: 30, class: 'mem-band' }),
      txt(W - 10, 96, 'Outside the cell', 'tm xsmall', 'end'), txt(W - 10, 150, 'Cytoplasm', 'tm xsmall', 'end'));
    const nodes = {
      lig: { y: 36, l1: 'Growth factor', l2: 'e.g. EGF', body: 'A signalling protein such as epidermal growth factor (EGF) binds the extracellular part of its receptor.' },
      rec: { y: 118, l1: 'Receptor (RTK)', l2: 'e.g. EGFR — dimer', body: ['Ligand binding brings two receptors together (dimerisation). Their intracellular kinase domains then phosphorylate each other on tyrosine residues (autophosphorylation).', 'The phosphotyrosines are docking sites for adaptor proteins.'] },
      grb: { y: 196, l1: 'GRB2 / SOS', l2: 'adaptor + GEF', body: 'The adaptor GRB2 binds phosphotyrosines and recruits SOS, a guanine nucleotide exchange factor (GEF) that makes RAS swap GDP for GTP.' },
      ras: { y: 274, l1: 'RAS', l2: 'GDP → GTP (on)', body: ['RAS is a small GTPase: a molecular switch that is ON when bound to GTP and OFF when bound to GDP. It switches itself off by hydrolysing GTP, helped by GTPase-activating proteins (GAPs).', 'Oncogenic mutations (for example at codon 12 of KRAS) impair GTP hydrolysis, so RAS stays ON without any upstream signal.'] },
      raf: { y: 352, l1: 'RAF', l2: 'kinase (e.g. BRAF)', body: 'GTP-bound RAS recruits and activates RAF kinases. Activating BRAF mutations such as V600E occur in many melanomas and are targeted by BRAF inhibitors.' },
      mek: { y: 430, l1: 'MEK', l2: 'kinase', body: 'RAF phosphorylates and activates MEK1/2, which in turn phosphorylate ERK.' },
      erk: { y: 508, l1: 'ERK', l2: 'kinase (MAPK)', body: 'Activated ERK1/2 move into the nucleus and phosphorylate transcription factors, switching on genes that drive cell growth and division.' },
    };
    const order = ['lig', 'rec', 'grb', 'ras', 'raf', 'mek', 'erk'];
    const edges = [];
    for (let i = 0; i < order.length - 1; i++) {
      const a = nodes[order[i]], b = nodes[order[i + 1]];
      const p = s('path', { d: `M${X},${a.y + 20} L${X},${b.y - 22}`, class: 'sig-edge', 'marker-end': D.arrow });
      svg.appendChild(p); edges.push({ from: order[i], to: order[i + 1], p });
    }
    const toNuc = s('path', { d: `M${X + 75},${nodes.erk.y} L${X + 186},${nodes.erk.y}`, class: 'sig-edge', 'marker-end': D.arrow });
    svg.appendChild(toNuc);
    // Left-hand bracket: RAF → MEK → ERK is the three-tier MAP kinase module.
    const bx = X - 92;
    svg.append(s('path', { d: `M${bx + 8},${nodes.raf.y - 21} L${bx},${nodes.raf.y - 21} L${bx},${nodes.erk.y + 21} L${bx + 8},${nodes.erk.y + 21}`, class: 'rtk-bracket' }),
      txt(bx - 8, nodes.mek.y - 4, 'MAP kinase', 'tm small', 'end'), txt(bx - 8, nodes.mek.y + 12, 'cascade', 'tm small', 'end'));
    const pLayer = s('g', { class: 'particles' });
    svg.appendChild(pLayer);
    const grp = [];
    Object.entries(nodes).forEach(([id, n]) => {
      n.el = id === 'lig' ? s('g', { class: 'nb sig-lig' }, s('circle', { cx: X, cy: n.y, r: 16 }), txt(X + 26, n.y - 2, n.l1, 't small', 'start'), txt(X + 26, n.y + 12, n.l2, 'tm xsmall', 'start'))
        : box(X, n.y, 150, 42, n.l1, n.l2, 'sig-' + id);
      svg.appendChild(hot(n.el, panel, n.l1, n.body, grp));
    });
    const nuc = s('g', { class: 'nb sig-nuc' }, s('rect', { x: X + 192, y: nodes.erk.y - 40, width: 160, height: 80, rx: 30 }),
      txt(X + 272, nodes.erk.y - 8, 'Nucleus', 't-dark small'), txt(X + 272, nodes.erk.y + 10, 'growth & division genes', 't-dark xsmall'));
    svg.appendChild(hot(nuc, panel, 'Gene expression', 'Transcription factors activated by ERK switch on genes that push the cell into the cell cycle. Persistent activation of this pathway is a common driver of cancer.', grp));
    const drug = (y, label) => { const g = s('g', { class: 'drug-badge', transform: `translate(${X + 85},${y - 11})` }, s('rect', { width: 140, height: 22, rx: 11 }), txt(70, 15, label, 't-dark xsmall')); svg.appendChild(g); return g; };
    const tkiB = drug(nodes.rec.y, 'EGFR kinase inhibitor');
    const mekB = drug(nodes.mek.y, 'MEK inhibitor');
    const mutB = s('g', { class: 'mut-badge', transform: `translate(${X - 196},${nodes.ras.y - 11})` }, s('rect', { width: 118, height: 22, rx: 11 }), txt(59, 15, 'oncogenic mutation', 't-dark xsmall'));
    svg.appendChild(mutB);
    const outcome = txt(W / 2, H - 12, '', 't small');
    svg.appendChild(outcome);
    const st = { lig: true, mut: false, tki: false, meki: false };
    const rebuild = particles(svg, pLayer, 'sig-dot');
    const update = () => {
      const on = { lig: st.lig };
      on.rec = st.lig && !st.tki;
      on.grb = on.rec;
      on.ras = on.rec || st.mut;
      on.raf = on.ras;
      on.mek = on.raf;
      on.erk = on.mek && !st.meki;
      order.forEach((id) => nodes[id].el.classList.toggle('on', !!on[id]));
      nuc.classList.toggle('on', on.erk);
      const flows = [];
      edges.forEach((e) => { const live = on[e.from] && on[e.to]; e.p.classList.toggle('on', live); if (live) flows.push({ path: e.p, n: 2 }); });
      toNuc.classList.toggle('on', on.erk); if (on.erk) flows.push({ path: toNuc, n: 2 });
      rebuild(flows);
      tkiB.style.display = st.tki ? '' : 'none';
      mekB.style.display = st.meki ? '' : 'none';
      mutB.style.display = st.mut ? '' : 'none';
      nodes.rec.el.classList.toggle('blocked', st.tki);
      nodes.mek.el.classList.toggle('blocked', st.meki);
      outcome.textContent = on.erk
        ? (st.mut && !on.rec ? 'Pathway ON without the receptor: mutant RAS bypasses the upstream drug' : 'Pathway ON → proliferation signal reaches the nucleus')
        : (st.meki && on.mek ? 'Pathway blocked downstream at MEK → no ERK signal' : 'Pathway OFF → no proliferation signal');
      outcome.setAttribute('class', (on.erk ? 't small strong' : 'tm small') + ' svg-outcome');
      outLine.textContent = outcome.textContent; outLine.classList.toggle('on', on.erk);
    };
    // HTML copy of the outcome below the diagram: announced to screen readers, and shown on phones where
    // the in-diagram caption can sit partly outside the pan.
    const outLine = h('p', { class: 'b-outcome', 'aria-live': 'polite' });
    update();
    const controls = h('div', { class: 'visual-controls wrap' },
      toggle('Growth factor present', st.lig, (v) => { st.lig = v; update(); }),
      toggle('Oncogenic RAS mutation', st.mut, (v) => { st.mut = v; update(); }),
      toggle('EGFR kinase inhibitor', st.tki, (v) => { st.tki = v; update(); }, 'drug'),
      toggle('MEK inhibitor', st.meki, (v) => { st.meki = v; update(); }, 'drug'));
    return wrap(svg, outLine, controls, panel, h('p', { class: 'muted small' }, 'Simplified teaching model: RAS also activates other branches such as PI3K–AKT (not shown).'));
  };

  /* =====================================================================
   * warburg — normal vs tumour cell glucose fate, oxygen toggle
   * ===================================================================== */
  T.warburg = 'The Warburg effect (aerobic glycolysis)';
  B.warburg = function () {
    const W = 660, H = 400;
    const svg = svgBox(W, H, 'Glucose metabolism in a normal cell versus a tumour cell');
    const panel = info('Toggle oxygen, or tap part of a cell.');
    const D = arrowDefs('wb');
    svg.appendChild(D.defs);
    const grp = [];
    const cells = [
      { x: 170, name: 'Normal differentiated cell', key: 'normal' },
      { x: 490, name: 'Proliferating tumour cell', key: 'tumour' },
    ];
    const flowsAll = [];
    cells.forEach((c) => {
      const g = s('g', { class: 'wb-cell wb-' + c.key });
      g.append(s('rect', { x: c.x - 145, y: 50, width: 290, height: 300, rx: 40, class: 'wb-outline' }), txt(c.x, 22, c.name, 't small strong'));
      svg.appendChild(g);
      const glut = s('g', { class: 'nb wb-glut' }, s('rect', { x: c.x - 14, y: 40, width: 28, height: 22, rx: 6 }), txt(c.x + 22, 72, 'GLUT', 'tm xsmall', 'start'));
      const glc = s('path', { d: `M${c.x},30 L${c.x},96`, class: 'wb-flow', 'marker-end': D.arrow });
      const gly = box(c.x, 120, 236, 44, 'Glycolysis', 'glucose → 2 pyruvate · net 2 ATP', 'wb-gly');
      const toMito = s('path', { d: `M${c.x - 30},142 C${c.x - 50},180 ${c.x - 70},200 ${c.x - 75},236`, class: 'wb-flow', 'marker-end': D.arrow });
      const toLac = s('path', { d: `M${c.x + 30},142 C${c.x + 50},180 ${c.x + 70},200 ${c.x + 75},236`, class: 'wb-flow', 'marker-end': D.arrow });
      const mito = s('g', { class: 'nb wb-mito' }, s('rect', { x: c.x - 135, y: 240, width: 120, height: 56, rx: 26 }), txt(c.x - 75, 263, 'Mitochondrion', 't-dark xsmall'), txt(c.x - 75, 280, 'TCA + OXPHOS', 't-dark xsmall'));
      const lac = s('g', { class: 'nb wb-lac' }, s('rect', { x: c.x + 20, y: 240, width: 110, height: 56, rx: 12 }), txt(c.x + 75, 263, 'Lactate', 't-dark small'), txt(c.x + 75, 280, '(exported)', 't-dark xsmall'));
      const atp = s('g', null, txt(c.x, 322, '', 'tm xsmall'), txt(c.x, 337, '', 'tm xsmall'));
      svg.append(glc, toMito, toLac);
      [glut, gly, mito, lac].forEach((e) => svg.appendChild(e));
      svg.appendChild(atp);
      hot(glut, panel, 'Glucose transporters (GLUT)', 'Glucose enters cells through GLUT transporters by facilitated diffusion. Many tumours take up much more glucose than surrounding tissue, which is why the glucose analogue FDG (fluorodeoxyglucose) lights them up on PET scans.', grp);
      hot(gly, panel, 'Glycolysis', 'In the cytosol, one glucose is split into two pyruvate, with a net gain of 2 ATP and 2 NADH. It needs no oxygen.', grp);
      hot(mito, panel, 'Mitochondrial oxidation', 'When oxygen is available, pyruvate can enter mitochondria and be fully oxidised by the citric acid (TCA) cycle and oxidative phosphorylation, yielding roughly 30 ATP per glucose in total (textbook estimates vary).', grp);
      hot(lac, panel, 'Lactate', 'Lactate dehydrogenase converts pyruvate to lactate, regenerating NAD⁺ so glycolysis can continue. Normal cells do this mainly when oxygen is scarce; many tumour cells do it even when oxygen is plentiful.', grp);
      flowsAll.push({ c, glc, toMito, toLac, mito, lac, atp });
    });
    const pLayer = s('g', { class: 'particles' });
    svg.appendChild(pLayer);
    const rebuild = particles(svg, pLayer, 'wb-dot');
    const st = { o2: true };
    const update = () => {
      const flows = [];
      flowsAll.forEach((f) => {
        const tumour = f.c.key === 'tumour';
        const glcN = tumour ? 6 : 2;
        const mitoW = tumour ? (st.o2 ? 1 : 0) : (st.o2 ? 2 : 0);
        const lacW = tumour ? 5 : (st.o2 ? 0 : 2);
        const setW = (p, w) => { p.style.strokeWidth = w; p.setAttribute('marker-end', w > 4 ? D.arrowWide : D.arrow); };
        setW(f.glc, tumour ? 8 : 3);
        setW(f.toMito, mitoW ? mitoW * 2 + 1 : 1.5);
        setW(f.toLac, lacW ? lacW * 1.6 + 1 : 1.5);
        f.toMito.classList.toggle('faint', !mitoW); f.toLac.classList.toggle('faint', !lacW);
        f.mito.classList.toggle('dim', !mitoW); f.lac.classList.toggle('dim', !lacW);
        flows.push({ path: f.glc, n: glcN, cls: 'wb-dot glc' });
        if (mitoW) flows.push({ path: f.toMito, n: mitoW, cls: 'wb-dot' });
        if (lacW) flows.push({ path: f.toLac, n: lacW, cls: 'wb-dot lac' });
        const lines = tumour
          ? ['High glucose uptake; most pyruvate', '→ lactate, even with O₂']
          : st.o2 ? ['Most pyruvate oxidised in mitochondria', '(≈30 ATP per glucose)'] : ['No O₂: pyruvate → lactate', '(2 ATP per glucose)'];
        f.atp.childNodes.forEach((t, k) => { t.textContent = lines[k]; });
      });
      rebuild(flows);
    };
    update();
    const controls = h('div', { class: 'visual-controls wrap' }, toggle('Oxygen available', st.o2, (v) => { st.o2 = v; update(); }));
    return wrap(svg, controls, panel, h('p', { class: 'muted small' }, 'Schematic. Arrow width ≈ relative flux. Tumour mitochondria are generally still functional; aerobic glycolysis is thought to help supply building blocks for growth, and its causes are still debated.'));
  };

  /* =====================================================================
   * n-glycan — SNFG symbols; high-mannose vs complex biantennary
   * ===================================================================== */
  T['n-glycan'] = 'An N-linked glycan (SNFG symbols)';
  const SNFG = {
    glcnac: { name: 'N-acetylglucosamine (GlcNAc)', shape: 'square', desc: 'Blue square in SNFG notation. Two GlcNAc residues form the base of every N-glycan core; more GlcNAc starts each antenna of complex glycans.' },
    man: { name: 'Mannose (Man)', shape: 'circle', desc: 'Green circle in SNFG notation. Three mannoses form the conserved core; high-mannose glycans carry up to nine.' },
    gal: { name: 'Galactose (Gal)', shape: 'circle', desc: 'Yellow circle in SNFG notation. Added in the Golgi on top of GlcNAc in complex glycans.' },
    sia: { name: 'Sialic acid (Neu5Ac)', shape: 'diamond', desc: 'Purple diamond in SNFG notation. Often caps the antennae of complex glycans; altered sialylation is common in cancer.' },
    fuc: { name: 'Fucose (Fuc)', shape: 'triangle', desc: 'Red triangle in SNFG notation. "Core" fucose is attached α1-6 to the first GlcNAc. On antibodies, removing core fucose strengthens binding to the Fc receptor FcγRIIIa and enhances ADCC.' },
  };
  function residue(type, x, y, size) {
    const r = size || 11;
    let shape;
    if (SNFG[type].shape === 'square') shape = s('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r });
    else if (SNFG[type].shape === 'diamond') shape = s('path', { d: `M${x},${y - r - 3} L${x + r + 3},${y} L${x},${y + r + 3} L${x - r - 3},${y} Z` });
    else if (SNFG[type].shape === 'triangle') shape = s('path', { d: `M${x},${y - r - 1} L${x + r + 2},${y + r} L${x - r - 2},${y + r} Z` });
    else shape = s('circle', { cx: x, cy: y, r });
    return s('g', { class: 'snfg snfg-' + type }, shape);
  }
  B['n-glycan'] = function () {
    const W = 560, H = 420;
    const svg = svgBox(W, H, 'N-linked glycan drawn with Symbol Nomenclature for Glycans');
    const panel = info('Tap a sugar residue. Switch between glycan types below.');
    const cx = 280;
    const structures = {
      complex: {
        label: 'Complex (biantennary, sialylated, core-fucosylated)',
        res: [['glcnac', cx, 300, null, 'β'], ['glcnac', cx, 250, 0, 'β1-4'], ['man', cx, 200, 1, 'β1-4'],
          ['man', cx - 60, 160, 2, 'α1-6'], ['man', cx + 60, 160, 2, 'α1-3'],
          ['glcnac', cx - 60, 115, 3, 'β1-2'], ['glcnac', cx + 60, 115, 4, 'β1-2'],
          ['gal', cx - 60, 70, 5, 'β1-4'], ['gal', cx + 60, 70, 6, 'β1-4'],
          ['sia', cx - 60, 25, 7, 'α2-3/6'], ['sia', cx + 60, 25, 8, 'α2-3/6'],
          ['fuc', cx + 60, 300, 0, 'α1-6']],
        text: 'Made in the Golgi: mannoses are trimmed and GlcNAc, galactose and sialic acid are added to build antennae. Core fucose is added α1-6 to the first GlcNAc.',
      },
      high: {
        label: 'High-mannose (Man9GlcNAc2)',
        res: [['glcnac', cx, 300, null, 'β'], ['glcnac', cx, 250, 0, 'β1-4'], ['man', cx, 200, 1, 'β1-4'],
          ['man', cx - 60, 160, 2, 'α1-6'], ['man', cx + 60, 160, 2, 'α1-3'],
          ['man', cx - 100, 115, 3, 'α1-6'], ['man', cx - 20, 115, 3, 'α1-3'], ['man', cx + 60, 115, 4, 'α1-2'],
          ['man', cx - 100, 70, 5, 'α1-2'], ['man', cx - 20, 70, 6, 'α1-2'], ['man', cx + 60, 70, 7, 'α1-2']],
        text: 'After the precursor glycan is transferred to the protein in the ER and its glucoses are trimmed, glycans that escape further Golgi processing remain "high-mannose", carrying five to nine mannoses.',
      },
    };
    const g = s('g');
    svg.appendChild(g);
    // protein backbone + Asn
    svg.append(s('path', { d: `M40,370 C150,350 200,380 ${cx},355 S430,345 520,370`, class: 'prot-chain' }),
      txt(cx, 395, 'Asn (N) in an Asn-X-Ser/Thr sequon of the protein', 'tm xsmall'),
      s('line', { x1: cx, y1: 355, x2: cx, y2: 312, class: 'gly-bond' }), s('circle', { cx, cy: 355, r: 6, class: 'asn-dot' }));
    // legend
    const lg = s('g', { transform: 'translate(430,40)', 'aria-hidden': 'true' });
    ['glcnac', 'man', 'gal', 'sia', 'fuc'].forEach((t, i) => { lg.append(residue(t, 0, i * 30), txt(18, i * 30 + 4, { glcnac: 'GlcNAc', man: 'Mannose', gal: 'Galactose', sia: 'Sialic acid', fuc: 'Fucose' }[t], 'tm xsmall', 'start')); });
    svg.appendChild(lg);
    const cap = txt(20, 30, '', 't small', 'start');
    let current = 'complex';
    const build = (key, animate) => {
      current = key;
      clear(g);
      const S = structures[key];
      const grp = [];
      const pos = S.res.map(([, x, y]) => [x, y]);
      S.res.forEach(([type, x, y, parent, link], i) => {
        if (parent != null) {
          const [px, py] = pos[parent];
          g.appendChild(s('line', { x1: px, y1: py, x2: x, y2: y, class: 'gly-bond' }));
          g.appendChild(y === py ? txt((px + x) / 2, y - 8, link, 'tm xxsmall') : txt((px + x) / 2 + (x === px ? 18 : x < px ? -14 : 14), (py + y) / 2 + 4, link, 'tm xxsmall'));
        }
      });
      S.res.forEach(([type, x, y, , link], i) => {
        const el = residue(type, x, y);
        el.style.setProperty('--d', (animate ? i * 0.12 : 0) + 's');
        if (animate && !reducedMotion()) el.classList.add('pop-in');
        g.appendChild(hot(el, panel, SNFG[type].name, [SNFG[type].desc, `Linkage to the residue below: ${link}.`], grp));
      });
      cap.textContent = S.label;
      panel.show(S.label, S.text);
      btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === key ? 'true' : 'false'));
    };
    const btns = Object.entries(structures).map(([k, S]) => { const b = h('button', { type: 'button', class: 'tog', dataset: { k } }, k === 'complex' ? 'Complex glycan' : 'High-mannose glycan'); b.addEventListener('click', () => build(k, true)); return b; });
    const replay = h('button', { type: 'button', class: 'btn btn-ghost' }, '↻ Build again');
    replay.addEventListener('click', () => build(current, true));
    build('complex', true);
    return wrap(svg, h('div', { class: 'visual-controls wrap' }, ...btns, replay), panel,
      h('p', { class: 'muted small' }, 'Symbols follow the Symbol Nomenclature for Glycans (SNFG). The common core (two GlcNAc + three mannoses) is shared by all N-glycans.'));
  };

  /* =====================================================================
   * antibody — IgG with Fab/Fc, domains, hinge, N297 glycan
   * ===================================================================== */
  T.antibody = 'Structure of an IgG antibody';
  B.antibody = function () {
    const W = 560, H = 440, cx = 280, py = 210;
    const svg = svgBox(W, H, 'IgG antibody: two heavy and two light chains forming two Fab arms and an Fc stem');
    const panel = info('Tap a region of the antibody.');
    const grp = [];
    const dom = (x, y, w, hgt, cls, label) => s('g', { class: 'ab-dom ' + cls }, s('rect', { x, y, width: w, height: hgt, rx: 12 }), txt(x + w / 2, y + hgt / 2 + 4, label, 't-dark xsmall'));
    const arm = (sgn, part) => {
      const g = s('g', { transform: `translate(${cx + sgn * 28},${py}) rotate(${sgn * 36})` });
      // heavy (inner) at x -18..18 ; light (outer) offset by sgn*40
      if (part === 'c') g.append(s('line', { x1: 0, y1: -14, x2: 0, y2: 0, class: 'ab-line' }), dom(-18, -60, 36, 46, 'hc', 'CH1'), dom(sgn * 40 - 18, -60, 36, 46, 'lc', 'CL'));
      else g.append(dom(-18, -112, 36, 46, 'hc v', 'VH'), dom(sgn * 40 - 18, -112, 36, 46, 'lc v', 'VL'));
      return g;
    };
    // hinge
    const hinge = s('g', { class: 'ab-hinge' },
      s('path', { d: `M${cx - 28},${py} L${cx - 36},${py + 34} M${cx + 28},${py} L${cx + 36},${py + 34}`, class: 'ab-line' }),
      s('line', { x1: cx - 24, y1: py + 14, x2: cx + 24, y2: py + 14, class: 'ab-ss' }), s('line', { x1: cx - 23, y1: py + 22, x2: cx + 23, y2: py + 22, class: 'ab-ss' }));
    const fab = s('g', { class: 'ab-fab' }, arm(-1, 'c'), arm(1, 'c'));
    const vreg = s('g', { class: 'ab-vreg' }, arm(-1, 'v'), arm(1, 'v'));
    // CH2 domains sit apart (the N297 glycans fill the gap between them); CH3 domains pair closely.
    const fc = s('g', { class: 'ab-fc' }, dom(cx - 60, py + 34, 40, 56, 'hc', 'CH2'), dom(cx + 20, py + 34, 40, 56, 'hc', 'CH2'), dom(cx - 44, py + 98, 40, 56, 'hc', 'CH3'), dom(cx + 4, py + 98, 40, 56, 'hc', 'CH3'));
    // N297 glycans (simplified SNFG: GlcNAc-GlcNAc-Man branch) tucked between the CH2 domains
    const glyc = s('g', { class: 'ab-glycan' });
    [-1, 1].forEach((sg) => {
      const x0 = cx + sg * 9, y0 = py + 84;
      glyc.append(s('line', { x1: x0, y1: y0, x2: x0, y2: y0 - 34, class: 'gly-bond' }),
        residue('glcnac', x0, y0 - 2, 5), residue('glcnac', x0, y0 - 18, 5), residue('man', x0, y0 - 34, 5));
    });
    glyc.append(txt(cx + 72, py + 22, 'N297 glycan', 't xsmall', 'start'), s('line', { x1: cx + 70, y1: py + 20, x2: cx + 14, y2: py + 46, class: 'leader' }));
    svg.setAttribute('viewBox', `0 70 ${W} ${H - 70}`); // the arms start ~80 px down: no empty band on top
    svg.append(hinge, fab, vreg, fc, glyc);
    hot(vreg, panel, 'Variable domains (antigen-binding site)', ['The tips of each arm are formed by one heavy-chain and one light-chain variable domain (VH + VL). Hypervariable loops called CDRs (complementarity-determining regions) form the antigen-binding site.', 'An IgG has two identical binding sites, so it is bivalent.'], grp);
    hot(fab, panel, 'Fab (fragment, antigen-binding)', 'Each arm is a Fab: a whole light chain (VL + CL) paired with the VH and CH1 domains of a heavy chain, joined by a disulfide bond.', grp);
    hot(hinge, panel, 'Hinge region', 'A flexible stretch of heavy chain, linked by inter-chain disulfide bonds, that lets the two Fab arms move independently.', grp);
    hot(fc, panel, 'Fc (fragment, crystallisable)', ['The stem, made of the CH2 and CH3 domains of both heavy chains. It does not bind antigen; instead it engages immune effector systems: Fcγ receptors on immune cells (driving ADCC and phagocytosis) and complement (CDC).', 'Binding to the neonatal Fc receptor (FcRn) recycles IgG away from degradation, giving it a long half-life of around three weeks.'], grp);
    hot(glyc, panel, 'Fc N-glycan at Asn297 (N297)', ['Each heavy chain carries a conserved N-linked glycan at asparagine 297 in the CH2 domain. It helps hold the Fc in a shape that Fcγ receptors can bind.', 'Its composition matters for drugs: antibodies lacking core fucose bind FcγRIIIa more strongly and mediate stronger ADCC, which has been exploited by glyco-engineering.'], grp);
    svg.append(
      txt(cx - 165, 95, 'Fab', 't strong'), txt(cx + 165, 95, 'Fab', 't strong'), txt(cx - 95, py + 100, 'Fc', 't strong'),
      txt(cx - 120, py + 25, 'Hinge', 'tm xsmall'), s('line', { x1: cx - 100, y1: py + 21, x2: cx - 30, y2: py + 18, class: 'leader' }),
      s('g', { transform: `translate(${W / 2 - 150},${H - 22})`, 'aria-hidden': 'true' },
        s('rect', { x: 0, y: -10, width: 14, height: 12, rx: 3, class: 'sw-hc' }), txt(20, 0, 'Heavy chain (×2)', 'tm xsmall', 'start'),
        s('rect', { x: 150, y: -10, width: 14, height: 12, rx: 3, class: 'sw-lc' }), txt(170, 0, 'Light chain (×2)', 'tm xsmall', 'start')),
      txt(W / 2, H - 4, '— = inter-chain disulfide bonds · schematic, not to scale', 'tm xxsmall'));
    return wrap(svg, panel);
  };

  /* =====================================================================
   * adc — antibody–drug conjugate mechanism
   * ===================================================================== */
  T.adc = 'How an antibody–drug conjugate (ADC) works';
  B.adc = function () {
    const W = 660, H = 380;
    const svg = svgBox(W, H, 'Antibody–drug conjugate binding, internalisation and payload release');
    const cell = s('g', { class: 'adc-cell' }, s('path', { d: `M30,150 Q30,130 50,130 L520,130 Q540,130 540,150 L540,360 L30,360 Z`, class: 'cell-body' }));
    const neigh = s('g', { class: 'adc-cell neighbour' }, s('path', { d: 'M555,150 Q555,130 575,130 L650,130 L650,360 L555,360 Z', class: 'cell-body' }), txt(605, 350, 'Neighbour', 'tm xsmall'));
    const nucleus = s('g', { class: 'adc-nuc' }, s('ellipse', { cx: 140, cy: 270, rx: 75, ry: 55 }), txt(140, 274, 'Nucleus', 'tm xsmall'));
    const mts = s('g', { class: 'adc-mt' }, ...[0, 1, 2].map((k) => s('line', { x1: 250 + k * 18, y1: 190, x2: 300 + k * 18, y2: 340 })), txt(300, 355, 'Microtubules', 'tm xsmall'));
    const endo = s('circle', { cx: 330, cy: 210, r: 30, class: 'adc-endo' });
    const lyso = s('g', { class: 'adc-lyso' }, s('circle', { cx: 440, cy: 280, r: 38 }), txt(440, 335, 'Lysosome', 'tm xsmall'));
    const antigens = s('g', { class: 'adc-antigen' }, ...[150, 330, 470].map((x) => s('path', { d: `M${x},130 L${x},110 M${x - 8},104 L${x},110 L${x + 8},104` })));
    svg.append(cell, neigh, nucleus, mts, lyso, endo, antigens, txt(36, 122, 'Tumour cell surface (antigen, e.g. HER2)', 'tm xsmall', 'start'));
    // ADC: Y antibody + 4 payload dots via linkers
    const adc = s('g', { class: 'adc-mol' });
    adc.append(s('path', { d: 'M0,0 L0,30 M0,0 L-16,-20 M0,0 L16,-20', class: 'ab-line thick' }));
    const payloads = [[-12, 8], [12, 8], [-14, 22], [14, 22]].map(([x, y]) => {
      const g = s('g', { class: 'adc-payload' }, s('line', { x1: x > 0 ? 3 : -3, y1: y, x2: x, y2: y, class: 'adc-linker' }), s('circle', { cx: x + (x > 0 ? 4 : -4), cy: y, r: 5 }));
      adc.appendChild(g);
      return g;
    });
    svg.appendChild(adc);
    const free = s('g', { class: 'adc-free' }, ...[[300, 250], [260, 230], [200, 270], [610, 250]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 5 })));
    svg.appendChild(free);
    const place = (x, y, sc) => { adc.style.transform = `translate(${x}px,${y}px) scale(${sc || 1})`; };
    const steps = [
      { title: 'Circulation', text: 'An ADC is a monoclonal antibody joined by a chemical linker to a potent cytotoxic drug (the payload). It circulates in the blood with the payload attached. The average number of drug molecules per antibody is the drug-to-antibody ratio (DAR).' },
      { title: 'Binding the target antigen', text: 'The antibody binds an antigen that is abundant on the tumour cell surface (for example HER2), giving selectivity for antigen-expressing cells.' },
      { title: 'Internalisation', text: 'The antigen–ADC complex is taken into the cell by receptor-mediated endocytosis, inside an endosome.' },
      { title: 'Lysosomal processing', text: 'Endosomes mature and fuse with lysosomes. There the linker is cleaved (cleavable linkers) or the antibody is degraded (non-cleavable linkers), releasing the payload.' },
      { title: 'Payload kills the cell', text: 'The free payload reaches its target — for example microtubules (auristatins, maytansinoids) or DNA/topoisomerase I (camptothecin derivatives) — and triggers cell death.' },
      { title: 'Bystander effect', text: 'Some membrane-permeable payloads can diffuse out and kill neighbouring cells, including ones with little antigen. This can help in tumours with uneven antigen expression but may add toxicity.' },
    ];
    const st = stepper(steps, (i) => {
      const pos = [[330, 40, 1], [330, 92, 1], [330, 205, 0.8], [440, 272, 0.7], [440, 272, 0.7], [440, 272, 0.7]][i];
      place(...pos);
      endo.style.opacity = i === 2 ? 1 : 0;
      lyso.classList.toggle('on', i >= 3);
      adc.classList.toggle('fade', i >= 4);
      payloads.forEach((p) => p.style.opacity = i >= 4 ? 0 : 1);
      free.style.opacity = i >= 4 ? 1 : 0;
      [...free.children].forEach((c, k) => { c.style.opacity = k === 3 ? (i >= 5 ? 1 : 0) : 1; });
      mts.classList.toggle('hit', i >= 4);
      cell.classList.toggle('dying', i >= 4);
      neigh.classList.toggle('dying', i >= 5);
    }, (i) => [330, 330, 330, 440, 440, 440][i]);
    st.go(0);
    return wrap(svg, st.controls, st.panel, h('p', { class: 'muted small' }, 'Schematic. Example: trastuzumab emtansine (T-DM1) links the anti-HER2 antibody trastuzumab to a maytansinoid microtubule inhibitor.'));
  };

  /* =====================================================================
   * protac — targeted protein degradation
   * ===================================================================== */
  T.protac = 'PROTACs: targeted protein degradation';
  B.protac = function () {
    const W = 660, H = 330;
    const svg = svgBox(W, H, 'PROTAC bringing a target protein to an E3 ligase for ubiquitination and proteasomal degradation');
    const poi = s('g', { class: 'pt-poi' }, s('path', { d: 'M-45,-10 C-45,-45 30,-50 40,-20 C55,10 30,40 0,40 C-30,40 -45,20 -45,-10 Z' }), txt(0, 4, 'Target', 't-dark small'), txt(0, 18, 'protein', 't-dark xsmall'));
    const e3 = s('g', { class: 'pt-e3' }, s('path', { d: 'M-40,-35 L40,-35 Q55,-35 55,-20 L55,35 L-55,35 L-55,-20 Q-55,-35 -40,-35 Z' }), txt(0, 4, 'E3 ligase', 't-dark small'), txt(0, 20, 'e.g. CRBN, VHL', 't-dark xsmall'));
    const protac = s('g', { class: 'pt-protac' }, s('circle', { cx: -22, cy: 0, r: 9, class: 'pt-war' }), s('path', { d: 'M-13,0 C-5,-8 5,8 13,0', class: 'pt-link' }), s('rect', { x: 13, y: -8, width: 16, height: 16, rx: 3, class: 'pt-e3l' }));
    const ubs = s('g', { class: 'pt-ub' }, ...[0, 1, 2, 3].map((k) => s('g', { style: `--d:${k * 0.15}s` }, s('circle', { cx: -40 - k * 16, cy: -48 - k * 6, r: 8 }), txt(-40 - k * 16, -45 - k * 6, 'Ub', 't-dark xxsmall'))));
    poi.appendChild(ubs);
    const prot = s('g', { class: 'pt-proteasome', transform: 'translate(580,170)' },
      ...[-45, -15, 15, 45].map((y) => s('rect', { x: -32, y: y - 13, width: 64, height: 26, rx: 10 })), txt(0, 80, '26S proteasome', 'tm xsmall'));
    const frags = s('g', { class: 'pt-frags' }, ...[0, 1, 2, 3, 4].map((k) => s('rect', { x: 620 + k * 6, y: 235 + (k % 2) * 8, width: 10, height: 4, rx: 2 })));
    const poi2 = s('g', { class: 'pt-poi ghost', transform: 'translate(150,260) scale(0.6)' }, s('path', { d: 'M-45,-10 C-45,-45 30,-50 40,-20 C55,10 30,40 0,40 C-30,40 -45,20 -45,-10 Z' }));
    svg.append(prot, frags, poi2, e3, poi, protac);
    const at = (el, x, y, sc) => { el.style.transform = `translate(${x}px,${y}px)` + (sc ? ` scale(${sc})` : ''); };
    svg.append(
      s('g', { transform: 'translate(20,300)', 'aria-hidden': 'true' },
        s('circle', { cx: 6, cy: 0, r: 6, class: 'pt-war' }), txt(16, 4, 'binds target', 'tm xsmall', 'start'),
        s('path', { d: 'M100,0 C106,-6 114,6 120,0', class: 'pt-link' }), txt(126, 4, 'linker', 'tm xsmall', 'start'),
        s('rect', { x: 180, y: -6, width: 12, height: 12, rx: 2, class: 'pt-e3l' }), txt(198, 4, 'binds E3 ligase', 'tm xsmall', 'start')));
    const steps = [
      { title: 'Three players', text: 'A PROTAC (proteolysis-targeting chimera) is a two-headed molecule: one end binds the target protein, the other binds an E3 ubiquitin ligase (commonly cereblon, CRBN, or von Hippel–Lindau, VHL), joined by a linker.' },
      { title: 'Ternary complex', text: 'The PROTAC brings the target and the E3 ligase together into a target–PROTAC–E3 "ternary complex". The ligand only needs to bind the target, not to block its active site.' },
      { title: 'Ubiquitination', text: 'The E3 ligase (working with an E2 enzyme) attaches a chain of ubiquitin (Ub) molecules to the target protein — the cell\u2019s "destroy me" tag.' },
      { title: 'Proteasomal degradation', text: 'The 26S proteasome recognises the polyubiquitinated target, unfolds it and chops it into short peptides. The protein is removed, not just inhibited.' },
      { title: 'Recycling (catalytic action)', text: 'The PROTAC is released and can recruit another copy of the target. Because one molecule can trigger many degradation events, PROTACs act catalytically ("event-driven" rather than "occupancy-driven" pharmacology).' },
    ];
    const st = stepper(steps, (i) => {
      if (i === 0) { at(poi, 130, 150); at(e3, 430, 160); at(protac, 280, 90); }
      if (i === 1 || i === 2) { at(poi, 230, 160); at(e3, 370, 165); at(protac, 300, 160); }
      if (i === 3) { at(poi, 580, 170, 0.5); at(e3, 370, 165); at(protac, 300, 90); }
      if (i === 4) { at(poi, 580, 170, 0.3); at(e3, 430, 160); at(protac, 200, 220); }
      ubs.classList.toggle('on', i >= 2 && i <= 3);
      poi.classList.toggle('gone', i >= 3);
      frags.classList.toggle('on', i >= 3);
      poi2.style.opacity = i === 4 ? 1 : 0;
    }, (i) => [330, 300, 300, 520, 330][i]);
    st.go(0);
    return wrap(svg, st.controls, st.panel, h('p', { class: 'muted small' }, 'Schematic, not to scale. Molecular glue degraders (e.g. thalidomide analogues acting on cereblon) use the same machinery with a single small molecule.'));
  };

  /* =====================================================================
   * checkpoint — CTLA-4 and PD-1/PD-L1 with blocking antibodies
   * ===================================================================== */
  T.checkpoint = 'Immune checkpoints and checkpoint inhibitors';
  B.checkpoint = function () {
    const W = 680, H = 456;
    const svg = svgBox(W, H, 'Immune checkpoints: CTLA-4 during priming and PD-1/PD-L1 in the tumour');
    const panel = info('Toggle the blocking antibodies, or tap a receptor.');
    const grp = [];
    const cellC = (x, y, label, cls) => s('g', { class: 'ck-cell ' + cls }, s('ellipse', { cx: x, cy: y, rx: 125, ry: 70 }), txt(x, y + (y < 200 ? -20 : 30), label, 't-dark small'));
    const tL = cellC(170, 90, 'T cell', 'tcell'), apc = cellC(170, 330, 'Antigen-presenting cell', 'apc');
    const tR = cellC(510, 90, 'T cell', 'tcell'), tum = cellC(510, 330, 'Tumour cell', 'tumour');
    svg.append(tL, apc, tR, tum,
      txt(170, 210, '', 'tm xsmall'),
      txt(170, 14, 'Priming (lymph node)', 't small strong'), txt(510, 14, 'Effector phase (tumour)', 't small strong'),
      s('line', { x1: 340, y1: 20, x2: 340, y2: 400, class: 'divider' }));
    // receptor from T cell (top) and ligand from bottom cell
    const pair = (x, rec, lig, cls, title, body) => {
      const g = s('g', { class: 'ck-pair ' + cls });
      const r = s('g', { class: 'ck-rec' }, s('line', { x1: x, y1: 150, x2: x, y2: 196 }), s('rect', { x: x - 9, y: 190, width: 18, height: 14, rx: 4 }), txt(x, 132, rec, 't xsmall'));
      const l = s('g', { class: 'ck-lig' }, s('line', { x1: x, y1: 270, x2: x, y2: 216 }), s('circle', { cx: x, cy: 212, r: 9 }), txt(x, 298, lig, 't xsmall'));
      g.append(r, l);
      svg.appendChild(hot(g, panel, title, body, grp));
      return { g, r, l, x };
    };
    const tcrL = pair(90, 'TCR', 'MHC', 'act', 'TCR–MHC (signal 1)', 'The T-cell receptor recognises a peptide antigen presented on MHC. This is the antigen-specific "signal 1".');
    const cd28 = pair(170, 'CD28', 'B7', 'act', 'CD28–B7 (signal 2)', 'The co-stimulatory receptor CD28 binds B7 proteins (CD80/CD86) on antigen-presenting cells, providing the "signal 2" needed for full T-cell activation.');
    const ctla4 = pair(245, 'CTLA-4', 'B7', 'inh', 'CTLA-4 (a brake during priming)', ['CTLA-4 is an inhibitory receptor that binds the same B7 ligands as CD28, but with higher affinity, out-competing CD28 and dampening activation.', 'Anti-CTLA-4 antibodies (e.g. ipilimumab) block this brake.']);
    const tcrR = pair(440, 'TCR', 'MHC', 'act', 'TCR–MHC on the tumour cell', 'The T cell recognises a tumour antigen presented on the tumour cell\u2019s MHC molecules.');
    const pd1 = pair(570, 'PD-1', 'PD-L1', 'inh', 'PD-1 / PD-L1 (a brake in tissues)', ['PD-1 on activated T cells binds PD-L1, which many tumour cells (and immune cells in the tumour) display. This inhibits T-cell killing.', 'Anti-PD-1 (e.g. pembrolizumab, nivolumab) or anti-PD-L1 (e.g. atezolizumab) antibodies release this brake.']);
    const abC = mini('drug'); const abP = mini('drug');
    abC.setAttribute('transform', `translate(${ctla4.x},228)`); abP.setAttribute('transform', `translate(${pd1.x},228)`);
    svg.append(abC, abP);
    const stL = txt(170, 438, '', 'tm small'), stR = txt(510, 438, '', 'tm small');
    svg.append(stL, stR);
    const st = { ctla: false, pd: false };
    const update = () => {
      ctla4.g.classList.toggle('blocked', st.ctla); pd1.g.classList.toggle('blocked', st.pd);
      abC.style.display = st.ctla ? '' : 'none'; abP.style.display = st.pd ? '' : 'none';
      cd28.g.classList.toggle('on', st.ctla); ctla4.g.classList.toggle('on', !st.ctla);
      pd1.g.classList.toggle('on', !st.pd);
      tL.classList.toggle('active', st.ctla); tR.classList.toggle('active', st.pd);
      tum.classList.toggle('dying', st.pd);
      stL.textContent = st.ctla ? 'CD28 co-stimulation restored → stronger priming' : 'CTLA-4 out-competes CD28 → priming dampened';
      stR.textContent = st.pd ? 'Brake released → T cell kills tumour cell' : 'PD-1 engaged → T-cell killing suppressed';
      stL.setAttribute('class', st.ctla ? 't small strong' : 'tm small'); stR.setAttribute('class', st.pd ? 't small strong' : 'tm small');
    };
    update();
    const controls = h('div', { class: 'visual-controls wrap' },
      toggle('Anti-CTLA-4 antibody', false, (v) => { st.ctla = v; update(); }, 'drug'),
      toggle('Anti-PD-1 / PD-L1 antibody', false, (v) => { st.pd = v; update(); }, 'drug'));
    return wrap(svg, controls, panel, h('p', { class: 'muted small' }, 'Simplified teaching model. Checkpoint inhibitors do not attack the tumour directly: they release brakes on the patient\u2019s own T cells, which can also cause immune-related side effects.'));
  };

  /* =====================================================================
   * car-t — CAR structure + manufacturing/treatment steps
   * ===================================================================== */
  T['car-t'] = 'CAR T-cell therapy';
  B['car-t'] = function () {
    const W = 680, H = 360;
    const svg = svgBox(W, H, 'Chimeric antigen receptor structure and CAR T-cell therapy steps');
    const panel = info('Tap a part of the CAR, or step through the therapy.');
    const grp = [];
    const x = 150;
    svg.append(s('rect', { x: 20, y: 150, width: 200, height: 26, class: 'mem-band' }), txt(24, 144, 'Outside', 'tm xsmall', 'start'), txt(24, 192, 'Inside', 'tm xsmall', 'start'),
      txt(x, 20, 'A chimeric antigen receptor (CAR)', 't small strong'));
    const scfv = s('g', { class: 'car-part car-scfv' }, s('ellipse', { cx: x - 16, cy: 60, rx: 15, ry: 22 }), s('ellipse', { cx: x + 16, cy: 60, rx: 15, ry: 22 }), txt(x + 58, 64, 'scFv', 't xsmall', 'start'));
    const hingeP = s('g', { class: 'car-part car-hinge' }, s('line', { x1: x, y1: 84, x2: x, y2: 150, class: 'car-stalk' }), txt(x + 16, 120, 'hinge', 't xsmall', 'start'));
    const tm = s('g', { class: 'car-part car-tm' }, s('rect', { x: x - 6, y: 148, width: 12, height: 30, rx: 3 }), txt(x + 16, 168, 'TM', 't xsmall', 'start'));
    const cos = s('g', { class: 'car-part car-cos' }, s('rect', { x: x - 46, y: 184, width: 92, height: 34, rx: 8 }), txt(x, 205, 'CD28 or 4-1BB', 't-dark xxsmall'));
    const z = s('g', { class: 'car-part car-z' }, s('rect', { x: x - 30, y: 224, width: 60, height: 70, rx: 8 }), txt(x, 262, 'CD3ζ', 't-dark small'),
      ...[236, 252, 270, 284].map((y) => s('line', { x1: x + 22, y1: y, x2: x + 28, y2: y, class: 'itam' })));
    svg.append(scfv, hingeP, tm, cos, z);
    hot(scfv, panel, 'Single-chain variable fragment (scFv)', 'The antigen-binding part, built from the variable domains (VH and VL) of an antibody joined into one chain. It lets the CAR recognise an antigen on the cancer cell surface (e.g. CD19) directly, without needing MHC presentation.', grp);
    hot(hingeP, panel, 'Hinge / spacer', 'A flexible extracellular spacer that positions the scFv to reach its antigen.', grp);
    hot(tm, panel, 'Transmembrane domain', 'Anchors the CAR in the T-cell membrane.', grp);
    hot(cos, panel, 'Co-stimulatory domain', 'Second-generation CARs include a co-stimulatory domain, commonly from CD28 or 4-1BB, which improves T-cell activation, expansion and persistence.', grp);
    hot(z, panel, 'CD3ζ signalling domain', 'Taken from the T-cell receptor complex. Its ITAM motifs (marked) are phosphorylated when the CAR binds antigen, triggering T-cell activation and killing.', grp);
    // pipeline
    const labels = ['Collect T cells', 'Engineer CAR', 'Expand', 'Infuse', 'Recognise & kill'];
    const icons = labels.map((l, k) => {
      const px = 290 + k * 84, pyy = 80;
      const g = s('g', { class: 'car-step' }, s('circle', { cx: px, cy: pyy, r: 26 }), txt(px, pyy + 5, String(k + 1), 't-dark big'), txt(px, pyy + 46, l, 't xsmall'));
      if (k < 4) svg.appendChild(s('line', { x1: px + 28, y1: pyy, x2: px + 56, y2: pyy, class: 'car-conn' }));
      svg.appendChild(g);
      return g;
    });
    // scene for step 5
    const scene = s('g', { class: 'car-scene' });
    const tcell = s('g', { class: 'car-tcell' }, s('circle', { cx: 380, cy: 250, r: 46 }), txt(380, 254, 'CAR T cell', 't-dark xsmall'));
    const cars = s('g', { class: 'car-mini' }, ...[-0.6, 0, 0.6].map((a) => s('path', { d: `M${380 + 46 * Math.cos(a)},${250 + 46 * Math.sin(a)} l14,${a * 14} m0,0 l6,-6 m-6,6 l6,6` })));
    const tumour = s('g', { class: 'car-tumour' }, s('circle', { cx: 555, cy: 250, r: 52 }), txt(555, 254, 'Cancer cell', 't-dark xsmall'), txt(555, 270, '(CD19⁺)', 't-dark xxsmall'));
    const granules = s('g', { class: 'car-gran' }, ...[0, 1, 2].map((k) => s('circle', { cx: 450 + k * 14, cy: 244 + (k % 2) * 12, r: 4 })));
    scene.append(tcell, cars, tumour, granules);
    svg.appendChild(scene);
    const steps = [
      { title: 'Collect the patient\u2019s T cells', text: 'White blood cells are collected from the patient\u2019s blood by leukapheresis, and T cells are isolated. (Approved products are autologous: made from the patient\u2019s own cells.)' },
      { title: 'Engineer the CAR', text: 'A gene encoding the CAR is introduced into the T cells, usually with a viral vector (lentivirus or gamma-retrovirus).' },
      { title: 'Expand', text: 'The engineered CAR T cells are grown in the laboratory until there are enough for a dose, then quality-tested.' },
      { title: 'Infuse', text: 'The patient usually receives lymphodepleting chemotherapy first, then a single infusion of their CAR T cells.' },
      { title: 'Recognise and kill', text: 'CAR T cells bind the target antigen (e.g. CD19 on B-cell leukaemias and lymphomas), become activated, multiply in the body and kill antigen-positive cells. Important toxicities include cytokine release syndrome (CRS) and neurotoxicity (ICANS).' },
    ];
    const stp = stepper(steps, (i) => {
      icons.forEach((g, k) => { g.classList.toggle('active', k === i); g.classList.toggle('past', k < i); });
      scene.classList.toggle('kill', i === 4);
      scene.style.opacity = i === 4 ? 1 : 0.35;
    }, (i) => icons[i]);
    stp.go(0);
    return wrap(svg, stp.controls, stp.panel, panel);
  };

  /* =====================================================================
   * synthetic-lethality — two genes, cell dies only when both are lost
   * ===================================================================== */
  T['synthetic-lethality'] = 'Synthetic lethality';
  B['synthetic-lethality'] = function () {
    const W = 660, H = 340;
    const svg = svgBox(W, H, 'Synthetic lethality: a cell survives losing gene A or gene B, but not both');
    const D = arrowDefs('sl');
    svg.appendChild(D.defs);
    const cell = s('g', { class: 'sl-cell' }, s('rect', { x: 20, y: 30, width: 400, height: 280, rx: 60, class: 'cell-body' }));
    svg.appendChild(cell);
    const gA = box(120, 110, 150, 50, 'Gene A', 'e.g. BRCA1/2 (HR repair)', 'sl-gene');
    const gB = box(120, 230, 150, 50, 'Gene B', 'e.g. PARP (SSB repair)', 'sl-gene');
    const eA = s('path', { d: 'M195,110 C250,110 250,170 290,170', class: 'sig-edge on', 'marker-end': D.arrow });
    const eB = s('path', { d: 'M195,230 C250,230 250,170 290,170', class: 'sig-edge on', 'marker-end': D.arrow });
    const out = box(345, 170, 110, 60, 'DNA repair', 'cell survives', 'sl-out');
    const xMark = (x, y) => s('g', { class: 'sl-xb', transform: `translate(${x},${y})` }, s('circle', { r: 12 }), s('path', { d: 'M-5,-5 L5,5 M-5,5 L5,-5', class: 'sl-x' }));
    const xA = xMark(195, 85), xB = xMark(195, 205);
    svg.append(eA, eB, gA, gB, out, xA, xB);
    // truth table
    const tbl = s('g', { transform: 'translate(450,60)' });
    tbl.append(txt(0, 0, 'A', 't small strong', 'start'), txt(50, 0, 'B', 't small strong', 'start'), txt(100, 0, 'Cell', 't small strong', 'start'));
    const rows = [[1, 1, 'lives'], [0, 1, 'lives'], [1, 0, 'lives'], [0, 0, 'dies']].map(([a, b, r], k) => {
      const y = 36 + k * 40;
      const g = s('g', { class: 'sl-row' }, s('rect', { x: -10, y: y - 22, width: 190, height: 32, rx: 8 }),
        txt(0, y, a ? '✓' : '✗', 't small', 'start'), txt(50, y, b ? '✓' : '✗', 't small', 'start'), txt(100, y, r, 't small', 'start'));
      tbl.appendChild(g);
      return { g, a, b };
    });
    svg.appendChild(tbl);
    svg.appendChild(txt(540, 250, '✓ = working gene, ✗ = lost', 'tm xsmall'));
    const status = txt(220, 330, '', 't small');
    svg.appendChild(status);
    const panel = h('div', { class: 'b-info', 'aria-live': 'polite' });
    const st = { a: false, b: false };
    const update = () => {
      const dead = st.a && st.b;
      gA.classList.toggle('lost', st.a); gB.classList.toggle('lost', st.b);
      xA.style.display = st.a ? '' : 'none'; xB.style.display = st.b ? '' : 'none';
      eA.classList.toggle('on', !st.a); eB.classList.toggle('on', !st.b);
      eA.classList.toggle('faint', st.a); eB.classList.toggle('faint', st.b);
      out.classList.toggle('lost', dead);
      cell.classList.toggle('dying', dead);
      rows.forEach((r) => r.g.classList.toggle('active', r.a === (st.a ? 0 : 1) && r.b === (st.b ? 0 : 1)));
      status.textContent = dead ? 'Both lost → no backup → cell dies' : st.a || st.b ? 'One lost → the other compensates → cell survives' : 'Both working → cell survives';
      status.setAttribute('class', dead ? 't small strong' : 'tm small');
      clear(panel);
      panel.append(h('h4', null, dead ? 'Synthetic lethal combination' : 'Viable'),
        h('p', null, dead
          ? 'Losing either gene alone is tolerated, but losing both is lethal. In the classic drug example, tumour cells lacking BRCA1 or BRCA2 (defective homologous recombination) are highly sensitive to PARP inhibitors such as olaparib.'
          : 'Two genes are "synthetic lethal" when the cell can survive the loss of either one, but not both. A drug that inhibits gene B can then selectively kill cancer cells that have already lost gene A, sparing normal cells that still have it.'));
    };
    update();
    const controls = h('div', { class: 'visual-controls wrap' },
      toggle('Lose gene A (tumour mutation)', false, (v) => { st.a = v; update(); }),
      toggle('Inhibit gene B (drug)', false, (v) => { st.b = v; update(); }, 'drug'));
    return wrap(svg, controls, panel, h('p', { class: 'muted small' }, 'Simplified teaching model. How PARP inhibitors kill HR-deficient cells involves more than blocking single-strand-break repair (for example "trapping" PARP on DNA).'));
  };
})();
