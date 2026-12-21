/* Progress store: everything lives in localStorage under one key. */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const L = window.CBQLogic;
  const KEY = 'cbq.progress.v1';

  const blank = () => ({
    version: 1, xp: 0, xpByDay: {}, streak: { count: 0, lastDay: null, best: 0 }, dailyGoal: 50,
    modules: {}, srs: {}, reviews: 0, achievements: {}, settings: { theme: 'auto', motion: 'auto', sound: 'off', celebrate: 'off' }, notes: {}, created: Date.now(),
  });

  let state = load();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      return sanitize(JSON.parse(raw));
    } catch (e) { console.warn('Progress could not be read; starting fresh.', e); return blank(); }
  }
  function sanitize(obj) {
    if (!obj || typeof obj !== 'object' || obj.version !== 1) throw new Error('Not a Cell Bio Quest progress file (version 1).');
    const b = blank();
    const out = Object.assign(b, obj);
    out.settings = Object.assign(blank().settings, obj.settings || {});
    out.streak = Object.assign(blank().streak, obj.streak || {});
    for (const k of ['modules', 'srs', 'xpByDay', 'achievements', 'notes']) if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
    out.xp = Number(out.xp) || 0;
    return out;
  }
  let saveWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (!saveWarned) { saveWarned = true; CBQ.toast && CBQ.toast('Progress could not be saved (storage unavailable).', '⚠️'); } }
    listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
  }
  const today = () => L.dayNumber(new Date());
  const get = () => state;
  const mod = (id) => (state.modules[id] = state.modules[id] || { started: false, lessonsDone: [], passed: false, bestScore: 0, attempts: 0 });

  function addXp(n) {
    if (!n) return;
    const d = today();
    state.xp += n;
    state.xpByDay[d] = (state.xpByDay[d] || 0) + n;
    state.streak = L.updateStreak(state.streak, d);
    // keep xpByDay small
    const keys = Object.keys(state.xpByDay).map(Number).sort((a, b) => a - b);
    while (keys.length > 120) delete state.xpByDay[keys.shift()];
  }
  const xpToday = () => state.xpByDay[today()] || 0;

  function enrolModule(module) {
    const d = today();
    let added = 0;
    (module.flashcards || []).forEach((f) => { const id = L.itemId(module.id, 'fc', f); if (!state.srs[id]) { state.srs[id] = L.newCard(d); added++; } });
    (module.quiz || []).forEach((q) => { const id = L.itemId(module.id, 'q', q); if (!state.srs[id]) { state.srs[id] = Object.assign(L.newCard(d), { due: d + 1 }); added++; } });
    return added;
  }
  function moduleCards(module) {
    return [...(module.flashcards || []).map((f) => L.itemId(module.id, 'fc', f)), ...(module.quiz || []).map((q) => L.itemId(module.id, 'q', q))]
      .map((id) => state.srs[id]).filter(Boolean);
  }

  function exportJSON() { return JSON.stringify(Object.assign({ exportedAt: new Date().toISOString(), app: 'cell-bio-quest' }, state), null, 2); }
  function importJSON(text) { state = sanitize(JSON.parse(text)); save(); }
  function reset() { state = blank(); save(); }
  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  CBQ.store = { get, save, mod, addXp, xpToday, today, enrolModule, moduleCards, exportJSON, importJSON, reset, onChange, KEY };
})();
