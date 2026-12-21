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
  function mdCite(text, cite, sources, cls) {
    const el = md(text, cls ? { cls } : undefined);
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
  function checkAchievements() {
    const p = store.get();
    const today = store.today();
    let changed = false;
    if (store.xpToday() >= p.dailyGoal && p.goalDay !== today) {
      p.goalDay = today; p.goalHit = true; changed = true;
      toast(`Daily goal reached: ${p.dailyGoal} XP!`, '🎯');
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
        if (a) toast(`Achievement unlocked: ${a.name}`, a.icon);
      }
    }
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
  let treeFilter = null;
  function treeMode() { try { return localStorage.getItem('cbq.treeMode') || (window.innerWidth < 720 ? 'list' : 'tree'); } catch (e) { return 'tree'; } }
  function viewTree() {
    const page = h('div', { class: 'page page-tree' });
    page.append(pageHead(cur.title || 'Cell Bio Quest', 'From atoms to cutting-edge cancer drugs. Complete a module’s boss quiz (80%) to unlock what builds on it.'));
    if (!contentIds.size) page.append(h('p', { class: 'notice' }, 'No module content has been built yet. Run node scripts/build.mjs.'));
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
    const modeBtns = ['tree', 'list'].map((m) => h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(mode === m), onclick: () => { mode = m; try { localStorage.setItem('cbq.treeMode', m); } catch (e) { /* ignore */ } modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); draw(); }, dataset: { m } }, m === 'tree' ? '🌳 Tree' : '☰ List'));
    const stateKey = h('div', { class: 'state-key', 'aria-label': 'Legend' }, ...['available', 'inprogress', 'completed', 'locked', 'soon'].map((k) => h('span', { class: 'sk sk-' + k }, h('span', { class: 'sk-dot', 'aria-hidden': 'true' }), STATE_LABEL[k])));
    page.append(h('div', { class: 'tree-toolbar' }, legend, h('div', { class: 'seg', role: 'group', 'aria-label': 'View' }, modeBtns)), stateKey, holder);
    function draw() { clear(holder); holder.append(mode === 'tree' ? treeGraph() : treeList()); }
    draw();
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
    return `${code(id)}: ${m.title}. ${STATE_LABEL[st]}.` + (MODS[id] && st === 'completed' ? ` Mastery ${crownsOf(id)} of 3.` : '') + (st === 'locked' ? ' Activate to see prerequisites.' : '');
  }
  function treeGraph() {
    const lay = L.treeLayout(cur, { colW: 150, rowH: 172, padX: 100, padY: 70 });
    const canvas = h('div', { class: 'tree-canvas', style: { width: lay.width + 'px', height: lay.height + 90 + 'px' } });
    const svg = s('svg', { class: 'tree-edges', width: lay.width, height: lay.height + 90, 'aria-hidden': 'true' });
    canvas.appendChild(svg);
    const inF = (id) => !treeFilter || metaOf(id).track === treeFilter;
    lay.tiers.forEach((t) => canvas.appendChild(h('div', { class: 'tier-label', style: { top: t.y - 64 + 'px' } }, `Tier ${t.tier}`)));
    const edgeEls = [];
    lay.edges.forEach((e) => {
      const a = lay.pos[e.from], b = lay.pos[e.to];
      const done = (store.get().modules[e.from] || {}).passed;
      const y1 = a.y + 84, y2 = b.y - 36, my = (y1 + y2) / 2;
      const p = s('path', { d: `M${a.x},${y1} C${a.x},${my} ${b.x},${my} ${b.x},${y2}`, class: 'tedge' + (done ? ' done' : '') + (inF(e.from) && inF(e.to) ? '' : ' dim') });
      if (done) p.style.stroke = trackOf(metaOf(e.from).track).color;
      svg.appendChild(p);
      edgeEls.push({ e, p });
    });
    let firstOpen = null;
    cur.modules.forEach((m) => {
      const pos = lay.pos[m.id];
      if (!pos) return;
      const st = stateOf(m.id);
      const tr = trackOf(m.track);
      const cr = crownsOf(m.id);
      const node = h('button', { type: 'button', class: `tnode st-${st}` + (inF(m.id) ? '' : ' dim') + (m.fixture ? ' fixture' : ''), style: { left: pos.x - 66 + 'px', top: pos.y - 36 + 'px', '--c': tr.color }, 'aria-label': nodeLabel(m.id, st), 'aria-haspopup': st === 'locked' || st === 'soon' ? 'dialog' : null },
        h('span', { class: 'tnode-badge', 'aria-hidden': 'true' }, h('span', { class: 'tnode-code' }, st === 'completed' ? '✓' : st === 'locked' ? '🔒' : code(m.id))),
        st === 'completed' ? stars(cr) : h('span', { class: 'tnode-state', 'aria-hidden': 'true' }, st === 'soon' ? 'soon' : st === 'inprogress' ? 'in progress' : st === 'available' ? 'start' : ''),
        h('span', { class: 'tnode-title', 'aria-hidden': 'true' }, m.title));
      node.addEventListener('click', () => onNode(m.id, node));
      const hl = (on) => edgeEls.forEach(({ e, p }) => p.classList.toggle('hl', on && (e.to === m.id || e.from === m.id)));
      node.addEventListener('mouseenter', () => hl(true)); node.addEventListener('mouseleave', () => hl(false));
      node.addEventListener('focus', () => hl(true)); node.addEventListener('blur', () => hl(false));
      if (!firstOpen && (st === 'available' || st === 'inprogress')) firstOpen = pos;
      canvas.appendChild(node);
    });
    const scroller = h('div', { class: 'tree-scroll', tabindex: '0', role: 'region', 'aria-label': 'Skill tree (scrolls horizontally). Modules are arranged in tiers; lines show prerequisites.' }, canvas);
    requestAnimationFrame(() => { if (firstOpen && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = Math.max(0, firstOpen.x - scroller.clientWidth / 2); });
    return scroller;
  }
  function treeList() {
    const tiers = [...new Set(cur.modules.map((m) => m.tier || 0))].sort((a, b) => a - b);
    return h('div', { class: 'tree-list' }, tiers.map((t) => {
      const ms = cur.modules.filter((m) => (m.tier || 0) === t && (!treeFilter || m.track === treeFilter));
      if (!ms.length) return null;
      return h('section', { class: 'tier-sec' }, h('h2', { class: 'tier-h' }, `Tier ${t}`), h('ul', { class: 'mod-cards' }, ms.map((m) => {
        const st = stateOf(m.id);
        const missing = L.missingPrereqs(m.id, cur, store.get());
        const b = h('button', { type: 'button', class: `mcard st-${st}`, style: { '--c': trackOf(m.track).color }, 'aria-label': nodeLabel(m.id, st) },
          h('span', { class: 'mcard-badge', 'aria-hidden': 'true' }, st === 'completed' ? '✓' : st === 'locked' ? '🔒' : code(m.id)),
          h('span', { class: 'mcard-main', 'aria-hidden': 'true' },
            h('span', { class: 'mcard-title' }, m.title),
            h('span', { class: 'mcard-meta' }, trackOf(m.track).name, ' · ', STATE_LABEL[st], st === 'completed' ? stars(crownsOf(m.id)) : null),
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
        h('p', null, 'Pass these modules’ boss quizzes first:'),
        h('ul', null, missing.map((pid) => h('li', null, link('#/module/' + pid, null, `${code(pid)} · ${titleOf(pid)}`), contentIds.has(pid) ? '' : ' (coming soon)'))),
        h('p', { class: 'muted small' }, 'You can preview the lessons, but the skill tree only unlocks in order.'),
        btn('Preview anyway', () => { previewOK.add(id); render(); }, 'btn-ghost')), rel);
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
      h('div', { class: 'row' }, nextLesson >= 0 ? link(`#/module/${id}/lesson/${nextLesson}`, { class: 'btn btn-primary' }, done.size ? 'Continue lesson ' + (nextLesson + 1) : 'Start lesson 1') : null)));
    page.append(h('section', { class: 'card quiz-card' }, h('h2', null, '⚔️ Boss quiz'),
      h('p', null, `${plural(mod.quiz.length, 'question')} · pass mark ${Math.round(L.PASS_MARK * 100)}%` + (p.attempts ? ` · best ${Math.round((p.bestScore || 0) * 100)}% · ${plural(p.attempts, 'attempt')}` : '')),
      p.passed ? h('p', { class: 'ok' }, '✓ Passed — its flashcards and questions are in your daily review.') : h('p', { class: 'muted small' }, `Passing adds ${plural((mod.flashcards || []).length, 'flashcard')} and ${plural(mod.quiz.length, 'question')} to your spaced-repetition review and unlocks the modules that build on this one.`),
      h('div', { class: 'row' }, allDone ? link(`#/module/${id}/quiz`, { class: 'btn btn-primary' }, p.passed ? 'Retake quiz' : 'Start boss quiz')
        : [link(`#/module/${id}/quiz`, { class: 'btn btn-ghost' }, 'Skip ahead to the quiz'), h('span', { class: 'muted small' }, ' Recommended: finish the lessons first.')])));
    page.append(rel);
    page.append(h('details', { class: 'card sources-card' }, h('summary', null, h('h2', null, `Sources (${(mod.sources || []).length})`)),
      h('ol', { class: 'src-list' }, (mod.sources || []).map((src) => h('li', { value: String(src.id) }, sourceDetails(src))))));
    return page;
  }

  /* =====================================================================
   * Lesson player
   * ===================================================================== */
  function renderBlock(b, sources, onAnswered) {
    switch (b.type) {
      case 'text': return h('div', { class: 'lcard lc-text' }, mdCite(b.md, b.cite, sources));
      case 'keyfact': return h('div', { class: 'lcard lc-keyfact' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '🔑 '), 'Key fact'), mdCite(b.md, b.cite, sources));
      case 'pharma': return h('div', { class: 'lcard lc-pharma' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '💊 '), 'Drug connection'), mdCite(b.md, b.cite, sources));
      case 'visual': return h('div', { class: 'lcard lc-visual' }, CBQ.renderVisual(b.visual || {}, sources, b.cite));
      case 'check': {
        const q = CBQ.renderQuestion(b.question, { sources, onResult: onAnswered });
        return h('div', { class: 'lcard lc-check' }, h('div', { class: 'lc-tag' }, h('span', { 'aria-hidden': 'true' }, '✏️ '), 'Quick check'), q.el);
      }
      default: return h('div', { class: 'lcard' }, h('p', { class: 'muted' }, 'Unsupported block: ' + b.type));
    }
  }
  function playerShell(exitHref, label) {
    const bar = h('div', { class: 'pbar-wrap' });
    const counter = h('span', { class: 'player-count' });
    const top = h('div', { class: 'player-top' }, link(exitHref, { class: 'icon-btn', 'aria-label': 'Exit to module page' }, '✕'), bar, counter);
    const stage = h('div', { class: 'player-stage' });
    const foot = h('div', { class: 'player-foot' });
    const page = h('div', { class: 'page page-player' }, h('h1', { class: 'sr-only', tabindex: '-1' }, label), top, stage, foot);
    return { page, bar, counter, stage, foot, setProgress: (f, txt) => { clear(bar); bar.append(progressBar(f, 'Progress')); counter.textContent = txt; } };
  }
  function viewLesson(id, n) {
    const mod = MODS[id];
    if (!mod || !mod.lessons[n]) return viewModule(id);
    const lesson = mod.lessons[n];
    const pm = store.mod(id);
    if (!pm.started) { pm.started = true; store.save(); }
    const sh = playerShell('#/module/' + id, `${mod.title}: ${lesson.title}`);
    const blocks = lesson.blocks;
    const answered = new Set();
    let i = 0;
    const back = btn('← Back', () => show(i - 1), 'btn-ghost');
    const next = btn('Continue', () => (i === blocks.length - 1 ? finish() : show(i + 1)), 'btn-primary btn-lg');
    const hint = h('span', { class: 'muted small foot-hint', 'aria-live': 'polite' });
    sh.foot.append(back, hint, next);
    const title = h('div', { class: 'lesson-head' }, h('p', { class: 'eyebrow' }, `${code(id)} · Lesson ${n + 1} of ${mod.lessons.length}`), h('h2', null, lesson.title));
    function show(k) {
      i = Math.max(0, Math.min(blocks.length - 1, k));
      CBQ.clearTimers(); closePopover();
      clear(sh.stage);
      const b = blocks[i];
      const card = renderBlock(b, mod.sources, (res) => {
        answered.add(i);
        if (res.correct) { store.addXp(2); store.save(); checkAchievements(); }
        next.disabled = false; hint.textContent = ''; next.focus();
      });
      card.classList.add(CBQ.reducedMotion() ? 'no-anim' : 'slide-in');
      card.setAttribute('tabindex', '-1');
      sh.stage.append(title, card);
      const needs = b.type === 'check' && !answered.has(i);
      next.disabled = needs;
      hint.textContent = needs ? 'Answer the question to continue' : '';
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
      store.save(); checkAchievements();
      CBQ.clearTimers();
      clear(sh.stage); clear(sh.foot);
      sh.setProgress(1, 'Done');
      const nextIdx = mod.lessons.findIndex((_, j) => !store.mod(id).lessonsDone.includes(j));
      sh.stage.append(h('div', { class: 'done-card' + (CBQ.reducedMotion() ? '' : ' pop') },
        h('div', { class: 'done-icon', 'aria-hidden': 'true' }, '✓'),
        h('h2', { tabindex: '-1' }, 'Lesson complete!'),
        h('p', { class: 'xp-gain' }, first ? '+10 XP' : 'Reviewed (XP is awarded on first completion)'),
        h('div', { class: 'row center' },
          nextIdx >= 0 ? link(`#/module/${id}/lesson/${nextIdx}`, { class: 'btn btn-primary btn-lg' }, `Next: lesson ${nextIdx + 1}`) : link(`#/module/${id}/quiz`, { class: 'btn btn-primary btn-lg' }, '⚔️ Take the boss quiz'),
          link('#/module/' + id, { class: 'btn btn-ghost' }, 'Module overview'))));
      const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
    }
    show(0);
    return sh.page;
  }

  /* =====================================================================
   * Boss quiz
   * ===================================================================== */
  function viewQuiz(id) {
    const mod = MODS[id];
    if (!mod || !mod.quiz.length) return viewModule(id);
    // Each attempt draws a fresh sample from the quiz plus the lesson checks, with answer options
    // reshuffled, so a retry tests understanding rather than memory of the previous attempt.
    const pool = mod.quiz.concat(mod.lessons.flatMap((l) => l.blocks.filter((b) => b.type === 'check').map((b) => b.question)));
    const qs = L.shuffle(pool).slice(0, Math.min(mod.quiz.length, pool.length)).map((q) => L.permuteOptions(q));
    const results = [];
    const sh = playerShell('#/module/' + id, `${mod.title}: boss quiz`);
    let i = 0;
    const next = btn('Next', () => (i === qs.length - 1 ? finish() : show(i + 1)), 'btn-primary btn-lg');
    const hint = h('span', { class: 'muted small foot-hint' });
    sh.foot.append(hint, next);
    function show(k) {
      i = k; closePopover();
      clear(sh.stage);
      const q = CBQ.renderQuestion(qs[i], { sources: mod.sources, onResult: (res, resp) => { results[i] = { q: qs[i], res, resp }; next.disabled = false; hint.textContent = ''; next.focus(); } });
      const card = h('div', { class: 'lcard lc-quiz ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') }, h('p', { class: 'eyebrow' }, `⚔️ ${code(id)} boss quiz · question ${i + 1} of ${qs.length}`), q.el);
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
      let xp = pass ? (wasPassed ? 10 : 50) : 5;
      if (score === 1 && !p.perfectBonus) { xp += 20; p.perfectBonus = true; }
      let added = 0, unlocked = [];
      if (pass) {
        p.passed = true; if (!p.passedAt) p.passedAt = Date.now();
        added = store.enrolModule(mod);
        if (!wasPassed) unlocked = L.newlyUnlocked(id, cur, contentIds, store.get());
      }
      store.addXp(xp); store.save(); checkAchievements();
      if (pass) confetti();
      clear(sh.stage); clear(sh.foot);
      sh.setProgress(1, 'Results');
      const wrong = results.filter((r) => r && !r.res.correct);
      sh.stage.append(h('div', { class: 'result' + (CBQ.reducedMotion() ? '' : ' pop') },
        h('div', { class: 'result-ring' }, ring(score, 120, 12, `Score ${Math.round(score * 100)}%`), h('span', { class: 'result-pct' }, Math.round(score * 100) + '%')),
        h('h2', { tabindex: '-1' }, pass ? (score === 1 ? 'Flawless victory! 💎' : 'Boss defeated! 🏆') : 'Not quite — keep going! 💪'),
        h('p', null, `${correct} of ${qs.length} correct · pass mark ${Math.round(L.PASS_MARK * 100)}%`),
        h('p', { class: 'xp-gain' }, `+${xp} XP`),
        pass && added ? h('p', null, `🧠 ${plural(added, 'item')} added to your daily review.`) : null,
        !pass ? h('p', { class: 'muted' }, 'Re-read the explanations below, revisit the lessons, then try again.') : null,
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
      return page;
    }
    const startBox = h('section', { class: 'card center' }, h('h2', null, `${plural(ids.length, 'item')} due today`),
      h('p', { class: 'muted' }, 'Flip each card, answer honestly, then rate how well you remembered. Keyboard: Space = flip, 1–4 = grade.'),
      btn(`Start review (${Math.min(ids.length, 30)})`, () => session(ids.slice(0, 30), false), 'btn-primary btn-lg'));
    page.append(startBox);
    function session(queue, cram) {
      clear(page);
      const sh = playerShell('#/review', 'Review session');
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
          const back = h('div', { class: 'fc-back', hidden: true }, mdCite(it.obj.back, it.obj.cite, it.sources));
          const flipBtn = btn('Show answer', () => flip(), 'btn-primary btn-lg');
          const fc = h('div', { class: 'flashcard' }, h('div', { class: 'fc-front' }, md(it.obj.front)), back);
          function flip() { if (!back.hidden) return; back.hidden = false; fc.classList.add('flipped'); flipBtn.remove(); showGrades([0, 1, 2, 3], 2); }
          keyHandler = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
          sh.stage.append(h('div', { class: 'lcard lc-review ' + (CBQ.reducedMotion() ? 'no-anim' : 'slide-in') }, h('div', { class: 'lc-tag' }, '🃏 Flashcard ', chip), fc));
          sh.foot.append(flipBtn, gradeRow);
          flipBtn.focus();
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
        sh.setProgress(1, 'Done');
        sh.stage.append(h('div', { class: 'done-card' + (CBQ.reducedMotion() ? '' : ' pop') }, h('div', { class: 'done-icon', 'aria-hidden': 'true' }, '🧠'),
          h('h2', { tabindex: '-1' }, cram ? 'Practice complete' : 'Review complete!'),
          h('p', null, `${plural(doneN, 'card')} reviewed` + (cram ? ' (schedule unchanged).' : '.')),
          xp ? h('p', { class: 'xp-gain' }, `+${xp} XP`) : null,
          h('div', { class: 'row center' }, dueIds().length && !cram ? link('#/review', { class: 'btn btn-primary', onclick: (e) => { e.preventDefault(); render(); } }, 'Review more') : null, link('#/tree', { class: 'btn btn-primary' }, 'Back to the skill tree'))));
        const hd = sh.stage.querySelector('h2'); if (hd) hd.focus();
      }
      next();
    }
    return page;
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
          h('li', null, 'Modules are arranged as a skill tree. Each module has short lessons with quick checks, then a boss quiz; scoring 80% or more unlocks the modules that build on it.'),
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
    page.append(h('section', { class: 'card' }, h('h2', null, 'Achievements'),
      h('ul', { class: 'ach-grid' }, L.ACHIEVEMENTS.map((a) => {
        const got = p.achievements[a.id];
        return h('li', { class: 'ach' + (got ? ' got' : '') }, h('span', { class: 'ach-icon', 'aria-hidden': 'true' }, got ? a.icon : '🔒'),
          h('span', { class: 'ach-name' }, a.name), h('span', { class: 'ach-desc' }, a.desc), h('span', { class: 'sr-only' }, got ? ' (earned)' : ' (not yet earned)'));
      }))));
    page.append(h('section', { class: 'card' }, h('h2', null, 'Stats'), h('ul', { class: 'kv' },
      h('li', null, h('span', null, 'Total XP'), h('strong', null, String(p.xp))),
      h('li', null, h('span', null, 'Level'), h('strong', null, String(lv.level))),
      h('li', null, h('span', null, 'Best streak'), h('strong', null, plural((p.streak || {}).best || 0, 'day'))),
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
      sel('Daily XP goal', p.dailyGoal, [[20, '20 XP · casual'], [50, '50 XP · regular'], [100, '100 XP · serious'], [200, '200 XP · intense']], (v) => { p.dailyGoal = Number(v); store.save(); }),
      sel('Theme', p.settings.theme, [['auto', 'Match system'], ['light', 'Light'], ['dark', 'Dark']], (v) => { p.settings.theme = v; store.save(); applySettings(); }),
      sel('Motion', p.settings.motion, [['auto', 'Match system'], ['reduce', 'Reduce motion']], (v) => { p.settings.motion = v; store.save(); applySettings(); })));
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
    let view, nav = parts[0] || 'tree', title = '';
    try {
      switch (parts[0] || 'tree') {
        case 'tree': view = viewTree(); title = 'Skill tree'; break;
        case 'module':
          if (parts[2] === 'lesson') { view = viewLesson(parts[1], Number(parts[3]) || 0); title = 'Lesson'; }
          else if (parts[2] === 'quiz') { view = viewQuiz(parts[1]); title = 'Boss quiz'; }
          else { view = viewModule(parts[1]); title = titleOf(parts[1]); }
          nav = 'tree';
          break;
        case 'review': view = viewReview(); title = 'Daily review'; break;
        case 'sources': view = viewSources(); title = 'Sources'; break;
        case 'about': view = viewAbout(); title = 'About'; break;
        case 'search': view = viewSearch(params.get('q') || ''); title = 'Search'; break;
        case 'progress': view = viewProgress(); title = 'Progress'; break;
        default: view = viewNotFound(); title = 'Not found';
      }
    } catch (e) {
      console.error(e);
      view = h('div', { class: 'page' }, pageHead('Something went wrong'), h('p', null, 'This page could not be displayed. ', link('#/tree', null, 'Back to the skill tree')));
    }
    clear(app);
    app.appendChild(view);
    document.title = (title ? title + ' · ' : '') + (cur.title || 'Cell Bio Quest');
    document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('in-player', parts[0] === 'module' && (parts[2] === 'lesson' || parts[2] === 'quiz'));
    if (!(parts[0] === 'search')) {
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
    checkAchievements();
    render();
  }
  CBQ.app = { render, checkAchievements, items, dueIds };
  init();
})();
