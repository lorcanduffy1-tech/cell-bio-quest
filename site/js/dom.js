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

  /* ---------- markdown subset ---------- */
  function inlineNodes(tokens) {
    return tokens.map((t) => {
      if (t.t === 'text') return document.createTextNode(t.v);
      if (t.t === 'code') return h('code', null, t.v);
      if (t.t === 'b') return h('strong', null, inlineNodes(t.v));
      if (t.t === 'i') return h('em', null, inlineNodes(t.v));
      return null;
    });
  }
  // Renders md into a container. Single newlines inside a paragraph become <br>.
  function md(text, opts) {
    const wrap = h(opts && opts.inline ? 'span' : 'div', { class: 'md' + (opts && opts.cls ? ' ' + opts.cls : '') });
    const blocks = CBQLogic.parseMarkdown(text);
    if (opts && opts.inline) {
      blocks.forEach((b, bi) => b.lines.forEach((l, li) => { if (bi || li) wrap.appendChild(h('br')); append(wrap, inlineNodes(l)); }));
      return wrap;
    }
    for (const b of blocks) {
      if (b.type === 'p') {
        const p = h('p');
        b.lines.forEach((l, i) => { if (i) p.appendChild(h('br')); append(p, inlineNodes(l)); });
        wrap.appendChild(p);
      } else {
        wrap.appendChild(h(b.type, null, b.lines.map((l) => h('li', null, inlineNodes(l)))));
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
  function toast(msg, icon) {
    let host = document.getElementById('toasts');
    if (!host) { host = h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.appendChild(host); }
    const t = h('div', { class: 'toast' }, icon ? h('span', { class: 'toast-icon', 'aria-hidden': 'true' }, icon) : null, h('span', null, msg));
    host.appendChild(t);
    while (host.children.length > 3) host.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3700);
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

  Object.assign(CBQ, { h, s, clear, md, citeChips, sourceDetails, showPopover, closePopover, modal, closeModal, toast, confetti, ring, progressBar, reducedMotion, download, safeUrl });
})();
