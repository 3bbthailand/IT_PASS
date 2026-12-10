/* Lesson animation engine: 14 declarative animation types.
   Each .anim element carries data-spec (JSON). Labels are {j: html, t: html}. */
(function () {
  'use strict';
  const PH = window.PH || {};
  const $ = (s, el) => (el || document).querySelector(s);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const lab = (L, small) => L ? `<span class="${small ? 'lab-s' : ''}"><span class="aj">${L.j || ''}</span><span class="at">${L.t || ''}</span></span>` : '';
  const ph = (k, rep) => {
    const p = PH[k] || { j: k, t: k };
    let j = p.j, t = p.t;
    if (rep) for (const [a, b] of Object.entries(rep)) { const bj = Array.isArray(b) ? b[0] : b, bt = Array.isArray(b) ? b[1] : b; j = j.split('{' + a + '}').join(bj); t = t.split('{' + a + '}').join(bt); }
    return { j, t };
  };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const COLORS = ['#ff9f43', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#60a5fa', '#fb7185'];

  const T = {};

  /* 1 flow */
  T.flow = (st, sp) => {
    const row = h('div', 'a-flow');
    const nodes = [];
    sp.steps.forEach((s, i) => {
      if (i) row.appendChild(h('div', 'a-arrow', '➜'));
      const n = h('div', 'a-node', `<span class="ic">${s.icon || '•'}</span>${lab(s.label, 1)}`);
      nodes.push(n); row.appendChild(n);
    });
    const dot = h('div', 'a-dot'); row.appendChild(dot);
    st.appendChild(row);
    const arrows = [...row.querySelectorAll('.a-arrow')];
    return {
      n: sp.steps.length,
      show(i) {
        nodes.forEach((n, k) => { n.classList.toggle('on', k === i); n.classList.toggle('past', k < i); });
        arrows.forEach((a, k) => a.classList.toggle('lit', k < i));
        const r = nodes[i].getBoundingClientRect(), R = row.getBoundingClientRect();
        dot.style.left = (r.left - R.left + r.width / 2 - 8) + 'px';
        dot.style.top = (r.top - R.top - 12) + 'px';
        return sp.steps[i];
      }
    };
  };

  /* 13 steps */
  T.steps = (st, sp) => {
    const g = h('div', 'a-steps');
    const nodes = sp.steps.map(s => { const n = h('div', 'a-node', `<span class="ic">${s.icon || '•'}</span>${lab(s.label, 1)}`); g.appendChild(n); return n; });
    st.appendChild(g);
    return { n: nodes.length, show(i) { nodes.forEach((n, k) => { n.classList.toggle('vis', k <= i); n.classList.toggle('on', k === i); }); return sp.steps[i]; } };
  };

  /* 2 cycle */
  T.cycle = (st, sp) => {
    const c = h('div', 'a-cycle');
    c.appendChild(h('div', 'ring'));
    const orb = h('div', 'orb'); c.appendChild(orb);
    c.appendChild(h('div', 'center', '🔄'));
    const n = sp.steps.length;
    const nodes = sp.steps.map((s, i) => {
      const a = -Math.PI / 2 + 2 * Math.PI * i / n;
      const e = h('div', 'a-node', `<span class="ic">${s.icon || '•'}</span>${lab(s.label, 1)}`);
      e.style.left = (50 + 35 * Math.cos(a)) + '%'; e.style.top = (50 + 35 * Math.sin(a)) + '%';
      c.appendChild(e); return e;
    });
    st.appendChild(c);
    let turns = 0, last = -1;
    return {
      n, show(i) {
        if (i < last) turns++;
        last = i;
        orb.style.transform = `rotate(${(turns * 360) + 360 * i / n}deg)`;
        nodes.forEach((e, k) => e.classList.toggle('on', k === i));
        return sp.steps[i];
      }
    };
  };

  /* 3 matrix */
  T.matrix = (st, sp) => {
    const m = h('div', 'a-matrix');
    const yl = h('div', 'ax ay', `<span>${lab(sp.y.hi, 1)}</span><span style="color:var(--sky)">${lab(sp.y.name, 1)}</span><span>${lab(sp.y.lo, 1)}</span>`);
    yl.style.gridRow = '1 / 3';
    m.appendChild(yl);
    const cells = sp.cells.map(c => h('div', 'cell', `<div class="ic">${c.icon || ''}</div>${lab(c.label, 1)}`));
    cells.forEach(c => m.appendChild(c));
    m.appendChild(h('div', ''));
    m.appendChild(h('div', 'ax', `<span>${lab(sp.x.lo, 1)}</span><span style="color:var(--sky)">${lab(sp.x.name, 1)}</span><span>${lab(sp.x.hi, 1)}</span>`)).style.gridColumn = '2 / 4';
    st.appendChild(m);
    return { n: 4, show(i) { cells.forEach((c, k) => { c.classList.toggle('vis', k <= i); c.classList.toggle('on', k === i); }); return sp.cells[i]; } };
  };

  /* SVG helpers */
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };

  /* 4 bars */
  T.bars = (st, sp) => {
    const W = 520, H = 250, L = 46, B = 30, TOP = 16, R = sp.cumulative ? 40 : 12;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg' });
    const items = sp.items, n = items.length;
    const max = Math.max(...items.map(x => x.value)) * 1.1 || 1;
    const total = items.reduce((a, b) => a + b.value, 0) || 1;
    const pw = W - L - R, ph_ = H - B - TOP, bw = pw / n * 0.62;
    svg.appendChild(sv('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'axis' }));
    svg.appendChild(sv('line', { x1: L, y1: TOP, x2: L, y2: H - B, class: 'axis' }));
    for (let g = 1; g <= 4; g++) {
      const y = H - B - ph_ * g / 4;
      svg.appendChild(sv('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'grid' }));
      const t = sv('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = Math.round(max * g / 4); svg.appendChild(t);
    }
    if (sp.unit) { const t = sv('text', { x: 4, y: 12 }); t.textContent = sp.unit; svg.appendChild(t); }
    const bars = items.map((it, i) => {
      const x = L + pw * (i + .5) / n - bw / 2;
      const r = sv('rect', { x, y: H - B, width: bw, height: 0, rx: 5, fill: COLORS[i % COLORS.length], class: 'bar' });
      svg.appendChild(r);
      const t = sv('text', { x: x + bw / 2, y: H - B + 16, 'text-anchor': 'middle' }); t.textContent = (i + 1); svg.appendChild(t);
      const v = sv('text', { x: x + bw / 2, y: H - B - 4, 'text-anchor': 'middle', opacity: 0 }); v.textContent = it.value; v.style.fill = '#fff'; svg.appendChild(v);
      return { r, v, x, h: ph_ * it.value / max };
    });
    let cum = null, pts = [];
    if (sp.cumulative) {
      let acc = 0;
      pts = items.map((it, i) => { acc += it.value; return [L + pw * (i + .5) / n, H - B - ph_ * acc / total]; });
      cum = sv('polyline', { points: '', fill: 'none', stroke: '#5eead4', 'stroke-width': 3 });
      svg.appendChild(cum);
      const t = sv('text', { x: W - R + 4, y: TOP + 8 }); t.textContent = '100%'; svg.appendChild(t);
    }
    const leg = h('div', 'xlab');
    leg.innerHTML = items.map((it, i) => `<div style="display:flex;gap:8px;align-items:center"><b style="color:${COLORS[i % COLORS.length]};min-width:18px">${i + 1}</b>${lab(it.label, 1)}</div>`).join('');
    st.appendChild(svg); st.appendChild(leg);
    leg.style.gridTemplateColumns = 'repeat(auto-fit,minmax(150px,1fr))';
    return {
      n, show(i) {
        bars.forEach((b, k) => {
          const hh = k <= i ? b.h : 0;
          b.r.setAttribute('height', hh); b.r.setAttribute('y', H - B - hh);
          b.v.setAttribute('y', H - B - hh - 5); b.v.setAttribute('opacity', k <= i ? 1 : 0);
          b.r.setAttribute('stroke', k === i ? '#fff' : 'none');
        });
        if (cum) cum.setAttribute('points', pts.slice(0, i + 1).map(p => p.join(',')).join(' '));
        return { label: items[i].label, note: { j: esc(items[i].value) + ' ' + esc(sp.unit || ''), t: esc(items[i].value) + ' ' + esc(sp.unit || '') } };
      }
    };
  };

  /* 5 lines */
  T.lines = (st, sp) => {
    const W = 520, H = 270, L = 40, B = 34, TOP = 14, R = 14;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg' });
    const xm = sp.x.max || 100, ym = sp.y.max || 100;
    const X = x => L + (W - L - R) * x / xm, Y = y => H - B - (H - B - TOP) * y / ym;
    for (let g = 1; g <= 4; g++) svg.appendChild(sv('line', { x1: L, y1: Y(ym * g / 4), x2: W - R, y2: Y(ym * g / 4), class: 'grid' }));
    svg.appendChild(sv('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'axis' }));
    svg.appendChild(sv('line', { x1: L, y1: TOP, x2: L, y2: H - B, class: 'axis' }));
    const paths = sp.series.map((s, i) => {
      const d = s.points.map((p, k) => (k ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1])).join(' ');
      const p = sv('path', { d, class: 'ser', stroke: COLORS[i % COLORS.length] });
      svg.appendChild(p); return p;
    });
    const marks = (sp.marks || []).map(m => {
      const g = sv('g', { class: 'mark', opacity: 0 });
      g.appendChild(sv('line', { x1: X(m.x), y1: Y(m.y), x2: X(m.x), y2: H - B, stroke: '#fff6', 'stroke-dasharray': '4 4' }));
      const c = sv('circle', { cx: X(m.x), cy: Y(m.y), r: 7, fill: '#fff', stroke: '#ff9f43', 'stroke-width': 4 });
      const an = sv('animate', { attributeName: 'r', values: '6;11;6', dur: '1.4s', repeatCount: 'indefinite' });
      c.appendChild(an); g.appendChild(c); svg.appendChild(g); return g;
    });
    const xn = sv('text', { x: W - R, y: H - 6, 'text-anchor': 'end' }); xn.textContent = '→'; svg.appendChild(xn);
    st.appendChild(svg);
    const legend = h('div', 'legend', sp.series.map((s, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${lab(s.name, 1)}</span>`).join('') +
      `<span style="color:var(--mut)">↔ ${lab(sp.x.name, 1)}</span><span style="color:var(--mut)">↕ ${lab(sp.y.name, 1)}</span>`);
    st.appendChild(legend);
    requestAnimationFrame(() => paths.forEach(p => { const L2 = p.getTotalLength ? p.getTotalLength() : 600; p.style.strokeDasharray = L2; p.style.strokeDashoffset = L2; p._len = L2; }));
    const n = sp.series.length + marks.length;
    return {
      n, show(i) {
        paths.forEach((p, k) => { p.style.strokeDashoffset = k <= i ? 0 : (p._len || 600); });
        marks.forEach((m, k) => m.setAttribute('opacity', i >= sp.series.length + k ? 1 : 0));
        if (i < sp.series.length) return { label: sp.series[i].name };
        return { label: sp.marks[i - sp.series.length].label };
      }
    };
  };

  /* 6 layers */
  T.layers = (st, sp) => {
    const box = h('div', 'a-layers');
    const ls = sp.layers.map(l => { const e = h('div', 'a-layer', `<span class="ic">${l.icon || ''}</span>${lab(l.label, 1)}`); box.appendChild(e); return e; });
    const pk = h('div', 'a-pk', '✉️'); box.appendChild(pk);
    st.appendChild(box);
    const k = ls.length, seq = [];
    for (let i = 0; i < k; i++) seq.push(i);
    for (let i = k - 2; i >= 0; i--) seq.push(i);
    return {
      n: seq.length, show(i) {
        const L = seq[i];
        ls.forEach((e, q) => e.classList.toggle('on', q === L));
        pk.style.top = (ls[L].offsetTop + ls[L].offsetHeight / 2 - 22) + 'px';
        pk.textContent = i < k ? '📨' : '📬';
        const s = sp.layers[L];
        return { label: s.label, note: s.note };
      }
    };
  };

  /* 7 stack / queue */
  T.stackqueue = (st, sp) => {
    const stack = sp.mode === 'stack';
    const wrap = h('div', 'a-sq');
    const tube = h('div', 'a-tube ' + (stack ? 'stack' : 'queue'));
    const info = h('div', 'side-l', stack ? lab(ph('lifo')) : lab(ph('fifo')));
    wrap.appendChild(tube); wrap.appendChild(info);
    st.appendChild(wrap);
    const items = sp.items, n = items.length;
    const boxes = items.map(x => { const b = h('div', 'a-box gone', esc(x)); tube.appendChild(b); return b; });
    const steps = [];
    for (let i = 0; i < n; i++) steps.push(['in', i]);
    for (let i = 0; i < n; i++) steps.push(['out', stack ? n - 1 - i : i]);
    const place = (cnt, outSet) => {
      // positions for items currently inside
      const inside = [];
      for (let i = 0; i < cnt; i++) if (!outSet.has(i)) inside.push(i);
      inside.forEach((idx, pos) => {
        const b = boxes[idx];
        b.classList.remove('gone');
        if (stack) { b.style.left = '13px'; b.style.top = (220 - 46 * (pos + 1)) + 'px'; }
        else { const W = tube.clientWidth; b.style.top = '14px'; b.style.left = (W - 112 - 110 * pos) + 'px'; }
      });
    };
    return {
      n: steps.length, show(i) {
        const outSet = new Set();
        let cnt = 0;
        for (let k = 0; k <= i; k++) { if (steps[k][0] === 'in') cnt++; else outSet.add(steps[k][1]); }
        boxes.forEach((b, idx) => {
          if (idx >= cnt) { b.classList.add('gone'); b.style.top = stack ? '-60px' : '14px'; b.style.left = stack ? '13px' : '-130px'; }
          else if (outSet.has(idx)) { b.classList.add('gone'); if (stack) { b.style.top = '-70px'; } else { b.style.left = (tube.clientWidth + 30) + 'px'; } }
        });
        place(cnt, outSet);
        const [op, idx] = steps[i];
        return { label: ph(op === 'in' ? (stack ? 'push' : 'enq') : (stack ? 'pop' : 'deq'), { x: esc(items[idx]) }) };
      }
    };
  };

  /* 8 tree */
  T.tree = (st, sp) => {
    const t = h('div', 'a-tree');
    const order = [];
    const levels = [];
    const walk = (node, d, grp) => {
      levels[d] = levels[d] || h('div', 'lvl');
      const el = h('div', 'a-node', `${node.icon ? `<span class="ic">${node.icon}</span>` : ''}${lab(node.label, 1)}`);
      grp.appendChild(el);
      order.push({ el, node, d });
      if (node.children && node.children.length) {
        const g = h('div', 'grp' + (d >= 0 ? ' sub' : ''));
        levels[d + 1] = levels[d + 1] || h('div', 'lvl');
        levels[d + 1].appendChild(g);
        node.children.forEach(c => walk(c, d + 1, g));
      }
    };
    const g0 = h('div', 'grp'); levels[0] = h('div', 'lvl'); levels[0].appendChild(g0);
    walk(sp.root, 0, g0);
    levels.forEach(l => t.appendChild(l));
    st.appendChild(t);
    const bfs = order.slice().sort((a, b) => a.d - b.d);
    return { n: bfs.length, show(i) { bfs.forEach((o, k) => { o.el.classList.toggle('vis', k <= i); o.el.classList.toggle('on', k === i); }); return { label: bfs[i].node.label }; } };
  };

  /* 9 binary */
  T.binary = (st, sp) => {
    const bits = sp.bits || 4;
    const w = h('div', 'a-bin');
    const row = h('div', 'a-bits');
    const lamps = [];
    for (let i = bits - 1; i >= 0; i--) {
      const b = h('div', 'a-bit', `<div class="lamp">0</div><div class="pv">${2 ** i}</div>`);
      row.appendChild(b); lamps.push({ el: b, v: 2 ** i });
    }
    w.appendChild(row);
    const nums = h('div', 'a-nums', `<div><small>${PH.dec ? PH.dec.t : 'decimal'}</small><b class="d">0</b></div><div><small>${PH.bin ? PH.bin.t : 'binary'}</small><b class="b">0</b></div><div><small>${PH.hex ? PH.hex.t : 'hex'}</small><b class="x">0</b></div>`);
    w.appendChild(nums);
    const sum = h('div', 'a-sum'); w.appendChild(sum);
    st.appendChild(w);
    return {
      n: sp.values.length, show(i) {
        const v = sp.values[i];
        const parts = [];
        lamps.forEach(l => { const on = (v & l.v) !== 0; l.el.classList.toggle('on', on); l.el.querySelector('.lamp').textContent = on ? 1 : 0; if (on) parts.push(l.v); });
        $('.d', nums).textContent = v;
        $('.b', nums).textContent = v.toString(2).padStart(bits, '0');
        $('.x', nums).textContent = v.toString(16).toUpperCase();
        sum.textContent = parts.length ? parts.join(' + ') + ' = ' + v : '0';
        const L = ph('binstep', { d: v, b: v.toString(2).padStart(bits, '0'), x: v.toString(16).toUpperCase() });
        return { label: L };
      }
    };
  };

  /* 10 venn */
  T.venn = (st, sp) => {
    const W = 420, H = 250;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg a-venn' });
    const uid = 'v' + Math.random().toString(36).slice(2, 8);
    const defs = sv('defs', {});
    const cA = sv('clipPath', { id: uid + 'a' }); cA.appendChild(sv('circle', { cx: 160, cy: 125, r: 90 }));
    const cB = sv('clipPath', { id: uid + 'b' }); cB.appendChild(sv('circle', { cx: 260, cy: 125, r: 90 }));
    defs.appendChild(cA); defs.appendChild(cB); svg.appendChild(defs);
    const U = sv('rect', { x: 8, y: 8, width: W - 16, height: H - 16, rx: 14, fill: 'transparent', stroke: '#39417a' });
    svg.appendChild(U);
    const fill = '#ff9f43';
    // regions: onlyA, onlyB, both, outside
    const mk = () => sv('g', { opacity: 0, style: 'transition:opacity .6s' });
    const gU = mk(); gU.appendChild(sv('rect', { x: 8, y: 8, width: W - 16, height: H - 16, rx: 14, fill })); svg.appendChild(gU);
    const gA = mk(); gA.appendChild(sv('circle', { cx: 160, cy: 125, r: 90, fill })); svg.appendChild(gA);
    const gB = mk(); gB.appendChild(sv('circle', { cx: 260, cy: 125, r: 90, fill })); svg.appendChild(gB);
    const gAB = mk(); const ab = sv('circle', { cx: 260, cy: 125, r: 90, fill: '#0d1129' }); ab.setAttribute('clip-path', `url(#${uid}a)`); gAB.appendChild(ab); svg.appendChild(gAB); // used to cut out intersection
    const gI = mk(); const ii = sv('circle', { cx: 260, cy: 125, r: 90, fill }); ii.setAttribute('clip-path', `url(#${uid}a)`); gI.appendChild(ii); svg.appendChild(gI);
    const gAcut = mk(); gAcut.appendChild(sv('circle', { cx: 160, cy: 125, r: 90, fill: '#0d1129' })); svg.appendChild(gAcut);
    const gBcut = mk(); gBcut.appendChild(sv('circle', { cx: 260, cy: 125, r: 90, fill: '#0d1129' })); svg.appendChild(gBcut);
    svg.appendChild(sv('circle', { cx: 160, cy: 125, r: 90, fill: 'none', stroke: '#38bdf8', 'stroke-width': 3 }));
    svg.appendChild(sv('circle', { cx: 260, cy: 125, r: 90, fill: 'none', stroke: '#f472b6', 'stroke-width': 3 }));
    const ta = sv('text', { x: 110, y: 60, style: 'font-size:22px;font-weight:900;fill:#38bdf8' }); ta.textContent = 'A'; svg.appendChild(ta);
    const tb = sv('text', { x: 300, y: 60, style: 'font-size:22px;font-weight:900;fill:#f472b6' }); tb.textContent = 'B'; svg.appendChild(tb);
    st.appendChild(svg);
    st.appendChild(h('div', 'legend', `<span><i style="background:#38bdf8"></i>A = ${lab(sp.a, 1)}</span><span><i style="background:#f472b6"></i>B = ${lab(sp.b, 1)}</span>`));
    const set = (o) => { [gU, gA, gB, gAB, gI, gAcut, gBcut].forEach(g => g.setAttribute('opacity', 0)); o.forEach(g => g.setAttribute('opacity', 1)); };
    // layer order: U, A, B, AB(cut), I, Acut, Bcut
    const OPS = {
      and: [gI], or: [gA, gB], xor: [gA, gB, gAB], not_a: [gU, gAcut], not_b: [gU, gBcut],
      a_minus_b: [gA, gAB], b_minus_a: [gB, gAB], nand: [gU, gAB], nor: [gU, gAcut, gBcut]
    };
    // a_minus_b: A minus intersection -> show A then cut intersection; b_minus_a: B minus intersection
    return {
      n: sp.ops.length, show(i) {
        const op = sp.ops[i];
        set(OPS[op] || []);
        return { label: ph('op_' + op) };
      }
    };
  };

  /* 11 gantt */
  T.gantt = (st, sp) => {
    const tasks = sp.tasks, n = tasks.length;
    const end = Math.max(...tasks.map(t => t.start + t.dur));
    const W = 560, rowH = 34, L = 150, TOP = 24, H = TOP + rowH * n + 26;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg a-gantt' });
    const X = v => L + (W - L - 16) * v / end;
    for (let d = 0; d <= end; d++) {
      svg.appendChild(sv('line', { x1: X(d), y1: TOP - 6, x2: X(d), y2: H - 22, class: 'grid' }));
      const t = sv('text', { x: X(d), y: H - 8, 'text-anchor': 'middle' }); t.textContent = d; svg.appendChild(t);
    }
    const crit = new Set(sp.critical || []);
    const bars = tasks.map((tk, i) => {
      const y = TOP + rowH * i;
      const nm = sv('text', { x: 8, y: y + 20, style: 'font-size:13px;fill:#e9ecf8;font-weight:700' }); nm.textContent = tk.id; svg.appendChild(nm);
      const r = sv('rect', { x: X(tk.start), y: y + 6, width: 0, height: rowH - 12, rx: 6, fill: COLORS[i % COLORS.length], style: 'transition:width .8s ease' });
      svg.appendChild(r);
      const d = sv('text', { x: X(tk.start) + 6, y: y + 22, style: 'font-size:11px;fill:#120a00;font-weight:800', opacity: 0 }); d.textContent = tk.dur; svg.appendChild(d);
      return { r, d, w: X(tk.start + tk.dur) - X(tk.start) };
    });
    st.appendChild(svg);
    st.appendChild(h('div', 'xlab', tasks.map((tk, i) => `<div style="display:flex;gap:8px;align-items:center"><b style="color:${COLORS[i % COLORS.length]};min-width:20px">${esc(tk.id)}</b>${lab(tk.label, 1)}</div>`).join(''))).style.gridTemplateColumns = 'repeat(auto-fit,minmax(170px,1fr))';
    return {
      n: n + (crit.size ? 1 : 0), show(i) {
        bars.forEach((b, k) => {
          b.r.setAttribute('width', k <= i ? b.w : 0); b.d.setAttribute('opacity', k <= i ? 1 : 0);
          const isC = i >= n && crit.has(tasks[k].id);
          b.r.setAttribute('stroke', isC ? '#fff' : 'none'); b.r.setAttribute('stroke-width', isC ? 3 : 0);
          b.r.style.filter = isC ? 'drop-shadow(0 0 6px #ff9f43)' : 'none';
          b.r.setAttribute('opacity', i >= n && !isC ? .35 : 1);
        });
        if (i < n) { const tk = tasks[i]; return { label: tk.label, note: ph('gstep', { s: tk.start, d: tk.dur, u: sp.unit ? [sp.unit.j, sp.unit.t] : '' }) }; }
        return { label: ph('critical', { p: [...crit].join(' → '), e: end, u: sp.unit ? [sp.unit.j, sp.unit.t] : '' }) };
      }
    };
  };

  /* 12 compare */
  T.compare = (st, sp) => {
    const w = h('div', 'a-cmp');
    const mk = (s, cls) => { const c = h('div', 'side-c ' + cls, `<div class="hd"><span class="ic">${s.icon || ''}</span>${lab(s.label)}</div>`); return c; };
    const l = mk(sp.left, 'l'), r = mk(sp.right, 'r');
    w.appendChild(l); w.appendChild(h('div', 'vs', 'VS')); w.appendChild(r);
    st.appendChild(w);
    const seq = [];
    const m = Math.max(sp.left.items.length, sp.right.items.length);
    for (let i = 0; i < m; i++) {
      if (sp.left.items[i]) { const e = h('div', 'it', lab(sp.left.items[i], 1)); l.appendChild(e); seq.push({ e, L: sp.left.items[i], side: sp.left.label }); }
      if (sp.right.items[i]) { const e = h('div', 'it', lab(sp.right.items[i], 1)); r.appendChild(e); seq.push({ e, L: sp.right.items[i], side: sp.right.label }); }
    }
    return { n: seq.length, show(i) { seq.forEach((s, k) => { s.e.classList.toggle('vis', k <= i); s.e.classList.toggle('on', k === i); }); return { label: seq[i].side, note: seq[i].L }; } };
  };

  /* 14 network */
  T.network = (st, sp) => {
    const box = h('div', 'a-net');
    const svg = sv('svg', { viewBox: '0 0 100 60', preserveAspectRatio: 'none' });
    box.appendChild(svg);
    const N = {};
    sp.nodes.forEach(n => {
      const e = h('div', 'a-node', `<span class="ic">${n.icon || '⬤'}</span>${lab(n.label, 1)}`);
      e.style.left = n.x + '%'; e.style.top = (n.y / 60 * 100) + '%';
      box.appendChild(e); N[n.id] = { n, e };
    });
    const E = {};
    (sp.edges || []).forEach(([a, b]) => {
      const ln = sv('line', { x1: N[a].n.x, y1: N[a].n.y, x2: N[b].n.x, y2: N[b].n.y });
      svg.appendChild(ln); E[a + '|' + b] = ln; E[b + '|' + a] = ln;
    });
    const pkt = h('div', 'pkt', '✉️'); pkt.style.opacity = 0; box.appendChild(pkt);
    st.appendChild(box);
    let timers = [];
    const go = (id) => { pkt.style.left = N[id].n.x + '%'; pkt.style.top = (N[id].n.y / 60 * 100) + '%'; };
    return {
      n: sp.paths.length,
      dur(i) { return 1300 + 1000 * sp.paths[i].route.length; },
      show(i) {
        timers.forEach(clearTimeout); timers = [];
        const p = sp.paths[i];
        Object.values(E).forEach(l => l.classList.remove('lit'));
        Object.values(N).forEach(o => o.e.classList.remove('on'));
        pkt.textContent = p.icon || '✉️';
        pkt.style.transition = 'none'; go(p.route[0]); pkt.style.opacity = 1;
        N[p.route[0]].e.classList.add('on');
        void pkt.offsetWidth; pkt.style.transition = '';
        p.route.slice(1).forEach((id, k) => {
          timers.push(setTimeout(() => {
            const prev = p.route[k];
            if (E[prev + '|' + id]) E[prev + '|' + id].classList.add('lit');
            go(id);
            timers.push(setTimeout(() => { N[id].e.classList.add('on'); }, 800));
          }, 500 + 1000 * k));
        });
        return { label: p.label };
      }
    };
  };

  /* ---------- controller ---------- */
  function mount(el) {
    let sp;
    try { sp = JSON.parse(el.getAttribute('data-spec')); } catch (e) { return; }
    const make = T[sp.type];
    if (!make) return;
    const stage = $('.stage', el), cap = $('.cap', el), dots = $('.dots', el);
    let inst;
    try { inst = make(stage, sp); } catch (e) { console.error('anim', sp.type, e); stage.textContent = '⚠'; return; }
    for (let i = 0; i < inst.n; i++) dots.appendChild(document.createElement('i'));
    let i = -1, timer = null, playing = false, visible = false;
    const btn = $('.pp', el);
    const render = (k) => {
      i = (k + inst.n) % inst.n;
      let info;
      try { info = inst.show(i) || {}; } catch (e) { console.error(e); info = {}; }
      cap.innerHTML = (info.label ? `<div class="jp">${info.label.j || ''}</div><div class="th">${info.label.t || ''}</div>` : '') +
        (info.note ? `<div class="jp" style="color:var(--mut);font-size:.92em">${info.note.j || ''}</div><div class="th" style="font-size:.85em">${info.note.t || ''}</div>` : '');
      [...dots.children].forEach((d, q) => d.classList.toggle('on', q === i));
    };
    const tick = () => {
      clearTimeout(timer);
      if (!playing) return;
      render(i + 1);
      const d = inst.dur ? inst.dur(i) : 2600;
      timer = setTimeout(tick, i === inst.n - 1 ? d + 1600 : d);
    };
    const play = () => { if (playing) return; playing = true; btn.textContent = '⏸'; tick(); };
    const pause = () => { playing = false; btn.textContent = '▶'; clearTimeout(timer); };
    btn.onclick = () => (playing ? pause() : play());
    $('.rp', el).onclick = () => { pause(); i = -1; play(); };
    $('.pv', el).onclick = () => { pause(); render(i - 1); };
    $('.nx', el).onclick = () => { pause(); render(i + 1); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { render(0); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      visible = e.isIntersecting;
      if (visible && !el._started) { el._started = true; play(); }
      else if (!visible && playing) { pause(); el._autoPaused = true; }
      else if (visible && el._autoPaused) { el._autoPaused = false; play(); }
    }), { threshold: .35 });
    io.observe(el);
  }
  window.mountAnims = () => document.querySelectorAll('.anim[data-spec]').forEach(mount);
  document.addEventListener('DOMContentLoaded', window.mountAnims);
})();
