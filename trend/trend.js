/* Trend site behaviour: study gate (Enter opens the fast-learning page in a new tab), filters, learned marks. */
(function () {
  const K = 'itp.trend.';
  const get = k => localStorage.getItem(K + k);
  const set = (k, v) => localStorage.setItem(K + k, v);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- gate on a theme page ---------- */
  const gate = $('#gate');
  if (gate) {
    const tid = gate.dataset.tid, qs = $('#qs'), go = $('#gateGo');
    const unlock = () => {
      qs.classList.remove('locked');
      gate.classList.add('done');
      go.innerHTML = get('learned.' + tid) ? '✅ เรียนเร็วแล้ว · เปิดอีกครั้ง (Enter)' : '⚡ เปิดหน้าเรียนเร็วอีกครั้ง (Enter)';
    };
    const open = () => {
      set('opened.' + tid, Date.now());
      window.open(gate.dataset.learn, '_blank');
      unlock();
    };
    if (get('opened.' + tid) || get('learned.' + tid)) unlock();
    go.addEventListener('click', ev => { ev.preventDefault(); open(); });
    $('#gateSkip').addEventListener('click', () => { unlock(); qs.scrollIntoView({ behavior: 'smooth' }); });
    document.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter' || ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const t = ev.target;
      if (t && t !== document.body && /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(t.tagName)) return;
      if (gate.getBoundingClientRect().bottom < 0 && !qs.classList.contains('locked')) return;  // scrolled into the questions
      ev.preventDefault();
      open();
    });
    // the fast-learning tab marks the theme as learned: refresh the button text here
    window.addEventListener('storage', ev => { if (ev.key === K + 'learned.' + tid) unlock(); });
  }

  /* ---------- "done" on a fast-learning page ---------- */
  const done = $('#learnDone');
  if (done) {
    const tid = done.dataset.tid;
    if (get('learned.' + tid)) done.insertAdjacentHTML('beforebegin', '<p class="thai muted">✓ เคยเรียนหัวข้อนี้แล้ว</p>');
    done.addEventListener('click', () => {
      set('learned.' + tid, new Date().toISOString().slice(0, 10));
      set('opened.' + tid, Date.now());
      if (window.ITP && window.ITP.confetti) window.ITP.confetti(24);
      setTimeout(() => {
        if (window.opener && !window.opener.closed) { try { window.opener.focus(); } catch (e) { } window.close(); }
        location.href = 't-' + tid + '.html';          // when the tab cannot close itself
      }, 600);
    });
  }

  /* ---------- learned marks (topics cards, crash course) ---------- */
  const paint = () => $$('[data-tid]').forEach(el => {
    if (el.id === 'gate' || el.id === 'learnDone') return;
    const on = !!get('learned.' + el.dataset.tid);
    el.classList.toggle('is-learned', on);
    el.classList.toggle('learned', on && el.tagName === 'LI');
    const ck = $('.ck', el); if (ck && el.tagName === 'LI') ck.textContent = on ? '☑' : '☐';
  });
  paint();
  window.addEventListener('storage', paint);

  /* ---------- filters ---------- */
  $$('.filters').forEach(bar => {
    const target = bar.dataset.target;
    bar.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      $$('button', bar).forEach(x => x.classList.toggle('on', x === b));
      const f = b.dataset.f;
      const items = target === '#predTable' ? $$('#predTable tbody tr') : $$(target + ' .tcard');
      items.forEach(el => {
        const ok = f === 'all' || el.dataset.field === f || (el.dataset.tags || '').split(' ').includes(f);
        el.classList.toggle('hide', !ok);
      });
      if (target === '#predTable' && f !== 'all') $('#predTable').classList.add('all');
      if (target !== '#predTable') $$('.mid-h').forEach(h => {
        const grid = h.nextElementSibling;
        const any = grid && $$('.tcard', grid).some(c => !c.classList.contains('hide'));
        h.style.display = any ? '' : 'none'; if (grid) grid.style.display = any ? '' : 'none';
      });
    });
  });
  const more = $('#predMore');
  if (more) more.addEventListener('click', () => { $('#predTable').classList.toggle('all'); more.remove(); });
})();
