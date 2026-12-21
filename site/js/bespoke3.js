/* Bespoke diagrams, part 3: kaplan-meier, forest-plot (clinical-trial statistics).
 * Both use clearly labelled ILLUSTRATIVE (simulated / made-up) data: they teach how to read the
 * charts, not the result of any real trial. Text that must stay legible on phones is HTML, not SVG. */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const L = window.CBQLogic;
  const { h, s, clear } = CBQ;
  const B = (CBQ.bespoke = CBQ.bespoke || {});
  const T = (CBQ.bespokeTitles = CBQ.bespokeTitles || {});
  const { slider, toggle, wrap } = B._helpers;
  const narrow = () => (window.innerWidth || 1024) < 600;
  const f1 = (v) => (v == null ? 'not reached' : v.toFixed(1) + ' mo');

  /* =====================================================================
   * kaplan-meier — two-arm survival curves with censor ticks, medians,
   * number at risk, and a hazard-ratio slider
   * ===================================================================== */
  T['kaplan-meier'] = 'Reading a Kaplan–Meier curve';
  B['kaplan-meier'] = function () {
    const compact = narrow();
    const W = compact ? 360 : 640, H = compact ? 280 : 330;
    const m = { l: compact ? 40 : 54, r: 12, t: 14, b: 42 };
    const PW = W - m.l - m.r, PH = H - m.t - m.b, TMAX = 36, N = 60, CTRL_MEDIAN = 12;
    const X = (t) => m.l + (t / TMAX) * PW, Y = (sv) => m.t + (1 - sv) * PH;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bsvg km-svg' + (compact ? ' compact' : ''), role: 'img', 'aria-label': 'Kaplan–Meier plot of two simulated trial arms' });
    const g = s('g');
    // axes + grid
    for (let p = 0; p <= 100; p += 25) g.append(s('line', { x1: m.l, x2: W - m.r, y1: Y(p / 100), y2: Y(p / 100), class: 'km-grid' }), s('text', { x: m.l - 6, y: Y(p / 100) + 4, class: 'tm km-ax', 'text-anchor': 'end' }, p + '%'));
    for (let t = 0; t <= TMAX; t += compact ? 12 : 6) g.append(s('line', { x1: X(t), x2: X(t), y1: m.t + PH, y2: m.t + PH + 5, class: 'km-axis' }), s('text', { x: X(t), y: m.t + PH + 19, class: 'tm km-ax', 'text-anchor': 'middle' }, String(t)));
    g.append(s('line', { x1: m.l, x2: m.l, y1: m.t, y2: m.t + PH, class: 'km-axis' }), s('line', { x1: m.l, x2: W - m.r, y1: m.t + PH, y2: m.t + PH, class: 'km-axis' }),
      s('text', { x: m.l + PW / 2, y: H - 4, class: 'tm km-ax', 'text-anchor': 'middle' }, 'Months since randomisation'));
    const half = s('line', { x1: m.l, y1: Y(0.5), y2: Y(0.5), class: 'km-half' });
    const curves = s('g'), marks = s('g'), meds = s('g');
    const guide = s('line', { y1: m.t, y2: m.t + PH, class: 'km-guide', visibility: 'hidden' });
    const hit = s('rect', { x: m.l, y: m.t, width: PW, height: PH, class: 'km-hit' });
    svg.append(g, half, curves, marks, meds, guide, hit);

    const legend = h('div', { class: 'km-legend' },
      h('span', { class: 'km-key km-ctl' }, h('i', { 'aria-hidden': 'true' }), 'Control arm'),
      h('span', { class: 'km-key km-trt' }, h('i', { 'aria-hidden': 'true' }), 'New drug arm'),
      h('span', { class: 'km-key km-cens' }, h('b', { 'aria-hidden': 'true' }, '|'), 'censored (left the study without an event)'));
    const readout = h('div', { class: 'km-readout', 'aria-live': 'polite' });
    const risk = h('table', { class: 'km-risk' });
    const panel = h('div', { class: 'b-info', 'aria-live': 'polite' });
    const st = { hr: 0.6, med: true, cens: true };
    let arms = null;

    function stepPath(km) {
      let d = `M${X(0)},${Y(1)}`, prev = 1;
      km.steps.slice(1).forEach((p) => { d += ` L${X(p.t)},${Y(prev)} L${X(p.t)},${Y(p.s)}`; prev = p.s; });
      return d + ` L${X(TMAX)},${Y(prev)}`;
    }
    function draw() {
      arms = [
        { key: 'ctl', name: 'Control', km: L.kaplanMeier(L.simulateArm({ n: N, median: CTRL_MEDIAN, hr: 1, seed: 20240 })) },
        { key: 'trt', name: 'New drug', km: L.kaplanMeier(L.simulateArm({ n: N, median: CTRL_MEDIAN, hr: st.hr, seed: 20240 })) },
      ];
      clear(curves); clear(marks); clear(meds);
      half.setAttribute('x2', W - m.r); half.style.display = st.med ? '' : 'none';
      arms.forEach((a) => {
        curves.append(s('path', { d: stepPath(a.km), class: 'km-curve km-' + a.key }));
        if (st.cens) a.km.censored.forEach((c) => marks.append(s('line', { x1: X(c.t), x2: X(c.t), y1: Y(c.s) - 5, y2: Y(c.s) + 5, class: 'km-tick km-' + a.key })));
        if (st.med && a.km.median != null) meds.append(s('path', { d: `M${X(a.km.median)},${Y(0.5)} L${X(a.km.median)},${m.t + PH}`, class: 'km-med km-' + a.key }), s('circle', { cx: X(a.km.median), cy: Y(0.5), r: 4, class: 'km-dot km-' + a.key }));
      });
      // number at risk
      clear(risk);
      const times = [];
      for (let t = 0; t <= TMAX; t += compact ? 12 : 6) times.push(t);
      risk.append(h('caption', null, 'Number at risk (still in the study, event-free) at each time'),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Month'), times.map((t) => h('th', { scope: 'col' }, String(t))))),
        h('tbody', null, arms.map((a) => h('tr', { class: 'km-' + a.key }, h('th', { scope: 'row' }, a.name), times.map((t) => h('td', null, String(a.km.atRisk(t))))))));
      const [c, t] = arms;
      clear(readout);
      readout.append(
        h('p', null, h('strong', null, 'Median time to event: '), h('span', { class: 'km-c-ctl' }, 'control ' + f1(c.km.median)), ' vs ', h('span', { class: 'km-c-trt' }, 'new drug ' + f1(t.km.median))),
        h('p', { class: 'muted small' }, `Events: control ${c.km.events}/${N}, new drug ${t.km.events}/${N}. Simulated illustrative data (not a real trial); the true hazard ratio used to simulate the new-drug arm is ${st.hr.toFixed(2)}.`));
      clear(panel);
      const pct = Math.round(Math.abs(1 - st.hr) * 100);
      panel.append(h('h4', null, `Hazard ratio ${st.hr.toFixed(2)}`),
        h('p', null, st.hr < 0.99 ? `HR below 1 favours the new drug: at any moment, a patient on it has about ${pct}% lower risk (hazard) of the event than a control patient, assuming the hazards stay proportional over time. The curves pull apart.`
          : st.hr > 1.01 ? `HR above 1 favours control: the new-drug arm has about ${pct}% higher hazard, and its curve falls faster.`
            : 'HR = 1: no difference in hazard. The two curves overlap apart from chance (both arms are simulated with the same patients\u2019 random draws here, so they coincide).'),
        h('p', { class: 'muted small' }, 'Each step down is one or more events. A tick (|) is a censored patient: they left the study or reached the data cut-off without an event, so they stop counting in the number at risk without causing a step.'));
    }
    // hover/drag: read both curves at time t
    const readAt = (clientX) => {
      const r = svg.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * W;
      const t = Math.max(0, Math.min(TMAX, ((x - m.l) / PW) * TMAX));
      guide.setAttribute('x1', X(t)); guide.setAttribute('x2', X(t)); guide.setAttribute('visibility', 'visible');
      const [c, tr] = arms;
      readout.firstChild.replaceWith(h('p', null, h('strong', null, `At ${t.toFixed(0)} months: `), h('span', { class: 'km-c-ctl' }, `control ${Math.round(c.km.survAt(t) * 100)}% event-free`), ' · ', h('span', { class: 'km-c-trt' }, `new drug ${Math.round(tr.km.survAt(t) * 100)}%`)));
    };
    hit.addEventListener('pointermove', (e) => readAt(e.clientX));
    hit.addEventListener('pointerdown', (e) => readAt(e.clientX));
    hit.addEventListener('pointerleave', () => { guide.setAttribute('visibility', 'hidden'); draw(); });
    draw();
    const controls = h('div', { class: 'sliders' }, slider('Hazard ratio (new drug vs control)', 0.3, 1.3, 0.05, st.hr, (v) => v.toFixed(2), (v) => { st.hr = v; draw(); }));
    const tog = h('div', { class: 'visual-controls wrap' },
      toggle('Median lines', true, (v) => { st.med = v; draw(); }), toggle('Censor ticks', true, (v) => { st.cens = v; draw(); }));
    return wrap(legend, svg, readout, h('div', { class: 'km-risk-wrap' }, risk), controls, tog, panel,
      h('p', { class: 'muted small' }, 'Hover or drag across the plot to read both curves at any month. Survival here means "event-free" (for example alive, or alive without progression, depending on the trial\u2019s endpoint).'));
  };

  /* =====================================================================
   * forest-plot — subgroup hazard ratios with 95% CIs and the line of no effect
   * ===================================================================== */
  T['forest-plot'] = 'Reading a forest plot of subgroups';
  const ROWS = [
    { label: 'All patients', n: 820, hr: 0.72, lo: 0.61, hi: 0.85, overall: true },
    { group: 'Age' }, { label: 'Under 65', n: 470, hr: 0.70, lo: 0.56, hi: 0.88 }, { label: '65 or older', n: 350, hr: 0.75, lo: 0.58, hi: 0.97 },
    { group: 'Sex' }, { label: 'Female', n: 380, hr: 0.79, lo: 0.60, hi: 1.04 }, { label: 'Male', n: 440, hr: 0.67, lo: 0.53, hi: 0.85 },
    { group: 'Biomarker' }, { label: 'Biomarker-positive', n: 300, hr: 0.52, lo: 0.39, hi: 0.69 }, { label: 'Biomarker-negative', n: 520, hr: 0.91, lo: 0.74, hi: 1.12 },
    { group: 'Prior therapy' }, { label: 'None', n: 510, hr: 0.71, lo: 0.57, hi: 0.88 }, { label: 'One or more', n: 310, hr: 0.74, lo: 0.55, hi: 1.00 },
  ];
  B['forest-plot'] = function () {
    const LO = 0.2, HI = 2.5;
    const pos = (v) => ((Math.log(v) - Math.log(LO)) / (Math.log(HI) - Math.log(LO))) * 100;
    const panel = h('div', { class: 'b-info', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Tap a row to see how to read it.'));
    const rows = [];
    const crosses = (r) => r.lo <= 1 && r.hi >= 1;
    const explain = (r, el) => {
      rows.forEach((x) => x.classList.remove('sel')); el.classList.add('sel');
      clear(panel);
      panel.append(h('h4', null, `${r.label}: HR ${r.hr.toFixed(2)} (95% CI ${r.lo.toFixed(2)}–${r.hi.toFixed(2)})`),
        h('p', null, crosses(r)
          ? 'The confidence interval crosses the line of no effect (HR = 1), so this subgroup alone cannot rule out "no benefit". That does NOT show the drug fails here: a smaller subgroup gives a wider interval.'
          : `The whole interval lies left of 1, so this estimate favours the new drug. The point estimate means about ${Math.round((1 - r.hr) * 100)}% lower hazard.`),
        h('p', { class: 'muted small' }, r.overall ? 'The diamond is the overall result for every randomised patient: this is the primary comparison.'
          : 'Subgroup results are usually exploratory: with many subgroups some will differ by chance, so check whether a formal interaction test supports a real difference before believing it.'));
    };
    const plot = h('div', { class: 'fp', role: 'list', 'aria-label': 'Forest plot: hazard ratio with 95% confidence interval for each subgroup. Illustrative data.' });
    plot.append(h('div', { class: 'fp-row fp-head', 'aria-hidden': 'true' }, h('span', { class: 'fp-l' }, 'Subgroup (n)'), h('span', { class: 'fp-c' }), h('span', { class: 'fp-v' }, 'HR (95% CI)')));
    ROWS.forEach((r) => {
      if (r.group) { plot.append(h('div', { class: 'fp-group', role: 'presentation' }, r.group)); return; }
      const bar = s('svg', { class: 'fp-svg', viewBox: '0 0 100 20', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        s('line', { x1: pos(1), x2: pos(1), y1: 0, y2: 20, class: 'fp-one' }),
        s('line', { x1: pos(r.lo), x2: pos(r.hi), y1: 10, y2: 10, class: 'fp-ci' }),
        r.overall ? s('path', { d: `M${pos(r.lo)},10 L${pos(r.hr)},3 L${pos(r.hi)},10 L${pos(r.hr)},17 z`, class: 'fp-diamond' })
          : s('rect', { x: pos(r.hr) - 1.6, y: 10 - 3 - r.n / 160, width: 3.2, height: 6 + r.n / 80, class: 'fp-sq' }));
      const el = h('button', { type: 'button', class: 'fp-row' + (crosses(r) ? ' fp-x' : '') + (r.overall ? ' fp-all' : ''), role: 'listitem',
        'aria-label': `${r.label}, ${r.n} patients: hazard ratio ${r.hr}, 95% confidence interval ${r.lo} to ${r.hi}${crosses(r) ? ', crosses 1' : ''}` },
      h('span', { class: 'fp-l' }, r.label, h('span', { class: 'muted' }, ` (${r.n})`)), h('span', { class: 'fp-c' }, bar), h('span', { class: 'fp-v' }, `${r.hr.toFixed(2)} (${r.lo.toFixed(2)}–${r.hi.toFixed(2)})`));
      el.addEventListener('click', () => explain(r, el));
      rows.push(el); plot.append(el);
    });
    const axis = h('div', { class: 'fp-row fp-axis', 'aria-hidden': 'true' }, h('span', { class: 'fp-l' }),
      h('span', { class: 'fp-c' }, [0.25, 0.5, 1, 2].map((v) => h('span', { class: 'fp-tick', style: { left: pos(v) + '%' } }, String(v)))), h('span', { class: 'fp-v' }));
    const favour = h('div', { class: 'fp-row fp-fav', 'aria-hidden': 'true' }, h('span', { class: 'fp-l' }),
      h('span', { class: 'fp-c' }, h('span', { class: 'fp-fav-l' }, '← new drug better'), h('span', { class: 'fp-fav-r' }, 'control better →')), h('span', { class: 'fp-v' }));
    plot.append(axis, favour);
    const legend = h('p', { class: 'muted small' }, 'Square = subgroup estimate (bigger square = more patients) · line = 95% confidence interval · diamond = overall result · dashed line = HR 1 (no effect). Log scale. ',
      h('strong', null, 'Illustrative, made-up numbers — not a real trial.'));
    return wrap(plot, legend, panel);
  };
})();
