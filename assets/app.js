/* IT Passport study site: settings, quizzes, progress, plan, exam (CBT), flashcards */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('itp.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('itp.' + k, JSON.stringify(v)); } catch (e) { } }
  };
  window.ITP = { LS };

  /* ---------- settings toggles ---------- */
  const SETTINGS = [['gloss', 'no-gloss'], ['furi', 'no-furi'], ['th', 'no-th']];
  function applySettings() {
    SETTINGS.forEach(([k, cls]) => {
      const on = LS.get('set.' + k, true);
      document.body.classList.toggle(cls, !on);
      $$(`[data-toggle="${k}"]`).forEach(b => b.classList.toggle('off', !on));
    });
    document.documentElement.style.setProperty('--fs', LS.get('set.fs', 18) + 'px');
    document.body.classList.toggle('light-scan', LS.get('set.lightscan', false));
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-toggle]');
    if (t) { const k = t.dataset.toggle; LS.set('set.' + k, !LS.get('set.' + k, true)); applySettings(); return; }
    const f = e.target.closest('[data-fs]');
    if (f) { const v = Math.max(14, Math.min(26, LS.get('set.fs', 18) + (+f.dataset.fs))); LS.set('set.fs', v); applySettings(); return; }
    const p = e.target.closest('.pair');
    if (p && document.body.classList.contains('no-th') && !e.target.closest('button,a')) p.classList.toggle('show');
  });

  /* ---------- reveal on scroll ---------- */
  function reveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
  }

  /* ---------- effects ---------- */
  function confetti(n) {
    const colors = ['#ff9f43', '#5eead4', '#a78bfa', '#38bdf8', '#fbbf24', '#f472b6'];
    for (let i = 0; i < (n || 40); i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.4 + Math.random() * 1.6) + 's';
      c.style.animationDelay = (Math.random() * .3) + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 3600);
    }
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }
  window.ITP.confetti = confetti; window.ITP.toast = toast;

  /* ---------- quiz (lesson quiz + past questions) ---------- */
  function initQuiz(root) {
    $$('.q[data-qid]', root).forEach(q => {
      const a = +q.dataset.a, id = q.dataset.qid;
      const prev = LS.get('q.' + id, null);
      const chs = $$('.ch', q);
      const mark = (pick, record) => {
        if (q.classList.contains('answered')) return;
        q.classList.add('answered');
        chs.forEach((c, i) => { if (i === a) c.classList.add('right'); else if (i === pick) c.classList.add('wrong'); c.disabled = true; });
        const ok = pick === a;
        const res = $('.res', q);
        if (res) { res.textContent = ok ? '⭕ 正解！ ถูกต้อง' : '❌ 不正解 ผิด'; res.style.color = ok ? 'var(--ok)' : 'var(--ng)'; }
        if (record) { LS.set('q.' + id, ok ? 1 : 0); if (ok) confetti(18); }
      };
      chs.forEach((c, i) => c.addEventListener('click', () => mark(i, true)));
      if (prev != null && q.dataset.keep !== 'no') { /* show nothing; allow retry */ }
      const rb = $('.retry', q);
      if (rb) rb.addEventListener('click', () => {
        q.classList.remove('answered');
        chs.forEach(c => { c.classList.remove('right', 'wrong'); c.disabled = false; });
        const res = $('.res', q); if (res) res.textContent = '';
      });
    });
  }

  /* ---------- worked examples ---------- */
  function initExamples(root) {
    $$('.ex', root).forEach(ex => {
      const steps = $$('.step', ex), ans = $('.ans', ex), nb = $('.next', ex), rb = $('.reset', ex);
      let k = 0;
      nb && nb.addEventListener('click', () => {
        if (k < steps.length) { steps[k++].classList.add('on'); }
        else if (ans) { ans.classList.add('on'); nb.disabled = true; confetti(12); }
      });
      rb && rb.addEventListener('click', () => { k = 0; steps.forEach(s => s.classList.remove('on')); ans && ans.classList.remove('on'); if (nb) nb.disabled = false; });
    });
  }

  /* ---------- term flip cards ---------- */
  function initTerms(root) { $$('.term', root).forEach(t => t.addEventListener('click', () => t.classList.toggle('flip'))); }

  /* ---------- lesson done ---------- */
  function initDone() {
    const done = LS.get('done', {});
    const refresh = () => {
      $$('[data-done-id]').forEach(b => {
        const on = !!done[b.dataset.doneId];
        b.classList.toggle('ok', on);
        b.innerHTML = on ? '✅ 学習完了 / เรียนจบแล้ว' : '☐ 学習完了にする / กดเมื่อเรียนจบ';
      });
      $$('.side a[data-lid]').forEach(a => a.classList.toggle('done', !!done[a.dataset.lid]));
    };
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-done-id]');
      if (!b) return;
      const id = b.dataset.doneId;
      done[id] = !done[id];
      if (!done[id]) delete done[id]; else confetti(30);
      LS.set('done', done); refresh();
    });
    refresh();
  }

  /* ---------- index: plan + stats ---------- */
  function initIndex() {
    const PLAN = window.PLAN; if (!PLAN) return;
    const done = LS.get('done', {});
    let start = LS.get('start', null);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!start) { start = ymd(today); LS.set('start', start); }
    const inp = $('#startDate');
    if (inp) {
      inp.value = start;
      inp.addEventListener('change', () => { LS.set('start', inp.value); location.reload(); });
    }
    const sd = new Date(start + 'T00:00:00');
    const dayIdx = Math.floor((today - sd) / 86400000);
    const examBest = LS.get('exam.best', {});
    const taskDone = t => t.k === 'exam' ? examBest[t.id] != null : !!done[t.id];
    const paintDay = (el, i) => {
      const d = PLAN[i];
      let c = 0;
      d.tasks.forEach((t, k) => { const ok = taskDone(t); if (ok) c++; const li = $$('li', el)[k]; if (li) li.classList.toggle('done', ok); });
      const pct = d.tasks.length ? Math.round(100 * c / d.tasks.length) : 0;
      requestAnimationFrame(() => { $('.bar i', el).style.width = pct + '%'; });
      el.classList.toggle('complete', pct === 100);
    };
    $$('.day').forEach((el, i) => {
      const dt = new Date(sd.getTime() + i * 86400000);
      $('.dt', el).textContent = `${dt.getMonth() + 1}/${dt.getDate()}`;
      el.classList.toggle('today', i === dayIdx);
      paintDay(el, i);
    });
    // review / flashcard tasks have no "done" button on their target page: tick them here
    $$('li[data-tick]').forEach(li => {
      const b = document.createElement('button');
      b.className = 'tick'; b.type = 'button'; b.title = 'ทำแล้ว / done';
      const show = () => { b.textContent = done[li.dataset.tick] ? '☑' : '☐'; };
      b.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        const id = li.dataset.tick;
        if (done[id]) delete done[id]; else { done[id] = true; confetti(20); }
        LS.set('done', done); show();
        const day = li.closest('.day'); paintDay(day, $$('.day').indexOf(day));
      });
      show(); li.prepend(b);
    });
    const tdy = $('.day.today'); const go = $('#goToday');
    if (go) go.addEventListener('click', () => { const t = $('.day.today') || $('.day'); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    // stats
    const all = window.ALL_LESSONS || [];
    const fields = { strategy: [0, 0], management: [0, 0], technology: [0, 0], all: [0, 0] };
    all.forEach(([id, f]) => { const ok = done[id] ? 1 : 0; if (fields[f]) { fields[f][0] += ok; fields[f][1]++; } fields.all[0] += ok; fields.all[1]++; });
    $$('.ring[data-f]').forEach(r => {
      const [a, b] = fields[r.dataset.f] || [0, 1];
      const p = b ? Math.round(100 * a / b) : 0;
      r.dataset.v = p + '%';
      let cur = 0; const step = () => { cur = Math.min(p, cur + 2); r.style.setProperty('--p', cur); if (cur < p) requestAnimationFrame(step); }; step();
      const s = r.parentElement.querySelector('.cnt'); if (s) s.textContent = `${a} / ${b}`;
    });
    $$('.chap-card[data-ch]').forEach(c => {
      const ids = all.filter(x => x[2] === c.dataset.ch).map(x => x[0]);
      const p = ids.length ? Math.round(100 * ids.filter(i => done[i]).length / ids.length) : 0;
      requestAnimationFrame(() => { $('.pb i', c).style.width = p + '%'; });
    });
    $$('[data-best]').forEach(e => { const v = examBest[e.dataset.best]; e.textContent = v == null ? '—' : v + '%'; });
    const qa = Object.keys(localStorage).filter(k => k.startsWith('itp.q.'));
    const qok = qa.filter(k => localStorage.getItem(k) === '1').length;
    const qs = $('#quizStat'); if (qs) qs.textContent = `${qok} / ${qa.length}`;
  }

  /* ---------- exam (CBT) ---------- */
  function initExam() {
    const EX = window.EXAM; if (!EX) return;
    const box = $('#exam'), side = $('#examSide');
    const N = EX.items.length;
    const key = 'exam.' + EX.set;
    let st = LS.get(key, null);
    const FIELD = { strategy: ['ストラテジ系', 'กลยุทธ์ (Strategy)'], management: ['マネジメント系', 'การจัดการ (Management)'], technology: ['テクノロジ系', 'เทคโนโลยี (Technology)'] };
    const save = () => LS.set(key, st);
    const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60), x = s % 60; return `${String(m).padStart(3, ' ')}:${String(x).padStart(2, '0')}`; };
    let timer = null;
    function startScreen() {
      side.style.display = 'none';
      const hist = LS.get('exam.hist.' + EX.set, []);
      box.innerHTML = `<div class="card exam-start reveal in">
        <h2 style="margin-top:0">${EX.title}</h2>
        <p class="thai">ข้อสอบจริงที่ IPA เปิดเผย 100 ข้อ · เวลา 120 นาที · 4 ตัวเลือก<br>เกณฑ์ผ่าน: คะแนนรวม ≥ 60% และแต่ละหมวด (Strategy / Management / Technology) ≥ 30%</p>
        <p class="thai muted" style="font-size:.85rem">※ ข้อสอบจริงคิดคะแนนแบบ IRT (เต็ม 1000) และมี 8 ข้อที่ไม่นับคะแนน ที่นี่ใช้ % ของข้อที่ตอบถูกแทน</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0">
          <button class="btn pri" id="exStart">▶ 本番モード (จับเวลา 120 นาที)</button>
          <button class="btn" id="exPractice">📖 練習モード (ดูเฉลยทันทีทีละข้อ)</button>
          ${st && !st.done ? '<button class="btn ok" id="exResume">⏯ 続きから (ทำต่อ)</button>' : ''}
        </div>
        <p class="thai" style="font-size:.85rem">📄 ต้นฉบับ PDF: <a href="${EX.pdf_local}" target="_blank">問題冊子 (local)</a> · <a href="${EX.ans_local}" target="_blank">解答例 (local)</a> · <a href="${EX.pdf_url}" target="_blank">IPA online</a></p>
        ${hist.length ? `<h3>📈 ประวัติ</h3><ul class="thai">${hist.slice(-8).reverse().map(h => `<li>${h.date} — ${h.mode === 'p' ? '練習' : '本番'} — <b>${h.pct}%</b> ${h.pass ? '✅ 合格' : '❌'}</li>`).join('')}</ul>` : ''}
      </div>`;
      $('#exStart').onclick = () => begin('e');
      $('#exPractice').onclick = () => begin('p');
      const r = $('#exResume'); if (r) r.onclick = () => run();
    }
    function begin(mode) {
      st = { mode, ans: Array(N).fill(null), flag: Array(N).fill(false), cur: 0, left: 7200, done: false, started: Date.now() };
      save(); run();
    }
    function run() {
      side.style.display = '';
      renderGrid(); show(st.cur);
      clearInterval(timer);
      if (st.mode === 'e' && !st.done) {
        timer = setInterval(() => {
          st.left--; if (st.left % 10 === 0) save();
          const t = $('#timer'); t.textContent = fmt(st.left); t.classList.toggle('low', st.left < 600);
          if (st.left <= 0) { clearInterval(timer); finish(); }
        }, 1000);
        $('#timer').textContent = fmt(st.left);
      } else $('#timer').textContent = st.done ? '終了' : '練習';
      $('#exFinish').style.display = st.done ? 'none' : '';
      $('#exFinish').onclick = () => { const left = st.ans.filter(a => a == null).length; if (confirm(`終了しますか？ ส่งคำตอบเลยไหม? (ยังไม่ตอบ ${left} ข้อ)`)) finish(); };
      $('#exQuit').onclick = () => { clearInterval(timer); save(); startScreen(); };
    }
    function renderGrid() {
      const g = $('#qgrid'); g.innerHTML = '';
      EX.items.forEach((it, i) => {
        const b = document.createElement('button');
        b.textContent = i + 1;
        if (st.ans[i] != null) b.classList.add('ans');
        if (st.flag[i]) b.classList.add('flag');
        if (i === st.cur) b.classList.add('cur');
        if (st.done || (st.mode === 'p' && st.ans[i] != null)) b.classList.add(st.ans[i] === it.a ? 'ok' : (st.ans[i] == null ? '' : 'ng'));
        b.onclick = () => show(i);
        g.appendChild(b);
      });
      $('#cnt').textContent = `${st.ans.filter(a => a != null).length} / ${N}`;
    }
    function show(i) {
      st.cur = i; save();
      const it = EX.items[i];
      const reveal = st.done || (st.mode === 'p' && st.ans[i] != null);
      const f = FIELD[it.field] || ['', ''];
      box.innerHTML = `<div class="q" id="cq">
        <div><span class="qn">問${it.n}</span> <span class="chip ${it.field}">${f[0]} · ${f[1]}</span>
          <button class="btn" id="flagBtn" style="float:right">${st.flag[i] ? '🚩 見直し解除' : '🏳 見直しマーク'}</button></div>
        <div class="stem">${it.qh}</div>
        ${it.img ? `<details ${it.has_fig ? 'open' : ''}><summary class="thai muted" style="cursor:pointer;font-size:.85rem">📄 ต้นฉบับ (scan) 問${it.n}</summary><img class="scan" src="${it.img}" alt="問${it.n}" loading="lazy"></details>` : ''}
        <div class="chs">${it.ch.map((c, k) => `<button class="ch" data-k="${k}"><span class="ck">${'アイウエ'[k]}</span><span>${c}</span></button>`).join('')}</div>
        <div class="exp"><div class="lbl">💡 解説 / คำอธิบาย <span class="res"></span></div>${it.exh}
          ${it.lesson ? `<div style="margin-top:8px" class="thai"><a href="${it.lesson_href}">📘 ทบทวนบทเรียน ${it.lesson}</a></div>` : ''}</div>
        <div style="display:flex;justify-content:space-between;margin-top:14px">
          <button class="btn" id="prevQ" ${i === 0 ? 'disabled' : ''}>◀ 前へ</button>
          <button class="btn" id="nextQ" ${i === N - 1 ? 'disabled' : ''}>次へ ▶</button></div></div>`;
      const q = $('#cq');
      const chs = $$('.ch', q);
      const paint = () => {
        chs.forEach((c, k) => {
          c.classList.remove('right', 'wrong');
          c.style.borderColor = '';
          if (reveal || st.done || (st.mode === 'p' && st.ans[i] != null)) {
            if (k === it.a) c.classList.add('right'); else if (k === st.ans[i]) c.classList.add('wrong');
          } else if (k === st.ans[i]) { c.style.borderColor = 'var(--acc)'; c.style.background = 'rgba(255,159,67,.12)'; }
        });
        if (st.done || (st.mode === 'p' && st.ans[i] != null)) {
          q.classList.add('answered');
          const r = $('.res', q); const ok = st.ans[i] === it.a;
          r.textContent = st.ans[i] == null ? '（未回答）' : ok ? '⭕ 正解' : '❌ 不正解'; r.style.color = ok ? 'var(--ok)' : 'var(--ng)';
        }
      };
      chs.forEach((c, k) => c.onclick = () => {
        if (st.done) return;
        if (st.mode === 'p' && st.ans[i] != null) return;
        st.ans[i] = k; save();
        if (st.mode === 'p' && k === it.a) confetti(14);
        renderGrid(); paint();
        if (st.mode === 'p') { q.classList.add('answered'); }
      });
      paint();
      $('#flagBtn').onclick = () => { st.flag[i] = !st.flag[i]; save(); renderGrid(); show(i); };
      $('#prevQ').onclick = () => show(i - 1);
      $('#nextQ').onclick = () => show(i + 1);
      renderGrid();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function finish() {
      clearInterval(timer);
      st.done = true; save();
      const res = { strategy: [0, 0], management: [0, 0], technology: [0, 0] };
      let ok = 0;
      EX.items.forEach((it, i) => { const r = res[it.field]; r[1]++; if (st.ans[i] === it.a) { r[0]++; ok++; } });
      const pct = Math.round(100 * ok / N);
      const fpass = Object.values(res).every(([a, b]) => b === 0 || a / b >= .3);
      const pass = pct >= 60 && fpass;
      const best = LS.get('exam.best', {}); best[EX.set] = Math.max(best[EX.set] || 0, pct); LS.set('exam.best', best);
      const hist = LS.get('exam.hist.' + EX.set, []); hist.push({ date: new Date().toLocaleString(), pct, pass, mode: st.mode }); LS.set('exam.hist.' + EX.set, hist);
      if (pass) confetti(120);
      side.style.display = '';
      renderGrid();
      $('#exFinish').style.display = 'none';
      $('#timer').textContent = '終了';
      box.innerHTML = `<div class="card score-card reveal in">
        <div class="thai muted">${EX.title}</div>
        <div class="score-big ${pass ? 'pass' : 'fail'}">${pct}%</div>
        <div style="font-size:1.3rem;font-weight:900" class="${pass ? 'pass' : 'fail'}">${pass ? '🎉 合格ライン突破！ ผ่านเกณฑ์!' : '💪 もう少し！ อีกนิดเดียว!'}</div>
        <p class="thai">ตอบถูก ${ok} / ${N} ข้อ (เกณฑ์ผ่าน: รวม ≥ 60% และแต่ละหมวด ≥ 30%)</p>
        <div style="max-width:560px;margin:16px auto;text-align:left">${Object.entries(res).map(([f, [a, b]]) => {
          const p = b ? Math.round(100 * a / b) : 0;
          return `<div class="fbar"><span>${FIELD[f][1]}</span><span class="tr"><i style="background:${p >= 30 ? 'var(--ok)' : 'var(--ng)'}" data-w="${p}"></i></span><b>${p}%</b></div>`;
        }).join('')}</div>
        <p class="thai">👉 กดเลขข้อทางขวาเพื่อดูเฉลยและคำอธิบาย (สีเขียว = ถูก, สีแดง = ผิด)</p>
        <button class="btn pri" id="again">🔁 もう一度 (ทำใหม่)</button></div>`;
      requestAnimationFrame(() => $$('.fbar i').forEach(i => i.style.width = i.dataset.w + '%'));
      $('#again').onclick = () => { st = null; LS.set(key, null); startScreen(); };
    }
    if (st && st.done) { run(); finish(); }
    else startScreen();
  }

  /* ---------- flashcards ---------- */
  function initCards() {
    const C = window.CARDS; if (!C) return;
    const known = LS.get('cards.known', {});
    let list = [], idx = 0;
    const sel = $('#fcCh'), mode = $('#fcMode');
    const build = () => {
      const ch = sel.value, m = mode.value;
      list = C.filter(c => (ch === 'all' || c.ch === ch) && (m === 'all' || (m === 'unk' ? !known[c.id] : known[c.id])));
      idx = 0; draw();
    };
    const draw = () => {
      const fc = $('#fc'); fc.classList.remove('flip');
      if (!list.length) { $('.f', fc).innerHTML = '<div class="thai">ไม่มีการ์ดในชุดนี้ 🎉</div>'; $('.b', fc).innerHTML = ''; $('#fcPos').textContent = '0 / 0'; return; }
      const c = list[idx];
      $('.f', fc).innerHTML = `<div class="big jp">${c.wh}</div><div class="thai muted">${c.en}</div><div class="chip" style="margin-top:8px">第${+c.ch}章</div>`;
      $('.b', fc).innerHTML = `<div class="thai" style="font-size:1.5rem;color:var(--gloss);font-weight:800">${c.th}</div><div class="pair" style="margin-top:12px">${c.defh}</div>`;
      $('#fcPos').textContent = `${idx + 1} / ${list.length}`;
      $('#fcKnown').textContent = `✔ ${Object.keys(known).length} / ${C.length}`;
      $('#fcK').classList.toggle('ok', !!known[c.id]);
    };
    $('#fc').onclick = () => $('#fc').classList.toggle('flip');
    $('#fcNext').onclick = () => { if (list.length) { idx = (idx + 1) % list.length; draw(); } };
    $('#fcPrev').onclick = () => { if (list.length) { idx = (idx - 1 + list.length) % list.length; draw(); } };
    $('#fcShuf').onclick = () => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } idx = 0; draw(); };
    $('#fcK').onclick = () => { const c = list[idx]; if (!c) return; if (known[c.id]) delete known[c.id]; else { known[c.id] = 1; confetti(10); } LS.set('cards.known', known); draw(); };
    sel.onchange = build; mode.onchange = build;
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') $('#fcNext').click();
      else if (e.key === 'ArrowLeft') $('#fcPrev').click();
      else if (e.key === ' ') { e.preventDefault(); $('#fc').classList.toggle('flip'); }
    });
    const q = new URLSearchParams(location.search).get('ch');
    if (q) sel.value = q;
    build();
  }

  document.addEventListener('DOMContentLoaded', () => {
    applySettings();
    reveal();
    initQuiz(document);
    initExamples(document);
    initTerms(document);
    initDone();
    initIndex();
    initExam();
    initCards();
  });
})();
