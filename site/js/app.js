/* Cell Bio Quest — app shell: router + views (skill tree, module, lesson, quiz, review, sources, about, search, progress). */
(function () {
  'use strict';
  const CBQ = window.CBQ;
  const L = window.CBQLogic;
  const { h, s, md, clear, citeChips, sourceDetails, showPopover, closePopover, modal, closeModal, toast, confetti, ring, progressBar } = CBQ;
  const store = CBQ.store;
  const C = window.CBQ_CONTENT || { curriculum: { title: 'Cell Bio Quest', tracks: [], modules: [] }, modules: {} };
  const cur = C.curriculum;
  const MODS = C.modules || {};
  const contentIds = new Set(Object.keys(MODS));
  const app = document.getElementById('app');
  const metaOf = (id) => cur.modules.find((m) => m.id === id);
  const trackOf = (id) => cur.tracks.find((t) => t.id === id) || { id, name: id, color: '#888888' };
  const code = (id) => id.split('-')[0].toUpperCase();
  const titleOf = (id) => (metaOf(id) || { title: id }).title;
  const stateOf = (id) => L.moduleState(id, cur, contentIds, store.get());
  const crownsOf = (id) => (MODS[id] ? L.mastery(store.get().modules[id], store.moduleCards(MODS[id]), store.today()) : 0);
  // A starting module nothing else builds on (the T0 taster): optional, can be done any time.
  const isOptional = (id) => { const m = metaOf(id); return !!m && !(m.prereqs || []).length && !cur.modules.some((x) => (x.prereqs || []).includes(id)); };
  const STATE_LABEL = { locked: 'Locked', available: 'Ready to start', inprogress: 'In progress', completed: 'Completed', soon: 'Coming soon' };
  const previewOK = new Set();

  /* ---------- small UI helpers ---------- */
  const link = (href, attrs, ...kids) => h('a', Object.assign({ href }, attrs || {}), ...kids);
  const btn = (label, onclick, cls, attrs) => h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || 'btn-primary'), onclick }, attrs || {}), label);
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
  function stars(n, max) {
    const m = max || 3;
    return h('span', { class: 'stars', role: 'img', 'aria-label': `Mastery ${n} of ${m}` }, ...Array.from({ length: m }, (_, i) => h('span', { class: i < n ? 'star on' : 'star', 'aria-hidden': 'true' }, '★')));
  }
  // Markdown block followed by its citation chips (inline at the end of the last paragraph/list item).
  function mdCite(text, cite, sources, cls, gloss) {
    const el = md(text, { cls, gloss });
    const chips = citeChips(cite, sources);
    if (chips) {
      const last = el.lastElementChild;
      const target = last && (last.tagName === 'P' ? last : last.lastElementChild) || el;
      target.append(' ', chips);
    }
    return el;
  }
  function pageHead(title, sub) {
    return h('header', { class: 'page-head' }, h('h1', { tabindex: '-1', class: 'page-title' }, title), sub ? h('p', { class: 'lead' }, sub) : null);
  }
  const plural = (n, w, pl) => `${n} ${n === 1 ? w : pl || w + 's'}`;
  // Achievements / level-ups / daily goal earned during a session, shown inline on its results card.
  function heldNotices() {
    const got = CBQ.takeToasts();
    if (!got.length || !CBQ.celebrate()) return null;
    return h('ul', { class: 'unlocks-inline', 'aria-label': 'Unlocked this session' }, got.map((g, k) => h('li', { class: CBQ.reducedMotion() ? '' : 'anim', style: { animationDelay: 0.25 + k * 0.15 + 's' } }, g.icon ? h('span', { 'aria-hidden': 'true' }, g.icon) : null, g.msg)));
  }
  // Level / daily-goal / streak strip for "done" screens.
  function progressStrip() {
    if (!CBQ.celebrate()) return studyStrip();
    const p = store.get(), lv = L.levelFromXp(p.xp), xpT = store.xpToday(), streak = L.currentStreak(p.streak, store.today());
    return h('div', { class: 'done-strip' },
      h('div', { class: 'ds-item' }, h('span', { class: 'ds-ic', 'aria-hidden': 'true' }, '⭐'), h('div', { class: 'ds-main' }, h('div', { class: 'ds-l' }, `Level ${lv.level}`), progressBar(lv.into / lv.needed, `Level progress ${lv.into} of ${lv.needed} XP`), h('div', { class: 'ds-s' }, `${lv.needed - lv.into} XP to level ${lv.level + 1}`))),
      h('div', { class: 'ds-item' }, ring(xpT / p.dailyGoal, 40, 5, `Daily goal ${xpT} of ${p.dailyGoal} XP`), h('div', { class: 'ds-main' }, h('div', { class: 'ds-l' }, xpT >= p.dailyGoal ? 'Daily goal done!' : 'Daily goal'), h('div', { class: 'ds-s' }, `${Math.min(xpT, 9999)} / ${p.dailyGoal} XP today`))),
      h('div', { class: 'ds-item' + (streak ? ' ds-flame' : '') }, h('span', { class: 'ds-ic', 'aria-hidden': 'true' }, '🔥'), h('div', { class: 'ds-main' }, h('div', { class: 'ds-l' }, plural(streak, 'day')), h('div', { class: 'ds-s' }, 'streak'))));
  }

  // Calm (default) version of the strip: course progress and what is due for review.
  function studyStrip() {
    const p = store.get(), passed = [...contentIds].filter((id) => (p.modules[id] || {}).passed).length, due = dueIds().length;
    return h('div', { class: 'done-strip study-strip' },
      h('div', { class: 'ds-item' }, h('div', { class: 'ds-main' }, h('div', { class: 'ds-l' }, `${passed} of ${contentIds.size} modules passed`), progressBar(passed / Math.max(1, contentIds.size), 'Course progress'))),
      link('#/review', { class: 'ds-item' }, h('div', { class: 'ds-main' }, h('div', { class: 'ds-l' }, due ? `${plural(due, 'card')} due for review` : 'Review: all caught up'), h('div', { class: 'ds-s' }, 'Spaced repetition keeps facts fresh →'))));
  }

  /* ---------- review item index ---------- */
  let itemIndex = null;
  function items() {
    if (itemIndex) return itemIndex;
    itemIndex = new Map();
    for (const m of Object.values(MODS)) {
      (m.flashcards || []).forEach((f) => itemIndex.set(L.itemId(m.id, 'fc', f), { moduleId: m.id, kind: 'fc', obj: f, sources: m.sources }));
      (m.quiz || []).forEach((q) => itemIndex.set(L.itemId(m.id, 'q', q), { moduleId: m.id, kind: 'q', obj: q, sources: m.sources }));
    }
    return itemIndex;
  }
  function dueIds() {
    const p = store.get(), today = store.today(), idx = items();
    return Object.entries(p.srs).filter(([id, c]) => idx.has(id) && L.isDue(c, today)).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
  }

  /* ---------- achievements / goal ---------- */
  // silent: record without notifying (used on page load, so nothing pops up over the page).
  function checkAchievements(silent) {
    const note = silent || !CBQ.celebrate() ? () => {} : toast;
    const p = store.get();
    const today = store.today();
    let changed = false;
    if (store.xpToday() >= p.dailyGoal && p.goalDay !== today) {
      p.goalDay = today; p.goalHit = true; changed = true;
      note(`Daily goal reached: ${p.dailyGoal} XP!`, '🎯');
    }
    const passedIds = Object.keys(p.modules).filter((id) => p.modules[id].passed && MODS[id]);
    const ctx = {
      lessonsDone: Object.values(p.modules).reduce((n, m) => n + (m.lessonsDone || []).length, 0),
      modulesPassed: passedIds.length,
      perfect: passedIds.some((id) => (p.modules[id].bestScore || 0) >= 1),
      bestStreak: (p.streak || {}).best || 0,
      reviews: p.reviews || 0,
      goalHit: !!p.goalHit,
      trackDone: L.finishedTracks(cur, contentIds, p).length > 0,
      level: L.levelFromXp(p.xp).level,
      maxCrowns: Math.max(0, ...passedIds.map(crownsOf)),
    };
    for (const id of L.earnedAchievements(ctx)) {
      if (!p.achievements[id]) {
        p.achievements[id] = Date.now(); changed = true;
        const a = L.ACHIEVEMENTS.find((x) => x.id === id);
        if (a) note(`Achievement unlocked: ${a.name}`, a.icon);
      }
    }
    const lvl = L.levelFromXp(p.xp).level;
    if (p.levelSeen == null) { p.levelSeen = lvl; changed = true; }
    else if (lvl > p.levelSeen) { p.levelSeen = lvl; changed = true; if (!silent) CBQ.levelUp(lvl); }
    if (changed) store.save();
  }

  /* ---------- header ---------- */
  function updateHeader() {
    const p = store.get();
    const lv = L.levelFromXp(p.xp);
    const streak = L.currentStreak(p.streak, store.today());
    const xpT = store.xpToday();
    const set = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
    set('hdr-streak', (el) => { el.textContent = String(streak); el.parentElement.setAttribute('aria-label', `Streak: ${plural(streak, 'day')}`); el.parentElement.title = `Streak: ${plural(streak, 'day')}`; });
    set('hdr-level', (el) => { el.textContent = String(lv.level); el.parentElement.setAttribute('aria-label', `Level ${lv.level}, ${p.xp} XP total`); el.parentElement.title = `Level ${lv.level} · ${p.xp} XP`; });
    set('hdr-goal', (el) => { clear(el); el.appendChild(ring(xpT / p.dailyGoal, 30, 4, `Daily goal: ${xpT} of ${p.dailyGoal} XP`)); el.title = `Daily goal: ${xpT}/${p.dailyGoal} XP`; });
    const due = dueIds().length;
    document.querySelectorAll('.review-badge').forEach((b) => { b.textContent = due > 99 ? '99+' : String(due); b.hidden = !due; });
  }
  function applySettings() {
    const st = store.get().settings;
    const root = document.documentElement;
    if (st.theme === 'light' || st.theme === 'dark') root.setAttribute('data-theme', st.theme); else root.removeAttribute('data-theme');
    root.classList.toggle('reduce-motion', st.motion === 'reduce');
    root.classList.toggle('calm', st.celebrate !== 'on');
    const tb = document.getElementById('theme-btn');
    if (tb) {
      const dark = st.theme === 'dark' || (st.theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      tb.textContent = dark ? '☀️' : '🌙';
      tb.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  /* =====================================================================
   * Skill tree
   * ===================================================================== */
  function statsPanel() {
    if (!CBQ.celebrate()) return studyPanel();
    const p = store.get();
    const lv = L.levelFromXp(p.xp);
    const streak = L.currentStreak(p.streak, store.today());
    const xpT = store.xpToday();
    const due = dueIds().length;
    const passed = [...contentIds].filter((id) => (p.modules[id] || {}).passed).length;
    return h('section', { class: 'stats', 'aria-label': 'Your progress' },
      h('div', { class: 'stat' }, h('div', { class: 'stat-icon', 'aria-hidden': 'true' }, '⭐'), h('div', null, h('div', { class: 'stat-val' }, `Level ${lv.level}`),
        h('div', { class: 'stat-sub' }, `${lv.into} / ${lv.needed} XP to level ${lv.level + 1}`), progressBar(lv.into / lv.needed, 'Level progress'))),
      h('div', { class: 'stat' }, h('div', { class: 'stat-icon', 'aria-hidden': 'true' }, '🔥'), h('div', null, h('div', { class: 'stat-val' }, plural(streak, 'day')), h('div', { class: 'stat-sub' }, `Streak · best ${(p.streak || {}).best || 0}`))),
      h('div', { class: 'stat' }, h('div', { class: 'stat-ring' }, ring(xpT / p.dailyGoal, 46, 6, `Daily goal ${xpT} of ${p.dailyGoal} XP`)), h('div', null, h('div', { class: 'stat-val' }, `${Math.min(xpT, 9999)} / ${p.dailyGoal} XP`), h('div', { class: 'stat-sub' }, xpT >= p.dailyGoal ? 'Daily goal done 🎉' : 'Daily goal'))),
      link('#/review', { class: 'stat stat-link' + (due ? ' has-due' : '') }, h('div', { class: 'stat-icon', 'aria-hidden': 'true' }, '🧠'), h('div', null, h('div', { class: 'stat-val' }, due ? `${due} due` : 'All caught up'), h('div', { class: 'stat-sub' }, 'Daily review →'))),
      link('#/progress', { class: 'stat stat-link' }, h('div', { class: 'stat-icon', 'aria-hidden': 'true' }, '🏆'), h('div', null, h('div', { class: 'stat-val' }, `${passed} / ${contentIds.size} modules`), h('div', { class: 'stat-sub' }, `${Object.keys(p.achievements).length} achievements →`))));
  }
  function studyPanel() {
    const p = store.get(), due = dueIds().length;
    const passed = [...contentIds].filter((id) => (p.modules[id] || {}).passed).length;
    const lessonsTotal = [...contentIds].reduce((n, id) => n + MODS[id].lessons.length, 0);
    const lessonsDone = [...contentIds].reduce((n, id) => n + ((p.modules[id] || {}).lessonsDone || []).length, 0);
    return h('section', { class: 'stats stats-calm', 'aria-label': 'Your progress' },
      h('div', { class: 'stat' }, h('div', null, h('div', { class: 'stat-val' }, `${passed} / ${contentIds.size} modules`), h('div', { class: 'stat-sub' }, 'passed'), progressBar(passed / Math.max(1, contentIds.size), 'Modules passed'))),
      h('div', { class: 'stat' }, h('div', null, h('div', { class: 'stat-val' }, `${lessonsDone} / ${lessonsTotal} lessons`), h('div', { class: 'stat-sub' }, 'read'), progressBar(lessonsDone / Math.max(1, lessonsTotal), 'Lessons read'))),
      link('#/review', { class: 'stat stat-link' + (due ? ' has-due' : '') }, h('div', { class: 'stat-icon', 'aria-hidden': 'true' }, '🧠'), h('div', null, h('div', { class: 'stat-val' }, due ? `${due} due` : 'All caught up'), h('div', { class: 'stat-sub' }, 'Spaced review →'))));
  }
  // "What next" guidance: resume an unfinished lesson, or the recommended next module.
  const recommended = () => L.recommendNext(cur, contentIds, store.get());
  function nextUpCard(routeOn) {
    const p = store.get();
    const last = p.last;
    const lm = last && MODS[last.module];
    if (lm && Number.isInteger(last.card) && lm.lessons[last.lesson] && !((p.modules[last.module] || {}).lessonsDone || []).includes(last.lesson)) {
      const les = lm.lessons[last.lesson];
      return h('section', { class: 'nextup', style: { '--c': trackOf(metaOf(last.module).track).color }, 'aria-label': 'Continue where you left off' },
        h('div', { class: 'nextup-badge', 'aria-hidden': 'true' }, code(last.module)),
        h('div', { class: 'nextup-main' }, h('p', { class: 'eyebrow' }, 'Pick up where you left off'),
          h('p', { class: 'nextup-title' }, `${lm.title} · Lesson ${last.lesson + 1}: ${les.title}`),
          h('p', { class: 'muted small' }, `Card ${last.card + 1} of ${les.blocks.length}`)),
        link(`#/module/${last.module}/lesson/${last.lesson}`, { class: 'btn btn-primary btn-lg' }, '▶ Resume'));
    }
    const rec = recommended();
    if (!rec || routeOn) return null; // with a route selected, its own 'Next on this route' card guides instead
    const m = metaOf(rec.id), mod = MODS[rec.id], pm = p.modules[rec.id] || {};
    const done = new Set(pm.lessonsDone || []);
    const nl = mod.lessons.findIndex((_, i) => !done.has(i));
    const href = nl >= 0 ? `#/module/${rec.id}/lesson/${nl}` : `#/module/${rec.id}/quiz`;
    const why = rec.reason === 'continue' ? `${done.size} of ${mod.lessons.length} lessons done` : (m.prereqs || []).length ? `Unlocked by ${m.prereqs.map(code).join(', ')}` : 'A starting point: no prerequisites';
    return h('section', { class: 'nextup', style: { '--c': trackOf(m.track).color }, 'aria-label': 'Recommended next' },
      h('div', { class: 'nextup-badge', 'aria-hidden': 'true' }, code(rec.id)),
      h('div', { class: 'nextup-main' }, h('p', { class: 'eyebrow' }, rec.reason === 'continue' ? 'Continue your current module' : 'Recommended next'),
        h('p', { class: 'nextup-title' }, mod.title || m.title), h('p', { class: 'muted small' }, why)),
      h('div', { class: 'row' }, link('#/module/' + rec.id, { class: 'btn btn-ghost' }, 'Overview'),
        link(href, { class: 'btn btn-primary btn-lg' }, nl >= 0 ? (done.size ? `▶ Lesson ${nl + 1}` : '▶ Start') : '📝 Module quiz')));
  }
  let treeFilter = null;
  const ROUTES = L.routesOf(cur);
  function routeSel() { try { const id = localStorage.getItem('cbq.route'); return ROUTES.find((r) => r.id === id) || null; } catch (e) { return null; } }
  // Position (1-based) of a module on the selected route, or 0.
  const routePos = (route, id) => (route ? route.modules.indexOf(id) + 1 : 0);
  function routePanel(route, onChange, mode) {
    const sel = h('select', { id: 'route-select', class: 'route-select' },
      h('option', { value: '' }, 'All modules'), ROUTES.map((r) => h('option', { value: r.id }, r.name)));
    sel.value = route ? route.id : '';
    sel.addEventListener('change', () => { try { localStorage.setItem('cbq.route', sel.value); } catch (e) { /* ignore */ } onChange(); });
    const head = h('div', { class: 'route-head' }, h('label', { for: 'route-select', class: 'route-lab' }, 'Learning route'), sel);
    if (!route) return h('section', { class: 'route-panel', 'aria-label': 'Learning routes' }, head, h('p', { class: 'muted small route-desc' }, 'Pick a route to see a suggested order through the tree for a goal. Its modules are numbered; the rest are dimmed.'));
    const p = store.get(), nx = L.routeNext(route, cur, contentIds, p);
    let next;
    if (!nx.id) next = h('p', { class: 'route-next done' }, '✓ Route complete: every module on it is passed.');
    else {
      const nm = metaOf(nx.id);
      next = h('div', { class: 'route-next', style: { '--c': trackOf(nm.track).color } },
        h('span', { class: 'route-num', 'aria-hidden': 'true' }, String(nx.index + 1)),
        h('div', { class: 'route-next-main' }, h('p', { class: 'eyebrow' }, 'Next on this route'),
          h('p', { class: 'route-next-title' }, `${code(nx.id)} · ${nm.title}`),
          nx.missing.length ? h('p', { class: 'small muted' }, 'Needs first (outside this route): ', nx.missing.map((pid, i) => [i ? ', ' : '', link('#/module/' + pid, null, `${code(pid)} ${titleOf(pid)}`)])) : null),
        link('#/module/' + nx.id, { class: 'btn btn-primary' }, nx.missing.length ? 'View module' : 'Open module'));
    }
    const steps = h('ol', { class: 'route-steps', 'aria-label': `${route.name}: modules in order` }, route.modules.map((id, i) => {
      const st = stateOf(id);
      return h('li', { class: 'rs st-' + st + (id === nx.id ? ' cur' : '') }, link('#/module/' + id, { 'aria-current': id === nx.id ? 'step' : null, title: `${titleOf(id)} (${STATE_LABEL[st]})` },
        h('span', { class: 'rs-n', 'aria-hidden': 'true' }, st === 'completed' ? '✓' : String(i + 1)), h('span', { class: 'rs-t' }, `${code(id)} ${titleOf(id)}`), h('span', { class: 'sr-only' }, `, ${STATE_LABEL[st]}`)));
    }));
    head.append(h('p', { class: 'small route-prog' }, `${nx.done} of ${nx.total} passed`));
    return h('section', { class: 'route-panel on', 'aria-label': 'Learning route' }, head, next,
      // Description (clamped, with More), and in the tree view the folded step list, share one row.
      h('div', { class: 'route-foot' }, route.description ? routeDesc(route.description) : null,
      // In the list view the checklist below is the full order. In the tree view the numbered path
      // already shows it, so the step chips stay folded (progress + next step above are the summary).
      mode === 'list' ? null : routeAll(route, steps)));
  }
  function routeAll(route, steps) {
    const n = route.modules.length;
    const sum = h('summary', null, `Show all ${n} steps`);
    const d = h('details', { class: 'route-all' }, sum, steps);
    d.addEventListener('toggle', () => { sum.textContent = d.open ? `Hide the ${n} steps` : `Show all ${n} steps`; });
    return d;
  }
  // Route description: clamped (two lines on phones, one on wider screens) so the tree stays in view,
  // with a More/Less toggle when it overflows.
  function routeDesc(text) {
    const id = 'route-desc-' + Math.random().toString(36).slice(2, 8);
    const p = h('p', { class: 'muted small route-desc', id }, text);
    p.classList.add('clamp');
    const btn = h('button', { type: 'button', class: 'route-more', 'aria-expanded': 'false', 'aria-controls': id, hidden: '' }, 'More');
    btn.addEventListener('click', () => { const open = p.classList.toggle('clamp') === false; btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Less' : 'More'; });
    requestAnimationFrame(() => { if (p.scrollHeight > p.clientHeight + 2) btn.hidden = false; else p.classList.remove('clamp'); });
    return [p, btn];
  }
  function treeMode() { try { return localStorage.getItem('cbq.treeMode') || (window.innerWidth < 720 ? 'list' : 'tree'); } catch (e) { return 'tree'; } }
  function viewTree() {
    const page = h('div', { class: 'page page-tree' });
    page.append(pageHead(cur.title || 'Cell Bio Quest', 'From atoms to cutting-edge cancer drugs. Each module builds on the ones above it: read the short lessons, then pass the module quiz (80%) to open what comes next.'));
    if (!contentIds.size) page.append(h('p', { class: 'notice' }, 'No module content has been built yet. Run node scripts/build.mjs.'));
    const nuHolder = h('div', { class: 'nextup-holder' });
    const drawNu = () => { clear(nuHolder); const nu = nextUpCard(!!routeSel()); if (nu) nuHolder.append(nu); };
    drawNu();
    page.append(nuHolder);
    page.append(statsPanel());
    const holder = h('div', { class: 'tree-holder' });
    const chips = [];
    const legend = h('div', { class: 'legend', role: 'group', 'aria-label': 'Filter by track' });
    const mk = (id, name, color) => {
      const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(treeFilter === id), style: color ? { '--c': color } : null, onclick: () => { treeFilter = id; chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b))); draw(); } },
        color ? h('span', { class: 'swatch', 'aria-hidden': 'true' }) : null, name);
      chips.push(b); legend.appendChild(b);
    };
    mk(null, 'All tracks');
    cur.tracks.forEach((t) => mk(t.id, t.name, t.color));
    let mode = treeMode();
    const modeBtns = ['tree', 'list'].map((m) => h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(mode === m), onclick: () => { mode = m; try { localStorage.setItem('cbq.treeMode', m); } catch (e) { /* ignore */ } modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); drawRoute(); draw(); }, dataset: { m } }, m === 'tree' ? '🌳 Tree' : '☰ List'));
    const stateKey = h('div', { class: 'state-key', 'aria-label': 'Legend' }, ...['available', 'inprogress', 'completed', 'locked', 'soon'].map((k) => h('span', { class: 'sk sk-' + k }, h('span', { class: 'sk-dot', 'aria-hidden': 'true' }), STATE_LABEL[k])), h('span', { class: 'sk sk-hint muted' }));
    const HINT = 'Hover or tab to a module to trace its links: solid = prerequisites, dashed = what it opens.';
    const routeKey = () => h('div', { class: 'route-key', 'aria-hidden': 'true' },
      h('span', null, s('svg', { width: 34, height: 8 }, s('line', { x1: 2, y1: 4, x2: 32, y2: 4, class: 'rpath rp-soon' })), 'Your next steps'),
      h('span', null, s('svg', { width: 34, height: 8 }, s('line', { x1: 2, y1: 4, x2: 32, y2: 4, class: 'rpath rp-later' })), 'Later on the route'),
      h('span', null, s('svg', { width: 34, height: 8 }, s('line', { x1: 2, y1: 4, x2: 32, y2: 4, class: 'rpath rp-past' })), 'Done'),
      h('span', null, 'Hover or tab to a module to see its own prerequisites.'));
    const routeHolder = h('div', { class: 'route-holder' });
    const toolbar = h('div', { class: 'tree-toolbar' }, legend, h('div', { class: 'seg', role: 'group', 'aria-label': 'View' }, modeBtns));
    page.append(routeHolder, toolbar, stateKey, holder);
    let rKey = null;
    let route = routeSel(), lastW = 0;
    const drawRoute = () => {
      // Track filters don't combine clearly with a route, so they are hidden (and reset) while one is on.
      legend.hidden = !!route;
      page.classList.toggle('route-on', !!route);
      // With the filters hidden, the state key shares the toolbar row instead of taking its own.
      if (route) toolbar.prepend(stateKey); else toolbar.after(stateKey);
      if (route && treeFilter) { treeFilter = null; chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === 0))); }
      if (!ROUTES.length) return; clear(routeHolder); routeHolder.append(routePanel(route, () => { route = routeSel(); drawNu(); drawRoute(); draw(); }, mode)); };
    function draw() {
      lastW = holder.clientWidth;
      stateKey.querySelector('.sk-hint').textContent = mode === 'tree' && !route ? HINT : '';
      if (rKey) rKey.remove();
      rKey = route && mode === 'tree' ? routeKey() : null;
      if (rKey) toolbar.after(rKey);
      clear(holder); holder.append(mode === 'tree' ? treeGraph(route, lastW) : route ? routeList(route) : treeList(route));
    }
    drawRoute();
    draw();
    // The tree's columns are fitted to the container width: re-fit once attached, and on resize.
    requestAnimationFrame(() => { if (mode === 'tree' && holder.isConnected && Math.abs(holder.clientWidth - lastW) > 4) draw(); });
    let rt = 0;
    const onResize = () => {
      if (!holder.isConnected) { window.removeEventListener('resize', onResize); return; }
      clearTimeout(rt); rt = setTimeout(() => { if (mode === 'tree' && Math.abs(holder.clientWidth - lastW) > 4) draw(); }, 150);
    };
    window.addEventListener('resize', onResize);
    return page;
  }
  function onNode(id, el) {
    const st = stateOf(id);
    const m = metaOf(id);
    if (st === 'locked' || st === 'soon') {
      const missing = L.missingPrereqs(id, cur, store.get());
      showPopover(el, h('div', { class: 'pop-body' },
        h('h3', null, `${code(id)} · ${m.title}`),
        h('p', { class: 'muted small' }, st === 'soon' ? (contentIds.has(id) ? '' : 'Coming soon — content is being researched and fact-checked.') : 'Locked'),
        missing.length ? h('p', null, 'Complete first:') : null,
        missing.length ? h('ul', { class: 'pop-list' }, missing.map((pid) => h('li', null, link('#/module/' + pid, { onclick: closePopover }, `${code(pid)} · ${titleOf(pid)}`), contentIds.has(pid) ? null : h('span', { class: 'muted small' }, ' (coming soon)')))) : null,
        m.scope ? h('p', { class: 'small' }, m.scope) : null,
        link('#/module/' + id, { class: 'btn btn-ghost sm', onclick: closePopover }, 'View module page')), m.title);
    } else go('#/module/' + id);
  }
  function nodeLabel(id, st) {
    const m = metaOf(id);
    return `${code(id)}: ${m.title}.` + (isOptional(id) ? ' Optional taster, no prerequisites.' : '') + ` ${STATE_LABEL[st]}.` + (MODS[id] && st === 'completed' ? ` Mastery ${crownsOf(id)} of 3.` : '') + (st === 'locked' ? ' Activate to see prerequisites.' : '');
  }
  const TREE = { colW: 160, rowH: 200, padX: 100, padY: 76 };
  function treeGraph(route, avail) {
    // Fit the widest row into the container: narrow the columns (down to a floor that keeps routing
    // channels between nodes) before falling back to horizontal scrolling.
    if (!avail) avail = Math.min(window.innerWidth, 1280) - 34;
    let lay = L.treeLayout(cur, TREE);
    const cols = Math.round((lay.width - 2 * TREE.padX) / TREE.colW) + 1;
    const T = Object.assign({}, TREE);
    if (lay.width > avail - 2 && cols > 1) {
      T.padX = 76;
      T.colW = Math.max(118, Math.min(TREE.colW, Math.floor((avail - 2 - 2 * T.padX) / (cols - 1))));
      lay = L.treeLayout(cur, T);
    }
    const nodeW = Math.min(144, T.colW - 6);
    const canvas = h('div', { class: 'tree-canvas' + (route ? ' routing' : ''), style: { width: lay.width + 'px', height: lay.height + 90 + 'px', '--nw': nodeW + 'px' } });
    const svg = s('svg', { class: 'tree-edges', width: lay.width, height: lay.height + 90, 'aria-hidden': 'true' });
    canvas.appendChild(svg);
    const inF = (id) => (!treeFilter || metaOf(id).track === treeFilter) && (!route || routePos(route, id) > 0);
    const onRoute = (e) => route && routePos(route, e.from) && routePos(route, e.to);
    // Each tier is a faint band spanning all of its rows, labelled at its top-left corner.
    lay.tiers.forEach((t, k) => {
      const top = t.y - 56, bottom = k + 1 < lay.tiers.length ? lay.tiers[k + 1].y - 56 : lay.height + 90;
      canvas.appendChild(h('div', { class: 'tier-band' + (k % 2 ? ' alt' : ''), style: { top: top + 'px', height: bottom - top + 'px' } }, h('span', { class: 'tier-label' }, `Tier ${t.tier}`)));
    });
    const edgeEls = [];
    // Routed orthogonally through the gaps between rows and columns, so no line crosses a node or label.
    const routes = L.treeRoutes(lay, { colW: T.colW, rowH: T.rowH, top: 36, bottom: 118 });
    const isDone = (e) => !!(store.get().modules[e.from] || {}).passed;
    const rec = recommended();
    const nodeEls = {};
    routes.sort((x, y) => isDone(x) - isDone(y)).forEach((e) => {
      const done = isDone(e);
      const p = s('path', { d: e.d, class: 'tedge' + (done ? ' done' : '') + (inF(e.from) && inF(e.to) ? '' : ' dim') + (!route && rec && (e.to === rec.id || e.from === rec.id) ? ' rec' : '') + (onRoute(e) ? ' on-route' : '') });
      p.dataset.e = e.from + '>' + e.to;
      if (done) p.style.stroke = trackOf(metaOf(e.from).track).color;
      svg.appendChild(p);
      edgeEls.push({ e, p });
    });
    let firstOpen = null;
    const rnx = route ? L.routeNext(route, cur, contentIds, store.get()) : null;
    const routeNextId = rnx ? rnx.id : null;
    if (route) {
      // The route itself: consecutive steps joined in order. Prerequisite lines fade right back (they
      // return on hover/focus), so a long route reads as one numbered path instead of a mesh.
      const nIdx = rnx.id ? rnx.index : route.modules.length;
      svg.appendChild(s('defs', null, s('marker', { id: 'rp-arrow', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'rp-arrow' }))));
      const g = s('g', { class: 'route-path' });
      L.routePath(route, lay.pos, { dy: -2 }).forEach((seg) => {
        const t = seg.i + 1;
        const kind = t < nIdx ? 'past' : t <= nIdx + 4 ? 'soon' : 'later';
        const p = s('path', { d: seg.d, class: 'rpath rp-' + kind, 'marker-end': kind === 'soon' ? 'url(#rp-arrow)' : null });
        p.dataset.e = seg.from + '>' + seg.to;
        g.appendChild(p);
      });
      svg.appendChild(g);
    }
    cur.modules.forEach((m) => {
      const pos = lay.pos[m.id];
      if (!pos) return;
      const st = stateOf(m.id);
      const tr = trackOf(m.track);
      const cr = crownsOf(m.id);
      const rp = routePos(route, m.id);
      const isRec = route ? (rp && routeNextId === m.id) : (rec && rec.id === m.id);
      const node = h('button', { type: 'button', class: `tnode st-${st}` + (rp && rnx && rnx.id && rp - 1 > rnx.index + 4 ? ' later' : '') + (inF(m.id) ? '' : ' dim') + (m.fixture ? ' fixture' : '') + (isRec ? ' recommended' : '') + (rp ? ' on-route' : ''), style: { left: pos.x - nodeW / 2 + 'px', top: pos.y - 36 + 'px', '--c': tr.color }, 'aria-label': (rp ? `Step ${rp} of ${route.modules.length} on ${route.name}. ` : '') + (isRec ? (route ? 'Next on this route. ' : 'Recommended next. ') : '') + nodeLabel(m.id, st), 'aria-haspopup': st === 'locked' || st === 'soon' ? 'dialog' : null },
        isRec ? h('span', { class: 'tnode-next', 'aria-hidden': 'true' }, 'NEXT') : null,
        rp ? h('span', { class: 'tnode-step', 'aria-hidden': 'true' }, String(rp)) : null,
        h('span', { class: 'tnode-badge', 'aria-hidden': 'true' }, h('span', { class: 'tnode-code' }, st === 'completed' ? '✓' : code(m.id)), st === 'locked' ? h('span', { class: 'tnode-lock' }, '🔒') : null),
        st === 'completed' ? stars(cr) : h('span', { class: 'tnode-state', 'aria-hidden': 'true' }, st === 'soon' ? 'soon' : st === 'inprogress' ? 'in progress' : st === 'available' ? (isOptional(m.id) ? 'optional taster' : 'start') : ''),
        h('span', { class: 'tnode-title', 'aria-hidden': 'true' }, m.title));
      node.title = `${code(m.id)} · ${m.title}`;
      node.addEventListener('click', () => onNode(m.id, node));
      nodeEls[m.id] = node;
      // Only the active node's prerequisite and dependant links are drawn at full strength.
      const hl = (on) => {
        canvas.classList.toggle('focusing', on);
        edgeEls.forEach(({ e, p }) => {
          const pre = on && e.to === m.id, dep = on && e.from === m.id;
          p.classList.toggle('hl', pre || dep); p.classList.toggle('hl-dep', dep);
          if (pre || dep) { svg.appendChild(p); const o = nodeEls[pre ? e.from : e.to]; if (o) o.classList.add('rel'); }
        });
        if (!on) Object.values(nodeEls).forEach((n) => n.classList.remove('rel'));
        node.classList.toggle('active', on);
      };
      node.addEventListener('mouseenter', () => hl(true)); node.addEventListener('mouseleave', () => hl(false));
      node.addEventListener('focus', () => hl(true)); node.addEventListener('blur', () => hl(false));
      if (isRec) firstOpen = pos;
      else if (!firstOpen && !rec && !route && (st === 'available' || st === 'inprogress')) firstOpen = pos;
      canvas.appendChild(node);
    });
    const scroller = h('div', { class: 'tree-scroll', tabindex: '0', role: 'region', 'aria-label': 'Skill tree (scrolls horizontally). Modules are arranged in tiers; lines show prerequisites.' }, canvas);
    requestAnimationFrame(() => { if (firstOpen && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = Math.max(0, firstOpen.x - scroller.clientWidth / 2); });
    return scroller;
  }
  // List view with a route selected: the route as an ordered checklist, 'next' highlighted.
  function routeList(route) {
    const nx = L.routeNext(route, cur, contentIds, store.get());
    const card = (m, n, isRec) => {
      const st = stateOf(m.id);
      const missing = L.missingPrereqs(m.id, cur, store.get());
      const b = h('button', { type: 'button', class: `mcard st-${st}` + (isRec ? ' recommended' : ''), style: { '--c': trackOf(m.track).color }, 'aria-label': (n ? `Step ${n} of ${route.modules.length}. ` : '') + (isRec ? 'Next on this route. ' : '') + nodeLabel(m.id, st) },
        n ? h('span', { class: 'rl-n', 'aria-hidden': 'true' }, st === 'completed' ? '✓' : String(n)) : h('span', { class: 'mcard-badge', 'aria-hidden': 'true' }, code(m.id)),
        h('span', { class: 'mcard-main', 'aria-hidden': 'true' },
          h('span', { class: 'mcard-title' }, n ? `${code(m.id)} · ${m.title}` : m.title, isRec ? h('span', { class: 'next-pill' }, 'Next') : null, st === 'locked' ? h('span', { class: 'tnode-lock-i' }, ' 🔒') : null),
          h('span', { class: 'mcard-meta' }, trackOf(m.track).name, ' · ', STATE_LABEL[st], st === 'completed' ? stars(crownsOf(m.id)) : null),
          missing.length ? h('span', { class: 'mcard-req' }, 'Needs: ' + missing.map(code).join(', ')) : null));
      b.addEventListener('click', () => onNode(m.id, b));
      return b;
    };
    const items = route.modules.map((id, i) => { const m = metaOf(id); return h('li', { class: id === nx.id ? 'cur' : null }, card(m, i + 1, id === nx.id)); });
    const off = cur.modules.filter((m) => !route.modules.includes(m.id) && (!treeFilter || m.track === treeFilter));
    return h('div', { class: 'tree-list' },
      h('ol', { class: 'route-list', 'aria-label': `${route.name}: ${route.modules.length} modules in order` }, items),
      off.length ? h('details', { class: 'route-off' }, h('summary', null, `${off.length} modules not on this route`),
        h('ul', { class: 'mod-cards', style: { marginTop: '.6rem' } }, off.map((m) => h('li', null, card(m, 0, false))))) : null);
  }
  function treeList(route) {
    const tiers = [...new Set(cur.modules.map((m) => m.tier || 0))].sort((a, b) => a - b);
    const rec = recommended();
    const routeNextId = route ? L.routeNext(route, cur, contentIds, store.get()).id : null;
    return h('div', { class: 'tree-list' }, tiers.map((t) => {
      const ms = cur.modules.filter((m) => (m.tier || 0) === t && (!treeFilter || m.track === treeFilter));
      if (!ms.length) return null;
      return h('section', { class: 'tier-sec' }, h('h2', { class: 'tier-h' }, `Tier ${t}`), h('ul', { class: 'mod-cards' }, ms.map((m) => {
        const st = stateOf(m.id);
        const missing = L.missingPrereqs(m.id, cur, store.get());
        const rp = routePos(route, m.id);
        const isRec = route ? (rp && routeNextId === m.id) : (rec && rec.id === m.id);
        const b = h('button', { type: 'button', class: `mcard st-${st}` + (isRec ? ' recommended' : '') + (route && !rp ? ' dim' : '') + (rp ? ' on-route' : ''), style: { '--c': trackOf(m.track).color }, 'aria-label': (rp ? `Step ${rp} of ${route.modules.length} on ${route.name}. ` : '') + (isRec ? (route ? 'Next on this route. ' : 'Recommended next. ') : '') + nodeLabel(m.id, st) },
          rp ? h('span', { class: 'tnode-step', 'aria-hidden': 'true' }, String(rp)) : null,
          h('span', { class: 'mcard-badge', 'aria-hidden': 'true' }, st === 'completed' ? '✓' : code(m.id), st === 'locked' ? h('span', { class: 'tnode-lock' }, '🔒') : null),
          h('span', { class: 'mcard-main', 'aria-hidden': 'true' },
            h('span', { class: 'mcard-title' }, m.title, isRec ? h('span', { class: 'next-pill' }, 'Next') : null),
            h('span', { class: 'mcard-meta' }, trackOf(m.track).name, isOptional(m.id) ? ' · Optional taster' : '', ' · ', STATE_LABEL[st], st === 'completed' ? stars(crownsOf(m.id)) : null),
            missing.length ? h('span', { class: 'mcard-req' }, 'Needs: ' + missing.map(code).join(', ')) : null));
        b.addEventListener('click', () => onNode(m.id, b));
        return h('li', null, b);
      })));
    }));
  }

  /* =====================================================================
   * Module page
   * ===================================================================== */
  function viewModule(id) {
    const m = metaOf(id);
    if (!m) return viewNotFound();
    const mod = MODS[id];
    const tr = trackOf(m.track);
    const st = stateOf(id);
    const p = store.get().modules[id] || {};
    const page = h('div', { class: 'page page-module', style: { '--c': tr.color } });
    const unlocks = cur.modules.filter((x) => (x.prereqs || []).includes(id));
    page.append(h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, link('#/tree', null, '← Skill tree')),
      h('header', { class: 'mod-hero' },
        h('div', { class: 'mod-hero-badge', 'aria-hidden': 'true' }, code(id)),
        h('div', { class: 'mod-hero-main' },
          h('p', { class: 'eyebrow' }, h('span', { class: 'track-chip' }, tr.name), ` · Tier ${m.tier} · `, STATE_LABEL[st], st === 'completed' ? stars(crownsOf(id)) : null),
          h('h1', { tabindex: '-1', class: 'page-title' }, (mod && mod.title) || m.title),
          h('p', { class: 'lead' }, (mod && mod.summary) || m.scope))));
    if (m.fixture || (mod && mod.fixture)) page.append(h('p', { class: 'notice warn' }, 'Test fixture: placeholder text, not real content.'));
    const rel = h('div', { class: 'rel' },
      (m.prereqs || []).length ? h('p', null, h('strong', null, 'Builds on: '), ...(m.prereqs.map((pid, i) => [i ? ', ' : '', link('#/module/' + pid, null, `${code(pid)} ${titleOf(pid)}`), (store.get().modules[pid] || {}).passed ? ' ✓' : '']))) : h('p', null, h('strong', null, 'Starting point: '), 'no prerequisites.'),
      unlocks.length ? h('p', null, h('strong', null, 'Unlocks: '), ...unlocks.map((u, i) => [i ? ', ' : '', link('#/module/' + u.id, null, `${code(u.id)} ${u.title}`)])) : null);
    if (!mod) {
      page.append(h('section', { class: 'card soon-card' }, h('h2', null, '🔬 Coming soon'), h('p', null, 'This module is still being researched, written and independently fact-checked.'), h('p', null, h('strong', null, 'Planned scope: '), m.scope || '')), rel);
      return page;
    }
    if (st === 'locked' && !previewOK.has(id)) {
      const missing = L.missingPrereqs(id, cur, store.get());
      page.append(h('section', { class: 'card lock-card' }, h('h2', null, '🔒 Locked'),
        h('p', null, 'Pass these modules’ quizzes first:'),
        h('ul', null, missing.map((pid) => h('li', null, link('#/module/' + pid, null, `${code(pid)} · ${titleOf(pid)}`), contentIds.has(pid) ? '' : ' (coming soon)'))),
        h('p', { class: 'muted small' }, 'You can preview the lessons, but the skill tree only unlocks in order.'),
        h('div', { class: 'row' }, btn('Preview anyway', () => { previewOK.add(id); render(); }, 'btn-ghost'), link(`#/module/${id}/summary`, { class: 'btn btn-ghost' }, '📄 Study summary'))), rel);
      return page;
    }
    const done = new Set(p.lessonsDone || []);
    const allDone = mod.lessons.every((_, i) => done.has(i));
    const nextLesson = mod.lessons.findIndex((_, i) => !done.has(i));
    page.append(h('section', { class: 'card' }, h('h2', null, 'You will be able to'), h('ul', { class: 'objectives' }, (mod.objectives || []).map((o) => h('li', null, md(o, { inline: true }))))));
    page.append(h('section', { class: 'card' }, h('h2', null, 'Lessons'),
      h('ol', { class: 'lesson-list' }, mod.lessons.map((l, i) => h('li', null, link(`#/module/${id}/lesson/${i}`, { class: 'lesson-row' + (done.has(i) ? ' done' : '') + (i === nextLesson ? ' next' : '') },
        h('span', { class: 'lesson-num', 'aria-hidden': 'true' }, done.has(i) ? '✓' : String(i + 1)),
        h('span', { class: 'lesson-title' }, l.title, h('span', { class: 'sr-only' }, done.has(i) ? ' (completed)' : '')),
        h('span', { class: 'lesson-meta' }, plural(l.blocks.length, 'card')))))),
      h('div', { class: 'row' }, nextLesson >= 0 ? link(`#/module/${id}/lesson/${nextLesson}`, { class: 'btn btn-primary' }, done.size ? 'Continue lesson ' + (nextLesson + 1) : 'Start lesson 1') : null,
        link(`#/module/${id}/summary`, { class: 'btn btn-ghost' }, '📄 Study summary'))));
    page.append(h('section', { class: 'card quiz-card' }, h('h2', null, '📝 Module quiz'),
      h('p', null, `${plural(mod.quiz.length, 'question')} · pass mark ${Math.round(L.PASS_MARK * 100)}%` + (p.attempts ? ` · best ${Math.round((p.bestScore || 0) * 100)}% · ${plural(p.attempts, 'attempt')}` : '')),
      p.passed ? h('p', { class: 'ok' }, '✓ Passed — its flashcards and questions are in your daily review.') : h('p', { class: 'muted small' }, `Passing adds ${plural((mod.flashcards || []).length, 'flashcard')} and ${plural(mod.quiz.length, 'question')} to your spaced-repetition review and unlocks the modules that build on this one.`),
      h('div', { class: 'row' }, allDone ? link(`#/module/${id}/quiz`, { class: 'btn btn-primary' }, p.passed ? 'Retake quiz' : 'Start module quiz')
        : [link(`#/module/${id}/quiz`, { class: 'btn btn-ghost' }, 'Skip ahead to the quiz'), h('span', { class: 'muted small' }, ' Recommended: finish the lessons first.')])));
    page.append(rel);
    page.append(h('details', { class: 'card sources-card' }, h('summary', null, h('h2', null, `Sources (${(mod.sources || []).length})`)),
      h('ol', { class: 'src-list' }, (mod.sources || []).map((src) => h('li', { value: String(src.id) }, sourceDetails(src))))));
    return page;
  }

  /* =====================================================================
   * Module summary: a calm, printable revision sheet (key facts, drug links, flashcards, notes, sources)
   * ===================================================================== */
  function viewSummary(id) {
    const m = metaOf(id), mod = MODS[id];
    if (!m || !mod) return viewModule(id);
    const S = mod.sources || [];
    const page = h('div', { class: 'page page-summary', style: { '--c': trackOf(m.track).color } });
    page.append(h('nav', { class: 'crumbs no-print', 'aria-label': 'Breadcrumb' }, link('#/tree', null, 'Skill tree'), ' › ', link('#/module/' + id, null, `${code(id)} ${m.title}`)),
      h('header', { class: 'page-head' }, h('p', { class: 'eyebrow' }, `${code(id)} · ${trackOf(m.track).name} · study summary`), h('h1', { tabindex: '-1', class: 'page-title' }, mod.title || m.title),
        mod.summary ? h('p', { class: 'lead' }, mod.summary) : null,
        h('div', { class: 'row no-print' }, btn('🖨 Print / save as PDF', () => window.print(), 'btn-ghost'), link('#/module/' + id, { class: 'btn btn-ghost' }, 'Back to module'))));
    if ((mod.objectives || []).length) page.append(h('section', { class: 'sum-sec' }, h('h2', null, 'Learning objectives'), h('ul', null, mod.objectives.map((o) => h('li', null, md(o, { inline: true }))))));
    mod.lessons.forEach((l, i) => {
      const facts = l.blocks.filter((b) => b.type === 'keyfact' || b.type === 'pharma');
      const note = noteOf(id, i).trim();
      if (!facts.length && !note) return;
      page.append(h('section', { class: 'sum-sec' }, h('h2', null, `Lesson ${i + 1}: ${l.title}`),
        facts.length ? h('ul', { class: 'sum-facts' }, facts.map((b) => h('li', { class: b.type === 'pharma' ? 'sum-pharma' : '' }, b.type === 'pharma' ? h('span', { class: 'sum-tag' }, 'Drug connection') : null, mdCite(b.md, b.cite, S)))) : null,
        note ? h('div', { class: 'sum-note' }, h('strong', null, 'My notes'), h('p', null, note)) : null,
        h('p', { class: 'no-print small' }, link(`#/module/${id}/lesson/${i}`, null, 'Open lesson →'))));
    });
    if ((mod.flashcards || []).length) page.append(h('section', { class: 'sum-sec' }, h('h2', null, `Flashcards (${mod.flashcards.length})`),
      h('p', { class: 'muted small no-print' }, 'Hide the answers to test yourself, then tap an answer to reveal it. Passing the module quiz adds these cards to your spaced review.'),
      (() => {
        const dl = h('dl', { class: 'sum-cards' }, mod.flashcards.map((f) => [h('dt', null, md(f.front, { inline: true })),
          h('dd', { tabindex: '-1' }, h('span', { class: 'sum-ans' }, md(f.back, { inline: true }), ' ', citeChips(f.cite, S)))]));
        // A hidden answer is a button-like tile; once revealed it is plain text again (no role/tabindex), so the
        // citation buttons inside are not nested in an interactive element. Revealing is one-way per tile.
        const asTile = (dd, on) => { if (on) { dd.tabIndex = 0; dd.setAttribute('role', 'button'); dd.setAttribute('aria-label', 'Answer hidden. Activate to reveal.'); } else { dd.tabIndex = -1; dd.removeAttribute('role'); dd.removeAttribute('aria-label'); } };
        const reveal = (dd) => { if (dl.classList.contains('hide-ans') && !dd.classList.contains('shown')) { dd.classList.add('shown'); asTile(dd, false); dd.focus({ preventScroll: true }); } };
        dl.querySelectorAll('dd').forEach((dd) => {
          dd.addEventListener('click', (e) => { if (!e.target.closest('a, button')) reveal(dd); });
          dd.addEventListener('keydown', (e) => { if (e.target === dd && dd.getAttribute('role') === 'button' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); reveal(dd); } });
        });
        const btn = h('button', { type: 'button', class: 'btn btn-ghost sm no-print', 'aria-pressed': 'false' }, 'Hide answers');
        btn.addEventListener('click', () => {
          const on = !dl.classList.contains('hide-ans');
          dl.classList.toggle('hide-ans', on);
          btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? 'Show all answers' : 'Hide answers';
          dl.querySelectorAll('dd').forEach((dd) => { dd.classList.remove('shown'); asTile(dd, on); });
        });
        return h('div', null, btn, dl);
      })()));
    page.append(h('section', { class: 'sum-sec' }, h('h2', null, `Sources (${S.length})`), h('ol', { class: 'src-list' }, S.map((src) => h('li', { value: String(src.id) }, sourceDetails(src))))));
    return page;
  }

  /* =====================================================================
   * Lesson player
   * ===================================================================== */
  // First showing of a predict/quick-check MCQ: options in a stable per-item shuffled order (same order on
  // reload), so the authored answer position (often B) is not a cue. Retries reshuffle freshly.
  const stableOrder = (q) => (q && (q.type === 'mcq' || q.type === 'multi') ? L.permuteOptions(q, L.seeded(parseInt(L.hash(L.questionKey(q)), 36))) : q);
  function renderBlock(b, sources, onAnswered, ctx) {
    const gloss = new Set(); // glossary terms are marked on their first occurrence per card
    switch (b.type) {
      case 'text': return h('div', { class: 'lcard lc-text' }, mdCite(b.md, b.cite, sources, null, gloss));
      case 'keyfact': return h('div', { class: 'lcard lc-keyfact' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '🔑 '), 'Key fact'), mdCite(b.md, b.cite, sources, null, gloss));
      case 'pharma': return h('div', { class: 'lcard lc-pharma' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '💊 '), 'Drug connection'), mdCite(b.md, b.cite, sources, null, gloss));
      case 'visual': {
        if (!b.predict) return h('div', { class: 'lcard lc-visual' }, CBQ.renderVisual(b.visual || {}, sources, b.cite));
        // Predict-then-reveal: ask first; the diagram appears (animated) once the learner commits.
        const holder = h('div', { class: 'predict-reveal' });
        const reveal = (anim) => {
          clear(holder);
          holder.append(h('div', { class: 'lc-tag reveal-tag' }, h('span', { 'aria-hidden': 'true' }, '👀 '), 'Now see it'), CBQ.renderVisual(b.visual || {}, sources, b.cite));
          if (anim && !CBQ.reducedMotion()) holder.classList.add('reveal-anim');
        };
        if (ctx && ctx.answered) { reveal(false); return h('div', { class: 'lcard lc-visual lc-predict revealed' }, holder); }
        const q = CBQ.renderQuestion(stableOrder(b.predict), { sources, onResult: (res, resp) => {
          reveal(true);
          onAnswered(res, resp);
          requestAnimationFrame(() => holder.scrollIntoView({ block: 'nearest', behavior: CBQ.reducedMotion() ? 'auto' : 'smooth' }));
        } });
        return h('div', { class: 'lcard lc-visual lc-predict' },
          h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '🔮 '), 'Predict first'),
          h('p', { class: 'muted small predict-lead' }, 'Commit to a prediction — then the diagram reveals what actually happens.'), q.el, holder);
      }
      case 'check': {
        // A missed quick check can be retried (options reshuffled) after reading the feedback.
        const box = h('div', { class: 'lcard lc-check' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '✏️ '), 'Quick check'));
        let attempt = 0;
        const mount = (question) => {
          const q = CBQ.renderQuestion(question, { sources, onResult: (res, resp) => {
            onAnswered(res, resp, attempt);
            if (!res.correct && b.question.type !== 'tf') {
              q.el.append(h('div', { class: 'row retry-row' }, btn('↻ Try again', () => { attempt++; q.el.remove(); mount(L.permuteOptions(b.question)); }, 'btn-ghost sm')));
            }
          } });
          box.append(q.el);
          if (attempt) q.focus();
        };
        mount(stableOrder(b.question));
        return box;
      }
      default: return h('div', { class: 'lcard' }, h('p', { class: 'muted' }, 'Unsupported block: ' + b.type));
    }
  }
  function soundBtn() {
    const b = h('button', { type: 'button', class: 'icon-btn sound-btn' });
    const sync = () => { const on = store.get().settings.sound === 'on'; b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-label', on ? 'Sound on (turn off)' : 'Sound off (turn on)'); b.setAttribute('aria-pressed', String(on)); b.title = b.getAttribute('aria-label'); };
    b.addEventListener('click', () => { const st = store.get().settings; st.sound = st.sound === 'on' ? 'off' : 'on'; store.save(); sync(); CBQ.sfx('tap'); });
    sync();
    return b;
  }
  function playerShell(exitHref, label) {
    const bar = h('div', { class: 'pbar-wrap' });
    const counter = h('span', { class: 'player-count' });
    const combo = h('span', { class: 'combo', 'aria-live': 'polite', hidden: true });
    const top = h('div', { class: 'player-top' }, link(exitHref, { class: 'icon-btn', 'aria-label': 'Exit to module page' }, '✕'), bar, combo, counter, soundBtn());
    const stage = h('div', { class: 'player-stage' });
    const foot = h('div', { class: 'player-foot' });
    const page = h('div', { class: 'page page-player' }, h('h1', { class: 'sr-only', tabindex: '-1' }, label), top, stage, foot);
    CBQ.toastHold(true);
    let streak = 0;
    return { page, bar, counter, stage, foot,
      setProgress: (f, txt) => { clear(bar); bar.append(progressBar(f, 'Progress')); counter.textContent = txt; },
      // in-session "answer streak" chip: 2+ correct in a row
      combo: (correct) => {
        streak = correct ? streak + 1 : 0;
        combo.hidden = streak < 2;
        combo.textContent = `🔥 ${streak} in a row`;
        combo.classList.remove('bump'); void combo.offsetWidth; if (streak >= 2) combo.classList.add('bump');
      },
      release: () => CBQ.toastHold(false) };
  }
  // Keyboard shortcuts inside lessons and quizzes: 1–9 choose an option, Enter checks / continues.
  let playerKeyHandler = null;
  function setPlayerKeys(fn) {
    if (playerKeyHandler) document.removeEventListener('keydown', playerKeyHandler);
    playerKeyHandler = fn;
    if (fn) document.addEventListener('keydown', fn);
  }
  function playerKeys(getNext) {
    return (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-backdrop')) return;
      const t = e.target;
      const typing = t && t.closest && t.closest('input[type="text"], input[type="search"], textarea, select, [contenteditable]');
      if (typing) return;
      const stage = document.querySelector('.player-stage');
      if (!stage) return;
      if (/^[1-9]$/.test(e.key)) {
        const q = [...stage.querySelectorAll('.question')].find((x) => !x.classList.contains('answered-correct') && !x.classList.contains('answered-wrong'));
        const inp = q && q.querySelectorAll('.opt-input')[Number(e.key) - 1];
        if (inp && !inp.disabled) {
          e.preventDefault();
          inp.checked = inp.type === 'checkbox' ? !inp.checked : true;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          inp.focus();
        }
        return;
      }
      if (e.key === 'Enter') {
        if (t && t.closest && t.closest('button, a, summary, [role="button"], label.btn')) return; // native activation
        const check = stage.querySelector('.q-check:not([disabled])');
        if (check) { e.preventDefault(); check.click(); return; }
        const next = getNext();
        if (next && !next.disabled && document.contains(next)) { e.preventDefault(); next.click(); }
      }
    };
  }
  /* ---------- personal notes per lesson (saved in this browser; shown on the module summary) ---------- */
  const noteKey = (id, n) => `${id}/${n}`;
  const noteOf = (id, n) => (store.get().notes || {})[noteKey(id, n)] || '';
  function notesPanel(id, n) {
    const has = () => !!noteOf(id, n).trim();
    const ta = h('textarea', { class: 'input notes-ta', rows: '4', id: 'notes-' + n, placeholder: 'Your own notes for this lesson: questions, mnemonics, links to work… Saved automatically in this browser and shown on the module summary.' });
    ta.value = noteOf(id, n);
    const status = h('span', { class: 'muted small', 'aria-live': 'polite' });
    let t = null;
    ta.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { const p = store.get(); p.notes = p.notes || {}; if (ta.value.trim()) p.notes[noteKey(id, n)] = ta.value; else delete p.notes[noteKey(id, n)]; store.save(); status.textContent = 'Saved'; tog.classList.toggle('has-notes', has()); }, 400);
    });
    const body = h('div', { class: 'notes-body', hidden: true }, h('label', { for: 'notes-' + n, class: 'sr-only' }, 'Lesson notes'), ta, status);
    const tog = h('button', { type: 'button', class: 'btn btn-ghost sm notes-tog' + (has() ? ' has-notes' : ''), 'aria-expanded': 'false', 'aria-controls': 'notes-body-' + n }, '✎ My notes');
    body.id = 'notes-body-' + n;
    tog.addEventListener('click', () => { const open = body.hidden; body.hidden = !open; tog.setAttribute('aria-expanded', String(open)); if (open) ta.focus(); });
    return h('div', { class: 'notes' }, tog, body);
  }
  const kbdHint = () => h('span', { class: 'kbd-hint muted small', 'aria-hidden': 'true' }, h('kbd', null, '1'), '–', h('kbd', null, '4'), ' choose · ', h('kbd', null, 'Enter'), ' check / continue');
  function viewLesson(id, n) {
    const mod = MODS[id];
    if (!mod || !mod.lessons[n]) return viewModule(id);
    const lesson = mod.lessons[n];
    const pm = store.mod(id);
    if (!pm.started) { pm.started = true; store.save(); }
    const sh = playerShell('#/module/' + id, `${mod.title}: ${lesson.title}`);
    sh.page.querySelector('.player-top').after(notesPanel(id, n));
    const blocks = lesson.blocks;
    const answered = new Set();
    const firstTry = {}; // block index -> correct on the first attempt
    let i = 0;
    const back = btn('← Back', () => show(i - 1), 'btn-ghost');
    const next = btn('Continue', () => (i === blocks.length - 1 ? finish() : show(i + 1)), 'btn-primary btn-lg');
    const hint = h('span', { class: 'muted small foot-hint', 'aria-live': 'polite' });
    sh.foot.append(back, hint, kbdHint(), next);
    setPlayerKeys(playerKeys(() => next));
    const title = h('div', { class: 'lesson-head' }, h('p', { class: 'eyebrow' }, link('#/module/' + id, { class: 'eyebrow-link' }, `${code(id)} · ${mod.title}`), ` · Lesson ${n + 1} of ${mod.lessons.length}`), h('h2', null, lesson.title));
    const remember = (card) => { store.get().last = { module: id, lesson: n, card, at: Date.now() }; store.save(); };
    function show(k) {
      i = Math.max(0, Math.min(blocks.length - 1, k));
      CBQ.clearTimers(); closePopover();
      clear(sh.stage);
      const b = blocks[i];
      const card = renderBlock(b, mod.sources, (res, resp, attempt) => {
        answered.add(i);
        if (!attempt && !(i in firstTry)) firstTry[i] = !!res.correct;
        sh.combo(res.correct && !attempt);
        if (res.correct) { const x = attempt ? 1 : 2; store.addXp(x); store.save(); checkAchievements(); CBQ.xpFloat([...card.querySelectorAll('.fb-title')].pop() || card, `+${x} XP`); }
        next.disabled = false; hint.textContent = ''; next.focus({ preventScroll: true });
      }, { answered: answered.has(i) });
      card.classList.add(CBQ.reducedMotion() ? 'no-anim' : 'slide-in');
      card.setAttribute('tabindex', '-1');
      sh.stage.append(title, card);
      remember(i);
      const needs = (b.type === 'check' || (b.type === 'visual' && b.predict)) && !answered.has(i);
      next.disabled = needs;
      hint.textContent = needs ? (b.type === 'visual' ? 'Make your prediction to continue' : 'Answer the question to continue') : '';
      next.textContent = i === blocks.length - 1 ? 'Finish lesson' : 'Continue';
      back.disabled = i === 0;
      sh.setProgress((i + 1) / blocks.length, `${i + 1} / ${blocks.length}`);
      if (k !== 0) card.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    function finish() {
      const p = store.mod(id);
      const first = !(p.lessonsDone || []).includes(n);
      if (first) { p.lessonsDone = (p.lessonsDone || []).concat(n); store.addXp(10); }
      store.get().last = { module: id, lesson: n, card: null, at: Date.now() };
      store.save(); checkAchievements();
      CBQ.clearTimers(); setPlayerKeys(null);
      clear(sh.stage); clear(sh.foot);
      sh.setProgress(1, 'Done');
      CBQ.sfx('done');
      document.querySelectorAll('.xp-float').forEach((x) => x.remove());
      const notices = heldNotices();
      sh.release();
      // the next lesson in order if it is unfinished, otherwise the first unfinished one
      const doneNow = store.mod(id).lessonsDone;
      const nextIdx = n + 1 < mod.lessons.length && !doneNow.includes(n + 1) ? n + 1 : mod.lessons.findIndex((_, j) => !doneNow.includes(j));
      const asked = Object.keys(firstTry).length, right = Object.values(firstTry).filter(Boolean).length;
      const perfect = asked > 0 && right === asked;
      sh.stage.append(h('div', { class: 'done-card' + (CBQ.reducedMotion() ? '' : ' pop') },
        h('div', { class: 'done-icon', 'aria-hidden': 'true' }, '✓'),
        h('h2', { tabindex: '-1' }, 'Lesson complete'),
        asked ? h('p', { class: 'done-acc' }, h('strong', null, `${right} of ${asked}`), ` questions right first time` + (perfect ? ' — flawless.' : '.')) : null,
        CBQ.celebrate() ? h('p', { class: 'xp-gain' }, first ? '+10 XP' : 'Reviewed (XP is awarded on first completion)') : null,
        notices,
        progressStrip(),
        h('div', { class: 'row center' },
          nextIdx >= 0 ? link(`#/module/${id}/lesson/${nextIdx}`, { class: 'btn btn-primary btn-lg' }, `${nextIdx === n + 1 ? 'Next' : 'Next unfinished'}: Lesson ${nextIdx + 1} · ${mod.lessons[nextIdx].title}`) : link(`#/module/${id}/quiz`, { class: 'btn btn-primary btn-lg' }, '📝 Take the module quiz'),
          link('#/module/' + id, { class: 'btn btn-ghost' }, 'Module overview'))));
      const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
    }
    // Resume where you left off (same lesson, not yet finished).
    const last = store.get().last;
    const resumeAt = last && last.module === id && last.lesson === n && Number.isInteger(last.card) && last.card > 0 && last.card < blocks.length ? last.card : 0;
    show(resumeAt);
    if (resumeAt && !hint.textContent) {
      const msg = `Resumed · card ${resumeAt + 1}`;
      hint.textContent = msg;
      CBQ.registerTimer(setTimeout(() => { if (hint.textContent === msg) hint.textContent = ''; }, 4000));
    }
    return sh.page;
  }

  /* =====================================================================
   * Boss quiz
   * ===================================================================== */
  function viewQuiz(id) {
    const mod = MODS[id];
    if (!mod || !mod.quiz.length) return viewModule(id);
    // A locked module's quiz cannot be opened by URL (the module page explains what to pass first).
    if (stateOf(id) === 'locked' && !previewOK.has(id)) return viewModule(id);
    // Each attempt draws from the boss-quiz items (lesson checks only top up a small pool). After an
    // attempt, the next one brings back the questions you missed (options reshuffled) and otherwise
    // prefers questions you did not see last time. See L.quizDraw.
    const pool = mod.quiz.map((q) => ({ key: 'q:' + L.questionKey(q), q, fromQuiz: true }))
      .concat(mod.lessons.flatMap((l) => l.blocks.filter((b) => b.type === 'check').map((b) => ({ key: 'c:' + L.questionKey(b.question), q: b.question, fromQuiz: false }))));
    const byKey = new Map(pool.map((p) => [p.key, p]));
    const lastQuiz = store.mod(id).lastQuiz || null;
    const keys = L.quizDraw(pool, Math.max(10, Math.min(12, mod.quiz.length)), lastQuiz);
    const qs = keys.map((k) => L.permuteOptions(byKey.get(k).q));
    const missedBefore = new Set((lastQuiz && lastQuiz.wrong) || []);
    const results = [];
    const sh = playerShell('#/module/' + id, `${mod.title}: module quiz`);
    let i = 0;
    const next = btn('Next', () => (i === qs.length - 1 ? finish() : show(i + 1)), 'btn-primary btn-lg');
    const hint = h('span', { class: 'muted small foot-hint' });
    sh.foot.append(hint, kbdHint(), next);
    setPlayerKeys(playerKeys(() => next));
    function show(k) {
      i = k; closePopover();
      clear(sh.stage);
      const q = CBQ.renderQuestion(qs[i], { sources: mod.sources, onResult: (res, resp) => { results[i] = { q: qs[i], res, resp }; sh.combo(res.correct); next.disabled = false; hint.textContent = ''; next.focus({ preventScroll: true }); } });
      const card = h('div', { class: 'lcard lc-quiz ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') }, h('p', { class: 'eyebrow' }, `${code(id)} module quiz · question ${i + 1} of ${qs.length}`, missedBefore.has(keys[i]) ? h('span', { class: 'tag tag-again' }, '↻ missed last time') : null), q.el);
      sh.stage.append(card);
      next.disabled = true; hint.textContent = 'Check your answer to continue';
      next.textContent = i === qs.length - 1 ? 'See results' : 'Next question';
      sh.setProgress(i / qs.length, `${i + 1} / ${qs.length}`);
      q.focus();
      window.scrollTo(0, 0);
    }
    function finish() {
      const correct = results.filter((r) => r && r.res.correct).length;
      const score = correct / qs.length;
      const pass = score >= L.PASS_MARK;
      const p = store.mod(id);
      const wasPassed = !!p.passed;
      p.started = true;
      p.attempts = (p.attempts || 0) + 1;
      p.bestScore = Math.max(p.bestScore || 0, score);
      p.lastQuiz = { seen: keys.slice(), wrong: keys.filter((k, j) => !(results[j] && results[j].res.correct)) };
      let xp = pass ? (wasPassed ? 10 : 50) : 5;
      if (score === 1 && !p.perfectBonus) { xp += 20; p.perfectBonus = true; }
      let added = 0, unlocked = [];
      if (pass) {
        p.passed = true; if (!p.passedAt) p.passedAt = Date.now();
        added = store.enrolModule(mod);
        if (!wasPassed) unlocked = L.newlyUnlocked(id, cur, contentIds, store.get());
      }
      setPlayerKeys(null);
      store.addXp(xp); store.save(); checkAchievements();
      if (pass && CBQ.celebrate()) { confetti(); CBQ.sfx('level'); }
      const notices = heldNotices();
      sh.release();
      clear(sh.stage); clear(sh.foot);
      sh.setProgress(1, 'Results');
      const wrong = results.filter((r) => r && !r.res.correct);
      sh.stage.append(h('div', { class: 'result' + (CBQ.reducedMotion() ? '' : ' pop') },
        h('div', { class: 'result-ring' }, ring(score, 120, 12, `Score ${Math.round(score * 100)}%`), h('span', { class: 'result-pct' }, Math.round(score * 100) + '%')),
        h('h2', { tabindex: '-1' }, pass ? (score === 1 ? 'Passed with full marks' : 'Passed') : 'Not passed yet'),
        h('p', null, `${correct} of ${qs.length} correct · pass mark ${Math.round(L.PASS_MARK * 100)}%`),
        CBQ.celebrate() ? h('p', { class: 'xp-gain' }, `+${xp} XP`) : null,
        notices,
        pass && added ? h('p', null, `🧠 ${plural(added, 'item')} added to your daily review.`) : null,
        !pass ? h('p', { class: 'muted' }, `Read the explanations below first. Your retry brings back the ${plural(p.lastQuiz.wrong.length, 'question')} you missed (reshuffled) and swaps the rest for questions you have not just seen.`) : null,
        unlocked.length ? h('div', { class: 'unlocked' }, h('h3', null, '🔓 Unlocked'), h('ul', null, unlocked.map((u) => h('li', null, link('#/module/' + u.id, null, `${code(u.id)} · ${u.title}`), u.ready ? '' : ' (coming soon)')))) : null,
        h('div', { class: 'row center' },
          pass ? link('#/tree', { class: 'btn btn-primary btn-lg' }, 'Back to the skill tree') : btn('Retry quiz', () => render(), 'btn-primary btn-lg'),
          link('#/module/' + id, { class: 'btn btn-ghost' }, 'Module overview'),
          pass ? btn('Retake', () => render(), 'btn-ghost') : null)));
      if (wrong.length) {
        sh.stage.append(h('section', { class: 'review-wrong' }, h('h3', null, 'Review your mistakes'),
          ...wrong.map((r) => h('div', { class: 'wrong-item' },
            h('div', { class: 'wrong-q' }, md(r.q.type === 'tf' ? 'True or false: ' + r.q.q : r.q.q)),
            h('p', null, h('strong', null, 'Correct answer: '), md(L.correctAnswerText(r.q), { inline: true })),
            mdCite(r.q.explanation || '', r.q.cite, mod.sources, 'expl')))));
      }
      const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
    }
    show(0);
    return sh.page;
  }

  /* =====================================================================
   * Daily review (SM-2)
   * ===================================================================== */
  const GRADES = [['Again', 'again'], ['Hard', 'hard'], ['Good', 'good'], ['Easy', 'easy']];
  const fmtIv = (d) => (d <= 0 ? '<1 day' : d === 1 ? '1 day' : d < 31 ? d + ' days' : d < 365 ? Math.round(d / 30) + ' mo' : (d / 365).toFixed(1) + ' yr');
  function viewReview() {
    const page = h('div', { class: 'page page-review' });
    page.append(pageHead('Daily review', 'Spaced repetition (SM-2) of flashcards and quiz questions from modules you have passed.'));
    const ids = dueIds();
    const idx = items();
    const enrolled = Object.keys(store.get().srs).filter((id) => idx.has(id));
    if (!ids.length) {
      const future = enrolled.map((id) => store.get().srs[id].due).sort((a, b) => a - b)[0];
      page.append(h('section', { class: 'card center caught-up' }, h('div', { class: 'done-icon', 'aria-hidden': 'true' }, enrolled.length ? '✓' : '🌱'),
        h('h2', null, enrolled.length ? 'All caught up!' : 'Nothing to review yet'),
        h('p', null, enrolled.length ? `${plural(enrolled.length, 'item')} in rotation. Next review ${future - store.today() <= 1 ? 'tomorrow' : 'in ' + (future - store.today()) + ' days'}.` : 'Pass a module’s boss quiz to add its flashcards and questions here.'),
        h('div', { class: 'row center' }, enrolled.length ? btn('Practise anyway (doesn’t change schedule)', () => session(L.shuffle(enrolled).slice(0, 10), true), 'btn-ghost') : null, link('#/tree', { class: 'btn btn-primary' }, 'Go to the skill tree'))));
      if (enrolled.length) page.append(mixedCard());
      return page;
    }
    const startBox = h('section', { class: 'card center' }, h('h2', null, `${plural(ids.length, 'item')} due today`),
      h('p', { class: 'muted' }, 'Flip each card, answer honestly, then rate how well you remembered. Keyboard: Space = flip, 1–4 = grade.'),
      btn(`Start review (${Math.min(ids.length, 30)})`, () => session(ids.slice(0, 30), false), 'btn-primary btn-lg'));
    page.append(startBox, mixedCard());
    function session(queue, cram) {
      clear(page);
      const sh = playerShell('#/review', 'Review session');
      document.body.classList.add('in-player');
      sh.page.querySelector('.icon-btn').setAttribute('href', '#/tree');
      clear(page); page.append(sh.page);
      const total = queue.length;
      let doneN = 0, xp = 0, againIds = new Set();
      let keyHandler = null;
      const onKey = (e) => { if (keyHandler && !e.target.closest('input, textarea, select')) keyHandler(e); };
      document.addEventListener('keydown', onKey);
      CBQ.registerCleanup(() => document.removeEventListener('keydown', onKey));
      function next() {
        closePopover();
        clear(sh.stage); clear(sh.foot);
        if (!queue.length) return summary();
        const id = queue.shift();
        const it = idx.get(id);
        const card = store.get().srs[id] || L.newCard(store.today());
        sh.setProgress(doneN / total, `${doneN} / ${total}`);
        const mm = metaOf(it.moduleId) || { title: it.moduleId };
        const chip = link('#/module/' + it.moduleId, { class: 'track-chip', style: { '--c': trackOf(mm.track).color } }, `${code(it.moduleId)} · ${mm.title}`);
        const gradeRow = h('div', { class: 'grades', role: 'group', 'aria-label': 'How well did you remember?' });
        const showGrades = (allowed, suggested) => {
          clear(gradeRow);
          GRADES.forEach(([label, cls], g) => {
            if (!allowed.includes(g)) return;
            const ivl = L.schedule(card, g, store.today()).interval;
            gradeRow.append(h('button', { type: 'button', class: `btn grade g-${cls}` + (g === suggested ? ' suggested' : ''), onclick: () => grade(g) },
              h('span', { class: 'grade-l' }, `${g + 1} · ${label}`), cram ? null : h('span', { class: 'grade-iv' }, fmtIv(ivl))));
          });
          keyHandler = (e) => { const g = Number(e.key) - 1; if (allowed.includes(g)) { e.preventDefault(); grade(g); } };
          const f = gradeRow.querySelector('.suggested') || gradeRow.querySelector('button'); if (f) f.focus();
        };
        function grade(g) {
          keyHandler = null;
          if (!cram) {
            store.get().srs[id] = L.schedule(card, g, store.today());
            store.get().reviews = (store.get().reviews || 0) + 1;
            store.addXp(1); xp += 1;
            store.save(); checkAchievements();
          }
          if (g === 0 && !againIds.has(id)) { againIds.add(id); queue.push(id); }
          doneN++;
          next();
        }
        if (it.kind === 'fc') {
          // Typed recall: write the answer first (optional), then compare it with the card.
          const mine = h('div', { class: 'fc-mine', hidden: true });
          const back = h('div', { class: 'fc-back', hidden: true }, mine, mdCite(it.obj.back, it.obj.cite, it.sources));
          const flipBtn = btn('Show answer', () => flip(), 'btn-primary btn-lg');
          const typed = h('textarea', { class: 'input fc-type', rows: 2, placeholder: 'Type your answer from memory (optional), then Show answer', 'aria-label': 'Your answer (optional)' });
          typed.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); flip(); } });
          const fc = h('div', { class: 'flashcard' }, h('div', { class: 'fc-front' }, md(it.obj.front)), typed, back);
          function flip() {
            if (!back.hidden) return;
            const v = typed.value.trim();
            if (v) { mine.hidden = false; mine.append(h('span', { class: 'fc-mine-l' }, 'You wrote: '), v); }
            typed.remove();
            back.hidden = false; fc.classList.add('flipped'); flipBtn.remove();
            showGrades([0, 1, 2, 3], 2);
          }
          keyHandler = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
          sh.stage.append(h('div', { class: 'lcard lc-review ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') }, h('div', { class: 'lc-tag' }, '🃏 Flashcard ', chip), fc));
          sh.foot.append(flipBtn, gradeRow);
          if (window.matchMedia && window.matchMedia('(hover: hover)').matches) typed.focus(); else flipBtn.focus({ preventScroll: true });
        } else {
          const q = CBQ.renderQuestion(it.obj, { sources: it.sources, onResult: (res) => showGrades(res.correct ? [1, 2, 3] : [0, 1], res.correct ? 2 : 0) });
          sh.stage.append(h('div', { class: 'lcard lc-review ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') }, h('div', { class: 'lc-tag' }, '❓ Question ', chip), q.el));
          sh.foot.append(gradeRow);
          q.focus();
        }
        window.scrollTo(0, 0);
      }
      function summary() {
        keyHandler = null;
        const notices = heldNotices();
        sh.release();
        sh.setProgress(1, 'Done');
        sh.stage.append(h('div', { class: 'done-card' + (CBQ.reducedMotion() ? '' : ' pop') }, h('div', { class: 'done-icon', 'aria-hidden': 'true' }, '🧠'),
          h('h2', { tabindex: '-1' }, cram ? 'Practice complete' : 'Review complete!'),
          h('p', null, `${plural(doneN, 'card')} reviewed` + (cram ? ' (schedule unchanged).' : '.')),
          xp ? h('p', { class: 'xp-gain' }, `+${xp} XP`) : null, notices,
          h('div', { class: 'row center' }, dueIds().length && !cram ? link('#/review', { class: 'btn btn-primary', onclick: (e) => { e.preventDefault(); render(); } }, 'Review more') : null, link('#/tree', { class: 'btn btn-primary' }, 'Back to the skill tree'))));
        const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
      }
      next();
    }
    return page;
  }


  /* =====================================================================
   * Mixed review quiz: interleaved questions from every module you have passed
   * ===================================================================== */
  function passedModules() { const p = store.get(); return [...contentIds].filter((id) => (p.modules[id] || {}).passed && (MODS[id].quiz || []).length); }
  function mixedCard() {
    const ids = passedModules();
    return h('section', { class: 'card center mixed-card' }, h('h2', null, '🔀 Mixed review quiz'),
      h('p', { class: 'muted' }, ids.length >= 2 ? `12 questions shuffled across your ${ids.length} passed modules. Mixing topics (interleaving) makes you pick the right idea, not just recall the last lesson.`
        : 'Pass at least two module quizzes to unlock a quiz that mixes questions across them.'),
      ids.length >= 2 ? link('#/mixed', { class: 'btn btn-primary' }, 'Start mixed quiz') : null);
  }
  function viewMixed() {
    const ids = passedModules();
    if (ids.length < 2) { const page = h('div', { class: 'page' }, pageHead('Mixed review quiz')); page.append(mixedCard()); return page; }
    const groups = Object.fromEntries(ids.map((id) => [id, MODS[id].quiz.map((q) => L.itemId(id, 'q', q))]));
    const keys = L.mixedDraw(groups, 12);
    const idx = items();
    const qs = keys.map((k) => ({ key: k, it: idx.get(k) })).filter((x) => x.it).map((x) => Object.assign(x, { q: L.permuteOptions(x.it.obj) }));
    if (!qs.length) return viewNotFound();
    const sh = playerShell('#/review', 'Mixed review quiz');
    const results = [];
    let i = 0;
    const next = btn('Next', () => (i === qs.length - 1 ? finish() : show(i + 1)), 'btn-primary btn-lg');
    const hint = h('span', { class: 'muted small foot-hint' });
    sh.foot.append(hint, kbdHint(), next);
    setPlayerKeys(playerKeys(() => next));
    function show(k) {
      i = k; closePopover(); clear(sh.stage);
      const x = qs[i], mm = metaOf(x.it.moduleId);
      const q = CBQ.renderQuestion(x.q, { sources: x.it.sources, onResult: (res) => { results[i] = { x, res }; sh.combo(res.correct); next.disabled = false; hint.textContent = ''; next.focus({ preventScroll: true }); } });
      sh.stage.append(h('div', { class: 'lcard lc-quiz ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') },
        h('p', { class: 'eyebrow' }, `🔀 Mixed quiz · question ${i + 1} of ${qs.length} · `, h('span', { class: 'track-chip', style: { '--c': trackOf(mm.track).color } }, `${code(mm.id)} · ${mm.title}`)), q.el));
      next.disabled = true; hint.textContent = 'Check your answer to continue';
      next.textContent = i === qs.length - 1 ? 'See results' : 'Next question';
      sh.setProgress(i / qs.length, `${i + 1} / ${qs.length}`);
      q.focus(); window.scrollTo(0, 0);
    }
    function finish() {
      const p = store.get(), today = store.today();
      const right = results.filter((r) => r && r.res.correct).length;
      const wrong = results.filter((r) => r && !r.res.correct);
      // Missed items come back in today's daily review ("Again").
      wrong.forEach((r) => { if (p.srs[r.x.key]) p.srs[r.x.key] = L.schedule(p.srs[r.x.key], 0, today); });
      store.addXp(right); store.save(); checkAchievements();
      setPlayerKeys(null);
      const notices = heldNotices();
      sh.release(); clear(sh.stage); clear(sh.foot); sh.setProgress(1, 'Results');
      const byMod = {};
      results.forEach((r) => { if (!r) return; const m = r.x.it.moduleId; byMod[m] = byMod[m] || [0, 0]; byMod[m][1]++; if (r.res.correct) byMod[m][0]++; });
      sh.stage.append(h('div', { class: 'result' + (CBQ.reducedMotion() ? '' : ' pop') },
        h('div', { class: 'result-ring' }, ring(right / qs.length, 120, 12, `Score ${right} of ${qs.length}`), h('span', { class: 'result-pct' }, `${right}/${qs.length}`)),
        h('h2', { tabindex: '-1' }, right === qs.length ? 'Clean sweep! 🧹' : 'Mixed quiz done'),
        h('p', { class: 'xp-gain' }, `+${right} XP`), notices,
        wrong.length ? h('p', null, `🧠 ${plural(wrong.length, 'missed question')} moved to today’s review.`) : null,
        h('ul', { class: 'mix-by-mod', 'aria-label': 'Score by module' }, Object.entries(byMod).map(([m, [a, b]]) => h('li', { class: a < b ? 'weak' : '' }, h('span', { class: 'track-chip', style: { '--c': trackOf(metaOf(m).track).color } }, code(m)), ` ${a}/${b}`))),
        h('div', { class: 'row center' }, link('#/review', { class: 'btn btn-primary btn-lg' }, 'Back to review'), btn('Another mixed quiz', () => render(), 'btn-ghost'))));
      if (wrong.length) sh.stage.append(h('section', { class: 'review-wrong' }, h('h3', null, 'Review your mistakes'), ...wrong.map((r) => h('div', { class: 'wrong-item' },
        h('div', { class: 'wrong-q' }, md(r.x.q.type === 'tf' ? 'True or false: ' + r.x.q.q : r.x.q.q)),
        h('p', null, h('strong', null, 'Correct answer: '), md(L.correctAnswerText(r.x.q), { inline: true })), mdCite(r.x.q.explanation || '', r.x.q.cite, r.x.it.sources, 'expl')))));
      const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
    }
    show(0);
    return sh.page;
  }

  /* =====================================================================
   * Sources, About, Search, Progress
   * ===================================================================== */
  function viewSources() {
    const mods = cur.modules.filter((m) => MODS[m.id]);
    const total = mods.reduce((n, m) => n + (MODS[m.id].sources || []).length, 0);
    const page = h('div', { class: 'page page-sources' });
    page.append(pageHead('Sources', `${plural(total, 'source')} cited across ${plural(mods.length, 'module')}. Every lesson block, quiz explanation and flashcard links to the sources below.`));
    const filter = h('input', { type: 'search', class: 'input', placeholder: 'Filter sources (author, journal, year, DOI…)', 'aria-label': 'Filter sources' });
    const list = h('div', { class: 'src-groups' });
    const draw = () => {
      const q = L.normalize(filter.value);
      clear(list);
      let shown = 0;
      mods.forEach((m) => {
        const srcs = (MODS[m.id].sources || []).filter((src) => !q || L.normalize([src.citation, src.doi, src.pmid, src.url, src.type].join(' ')).includes(q));
        if (!srcs.length) return;
        shown += srcs.length;
        list.append(h('section', { class: 'card src-group', style: { '--c': trackOf(m.track).color } },
          h('h2', null, link('#/module/' + m.id, null, `${code(m.id)} · ${MODS[m.id].title}`)),
          h('ol', { class: 'src-list' }, srcs.map((src) => h('li', { value: String(src.id) }, sourceDetails(src))))));
      });
      if (!shown) list.append(h('p', { class: 'muted' }, mods.length ? 'No sources match.' : 'No modules have content yet.'));
    };
    filter.addEventListener('input', draw);
    page.append(filter, list);
    draw();
    return page;
  }
  function viewAbout() {
    const mods = Object.values(MODS);
    const nSrc = mods.reduce((n, m) => n + (m.sources || []).length, 0);
    const page = h('div', { class: 'page page-about prose' });
    page.append(pageHead('About Cell Bio Quest', 'A game-style course from cell biology fundamentals to the mechanisms of cancer and the drugs used to treat it.'));
    page.append(
      h('section', { class: 'card' }, h('h2', null, 'How it works'),
        h('ul', null,
          h('li', null, 'Modules are arranged as a skill tree. Each module has short lessons with quick checks, then a module quiz; scoring 80% or more unlocks the modules that build on it.'),
          h('li', null, 'Passing a module adds its flashcards and quiz questions to a daily spaced-repetition review (an SM-2 style scheduler), so you keep what you learn.'),
          h('li', null, 'Mastery stars: 1 for passing, 1 for a best quiz score of 90% or more, and 1 when most of the module’s review items are well established (interval of 10 days or more).'),
          h('li', null, 'Your progress is stored only in this browser (localStorage). Use Progress → Export to back it up or move it to another device.'))),
      h('section', { class: 'card' }, h('h2', null, 'Method and accuracy'),
        h('p', null, 'Content was researched and written by AI research agents working from textbooks (mainly open NCBI Bookshelf editions), peer-reviewed reviews and primary papers, and regulatory documents. Every factual statement carries a citation chip — tap it to see the full reference and open the source.'),
        h('p', null, 'Each module was then independently fact-checked by a separate reviewing agent against the cited sources and established knowledge, and a further agent with no prior context assessed how well the course teaches, from basics to advanced topics.'),
        h('p', { class: 'notice warn' }, h('strong', null, 'Important: '), 'this is a learning aid, not a professional reference. AI-assisted content can still contain errors, and fast-moving areas (drug approvals, trial results) change. Always verify against the primary sources and current labelling or guidelines before relying on anything for professional, clinical or regulatory work.')),
      h('section', { class: 'card' }, h('h2', null, 'This build'),
        h('p', null, `${plural(mods.length, 'module')} with content out of ${cur.modules.length} planned · ${plural(nSrc, 'source')} cited · built ${C.builtAt ? new Date(C.builtAt).toLocaleString() : 'unknown'}.`),
        C.fixtures ? h('p', { class: 'notice warn' }, 'This is a TEST build that includes placeholder fixture modules. Do not deploy.') : null,
        h('p', null, link('#/sources', null, 'Browse all sources →'))),
      h('section', { class: 'card' }, h('h2', null, 'Accessibility'),
        h('p', null, 'Everything works with a keyboard. Diagrams respect your system’s reduced-motion setting (or set it under Progress → Settings), and light and dark themes are available.')));
    return page;
  }
  let searchIdx = null;
  function highlight(text, terms) {
    const out = [];
    const lower = text.toLowerCase();
    let i = 0;
    while (i < text.length) {
      let best = -1, len = 0;
      terms.forEach((t) => { const j = lower.indexOf(t, i); if (j >= 0 && (best < 0 || j < best)) { best = j; len = t.length; } });
      if (best < 0) { out.push(text.slice(i)); break; }
      if (best > i) out.push(text.slice(i, best));
      // mark whole words: extend the match to the end of the word ("Kinase" + "s" → "Kinases")
      while (best + len < text.length && /[\p{L}\p{N}]/u.test(text[best + len])) len++;
      out.push(h('mark', null, text.slice(best, best + len)));
      i = best + len;
    }
    return out;
  }
  function viewSearch(query) {
    if (!searchIdx) searchIdx = L.buildSearchIndex(C);
    const page = h('div', { class: 'page page-search' });
    page.append(pageHead('Search', 'Search lesson text, diagrams and flashcards.'));
    const input = h('input', { type: 'search', class: 'input input-lg', placeholder: 'e.g. telomerase, PARP, Km…', 'aria-label': 'Search', value: query || '' });
    const out = h('div', { class: 'search-results', 'aria-live': 'polite' });
    const run = () => {
      const q = input.value;
      clear(out);
      if (L.normalize(q).length < 2) { out.append(h('p', { class: 'muted' }, 'Type at least two characters.')); return; }
      const res = L.search(searchIdx, q, 60);
      out.append(h('p', { class: 'muted small' }, res.length ? `${plural(res.length, 'result')}${res.length === 60 ? ' (showing the top 60)' : ''}` : 'No results.'));
      out.append(h('ul', { class: 'result-list' }, res.map((r) => h('li', null, link(r.kind === 'lesson' ? `#/module/${r.moduleId}/lesson/${r.lesson}` : `#/module/${r.moduleId}`, { class: 'result-item' },
        h('span', { class: 'result-where' }, `${code(r.moduleId)} · ${r.moduleTitle}`, ' — ', r.kind === 'lesson' ? r.lessonTitle : 'Flashcard'),
        h('span', { class: 'result-snip' }, highlight(r.snippet, r.terms)))))));
    };
    let t = null;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { history.replaceState(null, '', '#/search?q=' + encodeURIComponent(input.value)); run(); }, 150); });
    page.append(input, out);
    run();
    requestAnimationFrame(() => input.focus());
    return page;
  }
  function viewProgress() {
    const p = store.get();
    const lv = L.levelFromXp(p.xp);
    const page = h('div', { class: 'page page-progress' });
    page.append(pageHead('Your progress'), statsPanel());
    if (CBQ.celebrate()) page.append(h('section', { class: 'card' }, h('h2', null, 'Achievements'),
      h('ul', { class: 'ach-grid' }, L.ACHIEVEMENTS.map((a) => {
        const got = p.achievements[a.id];
        return h('li', { class: 'ach' + (got ? ' got' : '') }, h('span', { class: 'ach-icon', 'aria-hidden': 'true' }, got ? a.icon : '🔒'),
          h('span', { class: 'ach-name' }, a.name), h('span', { class: 'ach-desc' }, a.desc), h('span', { class: 'sr-only' }, got ? ' (earned)' : ' (not yet earned)'));
      }))));
    page.append(h('section', { class: 'card' }, h('h2', null, 'Stats'), h('ul', { class: 'kv' },
      CBQ.celebrate() ? [h('li', null, h('span', null, 'Total XP'), h('strong', null, String(p.xp))),
        h('li', null, h('span', null, 'Level'), h('strong', null, String(lv.level))),
        h('li', null, h('span', null, 'Best streak'), h('strong', null, plural((p.streak || {}).best || 0, 'day')))] : null,
      h('li', null, h('span', null, 'Lessons read'), h('strong', null, String(Object.values(p.modules).reduce((n, m) => n + (m.lessonsDone || []).length, 0)))),
      h('li', null, h('span', null, 'Reviews completed'), h('strong', null, String(p.reviews || 0))),
      h('li', null, h('span', null, 'Items in review'), h('strong', null, String(Object.keys(p.srs).filter((id) => items().has(id)).length))))));
    const sel = (label, value, opts, onChange) => {
      const id = 'set-' + Math.random().toString(36).slice(2, 7);
      const el = h('select', { id, class: 'input' }, opts.map(([v, t]) => h('option', { value: String(v) }, t)));
      el.value = String(value);
      el.addEventListener('change', () => onChange(el.value));
      return h('div', { class: 'field' }, h('label', { for: id }, label), el);
    };
    page.append(h('section', { class: 'card' }, h('h2', null, 'Settings'),
      CBQ.celebrate() && sel('Daily XP goal', p.dailyGoal, [[20, '20 XP · casual'], [50, '50 XP · regular'], [100, '100 XP · serious'], [200, '200 XP · intense']], (v) => { p.dailyGoal = Number(v); store.save(); }),
      sel('Theme', p.settings.theme, [['auto', 'Match system'], ['light', 'Light'], ['dark', 'Dark']], (v) => { p.settings.theme = v; store.save(); applySettings(); }),
      sel('Motion', p.settings.motion, [['auto', 'Match system'], ['reduce', 'Reduce motion']], (v) => { p.settings.motion = v; store.save(); applySettings(); }),
      sel('Game-style extras (XP, level, streak, confetti)', p.settings.celebrate || 'off', [['off', 'Off · calm study mode'], ['on', 'On']], (v) => { p.settings.celebrate = v; store.save(); applySettings(); render(); }),
      sel('Sound effects', p.settings.sound || 'off', [['off', 'Off'], ['on', 'On']], (v) => { p.settings.sound = v; store.save(); CBQ.sfx('tap'); })));
    const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'import-file' });
    file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      if (!f) return;
      f.text().then((txt) => {
        modal('Import progress?', h('p', null, 'This replaces your current progress in this browser with the file’s contents.'), [
          btn('Cancel', closeModal, 'btn-ghost'),
          btn('Import', () => { try { store.importJSON(txt); closeModal(); applySettings(); toast('Progress imported', '✅'); render(); } catch (e) { closeModal(); toast('Import failed: ' + e.message, '⚠️'); } }, 'btn-primary')]);
      });
      file.value = '';
    });
    page.append(h('section', { class: 'card' }, h('h2', null, 'Your data'),
      h('p', { class: 'muted' }, 'Progress is saved in this browser only. Export a backup file to keep it safe or move it to another device.'),
      h('div', { class: 'row' },
        btn('⬇ Export progress', () => CBQ.download(`cell-bio-quest-progress-${new Date().toISOString().slice(0, 10)}.json`, store.exportJSON()), 'btn-ghost'),
        h('label', { for: 'import-file', class: 'btn btn-ghost', tabindex: '0', role: 'button', onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, '⬆ Import progress'), file,
        btn('Reset all progress', () => modal('Reset all progress?', h('p', null, 'This permanently deletes your XP, streak, module progress and review schedule in this browser. Export a backup first if you might want it back.'), [
          btn('Cancel', closeModal, 'btn-ghost'),
          btn('Reset everything', () => { store.reset(); closeModal(); applySettings(); toast('Progress reset', '🧹'); go('#/tree'); }, 'btn-danger')]), 'btn-danger-ghost'))));
    return page;
  }
  function viewGlossary(query) {
    const G = CBQ.glossary || [];
    const page = h('div', { class: 'page page-glossary' });
    page.append(pageHead('Glossary', G.length ? `${plural(G.length, 'term')} and acronyms. In lessons, tap a dotted-underlined term to see its definition.` : 'Key terms and acronyms used across the course.'));
    if (!G.length) { page.append(h('p', { class: 'notice' }, 'The glossary is being written and fact-checked. Check back soon.')); return page; }
    const input = h('input', { type: 'search', class: 'input input-lg', placeholder: 'Search terms, acronyms or definitions…', 'aria-label': 'Search the glossary', value: query || '' });
    const az = h('nav', { class: 'az', 'aria-label': 'Jump to letter' });
    const list = h('div', { class: 'gloss-list', 'aria-live': 'polite' });
    const count = h('p', { class: 'muted small' });
    const groups = L.glossaryIndex(G);
    const draw = () => {
      const q = L.normalize(input.value);
      clear(list); clear(az);
      let n = 0;
      const shown = groups.map(([letter, entries]) => [letter, entries.filter((g) => !q || L.normalize([g.term, (g.aliases || []).join(' '), g.definition].join(' ')).includes(q))]).filter(([, e]) => e.length);
      const have = new Set(shown.map(([l]) => l));
      ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].forEach((l) => {
        if (l === '#' && !groups.some(([g]) => g === '#')) return;
        az.append(h('button', { type: 'button', class: 'az-btn', disabled: !have.has(l), 'aria-label': `Jump to ${l === '#' ? 'numbers and symbols' : l}`, onclick: () => { const t = document.getElementById('gl-' + (l === '#' ? 'num' : l)); if (t) { t.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: true }); } } }, l));
      });
      shown.forEach(([letter, entries]) => {
        n += entries.length;
        list.append(h('section', { class: 'gloss-sec' }, h('h2', { class: 'gloss-letter', id: 'gl-' + (letter === '#' ? 'num' : letter), tabindex: '-1' }, letter),
          h('ul', { class: 'gloss-items' }, entries.map((g) => h('li', { class: 'card gloss-item' }, CBQ.glossaryCard(g, { heading: 'h3' }))))));
      });
      count.textContent = q ? `${plural(n, 'match', 'matches')}` : '';
      if (!n) list.append(h('p', { class: 'muted' }, 'No terms match. Try the full-text ', link('#/search?q=' + encodeURIComponent(input.value), null, 'lesson search'), '.'));
    };
    let t = null;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { history.replaceState(null, '', '#/glossary' + (input.value ? '?q=' + encodeURIComponent(input.value) : '')); draw(); }, 120); });
    page.append(input, az, count, list);
    draw();
    return page;
  }
  function viewMore() {
    const page = h('div', { class: 'page page-more' });
    page.append(pageHead('More'));
    const item = (href, icon, label, sub) => h('li', null, link(href, { class: 'more-item' }, h('span', { class: 'more-ic', 'aria-hidden': 'true' }, icon), h('span', null, h('strong', null, label), h('span', { class: 'muted small more-sub' }, sub))));
    page.append(h('ul', { class: 'more-list card' },
      item('#/progress', '📈', 'Progress & settings', 'Stats, theme, study mode, backup'),
      item('#/glossary', '📖', 'Glossary', 'Every key term and acronym, A–Z'),
      item('#/search', '🔎', 'Search', 'Search lessons, diagrams and flashcards'),
      item('#/sources', '📚', 'Sources', 'Every reference cited in the course'),
      item('#/about', 'ℹ️', 'About & method', 'How the content was researched and checked')));
    return page;
  }
  function viewNotFound() {
    return h('div', { class: 'page' }, pageHead('Page not found'), h('p', null, link('#/tree', null, '← Back to the skill tree')));
  }

  /* =====================================================================
   * Router
   * ===================================================================== */
  function parse() {
    const raw = (location.hash || '#/tree').slice(1);
    const [path, qs] = raw.split('?');
    const parts = path.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    const params = new URLSearchParams(qs || '');
    return { parts, params };
  }
  function render() {
    const { parts, params } = parse();
    CBQ.clearTimers(); closePopover(); closeModal();
    setPlayerKeys(null); CBQ.toastHold(false);
    let view, nav = parts[0] || 'tree', title = '';
    try {
      switch (parts[0] || 'tree') {
        case 'tree': view = viewTree(); title = 'Skill tree'; break;
        case 'module':
          if (parts[2] === 'lesson') { view = viewLesson(parts[1], Number(parts[3]) || 0); title = 'Lesson'; }
          else if (parts[2] === 'quiz') { view = viewQuiz(parts[1]); title = 'Module quiz'; }
          else if (parts[2] === 'summary') { view = viewSummary(parts[1]); title = 'Study summary · ' + titleOf(parts[1]); }
          else { view = viewModule(parts[1]); title = titleOf(parts[1]); }
          nav = 'tree';
          break;
        case 'review': view = viewReview(); title = 'Daily review'; break;
        case 'mixed': view = viewMixed(); title = 'Mixed review quiz'; nav = 'review'; break;
        case 'sources': view = viewSources(); title = 'Sources'; break;
        case 'about': view = viewAbout(); title = 'About'; break;
        case 'search': view = viewSearch(params.get('q') || ''); title = 'Search'; break;
        case 'progress': view = viewProgress(); title = 'Progress'; break;
        case 'glossary': view = viewGlossary(params.get('q') || ''); title = 'Glossary'; break;
        case 'more': view = viewMore(); title = 'More'; break;
        default: view = viewNotFound(); title = 'Not found';
      }
    } catch (e) {
      console.error(e);
      view = h('div', { class: 'page' }, pageHead('Something went wrong'), h('p', null, 'This page could not be displayed. ', link('#/tree', null, 'Back to the skill tree')));
    }
    clear(app);
    app.appendChild(view);
    document.title = (title ? title + ' · ' : '') + (cur.title || 'Cell Bio Quest');
    document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === nav || (a.dataset.nav === 'more' && ['progress', 'sources', 'about'].includes(nav))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('in-player', !!app.querySelector('.page-player'));
    if (!(parts[0] === 'search' || parts[0] === 'glossary')) {
      window.scrollTo(0, 0);
      const t = app.querySelector('h1[tabindex]');
      if (t && routed) t.focus({ preventScroll: true });
    }
    routed = true;
    updateHeader();
  }
  let routed = false;

  function init() {
    applySettings();
    if (C.fixtures) document.body.insertBefore(h('div', { class: 'fixture-banner', role: 'note' }, '⚠️ Test build with placeholder fixture modules — do not deploy.'), document.body.firstChild);
    if (!window.CBQ_CONTENT) toast('Content file (data/content.js) not found — run node scripts/build.mjs', '⚠️');
    const tb = document.getElementById('theme-btn');
    if (tb) tb.addEventListener('click', () => {
      const st = store.get().settings;
      const dark = st.theme === 'dark' || (st.theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      st.theme = dark ? 'light' : 'dark';
      store.save(); applySettings();
    });
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', applySettings);
    }
    const sf = document.getElementById('search-form');
    if (sf) sf.addEventListener('submit', (e) => { e.preventDefault(); const q = sf.querySelector('input').value; go('#/search?q=' + encodeURIComponent(q)); });
    store.onChange(updateHeader);
    window.addEventListener('hashchange', render);
    window.addEventListener('storage', (e) => { if (e.key === store.KEY) location.reload(); });
    checkAchievements(true);
    render();
  }
  CBQ.app = { render, checkAchievements, items, dueIds };
  init();
})();
