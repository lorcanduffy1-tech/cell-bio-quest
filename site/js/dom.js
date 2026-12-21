/* DOM helpers: element builders, safe markdown, citation chips/popovers, modal, toast, confetti.
 * Content is ALWAYS inserted with textContent / createTextNode — never innerHTML. */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  function setAttrs(el, attrs, isSvg) {
    if (!attrs) return;
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'class') isSvg ? el.setAttribute('class', v) : (el.className = v);
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sv == null) continue; if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'text') el.textContent = v;
      else if (!isSvg && (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden')) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  function append(el, children) {
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
  }
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    setAttrs(el, attrs, false);
    append(el, children);
    return el;
  }
  function s(tag, attrs, ...children) {
    const el = document.createElementNS(SVGNS, tag);
    setAttrs(el, attrs, true);
    append(el, children);
    return el;
  }
  const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  const reducedMotion = () => document.documentElement.classList.contains('reduce-motion') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- glossary (tappable terms) ---------- */
  const GLOSS = (window.CBQ_CONTENT && Array.isArray(window.CBQ_CONTENT.glossary)) ? window.CBQ_CONTENT.glossary : [];
  let glossMatcher;
  function glossaryMatcher() {
    if (glossMatcher === undefined) { try { glossMatcher = CBQLogic.buildGlossaryMatcher(GLOSS); } catch (e) { console.warn('Glossary disabled', e); glossMatcher = null; } }
    return glossMatcher;
  }
  function moduleLabel(id) {
    const cur = (window.CBQ_CONTENT && window.CBQ_CONTENT.curriculum) || { modules: [] };
    const m = cur.modules.find((x) => x.id === id);
    return m ? `${id.split('-')[0].toUpperCase()} · ${m.title}` : null;
  }
  function glossaryCard(entry, opts) {
    const mod = entry.module && moduleLabel(entry.module);
    const srcs = entry.module && window.CBQ_CONTENT && window.CBQ_CONTENT.modules && window.CBQ_CONTENT.modules[entry.module];
    const aliases = (entry.aliases || []).filter(Boolean);
    return h('div', { class: 'gloss-card' },
      h(opts && opts.heading ? opts.heading : 'h3', { class: 'gloss-term' }, entry.term),
      aliases.length ? h('p', { class: 'gloss-aka muted small' }, 'Also: ' + aliases.join(', ')) : null,
      h('div', { class: 'gloss-def' }, md(entry.definition || ''), entry.cite && srcs ? citeChips(entry.cite, srcs.sources) : null),
      mod ? h('p', { class: 'gloss-mod small' }, 'Taught in: ', h('a', { href: '#/module/' + entry.module, onclick: () => closePopover() }, mod)) : null,
      opts && opts.more ? h('p', { class: 'small' }, h('a', { href: '#/glossary?q=' + encodeURIComponent(entry.term), onclick: () => closePopover() }, 'Open in glossary →')) : null);
  }
  function glossTermNode(word, entry) {
    const b = h('button', { type: 'button', class: 'gterm', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Definition: ' + entry.term }, word);
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); showPopover(b, glossaryCard(entry, { more: true }), 'Glossary: ' + entry.term); });
    return b;
  }
  function textWithGloss(text, seen) {
    const m = seen ? glossaryMatcher() : null;
    if (!m) return document.createTextNode(text);
    const segs = CBQLogic.glossarySegments(text, m, seen);
    return segs.map((x) => (x.t === 'term' ? glossTermNode(x.v, x.entry) : document.createTextNode(x.v)));
  }

  /* ---------- markdown subset ---------- */
  function inlineNodes(tokens, seen) {
    return tokens.map((t) => {
      if (t.t === 'text') return textWithGloss(t.v, seen);
      if (t.t === 'code') return h('code', null, t.v);
      if (t.t === 'b') return h('strong', null, inlineNodes(t.v, seen));
      if (t.t === 'i') return h('em', null, inlineNodes(t.v, seen));
      return null;
    });
  }
  // Renders md into a container. Single newlines inside a paragraph become <br>.
  // opts.gloss: a Set shared across one card — glossary terms are marked on first occurrence only.
  function md(text, opts) {
    const wrap = h(opts && opts.inline ? 'span' : 'div', { class: 'md' + (opts && opts.cls ? ' ' + opts.cls : '') });
    const blocks = CBQLogic.parseMarkdown(text);
    const seen = opts && opts.gloss;
    if (opts && opts.inline) {
      blocks.forEach((b, bi) => b.lines.forEach((l, li) => { if (bi || li) wrap.appendChild(h('br')); append(wrap, inlineNodes(l, seen)); }));
      return wrap;
    }
    for (const b of blocks) {
      if (b.type === 'p') {
        const p = h('p');
        b.lines.forEach((l, i) => { if (i) p.appendChild(h('br')); append(p, inlineNodes(l, seen)); });
        wrap.appendChild(p);
      } else {
        wrap.appendChild(h(b.type, null, b.lines.map((l) => h('li', null, inlineNodes(l, seen)))));
      }
    }
    return wrap;
  }

  /* ---------- citations ---------- */
  let openPop = null;
  function closePopover() {
    if (!openPop) return;
    const { pop, trigger } = openPop;
    pop.remove();
    trigger.setAttribute('aria-expanded', 'false');
    openPop = null;
    document.removeEventListener('mousedown', outside, true);
    document.removeEventListener('keydown', escKey, true);
    return trigger;
  }
  function outside(e) { if (openPop && !openPop.pop.contains(e.target) && e.target !== openPop.trigger) closePopover(); }
  function escKey(e) { if (e.key === 'Escape') { const t = closePopover(); if (t) t.focus(); e.stopPropagation(); } }
  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? u : null; }
  function sourceDetails(src) {
    const url = safeUrl(src.url);
    return h('div', { class: 'src' },
      h('p', { class: 'src-cite' }, src.citation || 'Unknown source'),
      h('p', { class: 'src-meta' },
        src.type ? h('span', { class: 'tag tag-' + src.type }, src.type) : null,
        src.doi ? h('span', null, ' DOI: ', h('a', { href: 'https://doi.org/' + encodeURI(src.doi), target: '_blank', rel: 'noopener noreferrer' }, src.doi)) : null,
        src.pmid ? h('span', null, ' PMID: ', h('a', { href: 'https://pubmed.ncbi.nlm.nih.gov/' + encodeURIComponent(src.pmid) + '/', target: '_blank', rel: 'noopener noreferrer' }, String(src.pmid))) : null),
      url ? h('a', { class: 'src-link', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Open source ↗') : null);
  }
  function showPopover(trigger, content, label) {
    const same = openPop && openPop.trigger === trigger;
    closePopover();
    if (same) return;
    const pop = h('div', { class: 'popover', role: 'dialog', 'aria-label': label || 'Details', tabindex: '-1' },
      h('button', { class: 'popover-x', 'aria-label': 'Close', onclick: () => { closePopover(); trigger.focus(); } }, '×'), content);
    document.body.appendChild(pop);
    const r = trigger.getBoundingClientRect();
    const pw = Math.min(360, window.innerWidth - 24);
    pop.style.width = pw + 'px';
    let left = r.left + window.scrollX + r.width / 2 - pw / 2;
    left = Math.max(12 + window.scrollX, Math.min(left, window.scrollX + window.innerWidth - pw - 12));
    pop.style.left = left + 'px';
    const ph = pop.offsetHeight;
    const below = r.bottom + 8 + ph < window.innerHeight || r.top < ph + 16;
    pop.style.top = (below ? r.bottom + window.scrollY + 8 : r.top + window.scrollY - ph - 8) + 'px';
    trigger.setAttribute('aria-expanded', 'true');
    openPop = { pop, trigger };
    setTimeout(() => {
      document.addEventListener('mousedown', outside, true);
      document.addEventListener('keydown', escKey, true);
    }, 0);
    pop.focus({ preventScroll: true });
  }
  // ids: array of numeric source ids; sources: module.sources
  function citeChips(ids, sources) {
    if (!ids || !ids.length) return null;
    const wrap = h('span', { class: 'cites' });
    for (const id of ids) {
      const src = (sources || []).find((x) => x.id === id);
      const b = h('button', {
        class: 'cite' + (src ? '' : ' cite-missing'), type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
        'aria-label': 'Source ' + id + (src ? ': ' + src.citation : ' (missing)'),
      }, String(id));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        showPopover(b, src ? sourceDetails(src) : h('p', null, 'Source ' + id + ' is missing from this module.'), 'Source ' + id);
      });
      wrap.appendChild(h('sup', null, b));
    }
    return wrap;
  }

  /* ---------- modal ---------- */
  let lastFocus = null;
  function modal(title, body, actions) {
    closeModal();
    lastFocus = document.activeElement;
    const titleId = 'modal-title-' + Math.random().toString(36).slice(2);
    const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('div', { class: 'modal-head' }, h('h2', { id: titleId }, title),
        h('button', { class: 'icon-btn', 'aria-label': 'Close dialog', onclick: closeModal }, '×')),
      h('div', { class: 'modal-body' }, body),
      actions && actions.length ? h('div', { class: 'modal-actions' }, actions) : null);
    const back = h('div', { class: 'modal-backdrop', onmousedown: (e) => { if (e.target === back) closeModal(); } }, box);
    back.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeModal(); }
      if (e.key === 'Tab') { // focus trap
        const f = [...box.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    document.body.appendChild(back);
    document.body.classList.add('modal-open');
    const first = box.querySelector('.modal-actions button, .modal-body button, .modal-body a, .icon-btn');
    if (first) first.focus();
    return back;
  }
  function closeModal() {
    const m = document.querySelector('.modal-backdrop');
    if (!m) return;
    m.remove();
    document.body.classList.remove('modal-open');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  /* ---------- toast ---------- */
  // While a lesson/quiz/review card is on screen, toasts are held and shown when the session ends,
  // so they never cover the card the learner is working on.
  let toastHeld = false;
  const toastQueue = [];
  function toastHold(on) {
    toastHeld = !!on;
    if (!toastHeld) toastQueue.splice(0).forEach(([m, i], k) => setTimeout(() => toast(m, i), k * 350));
  }
  // Results screens take the held notifications and show them inline instead of as toasts.
  function takeToasts() { return toastQueue.splice(0).map(([msg, icon]) => ({ msg, icon })); }
  // Compact, bottom-anchored, non-blocking (pointer-events: none) and short-lived.
  function toast(msg, icon) {
    if (toastHeld) { toastQueue.push([msg, icon]); return; }
    let host = document.getElementById('toasts');
    if (!host) { host = h('div', { id: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(host); }
    const t = h('div', { class: 'toast' }, icon ? h('span', { class: 'toast-icon', 'aria-hidden': 'true' }, icon) : null, h('span', null, msg));
    host.appendChild(t);
    while (host.children.length > 2) host.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3000);
  }

  /* ---------- confetti ---------- */
  function confetti() {
    if (reducedMotion()) return;
    const c = h('canvas', { class: 'confetti', 'aria-hidden': 'true' });
    document.body.appendChild(c);
    const W = (c.width = window.innerWidth), H = (c.height = window.innerHeight);
    const ctx = c.getContext('2d');
    if (!ctx) { c.remove(); return; }
    const cols = ['#4f8cff', '#7c5cff', '#ff9f43', '#e056fd', '#1dd1a1', '#ff6b6b', '#feca57', '#00d2d3'];
    const ps = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * 200, y: H / 3, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 3, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }));
    let frame = 0;
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
      });
      if (++frame < 160) requestAnimationFrame(tick); else c.remove();
    })();
  }

  /* ---------- sound (off by default; Progress → Settings or the 🔇 button in lessons) ---------- */
  let actx = null;
  const TUNES = { correct: [660, 880], wrong: [196, 165], level: [523, 659, 784, 1047], done: [523, 659, 784], tap: [520] };
  function sfx(kind) {
    try {
      const st = CBQ.store && CBQ.store.get().settings;
      if (!st || st.sound !== 'on') return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      (TUNES[kind] || TUNES.tap).forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'wrong' ? 'triangle' : 'sine';
        o.frequency.value = f;
        const t = actx.currentTime + i * 0.09;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g); g.connect(actx.destination);
        o.start(t); o.stop(t + 0.2);
      });
    } catch (e) { /* sound is optional */ }
  }
  // Small floating "+2 XP" near an element; purely decorative, never blocks clicks.
  // Celebrations (XP pop-ups, level-up, confetti, streak/level badges) are off by default: this is a
  // study tool first. Progress → Settings → "Game-style extras" turns them back on.
  const celebrate = () => { try { return CBQ.store.get().settings.celebrate === 'on'; } catch (e) { return false; } };
  function xpFloat(anchor, text) {
    if (!anchor || reducedMotion() || !celebrate()) return;
    const r = anchor.getBoundingClientRect();
    const f = h('span', { class: 'xp-float', 'aria-hidden': 'true', style: { left: r.left + r.width / 2 + window.scrollX + 'px', top: r.top + window.scrollY + 'px' } }, text);
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1100);
  }
  // Brief full-screen "Level up" moment (pointer-events: none, auto-dismiss).
  function levelUp(level) {
    if (!celebrate()) return;
    sfx('level');
    if (toastHeld) { toastQueue.push([`Level ${level} reached!`, '⭐']); return; } // shown inline on the results card
    const el = h('div', { class: 'levelup', role: 'status', 'aria-live': 'polite' },
      h('div', { class: 'levelup-badge' }, h('span', { class: 'levelup-star', 'aria-hidden': 'true' }, '⭐'), h('span', { class: 'levelup-l' }, 'Level up!'), h('span', { class: 'levelup-n' }, 'Level ' + level)));
    document.body.appendChild(el);
    confetti();
    setTimeout(() => el.classList.add('out'), 1900);
    setTimeout(() => el.remove(), 2500);
  }

  /* ---------- misc ---------- */
  function ring(frac, size, stroke, label) {
    const r = (size - stroke) / 2, C = 2 * Math.PI * r;
    const f = Math.max(0, Math.min(1, frac || 0));
    return s('svg', { class: 'ring', width: size, height: size, viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': label || Math.round(f * 100) + '%' },
      s('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-bg', 'stroke-width': stroke, fill: 'none' }),
      s('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-fg', 'stroke-width': stroke, fill: 'none', 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - f), transform: `rotate(-90 ${size / 2} ${size / 2})`, 'stroke-linecap': 'round' }));
  }
  function progressBar(frac, label) {
    const pct = Math.round(Math.max(0, Math.min(1, frac)) * 100);
    return h('div', { class: 'pbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': label || 'Progress' },
      h('div', { class: 'pbar-fill', style: { width: pct + '%' } }));
  }
  function download(filename, text) {
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: filename });
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  Object.assign(CBQ, { celebrate, glossary: GLOSS, glossaryCard, sfx, xpFloat, levelUp, toastHold, takeToasts, h, s, clear, md, citeChips, sourceDetails, showPopover, closePopover, modal, closeModal, toast, confetti, ring, progressBar, reducedMotion, download, safeUrl });
})();
