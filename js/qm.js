/* The Quine-McCluskey screens: tables that build up step by step, the chart, and a pad to work on. */
(function (root) {
  'use strict';
  const K = root.KM, esc = root.KD.esc;
  const SIZE = ['Cells', 'Pairs', 'Fours', 'Eights', 'Sixteens', '32s', '64s'];
  const key = K.cubeKey, dash = s => s.replace(/-/g, '–');
  const caseOf = (table, form) => form === 'pos' ? 'pos' : table.includes(2) ? 'with' : 'without';
  const CASES = { without: 'Without don\'t cares', with: 'With don\'t cares', pos: 'POS' };

  const steps = q => [['group', 'Group'], ...q.cols.slice(1).map((_, k) => ['col' + (k + 1), SIZE[k + 1]]), ['chart', 'Chart'], ['answer', 'Answer']];
  const answer = (q, names) => K.answerText(q.res, q.n, names, q.form);

  /* Columns up to `upto`. Ticks show once the next column has been made. */
  function columns(q, upto, o) {
    o = o || {}; const last = q.cols.length - 1, cols = o.cols || q.cols;
    return `<div class="qcols">${cols.slice(0, upto + 1).map((col, k) => {
      let g = -1; const seen = k < upto || (upto === last && !o.cols) || o.ticks;
      return `<section class="qcol"><h4>${SIZE[k]}</h4><table>${k ? '' : `<tr><th>1s</th><th>Cell</th><th>Binary</th><th></th></tr>`}${col.map((r, i) => {
        const nw = r.g !== g; g = r.g; const mark = r.used ? (seen ? '<b class="tk" aria-label="joined">✓</b>' : '') : seen && !o.cols ? `<b class="pi">${r.name}</b>` : '';
        const cls = [nw && i ? 'cut' : '', seen && !r.used && !o.cols ? 'prime' : '', o.sel === k + ':' + i ? 'sel' : '', o.tip && o.tip.includes(k + ':' + i) ? 'tipped' : '', o.fresh === key(r) ? 'fresh' : ''].filter(Boolean).join(' ');
        return `<tr class="${cls}" data-row="${k}:${i}" ${o.tap ? 'tabindex="0" role="button"' : ''}>${k ? '' : `<td class="g">${nw ? r.g : ''}</td>`}<td>${r.cells.join(',')}${r.dc ? '<sup>X</sup>' : ''}</td><td class="pt">${dash(K.pattern(r, q.n))}</td><td>${mark}</td></tr>`;
      }).join('')}</table></section>`;
    }).join('')}</div>`;
  }

  /* The prime implicant chart: one row for each row without a tick, one column for each cell to cover. */
  function chart(q, names, o) {
    o = o || {}; const rows = q.chart, only = c => rows.filter(p => p.marks.includes(c)).length === 1, on = o.pick ? new Set(o.pick) : new Set(rows.filter(p => o.all ? p.chosen : p.essential).map(key));
    const got = new Set(rows.filter(p => on.has(key(p))).flatMap(p => p.marks));
    return `<div class="qchart"><table><tr><th></th><th>Term</th>${q.ones.map(c => `<th class="${got.has(c) ? 'got' : ''}">${c}</th>`).join('')}</tr>${rows.map(p => `<tr class="${on.has(key(p)) ? 'on' : ''} ${o.tip === key(p) ? 'tipped' : ''}" data-pi="${key(p)}" ${o.tap ? `tabindex="0" role="button" aria-pressed="${on.has(key(p))}"` : ''}><th>${p.name}</th><td class="tm">${K.termText(p, q.n, names, q.form)}<small>${dash(K.pattern(p, q.n))}</small></td>${q.ones.map(c => `<td class="${p.marks.includes(c) ? 'x' : ''} ${p.marks.includes(c) && only(c) && !o.quiet ? 'one' : ''}">${p.marks.includes(c) ? '×' : ''}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }

  function caption(q, step, names) {
    const w = q.form === 'pos' ? '0' : '1', nx = q.xs.length;
    if (step === 'group') return `Write each ${w}${nx ? ' and each X' : ''} in binary. Sort the rows by how many 1s they have.${nx ? ' The Xs join in here, because they can make bigger groups.' : q.form === 'pos' ? ' For POS we use the 0s.' : ''}`;
    if (step === 'chart') return `Rows with no tick are the prime implicants. A column with a single × (circled) makes that row essential.${nx ? ' The Xs have no column, because they never need covering.' : ''}`;
    if (step === 'answer') return q.form === 'pos' ? 'Read each chosen row the opposite way: 0 is the plain letter, and 1 gets the \' mark.' : 'Read each chosen row: 1 is the plain letter, 0 gets the \' mark, and a dash is left out.';
    const k = +step.slice(3), done = k === q.cols.length - 1;
    return `Join two rows from ${k === 1 ? 'neighbouring groups' : 'the last column'} that differ in one bit. Put a dash there and tick both.${done ? ' Nothing more joins, so rows with no tick get a P: they are prime implicants.' : ''}`;
  }
  function answerView(q, names) {
    const f = q.form, list = q.res.best.map(b => q.pis.find(p => key(p) === key(b))), t = p => K.termText(p, q.n, names, f);
    return `<div class="qans">${list.map(p => `<div><b>${p.name}</b><code>${dash(K.pattern(p, q.n))}</code><span>${p.essential ? `essential, the only row for ${p.marks.filter(c => q.chart.filter(z => z.marks.includes(c)).length === 1).slice(0, 4).join(', ')}` : 'chosen to cover what is left'}</span><code class="t">${t(p)}</code></div>`).join('')}${q.sums.length ? `<p>The essential rows leave ${q.left.length > 1 ? 'cells' : 'cell'} ${q.left.join(', ')}. Petrick's method: ${q.sums.length < 7 ? `<code>${q.sums.map(s => '(' + s.join(' + ') + ')').join('')}</code>` : 'multiply out the choices'}, then take the shortest.${q.res.answers.length > 1 ? ` ${q.res.answers.length}${q.res.more ? ' or more' : ''} answers are equally short.` : ''}</p>` : ''}<p class="fin"><code>F = ${answer(q, names)}</code></p></div>`;
  }
  /* One step, as HTML. */
  function body(q, step, names) {
    if (!q.ones.length) return `<p class="qnone">There are no ${q.form === 'pos' ? '0s' : '1s'} to group, so the answer is simply ${q.form === 'pos' ? 1 : 0}.</p>`;
    return step === 'group' ? columns(q, 0) : step === 'chart' ? chart(q, names) : step === 'answer' ? answerView(q, names) : columns(q, Math.min(+step.slice(3), q.cols.length - 1));
  }

  /* A walk through all the steps, with Back and Next. */
  function walk(host, o) {
    let q, at = o.step || 'group';
    const list = () => q.ones.length ? steps(q) : [['answer', 'Answer']];
    function draw() {
      const S = list(); if (!S.some(s => s[0] === at)) at = S[/^col/.test(at) ? S.length - 3 : 0][0] || S[0][0]; const i = S.findIndex(s => s[0] === at);
      host.innerHTML = `<div class="qm ${o.plain ? 'plain' : ''}"><div class="qhead"><div class="seg" role="group" aria-label="QM steps">${S.map(s => `<button type="button" data-q="${s[0]}" aria-pressed="${s[0] === at}">${s[1]}</button>`).join('')}</div></div><p class="qcap">${q.ones.length ? caption(q, at, o.names) : ''}</p><div class="qbody" tabindex="0">${body(q, at, o.names)}</div>${o.bare ? '' : `<div class="qnav2"><button class="btn" type="button" data-go2="-1" ${i ? '' : 'disabled'}>Back</button><span class="mute small">${i + 1} of ${S.length}</span><button class="btn main" type="button" data-go2="1" ${i < S.length - 1 ? '' : 'disabled'}>Next step</button></div>`}</div>`;
      const c = host.querySelector('.qcols'); if (c) c.scrollLeft = c.scrollWidth; const b = host.querySelector('.qbody'); if (b) b.scrollLeft = /^col/.test(at) ? b.scrollWidth : 0;
      const pr = host.querySelector('.qhead [aria-pressed=true]'); pr && pr.scrollIntoView && pr.parentNode.scrollTo({ left: pr.offsetLeft - 60 });
    }
    host.onclick = e => {
      const s = e.target.closest('[data-q]'), g = e.target.closest('[data-go2]'), r = e.target.closest('[data-row]');
      if (s) { at = s.dataset.q; o.onStep && o.onStep(at); draw(); }
      if (g) { const S = list(); at = S[S.findIndex(x => x[0] === at) + +g.dataset.go2][0]; o.onStep && o.onStep(at); draw(); }
      if (r) trace(host, q, r.dataset.row);
    };
    const api = { update(p) { Object.assign(o, p); q = K.qm(o.table, o.n, o.form); draw(); }, destroy() { host.onclick = null; }, pause() {}, redo() {} };
    api.update({}); return api;
  }
  /* Tap a joined row to see the two rows it came from. */
  function trace(host, q, id) {
    const [k, i] = id.split(':').map(Number), r = q.cols[k][i], was = host.querySelector('.sel'), again = was && was.dataset.row === id;
    host.querySelectorAll('.sel,.src').forEach(x => x.classList.remove('sel', 'src')); if (again) return;
    host.querySelector(`[data-row="${id}"]`).classList.add('sel'); r.from.flat().forEach(j => { const x = host.querySelector(`[data-row="${k - 1}:${j}"]`); x && x.classList.add('src'); });
  }

  /* ---------- Working it out by hand ----------
     state: {found: [rows made], pick: [chart rows], at: 'join' | 'chart'} */
  function pad(host, o) {
    const n = o.n, names = o.names || K.LETTERS.slice(0, n), q = K.qm(o.table, n, o.form), st = Object.assign({ found: [], pick: [], at: 'join' }, o.state), all = q.cols.slice(1).flat(), w = o.form === 'pos' ? '0' : '1';
    // The checker works on 1s, so for POS the table is turned round.
    const flip = o.form === 'pos' ? o.table.map(v => v === 2 ? 2 : 1 - v) : o.table;
    let sel = null, tip = null, fresh = null, note = '';
    const cols = () => { const f = new Set(st.found), out = [q.cols[0].map(r => Object.assign({}, r))]; q.cols.slice(1).forEach(c => { const h = c.filter(r => f.has(key(r))).map(r => Object.assign({}, r)); if (h.length) out.push(h); }); out.forEach((c, k) => c.forEach(r => { r.used = !!(out[k + 1] || []).some(z => (z.care & r.care) === z.care && (r.val & z.care) === z.val); })); return out; };
    const missing = () => all.filter(r => !st.found.includes(key(r)));
    const save = () => o.change && o.change(st);
    function draw() {
      const C = cols(), join = st.at === 'join', m = missing().length;
      host.innerHTML = `<div class="qm work ${o.noHead ? 'nohead' : ''}"><div class="qhead"><div class="seg" role="group" aria-label="Step"><button type="button" data-w="join" aria-pressed="${join}">1. Join</button><button type="button" data-w="chart" aria-pressed="${!join}">2. Pick</button></div></div><p class="qcap">${note || (join ? `These are the ${w}s${q.xs.length ? ' and Xs' : ''}. Tap two rows that differ in one bit to join them.` : 'Tap the fewest rows that cover every column.')}</p><div class="qbody">${join ? columns(q, C.length - 1, { cols: C, ticks: true, tap: true, sel, tip, fresh }) : chart(q, names, { tap: true, pick: st.pick, tip, quiet: true })}</div><div class="row padbar">${join ? `${m ? `<button class="btn" type="button" data-w="fill">${KI.ic('wand')}Join all</button>` : ''}${m ? '' : `<button class="btn" type="button" data-w="chart">${KI.ic('table')}To the chart</button>`}<button class="rnd" type="button" data-w="undo" aria-label="Undo" title="Undo" ${st.found.length ? '' : 'hidden'}>${KI.ic('undo')}</button>` : `<button class="btn" type="button" data-w="none" ${st.pick.length ? '' : 'hidden'}>${KI.ic('trash')}Clear</button>`}</div></div>`;
      const b = host.querySelector('.qbody'), t = host.querySelector('.tipped') || host.querySelector('.fresh'); if (t && b) { const x = t.getBoundingClientRect(), y = b.getBoundingClientRect(); b.scrollBy(x.right > y.right ? x.right - y.right + 12 : x.left < y.left ? x.left - y.left - 12 : 0, x.bottom > y.bottom ? x.bottom - y.bottom + 12 : x.top < y.top ? x.top - y.top - 12 : 0); }
      note = ''; fresh = null;
    }
    function keep(f) { const b = host.querySelector('.qbody'), p = b ? [b.scrollLeft, b.scrollTop] : [0, 0]; f(); const c = host.querySelector('.qbody'); if (c && !tip) c.scrollTo(p[0], p[1]); }
    function tapRow(id) {
      if (sel === null) { sel = id; tip = null; return keep(draw); } if (sel === id) { sel = null; return keep(draw); }
      const [k, i] = sel.split(':').map(Number), [k2, j] = id.split(':').map(Number), C = cols(); if (k !== k2) { sel = id; return keep(draw); }
      const a = C[k][i], b = C[k][j], d = K.pop(a.val ^ b.val); sel = null; tip = null;
      if (a.care !== b.care) note = '<b>Those dashes are in different places, so they cannot join.</b>';
      else if (d !== 1) note = `<b>${d} bits differ. Two rows join only when one bit differs.</b>`;
      else { const care = a.care & ~(a.val ^ b.val), id2 = care + ':' + (a.val & b.val); if (st.found.includes(id2)) note = '<b>You already have that row.</b>'; else { st.found.push(id2); fresh = id2; note = `Joined: <code>${dash(K.pattern({ care, val: a.val & b.val }, n))}</code>`; } }
      save(); keep(draw);
    }
    const goChart = () => { const m = missing().length; if (m && !o.loose) { note = `<b>${m} more ${m === 1 ? 'row' : 'rows'} can still be made.</b> Look for rows with one different bit.`; return keep(draw); } st.at = 'chart'; if (m) st.short = m; sel = tip = null; save(); o.onChart && o.onChart(); draw(); };
    host.onclick = e => {
      if (o.locked && o.locked()) return; const r = e.target.closest('[data-row]'), p = e.target.closest('[data-pi]'), a = e.target.closest('[data-w]');
      if (r) return tapRow(r.dataset.row);
      if (p) { const k = p.dataset.pi, i = st.pick.indexOf(k); i < 0 ? st.pick.push(k) : st.pick.splice(i, 1); tip = null; save(); return keep(draw); }
      if (!a) return; const v = a.dataset.w;
      if (v === 'chart') return goChart();
      if (v === 'join') { st.at = 'join'; } if (v === 'none') st.pick = []; if (v === 'fill') { st.found = all.map(key); note = 'All rows are joined. Rows with no tick are the prime implicants.'; } if (v === 'undo') st.found.pop();
      sel = tip = null; save(); draw();
    };
    host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-row],[data-pi]')) { e.preventDefault(); const a = e.target.dataset.row !== undefined ? `[data-row="${e.target.dataset.row}"]` : `[data-pi="${e.target.dataset.pi}"]`; e.target.click(); const t = host.querySelector(a); t && t.focus({ preventScroll: true }); } };
    const cubes = () => st.pick.map(k => q.pis.find(p => key(p) === k)).filter(Boolean);
    draw();
    return {
      state: st, q, pending: 0, get groups() { return cubes().map(p => p.cells); },
      check() {
        if (st.at === 'join') { const m = missing().length; return { ok: false, type: 'qjoin', msg: m ? `Not finished: ${m} more ${m === 1 ? 'row' : 'rows'} can still be made.` : 'All rows are joined. Now go to the chart and pick.' }; }
        const c = K.check(cubes().map(p => p.cells), flip, n, q.res); if (c.ok) return c;
        return Object.assign(c, { msg: c.type === 'uncovered' ? `Cell ${c.cell} is not covered yet.` : c.type === 'extra' ? `${cubes()[c.group].name} is not needed: its cells are already covered.` : 'This covers everything, but fewer rows or letters are enough.' });
      },
      /* For the guide: how many rows are missing, two rows that can still be joined, and the rows picked so far. */
      left: () => missing().length, picked: cubes,
      nextJoin() { const C = cols(); let best = [], near = 1e9; for (const m of missing()) { const k = Math.log2(m.cells.length) - 1; if (!C[k]) continue; for (const pr of m.from) { const at = pr.map(i => C[k].findIndex(z => key(z) === key(q.cols[k][i]))), d = Math.abs(at[0] - at[1]) + k / 9; if (!at.includes(-1) && d < near) { near = d; best = at.map(i => k + ':' + i); } } } return best; },
      flag() {}, solve() { st.found = all.map(key); st.at = 'chart'; st.pick = q.res.best.map(key); sel = tip = null; save(); draw(); },
      text: () => K.answerText({ constant: null, best: cubes() }, n, names, o.form),
      /* Dotted outline on the next two rows to join, or on the next chart row to pick. */
      hint() {
        sel = null;
        if (st.at === 'join') { const C = cols(), m = missing().find(r => { const k = Math.log2(r.cells.length) - 1; return C[k] && r.from.some(([a, b]) => [a, b].every(i => C[k].some(z => key(z) === key(q.cols[k][i])))); }); if (!m) { note = 'Every row is joined. Go to the chart.'; draw(); return true; } const k = Math.log2(m.cells.length) - 1, pr = m.from.find(([a, b]) => [a, b].every(i => C[k].some(z => key(z) === key(q.cols[k][i])))); tip = pr.map(i => k + ':' + C[k].findIndex(z => key(z) === key(q.cols[k][i]))); draw(); return true; }
        const lists = q.res.answers.map(a => a.map(key)), hits = a => a.filter(x => st.pick.includes(x)).length, best = lists.reduce((x, y) => hits(y) > hits(x) ? y : x), nx = best.find(x => !st.pick.includes(x)); if (!nx) return false; tip = nx; draw(); return true;
      },
      progress: () => all.length ? 1 - missing().length / all.length : 1
    };
  }

  root.KQ = { caption, SIZE, CASES, caseOf, steps, answer, body, walk, pad, dash, columns, chart };
})(self);
