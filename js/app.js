/* Screens and navigation. */
(function () {
  'use strict';
  const K = KM, D = KD, L = KL, Q = KQ, esc = D.esc;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const main = $('#main'), dlg = $('#dlg'), KEY = 'kmap-studio';
  const App = self.KApp = {
    save: null,       // a page that embeds the app may supply its own download function
    install: null     // and its own install function
  };

  /* ---------- Saved data ---------- */
  const start = () => Object.assign(L.blank(), {
    method: 'kmap', course: { open: 'signals', done: {} }, lab: { seen: {}, done: {}, free: null, now: null, test: null }, dq: { kase: null, n: 4 },
    settings: { swap: false, reverse: false, calm: false, view: '3d', theme: 'auto' }, exam: null,
    solve: { n: 4, names: ['A', 'B', 'C', 'D'], table: K.listTable('0,2,5,7,8,10,13,14', '3,11,15', 4, 1), form: 'sop', input: 'ask', kind: 'm', tab: 'circuit', style: { verilog: 'flow', vhdl: 'flow' }, module: 'kmap', out: '', mode: 'solve', expr: '' }
  });
  let S = start();
  function load(o) { const b = start(); if (o && o.v === 1) { S = Object.assign(b, o); S.settings = Object.assign(start().settings, o.settings); S.solve = Object.assign(start().solve, o.solve); } else S = b; if (S.solve.table.length !== 1 << S.solve.n) S.solve = start().solve; }
  try { load(JSON.parse(localStorage.getItem(KEY))); } catch (_) { S = start(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { /* private mode: the app still works */ } }
  const calm = () => document.documentElement.classList.toggle('calm', S.settings.calm); calm();
  /* Light, dark, or the same as the device. */
  const sysDark = matchMedia('(prefers-color-scheme:dark)');
  let themed = false;
  const theme = () => {
    const root = document.documentElement, t = S.settings.theme, was = root.dataset.theme;
    if (t === 'light' || t === 'dark') { root.dataset.theme = t; themed = true; } else if (themed) { delete root.dataset.theme; themed = false; }
    const m = $('meta[name=theme-color]'); if (m) m.content = t === 'dark' || (t !== 'light' && sysDark.matches) ? '#0a1120' : '#13203c';
    if (was !== root.dataset.theme) dispatchEvent(new Event('themechange'));
  };
  theme(); sysDark.addEventListener('change', theme);

  /* Phones: one flag for the narrow layout, and one for when the on-screen keyboard is open. */
  const phone = matchMedia('(max-width:759px)'), short = matchMedia('(min-width:1180px) and (max-height:780px)');
  { let w = 0, tall = 0; const size = () => { if (innerWidth !== w) { w = innerWidth; tall = 0; } tall = Math.max(tall, innerHeight); const a = document.activeElement; document.documentElement.classList.toggle('kb', phone.matches && tall - innerHeight > 130 && !!a && /INPUT|TEXTAREA/.test(a.tagName)); }; size(); addEventListener('resize', size); }

  /* ---------- Small tools ---------- */
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  function copy(text, what) {
    const done = () => toast(what + ' copied');
    const old = () => { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; (dlg.open ? dlg : document.body).append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* blocked */ } t.remove(); ok ? done() : toast('Copy is blocked here. Select the text instead.'); };
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(done, old) : old();
  }
  async function saveFile(name, data) {
    if (App.save) return App.save(name, data);
    const b = data instanceof Blob ? data : new Blob([data], { type: 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(name + ' saved');
  }
  const { ic, sign } = KI;
  /* A tool: an icon with a short name under it. A round one has the icon alone. */
  const tool = (at, icon, name, more) => `<button type="button" class="tool" ${at} ${more || ''}>${ic(icon)}<span>${name}</span></button>`;
  const round = (at, icon, name, more) => `<button type="button" class="rnd" ${at} aria-label="${name}" title="${name}" ${more || ''}>${ic(icon)}</button>`;
  const seg = (name, list, val, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, t]) => `<button type="button" data-act="${name}" data-v="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
  const X = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const layoutOpts = () => ({ swap: S.settings.swap, reverse: S.settings.reverse });
  const niceDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
  const today = () => L.day();

  function openDialog(title, html, opts) {
    opts = opts || {}; if (dlg.open) dlg.close();
    dlg.className = opts.wide ? 'wide' : ''; dlg.innerHTML = `<div class="dl"><header><h2 id="dlgt">${title}</h2><button class="icon" type="button" data-close aria-label="Close">${X}</button></header>${html}</div>`;
    dlg.showModal(); dlg.onclose = () => { dlg.onclose = null; opts.done && opts.done(); };
    dlg.onclick = e => { if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close(); const b = e.target.closest('[data-do]'); if (b && opts.on) opts.on(b.dataset.do, b); };
    dlg.onchange = opts.change || null;
  }

  /* ---------- 3D loading: the flat map shows first, then 3D takes over ---------- */
  let sceneMod, sceneBad = false; const live = new Set();
  const hasGL = (() => { let r; return () => { if (r === undefined) { try { const c = document.createElement('canvas'); r = !!(c.getContext('webgl2')); } catch (_) { r = false; } } return r; }; })();
  const scene = () => sceneMod || (sceneMod = (document.fonts ? Promise.all(['600 40px "IBM Plex Mono"', '400 40px "IBM Plex Mono"'].map(f => document.fonts.load(f))).catch(() => 0) : Promise.resolve()).then(() => import('./scene.js')).catch(e => { sceneBad = true; throw e; }));
  const stageMod = () => scene().then(() => import('./stage.js'));
  const want3d = () => S.settings.view === '3d' && !sceneBad && hasGL();

  /* A map in the page. Shows 3D or flat, with a switch. */
  function mountMap(host, opts) {
    let o = opts, b = null, dead = false, asked = 0;
    host.innerHTML = `<div class="mapbox${o.n > 4 ? ' big' : ''}"><div class="stage"></div><div class="mapbar"></div></div>`;
    const frame = host.closest('[data-fig],[data-m],[data-pad],[data-f]'); if (frame) frame.classList.add('fit', 'tall');
    const stage = $('.stage', host), bar = $('.mapbar', host), full = () => Object.assign({ layout: layoutOpts() }, o);
    const flat = () => { const f = document.activeElement && stage.contains(document.activeElement) ? document.activeElement.dataset.pos : null; stage.innerHTML = D.flatMap(full()); if (f) { $$('[data-pos]', stage).forEach(c => { c.tabIndex = c.dataset.pos === f ? 0 : -1; }); const c = $(`[data-pos="${f}"]`, stage); c && c.focus(); } };
    const drop = () => { if (b) { b.destroy(); b = null; } };
    async function show() {
      drop(); flat(); tools(); if (!want3d()) return; const me = ++asked;
      try { const m = await scene(); if (dead || me !== asked || !want3d()) return; live.forEach(q => q !== api && q.pause()); stage.innerHTML = ''; b = m.board(stage, full()); tools(); } catch (_) { sceneBad = true; drop(); flat(); tools(); }
    }
    function tools() {
const v3 = S.settings.view === '3d'; bar.innerHTML = (hasGL() && !sceneBad ? round(`data-act="view" data-v="${v3 ? 'flat' : '3d'}"`, v3 ? 'flat' : 'cube', v3 ? 'Show it flat' : 'Show it in 3D') : '') + (b ? round('data-m="reset"', 'reset', 'Reset the view') : '') + (b && o.n > 4 ? round('data-m="stack"', 'layers', b.stacked ? 'Lay the maps side by side' : 'Stack the maps') : '');
    }
    host.onclick = e => {
      const c = e.target.closest('[data-cell]'); if (c && o.tap) return o.tap(+c.dataset.cell);
      const v = e.target.closest('[data-act=view]'); if (v) { e.stopPropagation(); S.settings.view = v.dataset.v; save(); return show(); }
      const m = e.target.closest('[data-m]'); if (m && b) { if (m.dataset.m === 'stack') { b.stack(); tools(); } else b[m.dataset.m](); }
    };
    host.onkeydown = e => {
      const c = e.target.closest && e.target.closest('[data-pos]'); if (!c) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return o.tap(+c.dataset.cell); }
      const d = { ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0], ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1], PageDown: [1, 0, 0], PageUp: [-1, 0, 0] }[e.key]; if (!d) return; e.preventDefault();
      const g = D.layoutFor(full()), p = c.dataset.pos.split(',').map(Number), mod = [g.maps.length, g.rows.length, g.cols.length].map((q, i) => (p[i] + d[i] + q) % q);
      $$('[data-pos]', stage).forEach(q => { q.tabIndex = -1; }); const t = $(`[data-pos="${mod.join()}"]`, stage); t.tabIndex = 0; t.focus();
    };
    const api = {
      update(p) { const n = o.n; o = Object.assign({}, o, p); if (b) b.update(full()); else flat(); if (n !== o.n) { $('.mapbox', host).classList.toggle('big', o.n > 4); tools(); } }, redo: show,
      say(t) { let l = $('.sr', host); if (!l) { l = document.createElement('p'); l.className = 'sr'; l.setAttribute('aria-live', 'polite'); host.append(l); } l.textContent = t; },
      pause() { asked++; if (b) { drop(); flat(); tools(); } }, destroy() { dead = true; drop(); live.delete(api); }
    };
    live.add(api); show(); return api;
  }

  function mountFold(host, o) {
    o = Object.assign({ n: 4, t: 0 }, o); const last = o.n === 4 ? 3 : 2, names = ['Truth table', 'Flat map', 'Tube', 'Ring'].slice(0, last + 1); let f = null, dead = false, t = o.t;
    host.innerHTML = `<div class="foldbox"><div class="stage"></div><div class="foldctl"><input type="range" min="0" max="${last}" step="0.01" value="${t}" aria-label="Fold the map"><div class="stops s${last + 1}">${names.map((q, i) => `<button type="button" data-t="${i}">${q}</button>`).join('')}</div><p class="small foldnote"></p></div></div>`;
    const inp = $('input', host), notes = ['Each row of the truth table is one cell.', 'Each row flies to its cell. The last two columns swap, so neighbours differ in one bit.', 'The left and right edges join. Cells 0 and 2 now sit side by side.', 'The top and bottom join too. The corners 0, 2, 8 and 10 meet at one point.'];
    const mark = () => { inp.value = t; const i = Math.round(t); $$('[data-t]', host).forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === i)); $('.foldnote', host).textContent = notes[i]; }; mark();
    inp.oninput = () => { t = +inp.value; f && (f.stop(), f.set(t)); mark(); };
    host.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { const v = +b.dataset.t, d = Math.abs(v - t); if (f) f.to(v, 1100 * d, q => { t = q; mark(); }); else { t = v; mark(); } } };
    const stage = $('.stage', host), none = () => { $('.foldbox', host).innerHTML = '<p>The folding map needs WebGL, which this browser does not offer. On paper: roll the map so its left and right edges touch, then bend the tube so its ends meet.</p>'; };
    if (hasGL() && !sceneBad) scene().then(m => { if (dead) return; live.forEach(q => q !== api && q.pause()); f = m.fold(stage, { n: o.n, t, cap: o.cap }); if (o.play) f.to(last, 2600 * last, q => { t = q; mark(); }); }).catch(none); else none();
    const api = { pause() { if (f) { f.destroy(); f = null; } }, redo() { if (!f && !dead) scene().then(m => { f = m.fold(stage, { n: o.n, t, cap: o.cap }); }).catch(none); }, destroy() { dead = true; if (f) f.destroy(); live.delete(api); } }; live.add(api); return api;
  }
  function foldDialog(n) { let f; const held = [...live]; openDialog('Why the edges touch', '<div id="fd"></div>', { wide: true, done: () => { f && f.destroy(); held.forEach(m => live.has(m) && m.redo()); } }); f = mountFold($('#fd'), { n: n || 4, t: 1 }); }

  /* ---------- Drawing groups by hand ---------- */
  function mountPad(host, o) {
    const n = o.n, names = o.names || K.LETTERS.slice(0, n); let groups = (o.groups || []).map(g => g.slice()), sel = [], bad = null, hl = null, tip = null, run = 0;
    host.innerHTML = `<div class="pad"><div data-map></div><div class="row padbar"><button class="btn main" type="button" data-p="add"></button>${round('data-p="undo"', 'undo', 'Undo')}<span class="mute small" data-count></span></div><div class="chips" data-list></div></div>`;
    const lock = o.groups ? o.groups.length : 0;
    const view = () => ({ groups: groups.map((c, i) => ({ cells: c, color: i })), sel, hl, bad: bad || [], hint: tip, hintRun: run });
    const map = mountMap($('[data-map]', host), Object.assign({ n, names, table: o.table, tap: c => { if (o.locked && o.locked()) return; bad = null; hl = null; sel = sel.includes(c) ? sel.filter(x => x !== c) : [...sel, c]; draw(); } }, view()));
    const name = g => { const c = K.cellsToCube(g, n); return c ? K.termText(c, n, names) : 'not a block'; };
    const same = (a, b) => a.length === b.length && a.every(c => b.includes(c));
    function draw() {
      if (tip && groups.some(g => same(g, tip))) tip = null;      // that group is drawn now
      map.update(view()); const add = $('[data-p=add]', host); add.hidden = !sel.length; add.innerHTML = `${ic('plus')}Group of ${sel.length}`;
      $('[data-count]', host).textContent = sel.length ? '' : groups.length ? '' : 'Tap the cells of one group.'; $('[data-p=undo]', host).hidden = !sel.length && groups.length <= lock;
      $('[data-list]', host).innerHTML = groups.map((g, i) => `<span class="chip g${i % 8}">${o.hideTerms ? `Cells ${g.slice(0, 4).join(', ')}${g.length > 4 ? '...' : ''}` : name(g)}${i < lock ? '&nbsp;' : `<button type="button" data-x="${i}" aria-label="Remove group ${i + 1}">×</button>`}</span>`).join('');
      o.change && o.change(groups);
    }
    host.addEventListener('click', e => {
      const p = e.target.closest('[data-p]'), x = e.target.closest('[data-x]'); if ((!p && !x) || (o.locked && o.locked())) return; bad = null; hl = null;
      if (x) groups.splice(+x.dataset.x, 1);
      else if (p.dataset.p === 'add') { const s = sel.slice().sort((a, b) => a - b); if (groups.some(g => g.slice().sort((a, b) => a - b).join() === s.join())) toast('That group is already drawn'); else groups.push(s); sel = []; }
      else if (sel.length) sel = sel.slice(0, -1); else groups.pop();
      draw();
    });
    draw();
    return { get groups() { return groups; }, get pending() { return sel.length; }, add(c) { groups.push(c.slice()); sel = []; draw(); }, set(g) { groups = g.map(q => q.slice()); sel = []; bad = null; hl = null; tip = null; draw(); },
      /* Shows the next group as a dotted outline on the map. False when nothing is missing. */
      hint(res) { const c = L.nextHint(res, n, groups); if (!c) return false; tip = c; run++; bad = null; hl = null; draw(); $('[data-count]', host).textContent = sel.length ? '' : 'Tap the cells inside the dotted line, then add the group.'; map.say(`Hint: cells ${c.join(', ')}`); return true; }, flag(r) { hl = r && r.group >= 0 ? r.group : null; bad = r && r.cell !== undefined ? [r.cell] : null; draw(); }, table(t) { o.table = t; map.update({ table: t }); }, map };
  }

  /* ---------- K-map or QM: one switch for the whole app ---------- */
  const isQM = () => S.method === 'qm';
  const showMethod = () => { $$('[data-method]').forEach(b => b.setAttribute('aria-pressed', b.dataset.method === S.method)); document.documentElement.classList.toggle('isqm', isQM()); };
  $('.method').onclick = e => { const b = e.target.closest('[data-method]'); if (!b || b.dataset.method === S.method) return; S.method = b.dataset.method; save(); const h = location.hash.slice(1); if (['lesson', 'quiz', 'folding', 'memory'].includes(h)) go('learn'); else route(); };

  /* ---------- Router ---------- */
  let off = []; const onLeave = f => off.push(f);
  const views = {};
  function route() {
    let h = location.hash.slice(1); if (!views[h]) h = 'solve';
    off.forEach(f => f()); off = []; [...live].forEach(m => m.destroy()); if (dlg.open) dlg.close();
    const tab = { lesson: 'learn', quiz: 'learn', folding: 'learn', memory: 'learn', slides: 'learn', deck: 'learn', check: 'learn', bench: 'lab', labdeck: 'lab', labtest: 'lab', fix: 'lab', fixkit: 'lab', fixmine: 'lab' }[h] || h; $$('.tabs a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    showMethod(); main.innerHTML = '<div data-view></div>'; const el = main.firstChild; views[h](el); scrollTo(0, 0);
  }
  const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
  addEventListener('hashchange', route);

  /* ================= Solve ================= */
  const QPRESETS = [["QM, no don't cares", 4, '6,8,9,12,13,14', '', 'sop'], ["QM with don't cares", 4, '0,2,5,7,8,10,13,14', '3,11,15', 'sop'], ['QM for POS', 4, '0,2,5,7,8,10,13,14', '3,11,15', 'pos'], ['QM with no essential row', 3, '0,1,2,5,6,7', '', 'sop']];
  const PRESETS = [['Worked example', 4, '0,2,5,7,8,10,13,14', '3,11,15'], ['Full adder, sum', 3, '1,2,4,7', ''], ['Full adder, carry', 3, '3,5,6,7', ''], ['Majority of 5', 5, '7,11,13,14,15,19,21,22,23,25-31', ''], ['7-segment display, segment a', 4, '0,2,3,5-9', '10-15'], ['Even parity checker', 4, '0,3,5,6,9,10,12,15', ''], ['Two equal answers', 3, '0,1,2,5,6,7', ''], ['Six variables', 6, '5,7,13,15,21,23,29,31,37,39,45,47,53,55,61,63,0,32', '16,48']];
  const undo = [], redo = [];
  views.solve = el => {
    const P = S.solve; let pane = isQM() && phone.matches ? 'none' : S.solve.mode === 'try' ? 'why' : 'ask', res = {}, pick = 0, hl = null, lit = null, map = null, pad = null, verdict = null, texts = null, error = null;
    el.innerHTML = `<div class="work"><section class="readout"><div class="wrap"><div data-r="form"></div><div class="answer" data-r="answer" aria-live="polite"></div><div class="meta" data-r="meta"></div></div></section>
      <div class="wrap bench" data-pane="${pane}"><h1 class="skip">Solve a K-map</h1><div class="b-map fit">${isQM() ? '<button class="qline" type="button" data-act="pane" data-v="ask" data-r="qline"></button>' : ''}<div data-r="map"></div></div><div class="b-tabs" data-r="ptabs"></div><div class="b-in"><div class="controls" data-r="ctl"></div><div data-r="input"></div><div class="row" data-r="acts"></div><div data-r="why"></div></div><div class="b-out"><div data-r="tabs"></div><div data-r="out"></div></div></div></div>`;
    const part = k => $(`[data-r=${k}]`, el);
    const isVar = v => P.names.some(x => x.toUpperCase() === v.toUpperCase());
    const outName = () => { const w = P.out && !isVar(P.out) ? P.out : ''; return w || K.freeOutput(P.names); };
    const qmOn = isQM(), mine = () => P.mode === 'try' && !qmOn; if (qmOn && P.input === 'map') P.input = 'ask';
    if (qmOn) el.classList.add('qmview');
    const solved = form => { const r = K.solveTable(P.table, P.n, form); if (form === P.form && r.answers[pick]) r.best = r.answers[pick]; return r; };
    /* The groups on show: the solver's, or the learner's own. */
    const shown = () => mine() ? { cubes: pad ? pad.groups.map(g => K.cellsToCube(g, P.n)) : [], constant: null } : { cubes: res.constant === null ? res.best : [], constant: res.constant };
    const groupsFor = () => res.constant === null || (res.constant === 1) ? (res.best || []).map((g, i) => ({ cells: K.cubeCells(g, P.n), color: i })) : [];
    function change(next, keep) {
      undo.push({ n: P.n, names: P.names, table: P.table }); if (undo.length > 100) undo.shift(); redo.length = 0; Object.assign(P, next); P.names = P.names.slice(0, P.n); if (next.n && !next.names) P.names = K.LETTERS.slice(0, P.n);
      pick = 0; hl = null; verdict = null; if (!keep) { texts = null; error = null; } all(!keep);
    }
    function travel(from, to) { if (!from.length) return; to.push({ n: P.n, names: P.names, table: P.table }); Object.assign(P, from.pop()); pick = 0; hl = null; lit = null; texts = null; error = null; all(true); }
    function tap(c) {
      const t = P.table.slice(); t[c] = (t[c] + 1) % 3;
      if (P.n > 4) { const f = K.range(P.n).map(v => c ^ K.bitOf(P.n, v)); lit = { at: c, own: f.filter(x => (x ^ c) < 16), other: f.filter(x => (x ^ c) >= 16) }; } else lit = null;
      change({ table: t });
    }
    function all(input) { save(); res = solved(P.form); if (input !== false) { controls(); inputs(); } board(); live2(); acts(); }
    function live2() { readout(); why(); tabs(); output(); }

    function controls() {
      part('ctl').innerHTML = (qmOn ? seg('case', [['without', 'No X'], ['with', 'With X'], ['pos', 'POS']], Q.caseOf(P.table, P.form), 'QM case') : seg('mode', [['solve', ic('wand') + 'Solve'], ['try', ic('hand') + 'I group']], P.mode, 'Who draws the groups')) + `<select id="nv" aria-label="Number of variables">${[2, 3, 4, 5, 6].map(n => `<option value="${n}" ${P.n === n ? 'selected' : ''}>${n} vars</option>`).join('')}</select>`;
    }
    /* Everything that is not needed all the time. */
    const WAYS = [['ask', 'sum', 'Question'], ['map', 'flat', 'Tap the map'], ['table', 'table', 'Truth table'], ['min', 'list', 'Minterms'], ['max', 'prod', 'Maxterms'], ['expr', 'text', 'Expression']];
    function more() {
      openDialog('Tools', `<h3>Enter it as</h3><div class="toolgrid">${WAYS.filter(w => !qmOn || w[0] !== 'map').map(([v, i, t]) => tool(`data-do="how:${v}"`, i, t, `aria-pressed="${P.input === v}"`)).join('')}</div><h3>More</h3><div class="toolgrid">${tool('data-do="act:presets"', 'book', 'Examples')}${tool('data-do="act:clear"', 'trash', 'Clear')}${tool('data-do="act:redo"', 'redo', 'Redo', redo.length ? '' : 'disabled')}${tool('data-do="act:png"', 'image', 'Save image')}${tool('data-do="act:lab"', 'lab', 'Build in lab')}</div>`, { on: d => { const [k, v] = d.split(':'); dlg.close(); if (k === 'act') return run(v); P.input = v; texts = null; error = null; if (v === 'expr') P.expr = K.answerText(solved(P.form), P.n, P.names, P.form); save(); inputs(); show('ask'); } });
    }
    /* Small screens show one panel at a time under the map. */
    const show = p => { pane = p; $('.bench', el).dataset.pane = p; ptabs(); };
    function ptabs() { part('ptabs').innerHTML = seg('pane', [['ask', ic('pen') + 'Question'], ['why', mine() ? ic('check') + 'Check' : ic('why') + 'Why'], ...outs()], pane === 'out' ? P.tab : pane, 'Panel'); }
    const tight = s => s.replace(/, /g, ',');
    const listText = v => K.pick(P.table, v).join(', ');
    function inputs() {
      const I = P.input; let h = '';
      if (I === 'map') h += `<p class="mute small" style="margin-top:8px">${mine() ? 'Tap the cells of one group, then add it. Switch back to change the map.' : 'Tap a cell to change it from 0 to 1 to X.'}</p>`;
      if (I === 'ask') {
        if (!texts) texts = [tight(listText(P.kind === 'M' ? 0 : 1)), tight(listText(2)), P.names.join(','), outName()];
        const f = (id, i, label, more) => `<input class="code" id="${id}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${label}" value="${esc(texts[i])}" ${more}>`;
        h += `<div class="ask-eq"><div class="eq">${f('qf', 3, 'Function name', 'maxlength="12"')}<b>(</b>${f('qv', 2, 'Variables', 'placeholder="A, B, C, D"')}<b>)</b><b>=</b></div><div class="eq"><select id="kind" aria-label="List of minterms or maxterms"><option value="m">Σm</option><option value="M" ${P.kind === 'M' ? 'selected' : ''}>ΠM</option></select><b>(</b>${f('qc', 0, P.kind === 'M' ? 'Cells that are 0' : 'Cells that are 1', 'inputmode="decimal" placeholder="0,2,5"')}<b>)</b><b>${P.kind === 'M' ? '·' : '+'}</b><b>d</b><b>(</b>${f('qx', 1, "Don't cares", 'inputmode="decimal" placeholder="–"')}<b>)</b></div></div><p class="mute small">${P.kind === 'M' ? 'ΠM lists the 0s' : 'Σm lists the 1s'}, and d lists the don't cares.</p>`;
      }
      if (I === 'table') h += `<div class="tt" style="margin-top:10px">${P.table.map((v, c) => `<div><span>${c}</span><span>${K.bin(c, P.n)}</span><button type="button" class="v${v}" data-act="row" data-v="${c}" aria-label="Row ${c}, output ${v === 2 ? 'X' : v}">${v === 2 ? 'X' : v}</button></div>`).join('')}</div>`;
      if (I === 'min' || I === 'max') { const v = I === 'min' ? 1 : 0; if (!texts) texts = [listText(v), listText(2)]; h += `<div class="lists" style="margin-top:10px"><label class="f">${I === 'min' ? 'Cells that are 1' : 'Cells that are 0'}<input class="code" id="lst" type="text" inputmode="text" autocomplete="off" value="${esc(texts[0])}" placeholder="0, 2, 5-7"></label><label class="f">Don't cares (X)<input class="code" id="lstx" type="text" autocomplete="off" value="${esc(texts[1])}" placeholder="none"></label></div>`; }
      if (I === 'expr') h += `<label class="f" style="margin-top:10px">F =<input class="code" id="exp" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(P.expr)}" placeholder="A'B + C(D + A)"></label><p class="mute small">Use + for OR, letters side by side for AND, and ' for NOT. ^ is XOR.</p>`;
      part('input').innerHTML = h + '<div data-r="err"></div>'; share(); showErr();
    }
    /* The two number boxes share one line by how much is typed in each. */
    function share() { [['#qc', 6], ['#qx', 3]].forEach(([k, min]) => { const b = $(k, el); if (b) b.style.flexGrow = Math.max(min, b.value.length + 1.4 + (document.activeElement === b ? 2 : 0)); });
      ['#qc', '#qx'].forEach(k => { const b = $(k, el); if (!b) return; b.style.fontSize = ''; if (document.activeElement === b) return; let f = parseFloat(getComputedStyle(b).fontSize); while (b.scrollWidth > b.clientWidth && f > 10.5) b.style.fontSize = (f -= .5) + 'px'; }); }
    el.addEventListener('focusin', share); el.addEventListener('focusout', () => setTimeout(share));
    function showErr() {
      const b = part('err'); if (!b) return; if (!error) { b.innerHTML = ''; return; }
      let h = `<div class="err" role="alert" style="margin-top:10px"><div>${esc(error.message)}</div>`;
      if (P.input === 'expr' && error.at !== null && error.at !== undefined && P.expr) h += `<code>${esc(P.expr.slice(0, error.at))}<mark>${esc(P.expr[error.at] || ' ? ')}</mark>${esc(P.expr.slice(error.at + 1))}</code>`;
      if (error.fix && error.fix.n) h += `<button class="btn" type="button" data-act="fixn" data-v="${error.fix.n}">Switch to ${error.fix.n} variables</button>`;
      if (error.fix && error.fix.clash !== undefined) h += `<div class="row"><button class="btn" type="button" data-act="clash" data-v="0">It is ${error.fix.main}</button><button class="btn" type="button" data-act="clash" data-v="1">It is X</button></div>`;
      b.innerHTML = h + '</div>';
    }
    function typed() {
      try {
        if (P.input === 'expr') { const r = K.exprTable(P.expr, 0, P.names); error = null; if (r.table.join() !== P.table.join() || r.names.join() !== P.names.join()) change({ n: r.n, names: r.names, table: r.table }, true); controls(); }
        else if (P.input === 'ask') {
          const names = K.parseVars(texts[2]), box = $('#qf', el);
          // A new variable took the function's letter: pick a free one, unless the name is being typed.
          if (document.activeElement !== box && names.some(v => v.toUpperCase() === texts[3].trim().toUpperCase())) { texts[3] = K.freeOutput(names); if (box) box.value = texts[3]; }
          const t = K.listTable(texts[0], texts[1], names.length, P.kind === 'M' ? 0 : 1), fn = texts[3].trim(), same = names.join() === P.names.join();
          error = null; if (!same || t.join() !== P.table.join()) { if (names.length !== P.n) lit = null; change({ n: names.length, names, table: t }, true); controls(); }
          const clash = names.some(v => v.toUpperCase() === fn.toUpperCase()), bad = fn && (clash ? `${fn} is already a variable. Give the function another letter.` : K.nameProblem(fn));
          if (bad) throw new K.InputError(bad); P.out = fn; readout(); output();
        }
        else { const t = K.listTable(texts[0], texts[1], P.n, P.input === 'min' ? 1 : 0); error = null; if (t.join() !== P.table.join()) change({ table: t }, true); }
      } catch (e) { if (!(e instanceof K.InputError)) throw e; error = e; }
      showErr(); save();
    }
    // Wide screens have room for the buttons under the map.
    const big = matchMedia('(min-width:1180px)'), move = () => { const a = part('acts'); big.matches ? $('.b-map', el).append(a) : part('input').after(a); }; big.addEventListener('change', move); onLeave(() => big.removeEventListener('change', move)); move();
    let boardFor = '', walk = null;
    function board() {
      if (qmOn) { const o = { n: P.n, names: P.names, table: P.table, form: P.form }; if (walk) walk.update(o); else { const h = document.createElement('div'); part('map').replaceChildren(h); walk = Q.walk(h, Object.assign(o, { step: P.qstep || 'group', onStep: v => { P.qstep = v; save(); if (phone.matches) show('none'); } })); } controls(); return; }
      const key = [P.mode, mine() ? P.n + P.names.join() + P.table.join('') : ''].join('|');
      if (key !== boardFor) {
        boardFor = key; if (map) map.destroy(); if (pad) pad.map.destroy(); map = pad = null; const h = document.createElement('div'); part('map').replaceChildren(h);
        if (mine()) { pad = mountPad(h, { n: P.n, names: P.names, table: P.table, change: () => { verdict = null; if (pad) { hl = null; live2(); } } }); return; }
        map = mountMap(h, { n: P.n, names: P.names, table: P.table, groups: groupsFor(), hl, lit, tap });
      } else if (map) map.update({ n: P.n, names: P.names, table: P.table, groups: groupsFor(), hl, lit });
    }
    function qline() { const b = part('qline'), xs = K.pick(P.table, 2), pos = P.kind === 'M'; if (b) b.innerHTML = `<code>${esc(outName())}(${P.names.join(',')}) = ${pos ? 'ΠM' : 'Σm'}(${K.pick(P.table, pos ? 0 : 1).join(',')})${xs.length ? ` ${pos ? '·' : '+'} d(${xs.join(',')})` : ''}</code><span>Edit</span>`; }
    function acts() { qline(); part('acts').innerHTML = tool('data-act="undo"', 'undo', 'Undo', undo.length ? '' : 'disabled') + tool('data-act="random"', 'dice', 'Random') + tool('data-act="more"', 'more', 'More'); }
    /* Phones: the equation stays on one line. Shrink it to fit, then let it slide sideways. */
    function oneLine() {
      const a = part('answer'); a.style.fontSize = ''; a.classList.remove('more'); if (!phone.matches) return;
      let f = 19; a.style.fontSize = f + 'px'; while (a.scrollWidth > a.clientWidth + 1 && f > 13) a.style.fontSize = (f -= .5) + 'px';
      edge();
    }
    const edge = () => { const a = part('answer'); a.classList.toggle('more', phone.matches && a.scrollLeft + a.clientWidth < a.scrollWidth - 3); };
    part('answer').addEventListener('scroll', edge, { passive: true }); addEventListener('resize', oneLine); onLeave(() => removeEventListener('resize', oneLine)); document.fonts && document.fonts.ready.then(() => el.isConnected && oneLine());
    function readout() {
      const s = shown(), form = mine() ? 'sop' : P.form; part('form').innerHTML = mine() ? '<span class="mute" style="color:#c3cee4;font-weight:500">Your answer</span>' : seg('form', [['sop', 'SOP'], ['pos', 'POS']], P.form, 'Answer form');
      const F = `<span class="op">${esc(outName())} =</span> `; let h;
      if (s.constant !== null) h = F + (form === 'pos' ? 1 - s.constant : s.constant);
      else if (!s.cubes.length) h = F + '<span class="op">draw a group</span>';
      else h = F + s.cubes.map((c, i) => `<button type="button" class="term g${i % 8}" data-act="term" data-v="${i}" aria-pressed="${hl === i}">${c ? K.termText(c, P.n, P.names, form) : '?'}</button>`).join(form === 'pos' ? '' : '<span class="op"> + </span>');
      const a = part('answer'); a.innerHTML = h; a.classList.toggle('long', a.textContent.length > 42); if (a.dataset.eq !== a.textContent) a.scrollLeft = 0; a.dataset.eq = a.textContent; oneLine();
      const ok = s.cubes.filter(Boolean), g = s.constant === null ? K.gates(ok, P.n, form) : { total: 0 }, c = K.costOf(ok);
      part('meta').innerHTML = (s.constant !== null ? 'Always the same value' : `<b>${g.total} gate${g.total === 1 ? '' : 's'}</b><span class="xtra"><br>${c.groups} group${c.groups === 1 ? '' : 's'}, ${c.letters} letters</span>`);
    }
    function lessonFor(c) { const cells = K.cubeCells(c, P.n); return cells.some(x => P.table[x] === 2) ? 'dontcare' : L.spans(c, P.n) ? 'map' + P.n : P.n === 4 && cells.join() === '0,2,8,10' ? 'map4' : L.wraps(c, P.n) ? 'map3' : 'map' + P.n; }
    const teach = (id, t) => `<button class="btn bare" type="button" data-act="teach" data-v="${id}">${ic('book')}${t || L.skill(id).name}</button>`;
    function why() {
      const s = shown(), form = mine() ? 'sop' : P.form; let h = '';
      if (mine()) { h = `<div class="row"><button class="btn main" type="button" data-act="check">${ic('check')}Check</button>${round('data-act="tip"', 'bulb', 'Hint')}</div>`; if (verdict) h += `<div class="say ${verdict.ok ? 'good' : ''}" style="margin-top:12px"><b>${verdict.ok ? 'Correct' : 'Not yet'}</b><span>${verdict.ok ? 'This is one of the shortest answers.' + (verdict.others ? ' There is another answer just as short.' : '') : verdict.msg}</span></div>`; }
      const c = hl !== null ? s.cubes[hl] : null;
      if (c) {
        const cells = K.cubeCells(c, P.n);
        h += `<div class="why" style="margin-top:${mine() ? 12 : 0}px"><div class="teach">${teach(lessonFor(c))}</div><h3>${K.termText(c, P.n, P.names, form)}: cells ${cells.join(', ')}</h3><div class="scroll"><table><tr><th>Cell</th>${P.names.map(v => `<th>${v}</th>`).join('')}</tr>${cells.map(x => `<tr><td>${x}</td>${K.bin(x, P.n).split('').map(b => `<td>${b}</td>`).join('')}</tr>`).join('')}<tr><td>Keep</td>${P.names.map((v, i) => { const l = K.term(c, P.n, P.names, form).find(q => q.v === i); return `<td>${l ? v + (l.neg ? "'" : '') : '–'}</td>`; }).join('')}</tr></table></div><p>${L.explain(c, P.n, P.names, form)}${form === 'pos' ? ' In POS the groups cover the 0s, so each letter is written the opposite way.' : ''}</p></div>`;
      } else if (!mine() && s.constant === null) {
        const xs = K.pick(P.table, 2), one = solved('sop').best, zero = solved('pos').best, diff = xs.filter(x => one.some(g => K.inCube(g, x)) !== !zero.some(g => K.inCube(g, x)));
        h = `<p class="mute">Tap a term in the answer to see why it works.${diff.length ? ` The X in cell${diff.length > 1 ? 's' : ''} ${diff.join(', ')} counts differently in SOP and POS. Both answers are right, because an X can be either value.` : ''}</p>`;
      } else if (!mine()) h = `<p class="mute">Every ${s.constant ? '1 and X fills the map' : 'cell can be 0'}, so no groups are needed.</p>`;
      part('why').innerHTML = h;
    }
    function outs() { return [['circuit', ic('gate') + 'Circuit'], [P.tab === 'vhdl' ? 'vhdl' : 'verilog', ic('code') + 'Code'], ...(qmOn ? [] : [['steps', ic('steps') + 'Steps']])]; }
    function tabs() { ptabs(); part('tabs').innerHTML = seg('tab', outs(), P.tab, 'Result'); }
    const STYLES = [['flow', 'Dataflow'], ['gates', 'Gates'], ['table', 'Truth table'], ['bench', 'Testbench']];
    const hdlFor = lang => { const own = mine() && pad && pad.groups.length && pad.groups.every(g => K.cellsToCube(g, P.n)); return K.hdl(lang, P.style[lang], { n: P.n, names: P.names, table: P.table, form: own ? 'sop' : P.form, res: own ? { constant: null, best: pad.groups.map(g => K.cellsToCube(g, P.n)) } : res, module: K.nameProblem(P.module) ? 'kmap' : P.module, out: outName() }); };
    function paintCode(code, lang) {
      const kw = lang === 'verilog' ? /\b(module|endmodule|input|output|wire|reg|assign|always|begin|end|case|endcase|default|and|or|not|buf|integer|localparam|initial|for|if|else)\b/g : /\b(library|use|all|entity|is|port|in|out|end|architecture|of|begin|signal|constant|process|case|when|others|variable|for|to|downto|loop|if|then|else|report|severity|wait|and|or|not|map|work)\b/g;
      return code.replace(/\n+$/, '').split('\n').map(l => { const at = l.indexOf(lang === 'verilog' ? '//' : '--'), a = at < 0 ? l : l.slice(0, at), c = at < 0 ? '' : l.slice(at); return esc(a).replace(/(&quot;.*?&quot;)|(\b\d*&#39;b[01x]+|&#39;[01-]&#39;)/g, '\u0001$&\u0002').replace(kw, '<span class="kw">$1</span>').replace(/\u0001/g, '<span class="nm">').replace(/\u0002/g, '</span>') + (c ? `<span class="cm">${esc(c)}</span>` : ''); }).map(l => `<span class="ln">${l || ' '}</span>`).join('');
    }
    function output() {
      const o = part('out'), s = shown(), form = mine() ? 'sop' : P.form;
      if (P.tab === 'circuit' || (qmOn && P.tab === 'steps')) {
        const cs = s.cubes.filter(Boolean), c = D.circuit(cs, P.n, P.names, form, outName(), s.constant); const g = s.constant === null ? K.gates(cs, P.n, form) : { not: 0, and: 0, or: 0, total: 0 };
        const cells = K.pick(P.table, form === 'pos' ? 0 : 1), b = K.plainGates(cells, P.n, form), top = Math.max(1, b.total, g.total);
        o.innerHTML = c ? `<div class="stackv"><div class="scroll cir${c.h < 330 ? ' small' : ''}${c.h < 820 ? ' whole' : ''}">${D.circuitSVG(c)}</div>${s.constant === null ? `<div class="bars"><div><span>No grouping</span><i style="width:${b.total / top * 100}%"></i><b>${b.total} gate${b.total === 1 ? '' : 's'}</b></div><div class="after"><span>After grouping</span><i style="width:${g.total / top * 100}%"></i><b>${g.total} gate${g.total === 1 ? '' : 's'}</b></div></div><p class="mute small">${g.not} NOT, ${g.and} AND and ${g.or} OR. A NOT gate is shared, so each letter needs only one.</p>` : ''}</div>` : '<p class="mute">Draw a group to build the circuit.</p>'; light();
      } else if (P.tab === 'steps') o.innerHTML = steps();
      else {
        const lang = P.tab, bad = K.nameProblem(P.module), code = hdlFor(lang);
        const known = $('#mod', o) && o.dataset.lang === lang; if (!known) { o.dataset.lang = lang; o.innerHTML = `<div class="stackv hdl"><div data-c="style"></div><div class="lists"><label class="f">${lang === 'verilog' ? 'Module' : 'Entity'}<input class="code" id="mod" type="text" autocomplete="off" spellcheck="false" value="${esc(P.module)}"></label><label class="f">Output<input class="code" id="oname" type="text" autocomplete="off" spellcheck="false" value="${esc(outName())}"></label></div><div data-c="err"></div><div class="code"><div class="codebar"><span class="file"></span><button type="button" data-act="copycode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v11H9zM5 15H4V4h11v1"/></svg><span>Copy</span></button><button type="button" data-act="dlcode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg><span>Save</span></button></div><pre tabindex="0" aria-label="${lang === 'verilog' ? 'Verilog' : 'VHDL'} code"></pre></div><p class="mute small" data-c="note"></p></div>`; }
        $('[data-c=style]', o).innerHTML = `<div class="row">${seg('tab', [['verilog', 'Verilog'], ['vhdl', 'VHDL']], lang, 'Language')}<select id="style" aria-label="Code style">${STYLES.map(([v, t]) => `<option value="${v}" ${v === P.style[lang] ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; const pre = $('pre', o), was = pre.dataset.of; pre.innerHTML = paintCode(code, lang); pre.dataset.of = lang + P.style[lang]; if (was !== pre.dataset.of) pre.scrollTo(0, 0); $('.file', o).textContent = fileName(lang); $('[data-act=dlcode]', o).setAttribute('aria-label', 'Save ' + fileName(lang)); if (document.activeElement !== $('#oname', o)) $('#oname', o).value = outName();
        const clash = P.out && isVar(P.out); $('[data-c=err]', o).innerHTML = bad ? `<p class="err">${esc(bad)} Using "kmap" for now.</p>` : clash ? `<p class="err">${esc(P.out)} is already an input. Using ${esc(outName())}.</p>` : '';
        $('[data-c=note]', o).textContent = { flow: 'One line, straight from the shortest answer.', gates: 'One line for each gate in the circuit.', table: "Written from the truth table. Don't cares are left for the synthesis tool to choose.", bench: `Runs ${lang === 'verilog' ? 'the module' : 'the entity'} through every input row and reports PASS or FAIL. Compile it with one of the other styles.` }[P.style[lang]];
      }
      if (P.tab === 'circuit' || P.tab === 'steps') o.dataset.lang = '';
    }
    const fileName = lang => (K.nameProblem(P.module) ? 'kmap' : P.module) + (P.style[lang] === 'bench' ? '_tb' : '') + (lang === 'verilog' ? '.v' : '.vhd');
    function steps() {
      if (mine()) return '<p class="mute">Switch to "Solve it for me" to see the steps.</p>';
      if (res.constant !== null) return `<p>${res.constant ? 'One group covers the whole map, so every letter drops out.' : 'There is nothing to cover.'} The answer is ${P.form === 'pos' ? 1 - res.constant : res.constant}.</p>`;
      const w = P.form === 'pos' ? '0' : '1', best = new Set(res.best.map(K.cubeKey)), ess = new Set(res.essential.map(K.cubeKey));
      const order = res.primes.slice().sort((a, b) => ess.has(K.cubeKey(b)) - ess.has(K.cubeKey(a)) || best.has(K.cubeKey(b)) - best.has(K.cubeKey(a)));
      return `<div class="stackv"><p>There are ${3 ** P.n} possible groups for ${P.n} variables. After removing those that cover a ${w === '1' ? 0 : 1} or fit inside a bigger one, ${res.primes.length} ${res.primes.length === 1 ? 'is' : 'are'} left.</p><div class="scroll" style="max-height:420px"><table class="t"><tr><th>Group</th><th>Cells</th><th>${w}s only it covers</th><th>Result</th></tr>${order.map(p => { const k = K.cubeKey(p); return `<tr><td><code>${K.termText(p, P.n, P.names, P.form)}</code></td><td>${p.cells.join(', ')}</td><td>${p.only.join(', ') || 'None'}</td><td>${ess.has(k) ? 'Keep' : best.has(k) ? 'Chosen' : 'Not needed'}</td></tr>`; }).join('')}</table></div>
        <p>${res.searched ? `The groups marked Keep do not cover every ${w}. The solver ${res.exact ? 'checked the remaining combinations and chose the shortest' : 'searched as far as its limit, so a shorter answer may exist'}.` : `The kept groups already cover every ${w}, so no search is needed.`}</p>
        ${res.answers.length > 1 ? `<div class="row"><button class="btn" type="button" data-act="other">Show another answer</button><span class="mute">Answer ${pick + 1} of ${res.answers.length}${res.more ? ' shown, and more exist' : ', all just as short'}</span></div>` : ''}
        <p class="mute small">In a textbook: these are the prime implicants, and the ones marked Keep are essential.</p><div>${teach('minterms')}${teach('gray')}</div></div>`;
    }
    function light() { $$('.ct', el).forEach(c => { const i = +c.dataset.g; c.classList.toggle('on', hl === i); c.classList.toggle('off', hl !== null && hl !== i); }); $$('.term', el).forEach((t, i) => t.setAttribute('aria-pressed', hl === i)); }
    function setCase(v) {
      hl = null; pick = 0;
      if (v === 'pos') { P.form = 'pos'; return all(false); } P.form = 'sop';
      if (v === 'without' && P.table.includes(2)) return change({ table: P.table.map(x => x === 2 ? 0 : x) });
      all(false); if (v === 'with' && !P.table.includes(2)) { if (P.input !== 'ask') { P.input = 'ask'; texts = null; controls(); inputs(); } show('ask'); const x = $('#qx', el); x && x.focus(); toast("Type the don't cares in d( )"); }
    }
    function setMode(v) { P.mode = v; hl = null; lit = null; verdict = null; if (v === 'try') P.form = 'sop'; all(true); show(v === 'try' ? 'why' : 'ask'); }
    function setHl(i) { hl = i; if (map) map.update({ hl }); else if (pad) pad.map.update({ hl }); light(); why(); if (i !== null) { show('why'); const t = $$('.term', el)[i], a = part('answer'); if (phone.matches && t) a.scrollTo({ left: t.offsetLeft - a.offsetLeft - (a.clientWidth - t.offsetWidth) / 2, behavior: S.settings.calm ? 'auto' : 'smooth' }); } }
    el.addEventListener('change', e => {
      const v = e.target.value;
      if (e.target.id === 'nv') { const n = +v, t = Array(1 << n).fill(0).map((_, i) => P.table[i] || 0); if (n !== P.n) { lit = null; change({ n, table: t }); } }
      if (e.target.id === 'kind') { P.kind = v; inputs(); typed(); }
      if (e.target.id === 'style') { P.style[P.tab] = v; save(); output(); }
    });
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
      if (a === 'form') { P.form = v; pick = 0; hl = null; all(false); }
      if (a === 'mode') setMode(v); if (a === 'case') setCase(v);
      if (a === 'pane') { if (qmOn && phone.matches && b.getAttribute('aria-pressed') === 'true') show('none'); else if (v === 'ask' || v === 'why') show(v); else { P.tab = v; save(); show('out'); tabs(); output(); } }
      if (a === 'row') { const t = P.table.slice(); t[+v] = (t[+v] + 1) % 3; const y = $('.tt', el).scrollTop; change({ table: t }); const q = $('.tt', el); q.scrollTop = y; $(`[data-act=row][data-v="${v}"]`, q).focus({ preventScroll: true }); }
      if (a === 'fixn') { const keep = texts; P.n = +v; P.names = K.moreVars(P.input === 'ask' ? K.parseVars(keep[2]) : [], P.n); if (P.input === 'ask') keep[2] = P.names.join(', '); P.table = Array(1 << P.n).fill(0); texts = keep; error = null; controls(); inputs(); typed(); all(false); }
      if (a === 'clash') { const c = error.fix.clash, k = +v ? 0 : 1; texts[k] = K.parseList(texts[k], P.n).filter(x => x !== c).join(', '); error = null; inputs(); typed(); }
      if (a === 'term') setHl(hl === +v ? null : +v);
      if (a === 'tab') { P.tab = v; save(); tabs(); output(); }
      if (a === 'other') { pick = (pick + 1) % res.answers.length; res = solved(P.form); hl = null; board(); live2(); }
      if (a === 'teach') openTopic(v);
      if (a === 'copycode') { copy(hdlFor(P.tab), P.tab === 'verilog' ? 'Verilog' : 'VHDL'); const t = $('span', b); t.textContent = 'Copied'; setTimeout(() => { t.textContent = 'Copy'; }, 1600); }
      if (a === 'dlcode') saveFile(fileName(P.tab), hdlFor(P.tab));
      if (a === 'tip' && !pad.hint(K.solveTable(P.table, P.n, 'sop'))) toast(pad.groups.length ? 'Every group you need is drawn. Remove any extra one.' : 'This map needs no groups');
      if (a === 'check') { if (pad.pending) toast('Add the selected cells as a group first'); else { verdict = K.check(pad.groups, P.table, P.n); pad.flag(verdict.ok ? null : verdict); verdict = K.check(pad.groups, P.table, P.n); why(); } }
      if (a === 'more') more(); if (a === 'undo') travel(undo, redo); else run(a);
    });
    async function run(a) {
      if (a === 'redo') travel(redo, undo);
      if (a === 'clear') { lit = null; change({ table: Array(1 << P.n).fill(0) }); }
      if (a === 'lab') Lab.build(P.n, P.table, P.names);
      if (a === 'random') { lit = null; change({ table: K.randomTable(P.n, Math.random, .45, .12) }); }
      if (a === 'presets') { const LIST = qmOn ? [...QPRESETS, ...PRESETS] : PRESETS; openDialog('Examples', `<div class="opts">${LIST.map((p, i) => `<button type="button" data-do="${i}"><b>${p[0]}</b> <span class="mute">${p[1]} variables</span></button>`).join('')}</div>`, { on: i => { const p = LIST[i]; dlg.close(); lit = null; if (p[4]) P.form = p[4]; P.qstep = 'group'; change({ n: p[1], table: K.listTable(p[2], p[3], p[1], 1) }); } }); }
      if (a === 'png') { const s = shown(), form = mine() ? 'sop' : P.form, cs = s.cubes.filter(Boolean), gs = mine() ? pad.groups.map((c, i) => ({ cells: c, color: i })) : groupsFor(), txt = s.constant === null ? cs.map(c => K.termText(c, P.n, P.names, form)).join(form === 'pos' ? '' : ' + ') : String(form === 'pos' ? 1 - s.constant : s.constant); try { saveFile('kmap.png', await D.toPNG(D.exportSVG({ n: P.n, names: P.names, table: P.table, groups: gs, layout: layoutOpts() }, `${outName()} = ${txt}`, D.circuit(cs, P.n, P.names, form, outName(), s.constant)))); } catch (_) { toast('The picture could not be made in this browser'); } }
    }
    el.addEventListener('input', e => {
      const t = e.target; if (t.id === 'lst' || t.id === 'lstx') { texts = [$('#lst').value, $('#lstx').value]; typed(); } if (t.id === 'exp') { P.expr = t.value; typed(); }
      const q = ['qc', 'qx', 'qv', 'qf'].indexOf(t.id); if (q >= 0) { texts[q] = t.value; share(); typed(); }
      if (t.id === 'mod') { P.module = t.value.trim(); save(); output(); } if (t.id === 'oname') { const v = t.value.trim(); P.out = K.nameProblem(v) ? '' : v; save(); output(); readout(); }
    });
    el.addEventListener('mouseover', e => { const t = e.target.closest('.term,.ct'); if (!t || hl !== null || mine()) return; const i = +(t.dataset.v || t.dataset.g); if (map) map.update({ hl: i }); const out = () => { t.removeEventListener('mouseleave', out); if (map && hl === null) map.update({ hl: null }); }; t.addEventListener('mouseleave', out); });
    all(true);
  };

  /* ================= Learn ================= */
  const skillState = id => { const k = S.skills[id]; if (!k || k.score === null) return ['New', 0]; if (k.secure) return ['Secure', 100]; const s = Math.round(k.score); if (k.due) return [k.due <= today() ? 'Review is due' : `Review on ${niceDay(k.due)}`, s]; return [`Score ${s}`, s]; };
  /* Learn has two parts, with one switch at the top of both. */
  const learnTabs = v => seg('part', [['learn', ic('flat') + (isQM() ? 'QM topics' : 'K-map topics')], ['slides', ic('cube') + 'Full course']], v, 'Learn');
  const onPart = e => { const b = e.target.closest('[data-act=part]'); if (b) go(b.dataset.v); return !!b; };
  views.learn = el => {
    const due = L.dueNow(S, today()), next = L.nextSkill(S, S.method), running = S.exam && !S.exam.result, begun = next && S.skills[next.id] && S.skills[next.id].score !== null;
    el.innerHTML = `<div class="wrap lhome"><h1 class="skip">Learn</h1><div class="lbar">${learnTabs('learn')}${round('data-href="folding"', 'fold', 'See the map fold')}</div>
      <section class="banner">${sign(next ? next.id : 'primes', true)}<div><h2>${next ? next.name : 'Every topic is finished'}</h2><p>${next ? L.LESSONS[next.id].tag : 'Keep them fresh with a review or a new problem.'}</p></div><div class="row">${due.length ? `<button class="btn main" type="button" data-l="review">${ic('reset')}Review ${due.length}</button>` : ''}${next ? `<button class="btn ${due.length ? '' : 'main'}" type="button" data-l="next">${ic('play')}${begun ? 'Continue' : 'Start'}</button>` : ''}${running ? `<a class="btn" href="#exam">${ic('clock')}Your exam</a>` : ''}</div></section>
      <ol class="path tiles">${L.track(S.method).map(s => { const [t, v] = skillState(s.id), k = S.skills[s.id], done = k && k.done; return `<li class="${done ? 'done' : ''} ${next && next.id === s.id ? 'next' : ''}"><button type="button" class="tile" data-topic="${s.id}">${sign(s.id)}<b>${s.name}</b>${t === 'New' ? '' : `<span class="meter" role="img" aria-label="${t}"><i style="width:${v}%"></i></span>`}${done ? `<em>${ic('check')}</em>` : ''}</button></li>`; }).join('')}</ol></div>`;
    el.onclick = e => { if (onPart(e)) return; const b = e.target.closest('[data-l],[data-topic],[data-href]'); if (!b) return; if (b.dataset.href) return go(b.dataset.href); if (b.dataset.topic) return openTopic(b.dataset.topic); b.dataset.l === 'next' ? openTopic(next.id, true) : startReviews(); };
  };
  function setGoal(g) {
    S.goal = g; save(); if (g === 'refresh') return route();
    openDialog(g === 'exam' ? 'When is your exam?' : 'Find your starting point', `${g === 'exam' ? `<label class="f">Exam date<input type="date" id="exd" min="${today()}" value="${S.examDate || ''}"></label><p class="mute">Reviews that would fall after the exam move to the day before it.</p>` : ''}<p>A short quiz finds the first thing you do not know yet. It has 12 questions at most, and "I don't know" is always fine.</p><div class="row"><button class="btn main" type="button" data-do="quiz">Take the quiz</button><button class="btn" type="button" data-do="skip">Start at binary digits</button></div>`, { on: a => { const d = $('#exd'); if (d) { L.setExam(S, d.value, today()); } save(); dlg.close(); if (a === 'quiz') go('quiz'); else { S.start = 'binary'; save(); go('learn'); } }, done: () => { if (location.hash === '#learn') route(); } });
  }
  views.folding = el => { el.innerHTML = `<section class="hero"><div class="wrap" style="grid-template-columns:minmax(0,1fr)"><div class="row" style="justify-content:space-between"><h1 style="font-size:clamp(23px,3vw,34px)">Why the edges touch</h1><div class="row"><div data-n></div><a class="btn" href="#learn">Back to topics</a></div></div><p style="max-width:none">Tap cells to colour a group, then unroll the map. One piece on the tube splits across two edges on the flat map.</p><div data-fold></div></div></section>`; let f, n = 4; const draw = () => { f && f.destroy(); $('[data-n]', el).innerHTML = seg('fn', [[3, '3 variables'], [4, '4 variables']], n, 'Variables'); f = mountFold($('[data-fold]', el), { n, t: 1, cap: phone.matches ? .4 : .42 }); }; $('[data-n]', el).onclick = e => { const b = e.target.closest('[data-v]'); if (b) { n = +b.dataset.v; draw(); } }; draw(); };

  /* ---------- The course ----------
     Topics open one after the other. The quiz of a topic opens the next one, and a quiz on
     everything before it opens a later topic directly. */
  let mod = 0, C = null, Z = null;
  const CS = KS.DECKS, rank = id => CS.findIndex(d => d.id === id), reach = () => Math.max(0, rank(S.course.open));
  const unlock = i => { if (i > reach() && CS[i]) { S.course.open = CS[i].id; save(); } };
  /* Tiles lean a little towards the mouse. */
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    let was = null; const flat = () => { if (was) { was.style.removeProperty('--rx'); was.style.removeProperty('--ry'); was = null; } };
    document.addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('.tile'); if (t !== was) flat(); if (!t || S.settings.calm) return; was = t; const r = t.getBoundingClientRect(); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); t.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 9 + 'deg'); }, { passive: true });
    document.addEventListener('pointerleave', flat);
  }
  views.slides = el => {
    if (!mod) mod = CS[reach()].m; const list = CS.filter(d => d.m === mod), done = CS.filter(d => S.course.done[d.id]).length;
    el.innerHTML = `<div class="wrap lhome course"><div class="lbar">${learnTabs('slides')}<span class="prog" role="img" aria-label="${done} of ${CS.length} topics passed"><i style="width:${done / CS.length * 100}%"></i><b>${done}/${CS.length}</b></span></div>
      <div class="mods" role="group" aria-label="Module">${KS.MODULES.map((t, i) => `<button type="button" class="tile" data-act="mod" data-v="${i + 1}" aria-pressed="${mod === i + 1}"><b>${i + 1}</b><span>${t}</span></button>`).join('')}</div><h1>${KS.MODULES[mod - 1]}</h1>
      <ol class="path tiles ${list.length > 10 ? 'many' : ''}">${list.map(d => { const i = CS.indexOf(d), shut = i > reach(), ok = S.course.done[d.id]; return `<li class="${ok ? 'done' : ''} ${shut ? 'shut' : ''} ${i === reach() && !ok ? 'next' : ''}"><button type="button" class="tile" data-deck="${d.id}" ${shut ? `aria-label="${d.name}, locked. Opens after a short quiz."` : ''}>${sign(d.id)}<b>${d.name}</b>${ok ? `<em>${ic('check')}</em>` : shut ? `<em>${ic('lock')}</em>` : ''}</button></li>`; }).join('')}</ol></div>`;
    el.onclick = e => { if (onPart(e)) return; const m = e.target.closest('[data-act=mod]'); if (m) { mod = +m.dataset.v; route(); return; } const b = e.target.closest('[data-deck]'); if (!b) return; const i = rank(b.dataset.deck); i > reach() ? startQuiz(CS[i].id, 'entry') : openDeck(CS[i].id); };
  };
  function openDeck(id) { const d = CS[rank(id)]; mod = d.m; C = d; C.step = 0; location.hash === '#deck' ? route() : go('deck'); }
  views.deck = el => {
    if (!C) return go('slides'); clearMaps(); scrollTo(0, 0);
    learnView(el, Object.assign(C, { end: 'Quiz', done: () => { document.fullscreenElement && document.exitFullscreen(); startQuiz(C.id, 'topic'); } }));
  };
  function startQuiz(id, kind) { Z = { id, kind, list: kind === 'entry' ? KS.entryQuiz(id) : KS.topicQuiz(id), at: 0, got: [] }; location.hash === '#check' ? route() : go('check'); }
  views.check = el => {
    if (!Z) return go('slides'); const d = CS[rank(Z.id)], entry = Z.kind === 'entry', n = Z.list.length; mod = d.m; clearMaps(); scrollTo(0, 0);
    const head = `<div class="lhead"><div><a class="small" href="#slides">Full course</a><h1>${entry ? 'Unlock: ' : 'Quiz: '}${d.name}</h1></div><div class="blocks" role="img" aria-label="${Z.got.filter(Boolean).length} right so far">${Z.list.map((_, i) => `<i class="${i < Z.got.length ? (Z.got[i] ? 'y' : 'n') : i === Z.at ? 'on' : ''}">${i < Z.got.length ? ic(Z.got[i] ? 'check' : 'wrong') : ''}</i>`).join('')}</div></div>`;
    if (Z.at >= n) return over();
    const q = Z.list[Z.at]; let shut = false;
    el.innerHTML = `<div class="wrap quizpg">${head}${entry && !Z.at ? `<p class="mute">Five questions on the topics before this one. ${KS.PASS} right answers open it.</p>` : ''}<div class="lesson ${q.task || q.fig ? '' : 'solo'}">${q.task || q.fig ? '<div data-f class="viz"></div>' : ''}<div class="stackv">${q.task || q.fig ? '' : sign(rank(q.id) < 0 ? Z.id : q.id, true)}<p class="ask">${esc(q.q)}</p>${q.task ? `<div class="row"><button class="btn" type="button" data-skip>Skip</button></div>` : `<div class="opts tilesq">${q.options.map((t, i) => `<button type="button" class="tile" data-o="${i}">${q.options.every(x => x.length < 26 && !/[a-z]{3}/.test(x)) ? `<code>${esc(t)}</code>` : esc(t)}</button>`).join('')}</div>`}<div data-say aria-live="polite"></div></div></div></div>`;
    const F = $('[data-f]', el); if (q.fig) mountMap(F, { n: q.fig.n, table: K.listTable(q.fig.ones, q.fig.xs || '', q.fig.n, 1), groups: [] }); if (q.task) { F.classList.add('fit', 'tall', 'sl'); mountSlide(F, q.task, () => 0, () => mark(true)); }
    const mark = ok => {
      if (shut) return; shut = true; Z.got.push(ok); const say = $('[data-say]', el), sk = $('[data-skip]', el); if (sk) sk.remove();
      say.innerHTML = `<div class="say ${ok ? 'good' : 'bad'}"><b>${ok ? 'Correct' : q.task ? 'Skipped' : 'Wrong'}</b><div class="row"><button class="btn main" type="button" data-n>${Z.at < n - 1 ? 'Next' : 'Result'}${ic('next')}</button></div></div>`; const b = $('[data-n]', say); b.onclick = () => { Z.at++; route(); }; b.focus({ preventScroll: true }); say.scrollIntoView({ block: 'nearest' }); $$('.blocks i', el)[Z.at].className = ok ? 'y' : 'n';
    };
    el.onclick = e => { const o = e.target.closest('[data-o]'); if (e.target.closest('[data-skip]')) return mark(false); if (!o || shut) return; const ok = q.options[+o.dataset.o] === q.right; $$('[data-o]', el).forEach((b, i) => { b.disabled = true; if (q.options[i] === q.right) b.classList.add('right'); else if (b === o) b.classList.add('miss'); }); mark(ok); };
    function over() {
      const got = Z.got.filter(Boolean).length, pass = got >= KS.PASS, i = rank(Z.id), nx = CS[i + 1];
      if (pass) { if (entry) unlock(i); else { S.course.done[Z.id] = 1; unlock(i + 1); save(); } }
      const go1 = pass ? (entry ? ['open', 'play', 'Start the topic'] : nx ? ['next', 'next', nx.name] : ['all', 'star', 'All topics']) : ['again', 'reset', 'Try again'], alt = pass ? (entry || !nx ? null : ['all', 'flat', 'All topics']) : entry ? ['here', 'play', CS[reach()].name] : ['open', 'back', 'See the slides'];
      el.innerHTML = `<div class="wrap quizpg end">${head}<div class="viz fit tall sl" data-f></div><div class="stackv"><h2>${pass ? (entry ? 'Unlocked!' : i === CS.length - 1 ? 'You finished the course!' : 'Passed!') : `${KS.PASS} of ${n} are needed`}</h2><p class="mute">${got} of ${n} right</p><div class="row">${alt ? (alt[0] === 'all' ? round('data-g="all"', 'flat', 'All topics') : `<button class="btn" type="button" data-g="${alt[0]}">${ic(alt[1])}${alt[2]}</button>`) : ''}<button class="btn main" type="button" data-g="${go1[0]}">${ic(go1[1])}${go1[2]}</button></div></div></div>`;
      const { B } = KS, card = mountSlide($('[data-f]', el), { v: () => [...Z.got.map((g, k) => B('q' + k, k * 1.35, 0, g ? '✓' : '×', { w: 1.15, h: 1.15, s: .8, z: g ? .9 : .2, c: g ? 'y' : '0' })), KS.T('t', 2.7, 1.5, `${got} / ${n}`, { s: .8, c: pass ? 'g2' : 'g1' })] }, () => 0); if (pass) setTimeout(card.cheer, 900);
      const what = { next: () => openDeck(nx.id), open: () => openDeck(Z.id), here: () => openDeck(CS[reach()].id), all: () => go('slides'), again: () => startQuiz(Z.id, Z.kind) }; el.onclick = e => { const b = e.target.closest('[data-g]'); if (b) what[b.dataset.g](); };
    }
  };

  /* ---------- Figures inside questions ---------- */
  function figure(f) {
    if (!f) return '';
    if (f.kind === 'places') return `<div class="places" role="img" aria-label="Binary ${f.bits}">${f.bits.split('').map((b, i) => `<div class="${b === '1' ? 'on' : ''}"><small class="mute">${8 >> i}s</small><b>${b}</b></div>`).join('')}</div>`;
    if (f.kind === 'bits') return `<div class="places" style="grid-template-columns:repeat(${f.bits.length},1fr);max-width:260px">${f.bits.split('').map((b, i) => `<div><small class="mute">${K.LETTERS[i]}</small><b>${b}</b></div>`).join('')}</div>`;
    if (f.kind === 'truth') { const t = K.exprTable(f.expr, f.n).table; return `<table class="ttab"><tr>${K.LETTERS.slice(0, f.n).map(v => `<th>${v}</th>`).join('')}<th>${esc(f.expr)}</th></tr>${t.map((v, i) => `<tr class="${f.hide === i ? 'hl' : ''}">${K.bin(i, f.n).split('').map(b => `<td>${b}</td>`).join('')}<td>${f.hide === i ? '?' : v}</td></tr>`).join('')}</table>`; }
    if (f.kind === 'qm') { const q = K.qm(f.table, f.n, f.form), last = q.cols.length - 1; return `<div class="qm plain"><div class="qbody">${f.step === 'chart' ? Q.chart(q, null, { quiet: true, pick: [] }) : f.hide ? Q.columns(q, last, { cols: q.cols.map(c => c.map(z => Object.assign({}, z, { used: false }))) }) : Q.columns(q, last)}</div></div>`; }
    if (f.kind === 'steps') return `<div class="stackv"><div class="bitsteps">00 <small>1 bit</small> 01 <small>1 bit</small> 11 <small>1 bit</small> 10</div></div>`;
    return '';
  }
  const isMapFig = f => f && (f.kind === 'solved' || f.kind === 'map');

  /* ---------- Lessons, refreshers and reviews ---------- */
  let R = null;      // the sitting on screen
  function openTopic(id, direct) {
    const g = L.gap(S, id), begun = S.skills[id] && S.skills[id].score !== null;
    if (!g || begun || (direct && L.score(S, g) < 0 && S.start === id)) return startLesson(id);
    openDialog(L.skill(id).name, `<p>${L.skill(id).name} use${/s$/.test(L.skill(id).name) ? '' : 's'} ${L.skill(g).name.replace(/^[BLMG]/, c => c.toLowerCase())}. Want a 2-minute refresher first?</p><div class="row"><button class="btn main" type="button" data-do="ref">Take the refresher</button><button class="btn" type="button" data-do="skip">Skip it</button></div>`, { on: a => { dlg.close(); a === 'ref' ? startLesson(g, { mode: 'refresher', then: id }) : startLesson(id); } });
  }
  function startLesson(id, o) { const k = L.of(S, id), isNew = k.score === null; R = Object.assign({ mode: 'lesson', id, T: L.sitting(isNew ? 1 : Math.max(1, k.level - 1)), phase: 'learn', step: 0, trail: [], max: 15 }, o); if (R.mode === 'refresher') { R.max = 3; R.T.level = Math.min(2, R.T.level); } go('lesson'); }
  function startReviews() { const q = L.dueNow(S, today()); if (!q.length) return go('learn'); R = { mode: 'review', queue: q, id: q[0], T: L.sitting(3), phase: 'ask', trail: [], second: false }; go('lesson'); }
  views.lesson = el => { if (!R) return go('learn'); lessonStep(el); };
  function clearMaps() { [...live].forEach(m => m.destroy()); }
  function lessonHead() { const n = { lesson: 'Lesson', refresher: 'Refresher', review: 'Review' }[R.mode]; return `<div class="lhead"><div><a class="small" href="#learn">Topics</a><h1 style="font-size:clamp(22px,3vw,30px)">${L.skill(R.id).name}</h1></div><div class="row">${R.phase === 'ask' && R.mode !== 'review' ? '<button class="btn bare" type="button" data-idea>See the lesson</button>' : `<span class="mute small">${n}${R.mode === 'review' ? `, ${R.queue.length} left` : ''}</span>`}<div class="dots" role="img" aria-label="${R.trail.filter(Boolean).length} of ${R.trail.length} right">${R.trail.slice(-15).map(x => `<i class="${x ? 'y' : 'n'}"></i>`).join('')}</div></div></div>`; }
  function lessonStep(el) {
    clearMaps(); scrollTo(0, 0);
    if (R.phase === 'learn') return learnView(el);
    if (R.phase === 'done') return doneView(el);
    const lv = R.mode === 'review' ? (R.second ? 2 : 3) : R.easy ? 1 : R.T.level, q = L.unseen(S, () => L.question(R.id, lv));
    el.innerHTML = `<div class="wrap">${lessonHead()}<div data-q></div></div>`;
    askQuestion($('[data-q]', el), q, { after: r => afterAnswer(el, q, r) });
    const back = $('[data-idea]', el); if (back) back.onclick = () => { R.phase = 'learn'; lessonStep(el); };
  }
  /* The teaching part: short steps, each with a picture to play with. Questions come only when asked for. */
  function learnView(el, C) {
    const at = C || R, steps = C ? C.steps : L.LESSONS[R.id].steps, last = steps.length - 1; let cur = null, key = '';
    const tick = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>');
    el.innerHTML = `<div class="wrap learnpg"><div class="lhead"><div><a class="small" href="${C ? C.home || '#slides' : '#learn'}">${C ? C.homeName || 'Full course' : 'Topics'}</a><h1>${C ? C.name : L.skill(R.id).name}</h1></div><div class="row">${document.fullscreenEnabled ? round('data-full', 'full', 'Full screen') : ''}<button class="btn" type="button" data-go>${C && C.quick ? C.quick() : ic('quiz') + 'Quiz'}</button></div></div><div class="tbody"><div class="viz" data-f></div><div class="words" aria-live="polite"></div></div><div class="tnav">${round('data-to="-1"', 'back', 'Back')}<div class="track" role="group" aria-label="Slides">${steps.map((q, i) => `<button type="button" data-at="${i}" aria-label="Slide ${i + 1}: ${esc(q[0])}"></button>`).join('')}</div><span class="count" aria-hidden="true"></span><button class="btn main" type="button" data-to="1"></button></div></div>`;
    const V = $('.viz', el), page = $('.learnpg', el);
    function draw() {
      const [head, text, v] = steps[at.step]; let more = '';
      const sl = v.v ? v : KS.LESSON[v.k] ? KS.LESSON[v.k](v) : null, k = sl ? 'slide' : v.k === 'kit' ? 'kit' + v.ex.id : v.k === 'map' ? 'map' + v.n : v.k === 'chip' ? 'chip' : v.k + at.step;
      if (k !== key) { if (cur) { cur.destroy(); cur = null; } V.className = 'viz'; V.innerHTML = ''; V.onclick = null; }
      const put = (t, m) => { const h = `<h2>${tick(head)}</h2>${t ? `<p>${tick(t)}</p>` : ''}${m ? `<p>${esc(m)}</p>` : ''}${at.step === last && v.ones ? `<div><button class="btn bare" type="button" data-calc>Open this ${v.k === 'qm' ? 'question' : 'map'} in the calculator</button></div>` : ''}`; if (put.old !== h) { put.old = h; $('.words', el).innerHTML = h; } };
      if (sl) {
        if (v.k === 'qm' && !text) more = Q.caption(K.qm(K.listTable(v.ones, v.xs || '', v.n, 1), v.n, v.form || 'sop'), v.step);
        const say = s => put(KS.words(text, s), more); V.classList.add('fit', 'tall', 'sl'); key = k;
        if (cur) { cur.say = say; cur.update(sl); } else { const box = { say }; cur = mountSlide(V, sl, s => (cur || box).say(s)); cur.say = say; }
      } else if (v.k === 'map') {
        const table = K.listTable(v.ones, v.xs, v.n, 1), cubes = (v.show || []).map(t => K.cellsToCube(L.groupOf(t, v.n), v.n)); if (v.hl !== undefined) more = L.explain(cubes[v.hl], v.n);
        const lit = c => { const f = K.range(v.n).map(q => c ^ K.bitOf(v.n, q)); return { at: c, own: f.filter(x => (x ^ c) < 16), other: f.filter(x => (x ^ c) >= 16) }; };
        const o = { n: v.n, table, groups: cubes.map((c, i) => ({ cells: K.cubeCells(c, v.n), color: i })), hl: null, hint: v.dots ? L.groupOf(v.dots, v.n) : null, hintRun: at.step, lit: v.near !== undefined ? lit(v.near) : null, tap: v.near !== undefined ? c => cur.update({ lit: lit(c) }) : null };
        if (cur && k === key) cur.update(o); else cur = mountMap(V, o);
      } else if (v.k === 'kit' || v.k === 'chip') { const say = t => put(t === undefined ? text : t, more); V.classList.add('fit', 'tall', 'sl'); say(); if (cur && k === key) cur.update(v, say); else cur = Lab.slide(V, v, say); key = k;
      } else if (v.k === 'fold') cur = mountFold(V, { n: v.n, t: v.t, cap: phone.matches ? .3 : .42 });
      if (!sl) { key = k; if (v.k !== 'kit' && v.k !== 'chip') put(text, more); }
      $('[data-to="-1"]', el).disabled = !at.step; $('[data-to="1"]', el).innerHTML = at.step === last ? (C && C.endIcon ? ic(C.endIcon) : ic('quiz')) + (C ? C.end : 'Quiz') : 'Next' + ic('next'); $('.count', el).textContent = `${at.step + 1}/${last + 1}`; $$('[data-at]', el).forEach((b, i) => { b.setAttribute('aria-pressed', i === at.step); b.classList.toggle('past', i < at.step); }); if (C && C.moved) C.moved(at.step === last, $('[data-go]', el));
    }
    const ask = () => { document.removeEventListener('keydown', keys); if (C) return C.done(); R.phase = 'ask'; lessonStep(el); }, to = i => { if (i > last) return ask(); if (i < 0) return; at.step = i; draw(); };
    const keys = e => { if (dlg.open || e.target.closest('input,select,[data-pos]')) return; if (e.key === 'ArrowRight' && at.step < last) to(at.step + 1); if (e.key === 'ArrowLeft') to(at.step - 1); };
    document.addEventListener('keydown', keys); onLeave(() => document.removeEventListener('keydown', keys));
    page.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-to],[data-at],[data-calc],[data-full]'); if (!b) return; if (b.dataset.full !== undefined) return document.fullscreenElement ? document.exitFullscreen() : page.requestFullscreen().catch(() => toast('Full screen is not available here')); if (b.dataset.go !== undefined) return C && C.go ? C.go() : ask(); if (b.dataset.to) return to(at.step + +b.dataset.to); if (b.dataset.at) return to(+b.dataset.at); const v = steps[at.step][2]; toCalc(v.n, K.listTable(v.ones, v.xs || '', v.n, 1), v.k === 'qm' ? v.form || 'sop' : null); });
    draw();
  }
  /* A 3D slide: the stage, and under it the switches and the play controls. Without WebGL it is drawn flat. */
  function mountSlide(host, sl, say, solved) {
    let s, st = null, dead = false, timer = 0, on = false, halt = false;
    KS.tall = phone.matches; host.innerHTML = '<div class="slide"><p class="goal" aria-live="polite" hidden></p><div class="stage"></div><div class="slidebar"></div></div>';
    const box = $('.stage', host), bar = $('.slidebar', host);
    const keysOf = () => Object.keys(sl.in || {});
    function controls() {
      const ks = keysOf(), few = ks.length <= 5;
      bar.innerHTML = ks.map((k, i) => `<button type="button" class="tog${few ? '' : ' vh'}" data-tog="${k}" aria-pressed="${!!+s[k]}"><i>${esc(sl.names ? sl.names[i] : ks.join('') === 'pqrs' ? `Bit ${8 >> i}` : k)}</i><b>${s[k] === '-' ? '–' : s[k]}</b></button>`).join('') + (few || !ks.length ? '' : '<span class="mute small">Tap the blocks</span>') + Object.keys(sl.act || {}).map(a => `<button type="button" class="btn main" data-doit="${a}">${ic(a === 'Clock' ? 'square' : a === 'Flip' ? 'reset' : 'dice')}${a}</button>`).join('') + (sl.play ? `<button type="button" class="rnd" data-play></button><input type="range" class="scrub" min="0" max="${sl.play.n - 1}" step="1" value="${s.k}" aria-label="Drag through the animation">` : '');
    }
    const face = () => { const p = $('[data-play]', bar); if (p) { p.innerHTML = ic(on ? 'pause' : 'play'); p.setAttribute('aria-label', on ? 'Pause' : 'Play'); } };
    let won = false; const G = $('.goal', host), goalLine = () => { G.hidden = !sl.goal; if (sl.goal) { G.className = won ? 'goal done' : 'goal'; G.innerHTML = won ? ic('check') + 'Done' : ic('star') + esc(sl.goal[0][0].toUpperCase() + sl.goal[0].slice(1)); } };
    function show(full) {
      const l = KS.things(sl, s); box.setAttribute('role', 'group'); box.setAttribute('aria-label', KS.read(l)); if (st) st.set(l, full ? KS.space(sl) : null); else if (!hasGL() || sceneBad) box.innerHTML = KS.svg(sl, s); say(s);
      const r = $('.scrub', bar); if (r) r.value = s.k; if (sl.goal && !won && sl.goal[1](s)) { won = true; goalLine(); if (st) st.cheer(); if (solved) solved(); }
    }
    const tick = () => { clearTimeout(timer); if (on && !dead) timer = setTimeout(() => { if (document.hidden || dlg.open) return tick(); s.k = (s.k + 1) % sl.play.n; show(); tick(); }, sl.play.ms * (typeof sl.play.hold === 'number' && s.k === sl.play.n - 1 ? sl.play.hold : 1)); };
    function start(next) { clearTimeout(timer); sl = next; s = KS.fresh(sl); won = false; goalLine(); on = !!sl.play && sl.play.at === undefined && !S.settings.calm && !halt; controls(); face(); show(true); tick(); }
    const stop = () => { on = false; halt = true; clearTimeout(timer); const p = $('[data-play]', bar); if (p) { face(); } };
    function tap(k) { if (!KS.tap(sl, s, k)) return; if (k[0] === '@') stop(); $$('.tog', bar).forEach(b => { b.setAttribute('aria-pressed', !!+s[b.dataset.tog]); $('b', b).textContent = s[b.dataset.tog] === '-' ? '–' : s[b.dataset.tog]; }); show(); }
    host.onclick = e => {
      const t = e.target.closest('[data-tog],[data-tap],[data-doit],[data-play]'); if (!t) return;
      if (t.dataset.tog || t.dataset.tap) return tap(t.dataset.tog || t.dataset.tap);
      if (t.dataset.doit) { sl.act[t.dataset.doit](s); show(); if (sl.play) { on = !S.settings.calm; halt = false; face(); tick(); } return; }
      if (t.dataset.play !== undefined) { on = !on; halt = !on; face(); return tick(); }
    };
    bar.oninput = e => { if (e.target.matches('.scrub')) { stop(); s.k = +e.target.value; show(); } };
    const open = () => stageMod().then(m => { if (dead || st) return; live.forEach(q => q !== api && q.pause()); box.innerHTML = ''; st = m.stage(box, { tap }); show(true); }).catch(() => { sceneBad = true; if (!dead) show(true); });
    const api = { update: start, cheer() { if (st) st.cheer(); }, pause() { if (st) { st.destroy(); st = null; } }, redo() { if (!st && !dead && hasGL() && !sceneBad) open(); }, destroy() { dead = true; clearTimeout(timer); if (st) st.destroy(); live.delete(api); } };
    live.add(api); start(sl); if (hasGL() && !sceneBad) open(); return api;
  }
  function toCalc(n, table, qform) { S.method = qform ? 'qm' : 'kmap'; undo.push({ n: S.solve.n, names: S.solve.names, table: S.solve.table }); Object.assign(S.solve, { n, names: K.LETTERS.slice(0, n), table: table.slice(), mode: 'solve', input: qform ? 'ask' : 'map', form: qform || 'sop', qstep: 'group' }); save(); go('solve'); }
  function afterAnswer(el, q, r) {
    const k = L.of(S, R.id);
    if (R.mode === 'review') {
      if (r.right && !r.sure && !R.second) { R.second = true; return lessonStep(el); }
      L.reviewed(S, R.id, r.right, today()); save(); const id = R.id; R.second = false; R.queue.shift();
      if (!r.right) { const rest = R.queue.slice(); openDialog('A short refresher', `<p>${L.skill(id).name} will come back tomorrow. Look at the idea again now?</p><div class="row"><button class="btn main" type="button" data-do="yes">Show me the idea</button><button class="btn" type="button" data-do="no">Carry on</button></div>`, { on: a => { dlg.close(); if (a === 'yes') startLesson(id, { mode: 'refresher', then: rest.length ? 'reviews' : null }); else nextReview(el); } }); return; }
      return nextReview(el);
    }
    if (R.easy) { R.phase = 'done'; R.end = 'pause'; return lessonStep(el); }
    if (R.mode === 'refresher') { if (R.T.count >= R.max) { R.phase = 'done'; R.end = 'ref'; } return lessonStep(el); }
    k.level = R.T.level; save();
    if (r.finished && !k.done) { L.finish(S, R.id, today()); save(); R.phase = 'done'; R.end = 'finished'; return lessonStep(el); }
    if (r.act === 'earlier' && L.skill(R.id).on.length) { const g = L.gap(S, R.id) || L.skill(R.id).on[0]; openDialog('One step back', `<p>This uses an idea from ${L.skill(g).name}. A short refresher may help.</p><div class="row"><button class="btn main" type="button" data-do="yes">Take the refresher</button><button class="btn" type="button" data-do="no">Keep going</button></div>`, { on: a => { dlg.close(); a === 'yes' ? startLesson(g, { mode: 'refresher', then: R.id }) : lessonStep(el); } }); return; }
    if (R.T.count >= R.max) R.easy = true;
    lessonStep(el);
  }
  function nextReview(el) { if (!R.queue.length) { R.phase = 'done'; R.end = 'reviews'; } else R.id = R.queue[0]; lessonStep(el); }
  function doneView(el) {
    const n = L.nextSkill(S, S.method), M = {
      finished: ['Skill finished', `${L.skill(R.id).name} is done. A short review comes on ${S.skills[R.id].due ? niceDay(S.skills[R.id].due) : 'another day'}, so it stays with you.`], pause: ['Good place to stop', 'Your progress is saved. The next session starts with something easy.'],
      ref: ['Refresher done', R.then && R.then !== 'reviews' ? `Ready for ${L.skill(R.then).name}.` : 'That skill will come back tomorrow.'], reviews: ['Reviews done', 'Everything due today is checked.']
    }[R.end];
    el.innerHTML = `<div class="wrap">${lessonHead()}<div class="lesson solo"><div class="stackv"><h2 class="score" style="font-size:clamp(34px,6vw,52px)">${M[0]}</h2><p>${M[1]}</p><div class="row">${R.end === 'pause' ? '<button class="btn main" type="button" data-d="more">Keep going</button>' : ''}${R.end === 'ref' && R.then ? `<button class="btn main" type="button" data-d="then">Continue</button>` : ''}${(R.end === 'finished' || R.end === 'reviews') && n ? `<button class="btn main" type="button" data-d="next">Next: ${n.name}</button>` : ''}${R.end === 'finished' && (L.skill(R.id).n || L.skill(R.id).track) ? '<a class="btn" href="#practice">Practise this</a>' : ''}<a class="btn" href="#learn">All topics</a></div></div></div></div>`;
    el.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; el.onclick = null; if (b.dataset.d === 'more') startLesson(R.id); else if (b.dataset.d === 'then') R.then === 'reviews' ? startReviews() : startLesson(R.then); else openTopic(n.id, true); };
  }

  /* ---------- One question, any kind ---------- */
  function askQuestion(host, q, o) {
    const work = q.kind === 'qm', onDraw = q.kind === 'draw' || work, map = isMapFig(q.fig) || onDraw; let chosen = null, hints = 0, spent = 0, since = performance.now(), over = false, pad = null, fig = null;
    const vis = () => { if (document.hidden) spent += performance.now() - since; else since = performance.now(); }; document.addEventListener('visibilitychange', vis); onLeave(() => document.removeEventListener('visibilitychange', vis));
    const secs = () => (spent + (document.hidden ? 0 : performance.now() - since)) / 1000;
    host.innerHTML = `<div class="lesson ${q.fig || map ? '' : 'solo'}">${q.fig || map ? '<div data-fig></div>' : ''}<div class="stackv"><p class="ask">${q.ask}</p><div data-in></div><div data-hint class="stackv"></div><div class="row" data-btns></div><div data-say class="stackv" aria-live="polite"></div></div></div>`;
    const F = $('[data-fig]', host), I = $('[data-in]', host), B = $('[data-btns]', host), say = $('[data-say]', host);
    if (q.kind === 'draw') pad = mountPad(F, { n: q.n, table: q.table, groups: q.given, locked: () => over });
    else if (work) { F.classList.add('fit', 'tall'); const h = document.createElement('div'); h.className = 'mapbox'; F.append(h); pad = Q.pad(h, { n: q.n, table: q.table, form: q.form, state: q.start ? JSON.parse(JSON.stringify(q.start)) : null, locked: () => over }); }
    else if (isMapFig(q.fig)) fig = mountMap(F, { n: q.fig.n, table: q.fig.table, groups: q.fig.groups, hl: q.fig.hl });
    else if (F) F.innerHTML = figure(q.fig);
    if (q.kind === 'choice') { I.innerHTML = `<div class="opts${q.options.every(o => o.t.length < 8) ? ' short' : ''}">${q.options.map((c, i) => `<button type="button" data-o="${i}" aria-pressed="false">${c.t.length < 14 && /[A-F'01]/.test(c.t) && !/\s\w{3}/.test(c.t) ? `<code>${esc(c.t)}</code>` : esc(c.t)}</button>`).join('')}</div>`; I.onclick = e => { const b = e.target.closest('[data-o]'); if (!b || over) return; chosen = +b.dataset.o; $$('[data-o]', I).forEach(x => x.setAttribute('aria-pressed', x === b)); btns(); }; }
    if (q.kind === 'text') { I.innerHTML = `<input class="code" type="text" id="ans" aria-label="Your answer" autocomplete="off" spellcheck="false" ${q.num ? 'inputmode="numeric"' : 'autocapitalize="characters"'}>`; const f = $('#ans', I); f.oninput = btns; if (matchMedia('(pointer:fine)').matches) f.focus({ preventScroll: true }); f.onkeydown = e => { if (e.key === 'Enter' && !over && f.value.trim()) submit(true); }; }
    const onMap = onDraw || (q.kind === 'text' && q.res && fig);
    const ready = () => q.kind === 'choice' ? chosen !== null : q.kind === 'text' ? !!$('#ans', I).value.trim() : true;
    function btns() {
      if (over) return; const d = ready() ? '' : 'disabled';
      B.innerHTML = o.quiz ? `<button class="btn main" type="button" data-b="sure" ${d}>${o.quiz === 2 ? 'Check' : "I'm sure"}</button>${o.quiz === 2 ? '' : `<button class="btn" type="button" data-b="unsure" ${d}>Not sure</button>`}<button class="btn" type="button" data-b="none">I don't know</button>`
        : `<button class="btn main" type="button" data-b="${o.simple ? 'check' : 'sure'}" ${d}>${ic('check')}Check</button>${(hints < 3 || onMap) ? round('data-b="hint"', 'bulb', 'Hint') : ''}`;
    }
    btns();
    B.onclick = e => { const b = e.target.closest('[data-b]'); if (!b || over) return; const a = b.dataset.b; if (a === 'hint') return hint(); if (a === 'none') { over = true; return o.after({ none: true }); } submit(a === 'sure'); };
    let told = [];
    function hint() {
      if (onDraw) { if (!pad.hint(q.res)) return toast('Every group you need is drawn. Remove any extra one.'); hints++; return; }
      if (onMap) { const c = L.nextHint(q.res, q.n, told); if (!c) return toast('All the groups are shown'); fig.update({ groups: told.map((g, i) => ({ cells: g, color: i })), hint: c }); fig.say(`Hint: cells ${c.join(', ')}`); told.push(c); hints++; return; }
      const t = q.hints[hints]; hints++; $('[data-hint]', host).insertAdjacentHTML('beforeend', `<p class="hint">${esc(t)}</p>`); btns(); }
    function judge() {
      if (q.kind === 'choice') return { ok: !!q.options[chosen].ok, note: q.options[chosen].why };
      if (q.kind === 'text') return L.markText(q, $('#ans', I).value);
      if (pad.pending) return { retry: true, note: 'Add the selected cells as a group first.' }; const c = work ? pad.check() : K.check(pad.groups, q.table, q.n, q.res); return { ok: c.ok, note: c.msg, mistake: c.type, check: c };
    }
    function submit(sure) {
      const j = judge(); if (j.retry) { say.innerHTML = `<div class="say"><span>${esc(j.note)}</span></div>`; return; }
      const time = secs(); over = true; if (o.quiz) return o.after({ right: j.ok, sure });
      let r = { right: j.ok, sure }; { const a = L.record(S, q, { right: j.ok, secs: time, hints, sure, mistake: j.mistake }); Object.assign(r, a); r.act = R ? L.step(R.T, a.path) : null; if (R) R.trail.push(j.ok); save(); }
      B.innerHTML = ''; if (q.kind === 'choice') $$('[data-o]', I).forEach((b, i) => { b.disabled = true; if (q.options[i].ok) b.classList.add('right'); else if (i === chosen) b.classList.add('miss'); }); if (q.kind === 'text') $('#ans', I).disabled = true;
      feedback(j, r);
    }
    function feedback(j, r) {
      $('.lesson', host).classList.add('over');
      const draw = onDraw, ansNow = () => work ? pad.text() : pad.groups.map(g => K.termText(K.cellsToCube(g, q.n), q.n)).join(' + '), full = K.answerText(q.res || { constant: 0 }, q.n || 1, null, q.form), showAll = () => work ? pad.solve() : pad.set(q.res.best.map(g => K.cubeCells(g, q.n))), others = !work && draw && j.ok && j.check.others, next = `<button class="btn main" type="button" data-f="next">Next${ic('next')}</button>`;
      let h;
      if (j.ok) h = `<div class="say good"><b>Correct</b><span>${draw ? `F = <code>${ansNow()}</code>` : q.tell}</span>${others ? '<span>There is another answer just as short.</span>' : ''}<div class="row">${next}${others ? '<button class="btn" type="button" data-f="other">See it</button>' : ''}</div></div>`;
      else { if (draw) showAll(); h = `<div class="say bad"><b>Wrong</b><span>${draw ? `Solution: F = <code>${full}</code>` : q.tell}</span><div class="row">${next}</div></div>`; }
      say.innerHTML = h;
      let alt = 0; const nb = $('[data-f=next]', say); nb && nb.focus({ preventScroll: true }); say.scrollIntoView({ block: 'nearest', behavior: S.settings.calm ? 'auto' : 'smooth' });
      say.onclick = e => {
        const b = e.target.closest('[data-f]'); if (!b) return; const a = b.dataset.f;
        if (a === 'next') { say.onclick = null; o.after(r); }
        if (a === 'other') { const A = q.res.answers; const mineKey = pad.groups.map(g => g.join()).sort().join('|'); do alt = (alt + 1) % A.length; while (A[alt].map(g => K.cubeCells(g, q.n).join()).sort().join('|') === mineKey); pad.set(A[alt].map(g => K.cubeCells(g, q.n))); }
      };
    }
    return { pad, fig };
  }

  /* ---------- Placement quiz ---------- */
  views.quiz = el => {
    const Z = { i: 0, known: [], second: false };
    const ask = () => { clearMaps(); el.innerHTML = `<div class="wrap"><div class="lhead"><div><a class="small" href="#learn">Topics</a><h1 style="font-size:clamp(22px,3vw,30px)">Find your starting point</h1></div><span class="mute">${L.QUIZ[Z.i][0]}</span></div><div data-q></div></div>`; askQuestion($('[data-q]', el), L.quizItem(Z.i, Z.second), { quiz: Z.second ? 2 : 1, after: r => { const a = r.none ? 'none' : Z.second ? (r.right ? 'right' : 'wrong') : r.right ? (r.sure ? 'sure' : 'unsure') : 'wrong'; if (L.quizMove(Z, a)) end(); else ask(); } }); };
    function end() {
      clearMaps(); L.quizDone(S, Z, today()); save(); const names = Z.known.map(([id]) => L.QUIZ.find(q => q[1] === id)[0].toLowerCase()), s = L.skill(Z.stop);
      const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      el.innerHTML = `<div class="wrap lesson solo" style="padding-top:40px"><div class="stackv"><h1>${list ? `You know ${list}.` : "Let's begin at the beginning."}</h1><p class="ask" style="font-weight:400">Let's start with ${s.name.replace(/^[BLMGD]/, c => c.toLowerCase())}.</p><div class="row"><button class="btn main" type="button" data-s>Start the lesson</button></div><label class="f" style="max-width:340px">Start somewhere else<select id="sw">${L.track('kmap').map(k => `<option value="${k.id}" ${k.id === s.id ? 'selected' : ''}>${k.name}</option>`).join('')}</select></label></div></div>`;
      $('#sw', el).onchange = e => { S.start = e.target.value; save(); }; $('[data-s]', el).onclick = () => startLesson(S.start);
    }
    ask();
  };

  /* ================= Practice ================= */
  let prac = { mode: 'draw', n: 4 };
  views.practice = el => {
    if (isQM()) return qmPractice(el);
    R = null; const top = L.topMistake(S);
    el.innerHTML = `<div class="wrap"><div class="lhead prac"><h1>Practice</h1><div class="row"><div data-mode></div><select id="pz" aria-label="Variables">${[3, 4, 5, 6].map(n => `<option value="${n}" ${n === prac.n ? 'selected' : ''}>${n} ${phone.matches ? 'vars' : 'variables'}</option>`).join('')}</select></div></div><p class="mute about" style="margin-top:4px">${top ? `Most maps here train your most common mistake lately: ${L.MISTAKES[top][0].toLowerCase()}.` : 'New maps every time. As you play, they adjust to the mistakes you make.'}</p><div data-q></div></div>`;
    const ctl = () => { $('[data-mode]', el).innerHTML = seg('m', [['draw', ic('hand') + 'Group'], ['find', ic('search') + 'Mistakes']], prac.mode, 'Practice mode'); }; $('#pz', el).onchange = e => { prac.n = +e.target.value; deal(); };
    const deal = () => { clearMaps(); ctl(); const h = $('[data-q]', el); if (prac.mode === 'find') return find(h); askQuestion(h, L.unseen(S, () => L.practice(S, prac.n)), { simple: true, after: deal }); };
    function find(h) {
      const b = L.unseen(S, () => L.broken(prac.n)), t0 = performance.now(); let done = false;
      h.innerHTML = `<div class="lesson"><div data-m></div><div class="stackv"><p class="ask">Someone wrote this answer. What went wrong?</p><p><code style="font-size:19px">F = ${b.terms.join(' + ')}</code></p><div class="opts">${L.FIND.map(t => `<button type="button" data-o="${t}">${L.MISTAKES[t][0]}</button>`).join('')}</div><div data-say></div></div></div>`;
      const map = mountMap($('[data-m]', h), { n: b.n, table: b.table, badCols: b.badCols, groups: b.groups.map((c, i) => ({ cells: c, color: i })) });
      h.querySelector('.opts').onclick = e => {
        const x = e.target.closest('[data-o]'); if (!x || done) return; done = true; const ok = x.dataset.o === b.type; L.record(S, b, { right: ok, secs: (performance.now() - t0) / 1000, hints: 0, sure: false }); save();
        $$('[data-o]', h).forEach(q => { q.disabled = true; if (q.dataset.o === b.type) q.classList.add('right'); else if (q === x) q.classList.add('miss'); }); if (b.at >= 0) map.update({ hl: b.at }); if (b.type === 'uncovered') { const s = new Set(b.groups.flat()); map.update({ bad: K.pick(b.table, 1).filter(c => !s.has(c)) }); }
        $('[data-say]', h).innerHTML = `<div class="say ${ok ? 'good' : 'bad'}"><b>${ok ? 'Correct' : 'Wrong'}</b><span>Solution: F = <code>${K.answerText(b.res, b.n)}</code></span><div class="row"><button class="btn main" type="button" data-n>Next${ic('next')}</button></div></div>`; $('[data-n]', h).onclick = deal; $('[data-n]', h).focus({ preventScroll: true }); $('[data-say]', h).scrollIntoView({ block: 'nearest' });
      };
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-act=m]'); if (!b) return; prac.mode = b.dataset.v; deal(); });
    deal();
  };

  const caseOpts = (sel, any) => [...(any ? [['any', 'Mixed']] : []), ...(phone.matches ? [['without', 'No Xs'], ['with', 'With Xs'], ['pos', 'POS']] : Object.entries(Q.CASES))].map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
  let qprac = { mode: 'work', n: 4, kase: 'any' };
  function qmPractice(el) {
    R = null;
    el.innerHTML = `<div class="wrap"><div class="lhead prac"><h1>QM practice</h1><div class="row"><div data-mode></div><select id="qm2" aria-label="Kind of problem">${caseOpts(qprac.kase, true)}</select><select id="qm3" aria-label="Variables">${[3, 4, 5].map(n => `<option value="${n}" ${n === qprac.n ? 'selected' : ''}>${n} ${phone.matches ? 'vars' : 'variables'}</option>`).join('')}</select></div></div><div data-q></div></div>`;
    const h = $('[data-q]', el), deal = () => { clearMaps(); $('[data-mode]', el).innerHTML = seg('qm', [['work', ic('hand') + 'Solve'], ['find', ic('search') + 'Mistakes']], qprac.mode, 'Practice mode'); if (qprac.mode === 'find') return find(); askQuestion(h, L.unseen(S, () => L.qmProblem(qprac.kase, qprac.n)), { simple: true, after: deal }); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-act=qm]'); if (b) { qprac.mode = b.dataset.v; deal(); } });
    el.onchange = e => { if (!/^qm\d$/.test(e.target.id)) return; qprac = { mode: qprac.mode, kase: $('#qm2', el).value, n: +$('#qm3', el).value }; deal(); };
    function find() {
      const b = L.unseen(S, () => L.qmBroken(qprac.n)), t0 = performance.now(); let done = false;
      h.innerHTML = `<div class="lesson"><div data-m class="fit tall"><div class="mapbox"><div class="qm plain"><p class="qcap"><code>${b.lead}</code></p><p class="qcap">Rows with no tick: <code>${b.listed.map(Q.dash).join(', ')}</code>${b.type === 'join' ? `. Joined: <code>${Q.dash(b.rows[b.rows.length - 1].pattern)}</code> from ${b.rows[b.rows.length - 1].note}` : ''}</p><div class="qbody"><div class="qchart"><table><tr><th></th><th>Term</th>${b.cols.map(c => `<th>${c}</th>`).join('')}</tr>${b.rows.map(w => `<tr><th>${w.name}</th><td class="tm">${w.term}<small>${Q.dash(w.pattern)}</small></td>${b.cols.map(c => `<td class="${w.marks.includes(c) ? 'x' : ''}">${w.marks.includes(c) ? '×' : ''}</td>`).join('')}</tr>`).join('')}</table></div></div></div></div></div><div class="stackv"><p class="ask">Someone wrote F = <code>${b.shown}</code>. What went wrong?</p><div class="opts">${Object.entries(L.QM_FIND).map(([t, v]) => `<button type="button" data-o="${t}">${v[0]}</button>`).join('')}</div><div data-say></div></div></div>`;
      $('.opts', h).onclick = e => {
        const x = e.target.closest('[data-o]'); if (!x || done) return; done = true; const ok = x.dataset.o === b.type; L.record(S, b, { right: ok, secs: (performance.now() - t0) / 1000, hints: 0, sure: false }); save();
        $$('[data-o]', h).forEach(q => { q.disabled = true; if (q.dataset.o === b.type) q.classList.add('right'); else if (q === x) q.classList.add('miss'); });
        $('[data-say]', h).innerHTML = `<div class="say ${ok ? 'good' : 'bad'}"><b>${ok ? 'Correct' : 'Wrong'}</b><span>Solution: F = <code>${b.right}</code></span><div class="row"><button class="btn main" type="button" data-n>Next${ic('next')}</button></div></div>`; $('[data-n]', h).onclick = deal; $('[data-say]', h).scrollIntoView({ block: 'nearest' });
      };
    }
    deal();
  }

  /* ================= Daily puzzle ================= */
  let qday = null;
  function qmDaily(el) {
    const t = today(), W = ['pos', 'without', 'with', 'pos', 'without', 'with', 'pos'], wd = x => { const [y, m, d] = x.split('-').map(Number); return new Date(y, m - 1, d).getDay(); }, n = S.dq.n, kaseOf = x => S.dq.kase || W[wd(x)], id = x => `q${x}-${kaseOf(x)}-${n}`, blankRec = () => ({ checks: 0, done: false, state: null });
    const rnd = qday === 'random' || (!qday && S.daily[id(t)] && S.daily[id(t)].done), d = !rnd && qday && qday <= t ? qday : t, kase = kaseOf(d), slot = `q${kase}${n}`; let p, rec;
    if (rnd) { let g = S.play[slot]; if (!g || g.rec.done) { const z = L.unseen(S, () => L.qmProblem(kase, n)); g = S.play[slot] = { n: z.n, table: z.table, form: z.form, rec: blankRec() }; save(); } p = g; rec = g.rec; }
    else { const [y, m, q] = d.split('-').map(Number); p = L.qmProblem(kase, n, K.rng((y * 10000 + m * 100 + q) * 100 + n * 10 + Object.keys(Q.CASES).indexOf(kase))); L.mark(S, p); rec = S.daily[id(d)] || blankRec(); }
    const fresh = () => { delete S.play[slot]; qday = 'random'; save(); route(); };
    el.innerHTML = `<div class="wrap"><div class="lhead prac"><div class="ttl"><h1>Daily QM</h1><p class="mute">${rnd ? 'Random problem' : niceDay(d)}</p></div><div class="row"><select id="qk" aria-label="Kind of problem">${caseOpts(kase)}</select><select id="qn" aria-label="Variables">${[3, 4, 5].map(q => `<option value="${q}" ${q === n ? 'selected' : ''}>${q} ${phone.matches ? 'vars' : 'variables'}</option>`).join('')}</select><select id="qd" aria-label="Choose a day"><option value="random" ${rnd ? 'selected' : ''}>Random</option>${K.range(7).map(i => L.plus(t, -i)).map(x => `<option value="${x}" ${!rnd && x === d ? 'selected' : ''}>${x === t ? 'Today' : niceDay(x)}${S.daily[id(x)] && S.daily[id(x)].done ? ', solved' : ''}</option>`).join('')}</select></div></div><div class="lesson"><div data-pad class="fit tall"><div class="mapbox"></div></div><div class="stackv"><p class="ask"><code>${L.givenList(p)}</code></p><p class="mute about">Join the rows, then pick the fewest rows from the chart.</p><div class="row"><button class="btn main" type="button" data-c>${ic('check')}Check</button>${round('data-h', 'bulb', 'Hint')}${round('data-new', 'dice', 'New problem')}</div><div data-say aria-live="polite"></div></div></div></div>`;
    const say = $('[data-say]', el), keep = () => { if (!rnd) S.daily[id(d)] = rec; save(); }, pad = Q.pad($('.mapbox', el), { n: p.n, table: p.table, form: p.form, state: rec.state && JSON.parse(JSON.stringify(rec.state)), locked: () => rec.done, change: s => { rec.state = s; keep(); } });
    const won = () => { $('.lesson', el).classList.add('over'); say.innerHTML = `<div class="say good"><b>Solved in ${rec.checks} check${rec.checks === 1 ? '' : 's'}</b><span>F = <code>${pad.text()}</code></span><div class="row"><button class="btn main" type="button" data-next>Next problem</button></div></div>`; $('[data-next]', say).onclick = fresh; }; if (rec.done) won();
    $('#qk', el).onchange = e => { S.dq.kase = e.target.value; qday = rnd ? 'random' : d; save(); route(); }; $('#qn', el).onchange = e => { S.dq.n = +e.target.value; qday = rnd ? 'random' : d; save(); route(); }; $('#qd', el).onchange = e => { qday = e.target.value; route(); };
    $('[data-new]', el).onclick = fresh; $('[data-h]', el).onclick = () => { if (rec.done) return; say.innerHTML = ''; if (!pad.hint()) toast('Every row you need is picked. Remove any extra one.'); };
    $('[data-c]', el).onclick = () => { if (rec.done) return; rec.checks++; const c = pad.check(); if (c.ok) { rec.done = true; if (rnd) S.solved++; keep(); won(); } else { say.innerHTML = `<div class="say bad"><b>${esc(c.msg)}</b></div>`; keep(); } };
  }

  let dday = null;
  views.daily = el => {
    if (isQM()) return qmDaily(el);
    const t = today(), today1 = S.daily[S.dailyN && S.dailyN !== L.dailySize(t) ? `${t}-${S.dailyN}` : t];
    // Once today's puzzle is solved, the page moves on to random ones.
    const rnd = dday === 'random' || (!dday && !!today1 && today1.done), d = !rnd && dday && dday <= t ? dday : t, own = L.dailySize(d), size = S.dailyN || own, id = x => (S.dailyN && S.dailyN !== L.dailySize(x)) ? `${x}-${S.dailyN}` : x, blankRec = () => ({ checks: 0, done: false, groups: [] });
    let p, rec;
    if (rnd) { let g = S.play[size]; if (!g || g.rec.done) { g = S.play[size] = Object.assign(L.surprise(S, size), { rec: blankRec() }); save(); } p = { n: g.n, table: g.table, name: g.name, res: K.solveTable(g.table, g.n, 'sop'), ask: 'Draw the groups for the shortest answer.' }; rec = g.rec; }
    else { p = L.daily(d, size); L.mark(S, p); rec = S.daily[id(d)] || blankRec(); }
    const fresh = () => { if (S.play[size]) delete S.play[size]; dday = 'random'; save(); route(); };
    const past = K.range(7).map(i => L.plus(t, -i));
    el.innerHTML = `<div class="wrap"><div class="lhead"><div><h1>Daily puzzle</h1><p class="mute">${rnd ? 'Random puzzle' : niceDay(d)}. ${p.name}.</p></div><div class="row"><select id="dn" aria-label="Number of variables" style="width:auto">${[2, 3, 4, 5, 6].map(q => `<option value="${q}" ${q === p.n ? 'selected' : ''}>${q} ${phone.matches ? 'vars' : 'variables'}</option>`).join('')}</select><select id="dd" aria-label="Choose a day" style="width:auto"><option value="random" ${rnd ? 'selected' : ''}>Random</option>${past.map(x => `<option value="${x}" ${!rnd && x === d ? 'selected' : ''}>${x === t ? 'Today' : niceDay(x)}${S.daily[id(x)] && S.daily[id(x)].done ? ', solved' : ''}</option>`).join('')}</select></div></div><div class="lesson"><div data-pad></div><div class="stackv"><p class="ask">${p.ask}</p><p class="mute about">${rnd ? 'A new map each time, made on this device. It will not repeat one you have had.' : 'Everyone gets the same map for each size. Check as often as you like.'}</p><div class="row"><button class="btn main" type="button" data-c>${ic('check')}Check</button>${round('data-h', 'bulb', 'Hint')}${round('data-new', 'dice', 'New puzzle')}</div><div data-say aria-live="polite"></div></div></div></div>`;
    $('#dn', el).onchange = e => { S.dailyN = +e.target.value; dday = rnd ? 'random' : d; save(); route(); };
    $('[data-new]', el).onclick = fresh;
    $('#dd', el).onchange = e => { dday = e.target.value; route(); };
    const drawn = rec.groups, say = $('[data-say]', el), pad = mountPad($('[data-pad]', el), { n: p.n, table: p.table, locked: () => rec.done, change: g => { rec.groups = g; } }); if (drawn.length) pad.set(drawn);
    const won = () => { $('.lesson', el).classList.add('over'); const s = `K-map puzzle, ${niceDay(d)}, ${p.n} variables: solved in ${rec.checks} check${rec.checks === 1 ? '' : 's'}`; say.innerHTML = `<div class="say good"><b>Solved in ${rec.checks} check${rec.checks === 1 ? '' : 's'}</b><span>F = <code>${rec.groups.map(g => K.termText(K.cellsToCube(g, p.n), p.n)).join(' + ')}</code></span><div class="row"><button class="btn main" type="button" data-next>Next puzzle</button>${rnd ? '' : '<button class="btn" type="button" data-share>Copy result</button>'}</div></div>`; if (!rnd) $('[data-share]', say).onclick = () => copy(s, 'Result'); $('[data-next]', say).onclick = fresh; };
    const keep = () => { if (rnd) { if (rec.done) S.solved++; return save(); } S.daily[id(d)] = rec; const old = Object.keys(S.daily).sort(); while (old.length > 200) delete S.daily[old.shift()]; save(); };
    if (rec.done) won();
    $('[data-h]', el).onclick = () => { if (rec.done) return; if (pad.hint(p.res)) say.innerHTML = ''; else toast('Every group you need is drawn. Remove any extra one.'); };
    $('[data-c]', el).onclick = () => { if (rec.done) return; if (pad.pending) return toast('Add the selected cells as a group first'); rec.checks++; const c = K.check(pad.groups, p.table, p.n, p.res); if (c.ok) { rec.done = true; pad.flag(null); won(); } else { pad.flag(c); say.innerHTML = `<div class="say bad"><b>${esc(c.msg)}</b></div>`; } keep(); };
  };

  /* ================= Lab ================= */
  const Lab = KLab({ $, $$, S: () => S, save, go, route, views, onLeave, openDialog, dlg, toast, ic, sign, mark: KI.mark, tool, round, seg, esc, phone, hasGL, stageMod, scene, live, learnView, mountSlide, clearMaps, bad: () => sceneBad });

  /* ================= Exam ================= */
  views.exam = el => {
    const E = S.exam;
    if (!E) {
      const qx = isQM(), tops = qx ? ['qsop', 'qdc', 'qpos'].map(L.skill) : L.SKILLS.filter(s => s.n);
      el.innerHTML = `<div class="wrap section stackv" style="max-width:760px;margin-left:auto;margin-right:auto"><h1>${qx ? 'QM exam' : 'Exam mode'}</h1><p>Timed, with no hints. Marks out of 10: ${qx ? 'joining rows 4, picking rows 3, final answer 3' : 'map 3, groups 4, terms 2, final answer 1'}. One early slip is counted once.</p><fieldset style="border:0;padding:0;margin:0"><legend class="sr">Topics</legend><div class="tops tiles">${tops.map(s => `<label class="tile pickt"><input class="sr" type="checkbox" value="${s.id}" ${qx || ['map3', 'map4', 'dontcare'].includes(s.id) ? 'checked' : ''}>${sign(s.id)}<b>${s.name}</b></label>`).join('')}</div></fieldset><div class="lists"><label class="f">Questions<select id="eq">${[1, 2, 3, 5, 8].map(n => `<option ${n === 3 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Time<select id="et">${[10, 15, 20, 30, 45, 60].map(n => `<option value="${n}" ${n === 20 ? 'selected' : ''}>${n} minutes</option>`).join('')}</select></label></div><div><button class="btn main" type="button" data-start>${ic('clock')}Start</button></div></div>`;
      $('[data-start]', el).onclick = () => { const ids = $$('fieldset input:checked', el).map(i => i.value); if (!ids.length) return toast('Choose at least one topic'); S.exam = { qs: qx ? L.qmPaper(ids.map(i => ({ qsop: 'without', qdc: 'with', qpos: 'pos' })[i]), +$('#eq').value, S) : L.paper(ids, +$('#eq').value, null, S), end: Date.now() + $('#et').value * 60000, at: 0, step: 0, result: null }; save(); route(); }; return;
    }
    if (E.result) return results(el, E);
    const finish = () => { if (S.exam !== E || E.result) return; E.result = E.qs.map(L.markPaper); E.qs.forEach((q, i) => { const r = E.result[i], k = L.of(S, q.skill), right = r.total >= 9; k.score = .7 * (k.score || 0) + .3 * (right ? 85 : 20); r.steps.forEach(s => { if (s.mistake) S.mistakes[s.mistake] = (S.mistakes[s.mistake] || 0) + 1; }); S.answers = [...S.answers, { skill: q.skill, right, secs: 0, hints: 0, sure: false, mistake: right ? null : (r.steps.find(s => s.mistake) || {}).mistake || null }].slice(-20); }); save(); clearInterval(tick); route(); };
    el.innerHTML = `<div class="wrap"><div class="lhead"><div class="qnav" role="group" aria-label="Questions"></div><div class="row"><span class="timer" role="timer"></span><button class="btn" type="button" data-end>Hand in</button></div></div><div data-b></div></div>`;
    const clock = () => { const s = Math.max(0, Math.ceil((E.end - Date.now()) / 1000)), t = $('.timer', el); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; t.classList.toggle('low', s < 60); if (!s) { toast('Time is up'); finish(); } }; const tick = setInterval(clock, 1000); onLeave(() => clearInterval(tick)); 
    $('[data-end]', el).onclick = () => openDialog('Hand in your paper?', `<p>You cannot change your answers afterwards.</p><div class="row"><button class="btn main" type="button" data-do="yes">Hand in</button><button class="btn" type="button" data-close>Keep working</button></div>`, { on: () => { dlg.close(); finish(); } });
    const NAMES = ['Fill the map', 'Draw groups', 'Read terms', 'Final answer'];
    function draw() {
      clearMaps(); if (E.qs[E.at].qm) return drawQm(); const Q = E.qs[E.at], n = Q.n, box = $('[data-b]', el); $('.qnav', el).innerHTML = E.qs.map((_, i) => `<button type="button" data-q="${i}" aria-pressed="${i === E.at}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('');
      const xs = K.pick(Q.table, 2), prob = `F(${K.LETTERS.slice(0, n).join(', ')}) = Σm(${K.pick(Q.table, 1).join(', ')})${xs.length ? ` + d(${xs.join(', ')})` : ''}`;
      box.innerHTML = `<div class="stackv" style="padding-top:16px"><p class="ask"><code>${prob}</code></p>${seg('st', NAMES.map((s, i) => [i, s]), E.step, 'Step')}</div><div class="lesson"><div data-m></div><div class="stackv" data-s></div></div>`;
      const m = $('[data-m]', box), s = $('[data-s]', box), nextBtn = `<div class="row"><button class="btn main" type="button" data-next>${E.step < 3 ? 'Next step' : E.at < E.qs.length - 1 ? 'Next question' : 'Hand in'}</button></div>`, gs = () => Q.groups.map((c, i) => ({ cells: c, color: i }));
      if (E.step === 0) { const map = mountMap(m, { n, table: Q.map, tap: c => { Q.map[c] = (Q.map[c] + 1) % 3; save(); map.update({ table: Q.map }); } }); s.innerHTML = `<p>Tap each cell to set it to 0, 1 or X. The map starts with 0 everywhere.</p>${nextBtn}`; }
      if (E.step === 1) { const was = Q.groups, words = Q.terms, pad = mountPad(m, { n, table: Q.map, hideTerms: true, change: g => { const old = Q.groups.map(x => x.join()); Q.terms = g.map(x => { const i = old.indexOf(x.join()); return i < 0 ? '' : Q.terms[i] || ''; }); Q.groups = g.map(x => x.slice()); save(); } }); pad.set(was); Q.terms = words; save(); s.innerHTML = `<p>Draw the groups for the shortest sum of products.</p>${nextBtn}`; }
      if (E.step === 2) { mountMap(m, { n, table: Q.map, groups: gs() }); s.innerHTML = (Q.groups.length ? `<p>Write the term for each group.</p>${Q.groups.map((g, i) => `<label class="f"><span class="chip g${i % 8}" style="justify-self:start;padding-right:10px">Cells ${g.join(', ')}</span><input class="code" type="text" data-term="${i}" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(Q.terms[i] || '')}"></label>`).join('')}` : '<p>Draw some groups first.</p>') + nextBtn; }
      if (E.step === 3) { mountMap(m, { n, table: Q.map, groups: gs() }); s.innerHTML = `<label class="f">F =<input class="code" type="text" data-final autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(Q.final)}"></label>${nextBtn}`; }
      s.oninput = e => { if (e.target.dataset.term) Q.terms[+e.target.dataset.term] = e.target.value; if (e.target.dataset.final !== undefined) Q.final = e.target.value; save(); };
      $('[data-next]', s).onclick = () => { if (E.step < 3) E.step++; else if (E.at < E.qs.length - 1) { E.at++; E.step = 0; } else return $('[data-end]', el).click(); save(); draw(); scrollTo(0, 0); };
    }
    function drawQm() {
      const X = E.qs[E.at], box = $('[data-b]', el); if (X.joined && E.step === 0) E.step = 1; $('.qnav', el).innerHTML = E.qs.map((_, i) => `<button type="button" data-q="${i}" aria-pressed="${i === E.at}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('');
      box.innerHTML = `<div class="stackv" style="padding-top:16px"><p class="ask"><code>${L.givenList(X)}</code></p>${seg('st', ['Join rows', 'Pick rows', 'Final answer'].map((s, i) => [i, s]), E.step, 'Step')}</div><div class="lesson"><div data-m class="fit tall"><div class="mapbox"></div></div><div class="stackv" data-s></div></div>`;
      const s = $('[data-s]', box), nextBtn = `<div class="row"><button class="btn main" type="button" data-next>${E.step < 2 ? 'Next step' : E.at < E.qs.length - 1 ? 'Next question' : 'Hand in'}</button></div>`; if (E.step) { X.joined = true; X.state.at = 'chart'; } else X.state.at = 'join'; save();
      Q.pad($('.mapbox', box), { n: X.n, table: X.table, form: X.form, state: X.state, noHead: true, noFill: true, oneWay: true, locked: () => E.step === 2, change: v => { X.state = v; save(); } });
      s.innerHTML = E.step === 0 ? `<p>Join every pair of rows that differ in one bit, then join those rows again. When you go on, this step is handed in.</p>${nextBtn}` : E.step === 1 ? `<p>This is the full chart. Tap the fewest rows that cover every column.</p>${nextBtn}` : `<label class="f">F =<input class="code" type="text" data-final autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(X.final)}"></label><p class="mute small">Write the shortest ${X.form === 'pos' ? 'product of sums, such as (A + B)(C + D)' : 'sum of products'}.</p>${nextBtn}`;
      s.oninput = e => { if (e.target.dataset.final !== undefined) { X.final = e.target.value; save(); } };
      $('[data-next]', s).onclick = () => { if (E.step < 2) E.step++; else if (E.at < E.qs.length - 1) { E.at++; E.step = 0; } else return $('[data-end]', el).click(); save(); draw(); scrollTo(0, 0); };
    }
    el.addEventListener('click', e => { const q = e.target.closest('.qnav [data-q]'), s = e.target.closest('[data-act=st]'); if (q) { E.at = +q.dataset.q; E.step = 0; } else if (s) { if (+s.dataset.v === 0 && E.qs[E.at].joined) return toast('That step is already handed in'); E.step = +s.dataset.v; } else return; save(); draw(); });
    draw(); clock();
  };
  function results(el, E) {
    const got = E.result.reduce((t, r) => t + r.total, 0), of = E.result.length * 10, names = E.result[0].steps.map(s => s.name), sum = names.map((n, i) => { const g = E.result.reduce((t, r) => t + r.steps[i].got, 0), o = E.result.reduce((t, r) => t + r.steps[i].of, 0); return { n, g, o }; }), weak = sum.slice().sort((a, b) => a.g / a.o - b.g / b.o)[0]; let at = 0;
    el.innerHTML = `<section class="hero"><div class="wrap marks"><div><div class="score">${got}/${of}</div><p>marks</p></div><div class="bands">${sum.map(s => `<div><div class="row" style="justify-content:space-between"><span>${s.n}</span><b>${s.g} of ${s.o}</b></div><div class="meter" style="background:#ffffff2b"><i style="width:${s.g / s.o * 100}%;background:#7fb0ff"></i></div></div>`).join('')}</div></div></section><div class="wrap section stackv"><div class="row" style="justify-content:space-between"><p>${weak.g === weak.o ? 'Full marks on every step.' : `The step to work on is "${weak.n.toLowerCase()}".`}</p><div class="row"><a class="btn main" href="#practice">Practise now</a><button class="btn" type="button" data-new>New paper</button></div></div><div data-one class="stackv"></div></div>`;
    const one = () => { const r = E.result[at]; $('[data-one]', el).innerHTML = `<div class="row" style="justify-content:space-between"><h2>Question ${at + 1}: ${r.total} out of 10</h2>${E.result.length > 1 ? `<div class="qnav" role="group" aria-label="Questions">${E.result.map((_, i) => `<button type="button" data-qn="${i}" aria-pressed="${i === at}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}</div><div class="scroll"><table class="t"><tr><th>Step</th><th>Marks</th><th>Notes</th></tr>${r.steps.map(s => `<tr><td>${s.name}</td><td>${s.got}/${s.of}</td><td>${esc(s.note)}</td></tr>`).join('')}</table></div><div class="row" style="justify-content:space-between"><p>Shortest answer: <code>F = ${r.answer}</code></p><button class="btn" type="button" data-see="${at}">Open in the calculator</button></div>`; };
    one();
    el.onclick = e => { const q = e.target.closest('[data-qn]'); if (q) { at = +q.dataset.qn; one(); } if (e.target.closest('[data-new]')) { S.exam = null; save(); route(); } const b = e.target.closest('[data-see]'); if (b) { const X = E.qs[b.dataset.see]; toCalc(X.n, X.table, X.qm ? X.form : null); } };
  }

  /* ================= What we remember ================= */
  views.memory = el => {
    const sk = L.SKILLS.filter(s => S.skills[s.id] && S.skills[s.id].score !== null), mis = Object.entries(S.mistakes).sort((a, b) => b[1] - a[1]);
    el.innerHTML = `<div class="wrap section stackv"><h1>What we remember</h1><p>All of this is saved on this device only. Nothing is sent anywhere.</p><dl class="mem"><dt>Goal</dt><dd>${{ exam: 'Exam soon', scratch: 'Learn from scratch', refresh: 'Refresh for work' }[S.goal] || 'Not set'}${S.examDate ? `, exam on ${niceDay(S.examDate)}` : ''}</dd>
      <dt>Skills</dt><dd class="sk">${sk.length ? sk.map(s => { const k = S.skills[s.id]; return `<div class="row skl"><span>${s.name}: score ${Math.round(k.score)}, help level ${k.level}${k.secure ? ', secure' : k.due ? `, next review ${niceDay(k.due)}` : ''}</span><button class="btn" type="button" data-rs="${s.id}">Reset</button></div>`; }).join('') : 'None yet'}</dd>
      <dt>Last answers</dt><dd>${S.answers.length ? `<details><summary>${S.answers.length} answers</summary><div class="scroll"><table class="t">${S.answers.slice().reverse().map(a => `<tr><td>${L.skill(a.skill).name}</td><td>${a.right ? 'Right' : 'Wrong'}${a.secs ? `, ${a.secs} seconds` : ''}${a.hints ? `, ${a.hints} hint${a.hints > 1 ? 's' : ''}` : ''}${a.sure ? ', sure' : ''}</td></tr>`).join('')}</table></div></details>` : 'None yet'}</dd>
      <dt>Mistake types</dt><dd>${mis.length ? mis.map(([t, n]) => `${L.MISTAKES[t][0]}: ${n} time${n > 1 ? 's' : ''}`).join('<br>') : 'None yet'}</dd><dt>Daily puzzles</dt><dd>${Object.values(S.daily).filter(d => d.done).length} solved, plus ${S.solved} random</dd><dt>Course slides</dt><dd>${Object.keys(S.course.done).length} of ${KS.DECKS.length} topics passed</dd><dt>Problems seen</dt><dd>${S.seen.length}, so they do not repeat</dd><dt>Calculator</dt><dd>The last map you entered, and your settings</dd></dl><div class="row"><button class="btn warn" type="button" data-all>Reset everything</button><a class="btn" href="#learn">Back to topics</a></div></div>`;
    el.onclick = e => { const b = e.target.closest('[data-rs]'); if (b) { delete S.skills[b.dataset.rs]; S.answers = S.answers.filter(a => a.skill !== b.dataset.rs); save(); route(); } if (e.target.closest('[data-all]')) openDialog('Reset everything?', '<p>This deletes your scores, reviews, puzzles and settings from this device. It cannot be undone.</p><div class="row"><button class="btn warn" type="button" data-do="yes">Reset everything</button><button class="btn" type="button" data-close>Keep it</button></div>', { on: () => { S = start(); undo.length = redo.length = 0; R = null; save(); calm(); theme(); dlg.close(); route(); } }); };
  };

  /* ================= Settings ================= */
  $('#gear').onclick = () => {
    const s = S.settings, box = (id, t, on) => `<label class="check"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${t}</label>`;
    openDialog('Settings', `<div class="row" style="justify-content:space-between"><h3>Appearance</h3><div class="row" data-themes><button type="button" class="sky" role="switch" data-sky aria-label="Dark mode"><span class="stars" aria-hidden="true"></span><span class="orb" aria-hidden="true"><svg viewBox="0 0 24 24"><g class="rays"><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></g><mask id="mm"><rect width="24" height="24" fill="#fff"/><circle class="bite" cx="26" cy="4" r="7.2" fill="#000"/></mask><circle class="disc" cx="12" cy="12" r="5.2" mask="url(#mm)"/></svg></span></button><button type="button" class="autob" data-auto aria-label="Automatic: same as this device" title="Automatic: same as this device">A</button></div></div><div><h3>Map labels</h3><div class="setrow">${box('sw1', 'Swap rows and columns', s.swap)}${box('sw2', 'Reverse the letter order', s.reverse)}</div></div><div><h3>Motion</h3>${box('sw3', 'Reduce motion', s.calm)}</div><div class="setrow"><label class="f">Goal<select id="sg"><option value="">Not set</option>${[['scratch', 'Learn from scratch'], ['exam', 'Exam soon'], ['refresh', 'Refresh for work']].map(([v, t]) => `<option value="${v}" ${S.goal === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">Exam date<input type="date" id="sd" value="${S.examDate || ''}"></label></div><div class="setrow"><button class="btn" type="button" data-do="quiz">Take the placement quiz</button><button class="btn" type="button" data-do="memory">What we remember</button></div><p class="mute small"><b>Offline:</b> <span id="offl">${offlineText()}</span></p>`,
      { on: a => { dlg.onclose = null; dlg.close(); go(a); }, change: () => { s.swap = $('#sw1').checked; s.reverse = $('#sw2').checked; s.calm = $('#sw3').checked; S.goal = $('#sg').value || null; L.setExam(S, $('#sd').value, today()); calm(); save(); live.forEach(m => m.redo()); } });
    const dark = () => s.theme === 'dark' || (s.theme !== 'light' && sysDark.matches), mark = () => { $('[data-sky]').setAttribute('aria-checked', dark()); $('[data-auto]').setAttribute('aria-pressed', s.theme === 'auto'); }; mark();
    $('[data-themes]').onclick = e => { const b = e.target.closest('button'); if (!b) return; s.theme = b.dataset.auto !== undefined ? 'auto' : dark() ? 'light' : 'dark'; save(); theme(); mark(); };
  };

  /* ================= Install ================= */
  const ib = $('#install'); let offer = null; const mm = q => matchMedia(q).matches;
  const installed = () => mm('(display-mode: standalone)') || mm('(display-mode: window-controls-overlay)') || navigator.standalone === true;
  if (installed()) ib.hidden = true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
  addEventListener('appinstalled', () => { offer = null; ib.hidden = true; toast('K-map Studio is installed'); });
  const STEPS = {
    ios: ['iPhone and iPad', ['Tap the Share button in the browser bar.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.']],
    android: ['Android', ['Open the browser menu (three dots).', 'Tap <b>Install app</b> or <b>Add to Home screen</b>.', 'Confirm with <b>Install</b>.']],
    mac: ['Mac', ['In Safari, open the <b>File</b> menu and choose <b>Add to Dock</b>.', 'In Chrome or Edge, click the install icon at the right of the address bar.']],
    desktop: ['Windows, Linux and ChromeOS', ['Open this page in Chrome or Edge.', 'Click the install icon at the right of the address bar.', 'Choose <b>Install</b>.']]
  };
  const os = () => { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(u) ? 'android' : /Mac/.test(u) ? 'mac' : 'desktop'; };
  ib.onclick = async () => {
    if (App.install && await App.install()) return;
    if (offer) { const e = offer; offer = null; e.prompt(); const r = await e.userChoice; if (r.outcome === 'accepted') ib.hidden = true; else offer = null; return; }
    const me = os(), framed = self !== top, list = [me, ...Object.keys(STEPS).filter(k => k !== me)], one = k => `<ol class="steps">${STEPS[k][1].map(s => `<li>${s}</li>`).join('')}</ol>`;
    openDialog('Install K-map Studio', `${framed || !isSecureContext ? '<p class="err">This is a preview inside another page. Open the app at its own web address to install it.</p>' : ''}<p>It gets its own icon and window, and works without internet.</p><div><h3 style="margin-bottom:8px">On this device: ${STEPS[me][0]}</h3>${one(me)}</div>${list.slice(1).map(k => `<details><summary>${STEPS[k][0]}</summary>${one(k)}</details>`).join('')}`);
  };
  /* Offline: every file is stored on the device once the service worker is active. */
  let offline = false;
  if ('serviceWorker' in navigator && self === top && /^https?:$/.test(location.protocol)) {
    const had = !!navigator.serviceWorker.controller;
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* the app works without it */ }));
    // A new release is ready: load it now, unless that would interrupt a question.
    navigator.serviceWorker.ready.then(() => { offline = true; const m = $('#offl'); if (m) m.textContent = offlineText(); if (!had) toast('Ready to use offline'); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !['#lesson', '#quiz', '#exam', '#practice'].includes(location.hash) && !dlg.open && !$('#splash')) { try { sessionStorage.setItem('kmap-skip', '1'); } catch (_) { /* the opening scene plays again */ } location.reload(); } });
  }

  function offlineText() { return offline ? 'Ready. The whole app is saved on this device and works without internet.' : 'Not saved yet. Open the app once with internet and wait a few seconds.'; }
  // Ask the browser not to clear the saved app and progress when storage runs low.
  const keepSafe = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* the browser decides */ }); };
  if (installed()) keepSafe(); addEventListener('appinstalled', keepSafe);

  /* ================= Opening scene ================= */
  (() => {
    const box = $('#splash'); if (!box) return; const slow = S.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches; let stop = null, over = false;
    const end = () => { if (over) return; over = true; box.classList.add('bye'); setTimeout(() => { stop && stop(); box.remove(); }, 420); removeEventListener('keydown', end); };
    box.onclick = end; addEventListener('keydown', end); if (slow || !hasGL()) { box.classList.add('still', 'named'); setTimeout(end, 1100); return; }
    setTimeout(end, 5200);   // never keep anyone waiting on a slow device
    import('./splash.js').then(m => { if (!over) stop = m.play($('.sp3', box), end); }).catch(() => { box.classList.add('still', 'named'); setTimeout(end, 900); });
  })();

  App.state = () => S; App.restore = o => { load(o); save(); calm(); theme(); route(); };
  route();
})();
