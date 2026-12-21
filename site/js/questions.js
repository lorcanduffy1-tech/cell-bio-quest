/* Question renderers: mcq, multi, tf, cloze, order (drag + tap + arrow buttons), match (click-to-pair). */
(function () {
  'use strict';
  const CBQ = (window.CBQ = window.CBQ || {});
  const L = window.CBQLogic;
  const { h, md, citeChips, clear } = CBQ;
  let uid = 0;

  const TYPE_LABEL = { mcq: 'Choose one', multi: 'Select all that apply', tf: 'True or false?', cloze: 'Fill in the blank', order: 'Put in order', match: 'Match the pairs' };

  // opts: { sources, onResult(result, response), compact }
  function renderQuestion(q0, opts) {
    // Present answer options in a fresh random order each time, so the position of the
    // right answer (e.g. always 'B') can't be learned instead of the content.
    const q = L.permuteOptions(q0);
    const o = opts || {};
    const id = 'q' + ++uid;
    const root = h('div', { class: 'question q-' + q.type });
    const kind = h('div', { class: 'q-kind' }, TYPE_LABEL[q.type] || q.type);
    root.appendChild(kind);
    const body = h('div', { class: 'q-body' });
    const feedback = h('div', { class: 'q-feedback', 'aria-live': 'polite' });
    const checkBtn = h('button', { class: 'btn btn-primary q-check', type: 'button', disabled: true }, 'Check');
    let done = false;
    let getResponse = () => null;
    let lock = () => {};
    let reveal = () => {};
    const setReady = (ok) => { if (!done) checkBtn.disabled = !ok; };

    const promptEl = (txt) => h('div', { class: 'q-prompt', id: id + '-p' }, md(txt));

    if (q.type === 'mcq' || q.type === 'tf' || q.type === 'multi') {
      const multi = q.type === 'multi';
      const opts2 = q.type === 'tf' ? ['True', 'False'] : q.options;
      body.appendChild(promptEl(q.q));
      const list = h('div', { class: 'options', role: multi ? 'group' : 'radiogroup', 'aria-labelledby': id + '-p' });
      const inputs = opts2.map((txt, i) => {
        const inp = h('input', { type: multi ? 'checkbox' : 'radio', name: id, value: String(i), class: 'opt-input', id: id + '-o' + i });
        const lab = h('label', { class: 'option', for: id + '-o' + i }, inp, h('span', { class: 'opt-key', 'aria-hidden': 'true' }, String(i + 1)), md(txt, { inline: true, cls: 'opt-text' }));
        inp.addEventListener('change', () => setReady(inputs.some((x) => x.checked)));
        list.appendChild(lab);
        return inp;
      });
      body.appendChild(list);
      getResponse = () => {
        if (multi) return inputs.map((x, i) => (x.checked ? i : -1)).filter((i) => i >= 0);
        const i = inputs.findIndex((x) => x.checked);
        return q.type === 'tf' ? i === 0 : i;
      };
      lock = () => inputs.forEach((x) => (x.disabled = true));
      reveal = () => {
        const right = q.type === 'tf' ? [q.answer ? 0 : 1] : multi ? q.answers : [q.answer];
        inputs.forEach((x, i) => {
          const lab = x.parentElement;
          if (right.includes(i)) lab.classList.add('is-correct');
          else if (x.checked) lab.classList.add('is-wrong');
        });
      };
    } else if (q.type === 'cloze') {
      const parts = String(q.q).split('___');
      const input = h('input', { type: 'text', class: 'cloze-input', 'aria-label': 'Your answer for the blank', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      const p = h('div', { class: 'q-prompt cloze-line', id: id + '-p' }, md(parts[0], { inline: true }), input, md(parts.slice(1).join('___'), { inline: true }));
      body.appendChild(p);
      input.addEventListener('input', () => setReady(input.value.trim() !== ''));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !checkBtn.disabled) { e.preventDefault(); checkBtn.click(); } });
      getResponse = () => input.value;
      lock = () => (input.disabled = true);
      reveal = (res) => {
        input.classList.add(res.correct ? 'is-correct' : 'is-wrong');
        if (!res.correct) p.after(h('p', { class: 'cloze-answer' }, 'Accepted answer: ', h('strong', null, q.accept[0]), q.accept.length > 1 ? ` (also: ${q.accept.slice(1).join(', ')})` : ''));
      };
    } else if (q.type === 'order') {
      body.appendChild(promptEl(q.q));
      body.appendChild(h('p', { class: 'hint' }, 'Drag the ⠿ handle, use the arrow buttons, or tap an item then tap where it should go.'));
      let order = L.shuffledIndices(q.items.length);
      let selected = null;
      const list = h('ol', { class: 'order-list', 'aria-labelledby': id + '-p' });
      const live = h('div', { class: 'sr-only', 'aria-live': 'assertive' });
      body.append(list, live);
      let locked = false;
      const move = (from, to, announce) => {
        if (to < 0 || to >= order.length || from === to) return;
        const [x] = order.splice(from, 1);
        order.splice(to, 0, x);
        draw();
        if (announce) live.textContent = `${q.items[x]} moved to position ${to + 1} of ${order.length}`;
      };
      function draw(focusIdx) {
        clear(list);
        order.forEach((orig, pos) => {
          const up = h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': `Move "${q.items[orig]}" up`, disabled: locked || pos === 0, onclick: () => { move(pos, pos - 1, true); focusBtn(pos - 1, 'up'); } }, '▲');
          const dn = h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': `Move "${q.items[orig]}" down`, disabled: locked || pos === order.length - 1, onclick: () => { move(pos, pos + 1, true); focusBtn(pos + 1, 'down'); } }, '▼');
          const handle = h('span', { class: 'drag-handle', 'aria-hidden': 'true', title: 'Drag to reorder' }, '⠿');
          const label = h('button', { class: 'order-text', type: 'button', disabled: locked, 'aria-pressed': selected === pos ? 'true' : 'false',
            'aria-label': `${q.items[orig]}, position ${pos + 1}. ${selected == null ? 'Tap to pick up' : selected === pos ? 'Tap to put down' : 'Tap to move the picked item here'}` }, md(q.items[orig], { inline: true }));
          label.addEventListener('click', () => {
            if (selected == null) { selected = pos; draw(); list.children[pos].querySelector('.order-text').focus(); }
            else { const from = selected; selected = null; move(from, pos, true); if (from === pos) draw(); list.children[pos].querySelector('.order-text').focus(); }
          });
          const li = h('li', { class: 'order-item' + (selected === pos ? ' picked' : ''), dataset: { pos } }, handle, h('span', { class: 'order-num' }, String(pos + 1)), label, h('span', { class: 'order-btns' }, up, dn));
          if (!locked) handle.addEventListener('pointerdown', (e) => startDrag(e, li, pos));
          list.appendChild(li);
        });
        setReady(true);
        if (focusIdx != null) list.children[focusIdx].querySelector('.order-text').focus();
      }
      function focusBtn(pos, dir) {
        const li = list.children[pos];
        if (!li) return;
        const b = li.querySelector(dir === 'up' ? '.order-btns button:first-child' : '.order-btns button:last-child');
        (b && !b.disabled ? b : li.querySelector('.order-text')).focus();
      }
      function startDrag(e, li, pos) {
        e.preventDefault();
        const rects = [...list.children].map((c) => c.getBoundingClientRect());
        const startY = e.clientY;
        li.classList.add('dragging');
        li.setPointerCapture && li.setPointerCapture(e.pointerId);
        let target = pos;
        const onMove = (ev) => {
          const dy = ev.clientY - startY;
          li.style.transform = `translateY(${dy}px)`;
          const y = rects[pos].top + rects[pos].height / 2 + dy;
          target = rects.findIndex((r) => y < r.bottom);
          if (target < 0) target = rects.length - 1;
          [...list.children].forEach((c, i) => {
            if (i === pos) return;
            let shift = 0;
            if (pos < target && i > pos && i <= target) shift = -rects[pos].height - 8;
            if (pos > target && i < pos && i >= target) shift = rects[pos].height + 8;
            c.style.transform = shift ? `translateY(${shift}px)` : '';
          });
        };
        const onUp = () => {
          li.removeEventListener('pointermove', onMove);
          li.removeEventListener('pointerup', onUp);
          li.removeEventListener('pointercancel', onUp);
          [...list.children].forEach((c) => (c.style.transform = ''));
          li.classList.remove('dragging');
          selected = null;
          if (target !== pos) move(pos, target, true); else draw();
        };
        li.addEventListener('pointermove', onMove);
        li.addEventListener('pointerup', onUp);
        li.addEventListener('pointercancel', onUp);
      }
      draw();
      getResponse = () => order.slice();
      lock = () => { locked = true; selected = null; draw(); };
      reveal = () => {
        [...list.children].forEach((li, pos) => li.classList.add(q.items[order[pos]] === q.items[pos] ? 'is-correct' : 'is-wrong'));
      };
    } else if (q.type === 'match') {
      body.appendChild(promptEl(q.q));
      body.appendChild(h('p', { class: 'hint' }, 'Tap an item on the left, then its partner on the right. Tap a paired item to unpair it.'));
      const n = q.pairs.length;
      const rightOrder = L.shuffledIndices(n);
      const pairOf = new Array(n).fill(null); // left i -> right original index
      let activeLeft = null;
      const colours = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
      const leftCol = h('div', { class: 'match-col', role: 'group', 'aria-label': 'Left items' });
      const rightCol = h('div', { class: 'match-col', role: 'group', 'aria-label': 'Right items' });
      body.appendChild(h('div', { class: 'match-grid' }, leftCol, rightCol));
      let locked = false;
      const leftBtns = q.pairs.map((p, i) => h('button', { type: 'button', class: 'match-item', onclick: () => {
        if (locked) return;
        if (pairOf[i] != null) { pairOf[i] = null; activeLeft = null; }
        else activeLeft = activeLeft === i ? null : i;
        sync();
      } }, md(p[0], { inline: true })));
      const rightBtns = rightOrder.map((ri) => h('button', { type: 'button', class: 'match-item', onclick: () => {
        if (locked) return;
        const owner = pairOf.indexOf(ri);
        if (owner >= 0) { pairOf[owner] = null; sync(); return; }
        if (activeLeft == null) {
          const free = pairOf.findIndex((x) => x == null);
          if (free < 0) return;
          activeLeft = free;
        }
        pairOf[activeLeft] = ri;
        activeLeft = pairOf.findIndex((x) => x == null);
        if (activeLeft < 0) activeLeft = null;
        sync();
      } }, md(q.pairs[ri][1], { inline: true })));
      leftBtns.forEach((b) => leftCol.appendChild(b));
      rightBtns.forEach((b) => rightCol.appendChild(b));
      function sync() {
        leftBtns.forEach((b, i) => {
          b.className = 'match-item' + (pairOf[i] != null ? ' paired ' + colours[i % 6] : '') + (activeLeft === i ? ' active' : '');
          b.setAttribute('aria-pressed', activeLeft === i ? 'true' : 'false');
          b.setAttribute('aria-label', `${q.pairs[i][0]}${pairOf[i] != null ? ', paired with ' + q.pairs[pairOf[i]][1] : ''}${activeLeft === i ? ', selected' : ''}`);
          b.dataset.badge = pairOf[i] != null ? String(i + 1) : '';
        });
        rightBtns.forEach((b, k) => {
          const ri = rightOrder[k];
          const owner = pairOf.indexOf(ri);
          b.className = 'match-item' + (owner >= 0 ? ' paired ' + colours[owner % 6] : '');
          b.setAttribute('aria-label', `${q.pairs[ri][1]}${owner >= 0 ? ', paired with ' + q.pairs[owner][0] : ''}`);
          b.dataset.badge = owner >= 0 ? String(owner + 1) : '';
        });
        setReady(pairOf.every((x) => x != null));
      }
      sync();
      getResponse = () => pairOf.slice();
      lock = () => { locked = true; [...leftBtns, ...rightBtns].forEach((b) => (b.disabled = true)); };
      reveal = () => {
        leftBtns.forEach((b, i) => {
          const ok = pairOf[i] != null && q.pairs[pairOf[i]][1] === q.pairs[i][1];
          b.classList.add(ok ? 'is-correct' : 'is-wrong');
        });
        rightBtns.forEach((b, k) => {
          const owner = pairOf.indexOf(rightOrder[k]);
          b.classList.add(owner >= 0 && q.pairs[rightOrder[k]][1] === q.pairs[owner][1] ? 'is-correct' : 'is-wrong');
        });
      };
    } else {
      body.appendChild(h('p', null, 'Unsupported question type: ' + q.type));
    }

    root.appendChild(body);
    const actions = h('div', { class: 'q-actions' }, checkBtn);
    root.append(actions, feedback);

    checkBtn.addEventListener('click', () => {
      if (done) return;
      done = true;
      const response = getResponse();
      const res = L.checkAnswer(q, response);
      lock();
      reveal(res);
      checkBtn.remove();
      root.classList.add(res.correct ? 'answered-correct' : 'answered-wrong');
      clear(feedback);
      feedback.appendChild(h('div', { class: 'fb ' + (res.correct ? 'fb-correct' : 'fb-wrong') },
        h('div', { class: 'fb-title' }, h('span', { 'aria-hidden': 'true' }, res.correct ? '✓ ' : '✗ '), res.correct ? pick(['Correct!', 'Nice!', 'Spot on!', 'Exactly right!']) : 'Not quite.'),
        !res.correct && q.type !== 'cloze' ? h('p', { class: 'fb-answer' }, h('strong', null, 'Answer: '), md(L.correctAnswerText(q), { inline: true })) : null,
        h('div', { class: 'fb-expl' }, md(q.explanation || ''), citeChips(q.cite, o.sources))));
      if (CBQ.sfx) CBQ.sfx(res.correct ? 'correct' : 'wrong');
      if (o.onResult) o.onResult(res, response);
    });

    return { el: root, focus: () => { const f = root.querySelector('input:not([disabled]), button:not([disabled])'); if (f) f.focus(); } };
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  CBQ.renderQuestion = renderQuestion;
})();
