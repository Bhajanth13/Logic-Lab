/* The Lab: a home page, slides for every part, the bench with the trainer kit, and tests you put together. */
(function (root) {
  'use strict';
  const T = root.KT, K = root.KM, KS = root.KS;
  root.KLab = function (X) {
    const { $, $$, save, go, route, views, onLeave, openDialog, dlg, toast, ic, mark, tool, round, seg, esc, phone, live } = X, lab = () => X.S().lab;
    const range = n => Array.from({ length: n }, (_, i) => i), exOf = q => q.made ? root.KMaker.build(q.made) : q.own ? T.own(q.own.n, q.own.table, q.own.letters) : T.work(q.id);
    const calm = () => X.S().settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kitMod = () => X.scene().then(() => import('./kit.js'));

    /* ---------- A kit in the page ----------
       It keeps the wires, switches and ICs, works out what they do and answers every tap. */
    function mountKit(host, o) {
      let st = o.st; const old5 = st.wires.some(w => w.includes('vcc8')); if (old5) { st.wires = st.wires.map(w => w.map(p => p === 'vcc8' ? 'vp' : p)); st.vr = 5; } st.bb = st.bb || []; st.vr = st.vr || 0; let res = T.run(st), view = null, dead = false, pick = null, sel = null, hint = null, timer = 0, back = [], lock = false; const box = document.createElement('div'); box.className = 'stage'; host.append(box); box.setAttribute('role', 'group');
      const cutBtn = document.createElement('div'); cutBtn.className = 'cut'; cutBtn.hidden = true; cutBtn.innerHTML = `${o.fault ? `<button type="button" class="btn main" data-n>${ic('cord')}New cord</button>` : ''}<button type="button" class="btn ${o.fault ? '' : 'main'}" data-x>${ic('cut')}Remove${o.fault ? '' : ' wire'}</button>`; host.append(cutBtn);
      /* What the logic probe reads now. */
      const pill = document.createElement('div'); pill.className = 'reading'; pill.hidden = true; pill.setAttribute('aria-live', 'polite'); host.append(pill); let pr = null; const F = root.KF, LEVEL = { 1: ['HIGH', 'hi'], 0: ['LOW', 'lo'], null: ['No signal', 'no'] };
      /* Buttons that show only while the breadboard is close, and the slider of the variable supply. */
      const bar = document.createElement('div'); bar.className = 'kitbar'; bar.hidden = true; bar.innerHTML = `<button type="button" class="btn" data-k="out">${ic('back')}Whole kit</button>${o.fixed ? '' : `<button type="button" class="btn main" data-k="parts">${ic('plus')}Parts</button>`}`; host.append(bar);
      const volts = document.createElement('div'); volts.className = 'volts'; volts.hidden = !o.volts; volts.innerHTML = '<input type="range" min="0" max="5" step="0.1" aria-label="Variable supply in volts"><b></b><span></span>'; host.append(volts); let put = null;
      function dial() { const v = st.vr || 0; $('input', volts).value = v; $('b', volts).textContent = v.toFixed(1) + ' V'; $('span', volts).textContent = res.weak ? 'An IC needs 5 V' : v <= .8 ? 'reads 0' : v >= 2 ? 'reads 1' : 'not certain'; }
      const turn = v => { if (v === st.vr) return; st.vr = v; volts.hidden = false; res = T.run(st); if (res.short) toast('The variable supply is joined to ground. Take that wire out.'); if (o.change) o.change('knob', st, res); show(); }; volts.oninput = e => turn(+e.target.value); dial();
      bar.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'out') { put = null; view && view.out(); show(); } else tray(); };
      /* The parts tray: choose a part, then tap where it goes. */
      function tray() {
        const ids = Object.keys(T.CHIPS), need = o.ex && o.tray ? new Set(o.ex.chips) : new Set(), l = [...ids.filter(q => need.has(q)), ...ids.filter(q => !need.has(q))];
        openDialog('Parts', `<div class="toolgrid">${tool('data-do="led"', 'bulb', 'LED')}${tool('data-do="res"', 'resistor', '330 Ω')}${tool('data-do="seg"', 'seven', '7-segment')}</div><div class="ictray">${l.map(q => `<button type="button" class="icb" data-do="${q}"><b>${q}</b><span>${T.CHIPS[q].name.replace(/^(Quad|Dual|Triple|Hex) /, '')}</span></button>`).join('')}</div>`, { on: d => { dlg.close(); pick = null; put = d === 'led' || d === 'res' || d === 'seg' ? { t: d } : { t: 'ic', id: d }; toast({ led: 'Tap a hole for the long leg (+)', res: 'Tap a hole for the first leg', seg: 'Tap the column for its first pin' }[d] || 'Tap the column for pin 1'); show(); } });
      }
      function legs(id) {
        const c = +T.HOLE.exec(id)[2]; let q; if (put.t === 'ic' || put.t === 'seg') q = Object.assign({}, put, { c }); else { id = T.freeHole(st, id); if (!id) return toast('No free hole is left in that column'); if (!pick) { pick = id; toast(put.t === 'led' ? 'Now the short leg (−)' : 'Now the second leg'); return show(); } q = Object.assign({}, put, { a: pick, b: id }); }
        const no = T.fits(st, q); if (no) return toast(no); push(); st.bb.push(q); put = pick = hint = null; calc('part');
      }
      function about(i) { const q = st.bb[i]; if (!q) return; openDialog(q.t === 'ic' ? `IC ${q.id}` : { led: 'LED', res: '330 Ω resistor', seg: '7-segment display' }[q.t], `<p>${q.t === 'ic' ? `<b>${T.CHIPS[q.id].name}.</b> ${T.CHIPS[q.id].does} Pin 1 is in column ${q.c}, below the gap.` : { led: 'It lights when current goes in at the long leg and out at the short one. Always use a resistor with it.', res: 'It limits the current. An LED needs one, or it burns.', seg: 'Common anode: join a middle pin to +5 V. A segment lights when its pin is 0. Lower pins from the left: e, d, +, c, dot. Upper pins from the left: g, f, +, a, b.' }[q.t]}</p><div class="toolgrid">${tool('data-do="x"', 'trash', 'Take out')}</div>`, { on: () => { dlg.close(); push(); st.bb.splice(i, 1); hint = null; calc('part'); } }); }
      const read = () => { const e = o.ex; return e ? [...e.in.map((q, i) => `${q[1]} ${st.sw[i]}`), ...e.out.map((q, i) => `${q[1]} ${q[2] ? res.seg['abcdefg'.indexOf(q[2][1])] : res.led[i]}`)].join(', ') : `${st.wires.length} wires`; };
      /* A clock that has a wire keeps running while the kit is on. */
      let beat = 0, n = 0; const ticking = () => { const l = st.on && !o.fixed ? T.CLOCKS.filter(k => st.wires.some(w => w.includes(k))) : []; if (l.length && !beat) beat = setInterval(() => { if (document.hidden || dlg.open || !view) return; n++; st.ck = st.ck || {}; let hit = false; ticking().forEach(k => { if (k === 'ck1' ? n % 5 === 0 : true) { st.ck[k] = st.ck[k] ? 0 : 1; hit = true; } }); if (hit) { res = T.run(st); if (o.change) o.change('ck', st, res); show(); } }, 100); if (!l.length && beat) { clearInterval(beat); beat = 0; } return l; };
      function show() { ticking(); box.setAttribute('aria-label', `Trainer kit, ${st.on ? 'on' : 'off'}. ${read()}`); cutBtn.hidden = sel === null; dial(); const lv = pr && o.probe ? res.v(pr) : null; pill.hidden = !(pr && o.probe); if (!pill.hidden) { const [t, c] = LEVEL[lv]; pill.className = 'reading ' + c; pill.innerHTML = `<span>${esc(o.ex ? F.name(o.ex, pr) : T.base(pr))}</span><b>${t}</b>`; } if (view) view.update({ st, res, ex: o.ex, pick, sel, hint, cut: hint && hint.cut, focus: o.focus, drop: o.drop, fault: o.fault, probe: o.probe && pr ? { id: pr, v: st.on ? lv : null } : o.point ? { id: o.point } : null }); }
      function calc(kind) { res = T.run(st); if (res.volt && kind === 'wire') toast('A TTL IC works at +5 V only. 15 V destroys it, so take that wire out.'); else if (res.short) toast('+5 V and ground are joined. Take that wire out.'); else if (res.clash) toast('Two outputs are joined. Take one of the wires out.'); else if (res.burn && kind !== 'sw') toast('This LED has no resistor. A real one would burn.'); else if (st.on && res.back && res.back.some(Boolean)) toast('An IC has +5 V and ground the wrong way round.'); if (o.change) o.change(kind, st, res); show(); }
      const push = () => { back.push(JSON.stringify([st.chips, st.wires, st.bb, st.fx || []])); if (back.length > 60) back.shift(); };
      function clock() { if (lock) return; lock = true; const fin = () => { st.clk = 0; res = T.run(st); lock = false; if (o.change) o.change('clk', st, res); show(); }; st.clk = 1; res = T.run(st); if (st.on && res.race) toast('Race: the output flips again and again while the clock is 1.'); show(); if (calm()) fin(); else timer = setTimeout(fin, 260); }
      function join(a, b) { if (T.base(a) === T.base(b)) { if (T.HOLE.test(a)) toast('Those two holes are already joined'); return; } [a, b] = [a, b].map(p => T.freeHole(st, p)); if (!a || !b) return toast('No free hole is left in that column'); if (st.wires.some(w => w.includes(a) && w.includes(b))) return toast('This wire is already there'); push(); st.wires.push([a, b]); hint = null; calc('wire'); }
      /* Puts in a new part. It says whether the old one had failed. */
      function renew(is) { push(); const bad = (st.fx || []).some(is); st.fx = (st.fx || []).filter(f => !is(f)); sel = null; hint = null; if (o.renewed) o.renewed(bad); if (!bad) toast('That part was fine'); calc('fix'); }
      function lampBox(i) { openDialog(`LED ${o.ex && o.ex.out[i] ? o.ex.out[i][1] : i + 1}`, `<div class="toolgrid">${tool('data-do="new"', 'bulb', 'New LED')}</div>`, { on: () => { dlg.close(); renew(f => f.t === 'lamp' && f.i === i); } }); }
      function chooser(i) {
        if (o.fault && st.chips[i]) { const c = st.chips[i]; return openDialog(`IC ${i + 1}: ${c}`, `<p><b>${T.CHIPS[c].name}.</b> ${T.CHIPS[c].does}</p><div class="toolgrid">${tool('data-do="new"', 'swap', 'New IC')}</div>`, { on: () => { dlg.close(); renew(f => (f.t === 'dead' || f.t === 'stuck') && f.u === i); } }); } if (o.fault) return;
        const need = o.ex && o.tray ? new Set(o.ex.chips) : null, ids = Object.keys(T.CHIPS), sort = need ? [...ids.filter(q => need.has(q)), ...ids.filter(q => !need.has(q))] : ids, c = st.chips[i];
        openDialog(c ? `IC ${c}` : `Choose an IC for socket ${i + 1}`, c ? `<p><b>${T.CHIPS[c].name}.</b> ${T.CHIPS[c].does}</p>${o.fixed ? '' : `<div class="toolgrid">${tool('data-do="x"', 'trash', 'Take out')}${tool('data-do="swap"', 'swap', 'Change')}</div>`}` : `<div class="ictray">${sort.map(q => `<button type="button" class="icb" data-do="${q}"><b>${q}</b><span>${T.CHIPS[q].name.replace(/^(Quad|Dual|Triple|Hex) /, '')}</span></button>`).join('')}</div>`, { on: d => { dlg.close(); push(); if (d === 'x' || d === 'swap') { st.chips[i] = null; st.wires = st.wires.filter(w => !w.some(p => p.startsWith(`u${i + 1}.`))); hint = null; calc('chip'); if (d === 'swap') chooser(i); return; } st.chips[i] = d; hint = null; calc('chip'); } });
      }
      function tap(h) {
        if (dead) return; if (!h || h.k !== 'wire') { if (sel !== null) { sel = null; if (!h) return show(); } } if (!h) { pick = null; return show(); }
        if (o.touch) o.touch(h);
        if (h.k === 'sw') { st.sw[h.i] = 1 - st.sw[h.i]; return calc('sw'); } if (h.k === 'clk') return st.on ? clock() : toast('Switch the kit on first');
        if (h.k === 'power') { st.on = !st.on; if (hint && hint.power) hint = null; return calc('power'); }
        /* Dialogs open after the tap has ended, so that it cannot reach them. */
        const later = f => setTimeout(() => { if (!dead) f(); }, 120);
        if (h.k === 'board') { view.look(h.x, h.z, h.touch); return; } if (h.k === 'knob') { volts.hidden = !volts.hidden; dial(); return; }
        if (h.k === 'led') return later(() => lampBox(h.i)); if (h.k === 'node' && o.probe) { pr = h.id; if (!st.on) toast('Switch the kit on first'); if (o.change) o.change('probe', st, res, h.id); return show(); }
        if (h.k === 'slot') { if (o.fixed && !st.chips[h.i]) return; pick = null; show(); later(() => chooser(h.i)); return; } if (o.fixed) return;
        if (h.k === 'part') { pick = null; show(); later(() => about(h.i)); return; }
        if (h.k === 'wire') { sel = sel === h.i ? null : h.i; pick = null; return show(); }
        if (h.k === 'node' && put) { if (!T.HOLE.test(h.id)) return toast('Tap a hole of the breadboard'); return legs(h.id); }
        if (h.k === 'node') { if (!pick) pick = h.id; else { const a = pick; pick = null; if (a !== h.id) return join(a, h.id); } show(); }
      }
      cutBtn.onclick = e => { if (sel === null) return; const w = st.wires[sel]; if (!w) return; if (e.target.closest('[data-n]')) return renew(f => f.t === 'open' && T.sameWire(f.w, w)); push(); st.wires.splice(sel, 1); st.fx = (st.fx || []).filter(f => f.t !== 'open' || !T.sameWire(f.w, w)); sel = null; hint = null; calc('wire'); };
      const open = () => { if (!X.hasGL() || X.bad()) { box.innerHTML = '<p class="mute" style="padding:20px">The lab needs 3D graphics (WebGL). This browser has it switched off.</p>'; return; } kitMod().then(m => { if (dead || view) return; live.forEach(q => q !== api && q.pause && q.pause()); view = m.kit(box, { tap, knob: turn, zoomed: (z, near) => { bar.hidden = !near; } }); show(); }).catch(() => { box.innerHTML = '<p class="mute" style="padding:20px">The 3D kit could not be loaded.</p>'; }); };
      const api = {
        get st() { return st; }, /* Kiki builds: she sets the whole kit to the next state, and can go close to some points. */ build(next) { st = next; st.bb = st.bb || []; put = null; pick = sel = null; hint = null; res = T.run(st); if (o.change) o.change('build', st, res); show(); }, focus(l) { o.focus = l; show(); }, note() { if (o.change) o.change('sw', st, res); }, get res() { return res; }, get view() { return view; },
        set(next, more) { st = next; st.bb = st.bb || []; put = null; if (more && more.volts !== undefined) volts.hidden = !more.volts; Object.assign(o, more); pick = sel = pr = null; hint = (more && more.hint) || null; res = T.run(st); show(); },
        probing(v) { o.probe = v; pick = sel = null; if (!v) pr = null; show(); }, get probe() { return pr; },
        hint(h) { hint = h; pick = sel = null; show(); }, undo() { if (!back.length) return; [st.chips, st.wires, st.bb, st.fx] = JSON.parse(back.pop()); put = pick = sel = null; hint = null; calc('undo'); }, get canUndo() { return back.length > 0; },
        clear() { push(); st.chips = st.chips.map(() => null); st.wires = []; st.bb = []; st.vr = 0; st.on = false; put = pick = null; calc('clear'); }, power() { push(); st.chips.forEach((c, i) => { if (!c) return; [[`vcc${i + 1}`, T.CHIPS[c].vcc], [`gnd${i + 1}`, T.CHIPS[c].gnd]].forEach(([a, p]) => { const b = `u${i + 1}.${p}`; if (!st.wires.some(w => w.includes(b))) st.wires.push([a, b]); }); }); st.bb.forEach(q => { if (q.t !== 'ic') return; const l = T.legs(q), C = T.CHIPS[q.id]; [['vcc9', C.vcc], ['gnd9', C.gnd]].forEach(([a, p]) => { if (!st.wires.some(w => w.some(z => T.base(z) === T.base(l[p - 1])))) { const b = T.freeHole(st, l[p - 1]); if (b) st.wires.push([a, b]); } }); }); calc('wire'); }, board() { if (view) view.board(phone.matches); },
        tap, get ex() { return o.ex; }, sw(i) { st.sw[i] = 1 - st.sw[i]; calc('sw'); }, clock, show, cheer() { if (view) view.cheer(); }, zoom() { if (view) view.zoom(); },
        pause() { if (view) { view.destroy(); view = null; } }, redo() { if (!view && !dead) open(); }, destroy() { dead = true; clearTimeout(timer); clearInterval(beat); if (view) view.destroy(); live.delete(api); box.remove(); cutBtn.remove(); pill.remove(); bar.remove(); volts.remove(); }
      };
      live.add(api); show(); open(); return api;
    }

    /* ---------- Slides about ICs and wiring ---------- */
    function slide(V, v, say) {
      V.innerHTML = '<div class="slide"><p class="goal" aria-live="polite" hidden></p><div class="kitbox"></div><div class="slidebar"></div></div>'; const goal = $('.goal', V), box = $('.kitbox', V), bar = $('.slidebar', V);
      if (v.k === 'chip') {
        let view = null, dead = false, cur = v; const show = () => { const C = T.CHIPS[cur.id]; box.setAttribute('role', 'group'); box.setAttribute('aria-label', `IC ${cur.id}. ${C.pins.map((p, i) => `Pin ${i + 1} ${p}`).join(', ')}`); if (view) view.update({ id: cur.id }); }, open = () => kitMod().then(m => { if (dead || view) return; live.forEach(q => q !== api && q.pause && q.pause()); view = m.chip(box, { tap: p => say(`Pin ${p}: ${pinText(cur.id, p)}`) }); show(); }).catch(() => { box.innerHTML = '<p class="mute" style="padding:20px">3D is not available here.</p>'; });
        bar.innerHTML = '<span class="mute small">Tap a pin</span>'; const api = { update(n, s) { cur = n; say = s; show(); }, pause() { if (view) { view.destroy(); view = null; } }, redo() { if (!view && !dead) open(); }, destroy() { dead = true; if (view) view.destroy(); live.delete(api); } }; live.add(api); show(); open(); return api;
      }
      let cur = v, kit = null, timer = 0, won = false; const ex = v.ex;
      const make = q => { if (q.st) return Object.assign(T.blank(), JSON.parse(JSON.stringify(q.st))); const s = T.solution(ex, 0, q.upto === 'ics' || q.upto === undefined ? 99 : q.upto); if (q.upto === 'ics') s.wires = []; s.on = !!q.live; (q.live && ex.start || '').split(' ').filter(Boolean).forEach(t => { const [k, x] = t.split('='); s.sw[ex.in.findIndex(z => z[0] === k)] = +x; }); return s; };
      const setGoal = () => { goal.hidden = !cur.goal; if (cur.goal) { goal.className = won ? 'goal done' : 'goal'; goal.innerHTML = won ? ic('check') + 'Done' : ic('star') + esc(cur.goal[0]); } };
      const bars = () => { bar.innerHTML = cur.probe ? '<span class="mute small">Tap a point to test it</span>' : cur.st ? '<span class="mute small">Slide, or turn the knob on the kit</span>' : cur.live ? ex.in.map((q, i) => `<button type="button" class="tog${ex.in.length > 5 ? ' vh' : ''}" data-i="${i}" aria-pressed="${!!kit.st.sw[i]}"><i>${esc(q[1])}</i><b>${kit.st.sw[i]}</b></button>`).join('') + (ex.in.length > 5 ? '<span class="mute small">Tap the switches</span>' : '') + (ex.steps && ex.steps.some(q => /clk/.test(q)) ? `<button type="button" class="btn main" data-clk>${ic('square')}Clock</button>` : '') : `<span class="mute small">${cur.upto === 'ics' ? 'Tap an IC to read about it' : 'Drag to look around'}</span>`; };
      const changed = (kind, st, res, id) => { if (kind === 'sw' || kind === 'clk') { clearInterval(timer); timer = 0; } bars(); if (cur.goal && !won && cur.goal[1](res, kind, id)) { won = true; setGoal(); kit.cheer(); } };
      bar.onclick = e => { const t = e.target.closest('[data-i],[data-clk]'); if (!t) return; if (t.dataset.i) kit.sw(+t.dataset.i); else kit.clock(); };
      /* The first slide shows the finished circuit at work, until somebody touches it. */
      function demo() { clearInterval(timer); timer = 0; if (!cur.demo || calm()) return; const l = ex.show || T.script(ex); let i = 0; timer = setInterval(() => { if (document.hidden || dlg.open) return; const s = kit.st; l[i++ % l.length].split(' ').forEach(q => { if (q === 'clk') T.pulse(s); else { const [k, x] = q.split('='); s.sw[ex.in.findIndex(z => z[0] === k)] = +x; } }); kit.set(s, {}); bars(); }, 1500); }
      kit = mountKit(box, { st: make(v), ex, fixed: true, focus: v.focus, drop: v.upto === 'ics', volts: !!v.volts, probe: !!v.probe, change: changed, touch: () => { clearInterval(timer); timer = 0; } }); bars(); setGoal(); demo();
      return { update(n, s) { cur = n; say = s; won = false; kit.set(make(n), { focus: n.focus, volts: !!n.volts, probe: !!n.probe }); bars(); setGoal(); demo(); }, destroy() { clearInterval(timer); kit.destroy(); } };
    }
    function pinText(id, p) {
      const C = T.CHIPS[id], n = C.pins[p - 1]; if (n === 'VCC') return '+5 V. The IC does not work without it.'; if (n === 'GND') return 'ground, 0 V.'; if (n === 'NC') return 'not connected inside.';
      if (C.gates) { const g = C.gates[1].findIndex(q => q.includes(p)), q = C.gates[1][g]; return q[q.length - 1] === p ? `the output of gate ${g + 1}.` : `an input of gate ${g + 1}. Its output is pin ${q[q.length - 1]}.`; }
      const d = { CLR: 'clear, sets Q to 0', PRE: 'preset, sets Q to 1', CLK: 'the clock', LOAD: 'load the number', UP: 'the clock for counting up', DOWN: 'the clock for counting down', SER: 'serial data in', MODE: '0 shifts and 1 loads', LT: 'lamp test, lights every segment', BI: 'blanks the display', RBI: 'hides a leading zero', CO: 'carry out', BO: 'borrow out', C0: 'carry in', C4: 'carry out', G: 'enable' }, k = n.replace(/^\d(?=[A-Z])/, '').replace(/'$/, ''), t = d[k] || d[k.replace(/\d+$/, '')];
      return `${n}${t ? `, ${t}` : ''}${/'$/.test(n) && !/Q'$/.test(n) ? '. It works at 0' : ''}.`;
    }

    /* ---------- The slides of one part ---------- */
    /* A3 A2 A1 A0 become one column. */
    function columns(l) { const out = []; l.forEach(([k, n], i) => { const m = /^([A-Z]+?)(\d)$/.exec(n), q = out[out.length - 1]; if (m && q && q.b === m[1]) { q.at.push(i); q.last = n; } else out.push({ b: m && m[1], first: n, last: n, at: [i] }); }); return out.map(q => ({ name: q.at.length > 1 ? `${q.first}–${q.last}` : q.first, at: q.at })); }
    function sheet(ex) {
      const rows = T.play(ex, T.solution(ex), ex.show), I = columns(ex.in), seg7 = ex.out.some(q => q[2]), O = seg7 ? [{ name: 'Lit', at: ex.out.map((_, i) => i), seg: true }] : columns(ex.out), clk = rows.some(r => r.clk);
      return { I, O, rows, clk, head: [...I.map(q => q.name), ...(clk ? ['Clock'] : []), ...O.map(q => q.name)], out: (q, l) => q.seg ? q.at.filter(i => l[i]).map(i => 'abcdefg'[i]).join('') || 'none' : q.at.map(i => l[i]).join('') };
    }
    function deck(ex) {
      const { table, tour } = KS.lib, kit = m => Object.assign({ k: 'kit', ex }, m), steps = [[ex.name, ex.aim, kit({ live: true, demo: true })]], seen = new Set();
      if (ex.id === 'kit') steps.push(tour('The parts of the kit', [['Outputs', 'The red LEDs show 1 when they are lit. Each has a red socket below it.'], ['Inputs', 'Each switch sends 1 or 0 to the black socket above it. Its green LED shows which.'], ['IC sockets', 'Every pin of an IC has a blue socket next to it. The lever lets the IC in and out.'], ['Mono pulse', 'S1 sends one clean pulse to Hi. Lo is always the opposite.']]), tour('More of the kit', [['Supply', '+5 V and ground feed the ICs. Never put 15 V on a TTL IC.'], ['Clocks', '1 Hz is slow enough to watch. The others are too fast to see.'], ['BCD display', 'It turns 4 bits into a digit from 0 to 9.'], ['Breadboard', 'Tap it to go closer. Then add ICs, LEDs, resistors or a display, and wire them.'], ['Variable supply', 'Turn the knob for 0 to 5 V. Up to 0.8 V reads 0, and from 2 V it reads 1.']]), ['Holes that are joined', 'The five holes of a short row are one point. So is a whole + or − rail. The gap in the middle keeps the two sides of an IC apart.', kit({ st: { on: true, bb: [{ t: 'ic', id: '7408', c: 8 }], wires: [['vcc9', 'bb.P1'], ['gnd9', 'bb.m1'], ['bb.P8', 'bb.b8'], ['bb.m14', 'bb.i14']] }, focus: ['bb.P1', 'bb.m30'] })], ['An LED on the breadboard', 'The variable supply goes through a 330 Ω resistor to the LED. Turn it up slowly: an LED needs about 1.7 V before it lights.', kit({ volts: true, st: { on: true, bb: [{ t: 'res', a: 'bb.c10', b: 'bb.c16' }, { t: 'led', a: 'bb.d16', b: 'bb.d19' }], wires: [['vp', 'bb.a10'], ['gnd7', 'bb.a19']] }, focus: ['vp', 'bb.P22'], goal: ['Light the LED', r => r.bled.some(v => v > 0)] })]);
      ex.refs.forEach(([d, i]) => { const s = KS.DECKS.find(q => q.id === d).steps[i]; steps.push(s); });
      const Q = sheet(ex), rows = Q.rows.slice(0, 10); steps.push(table(Q.clk ? 'What must happen' : 'What it must do', Q.clk ? 'Do these steps in order. You will check them on the kit.' : 'You will check these rows on the kit.', Q.head, rows.map(r => [...Q.I.map(q => Q.out(q, r.in)), ...(Q.clk ? [r.clk ? 'pulse' : '–'] : []), ...Q.O.map(q => Q.out(q, r.out))])));
      ex.chips.forEach(c => { if (seen.has(c)) return; seen.add(c); steps.push([`Meet the ${c}`, `${T.CHIPS[c].name}. ${T.CHIPS[c].does}`, { k: 'chip', id: c }]); });
      if (ex.chips.length) {
        steps.push([ex.chips.length > 1 ? 'Put the ICs in' : 'Put the IC in', `${ex.chips.map((c, i) => `Socket ${i + 1}: ${c}`).join('. ')}. The notch goes to the top, so pin 1 is at the upper left.`, kit({ upto: 'ics' })]);
        const p = [...seen].map(c => `${c}: +5 V on pin ${T.CHIPS[c].vcc}, ground on pin ${T.CHIPS[c].gnd}`); steps.push([ex.chips.length > 1 ? 'Give every IC power' : 'Give it power', `${p.join('. ')}. Keep the kit off while you wire.`, kit({ upto: 0 })]);
      }
      ex.parts.forEach(([h, t, w], i) => { const ps = T.pairs(ex, w).flat(); steps.push([h, t, kit({ upto: i + 1, focus: ps })]); });
      const st = T.solution(ex), zero = T.play(ex, st)[0], k = Math.max(0, zero.out.findIndex((v, i) => !v && !ex.out[i][2])), clk = Q.clk, off = zero.out[k] === 1; let n = 0;
      steps.push(['Switch on and try it', clk ? 'Set the switches, then press S1. Each press is one clock pulse.' : 'Flip the switches and watch the LEDs.', kit({ live: true, goal: clk ? ['Press S1 three times', (r, kind) => { if (kind === 'clk') n++; return n >= 3; }] : ex.out[0][2] ? ['Show the digit 7', r => r.seg.join('') === '1110000'] : [`${off ? 'Turn off' : 'Light'} ${ex.out[k][1]}`, r => off ? !r.led[k] : r.led[k]] })]);
      if (ex.chips.length) steps.push(tour('Not working? Check these', [['Power', 'Every IC needs both supply wires, and the kit must be on.'], ['Notch', 'It points to the top. If the IC is turned round, every pin is wrong.'], ...ex.tips].slice(0, 4)));
      if (ex.viva) steps.push(tour('Viva questions', ex.viva)); return steps;
    }
    let D = null;
    function openDeck(q) { D = q; location.hash === '#labdeck' ? route() : go('labdeck'); }
    views.labdeck = el => {
      if (!D) return go('lab'); if (D.id === 'fix') return Fix.lesson(el); const q = D, ex = exOf(q), id = ex.id, open = () => q.own || lab().seen[id], start = () => { document.fullscreenElement && document.exitFullscreen(); bench({ mode: 'practice', id: q.id, own: q.own }); }; X.clearMaps(); scrollTo(0, 0);
      const btn = () => (open() ? ic('hand') : ic('lock')) + 'Practise';
      X.learnView(el, { name: ex.name, step: 0, steps: deck(ex), home: '#lab', homeName: 'Lab', end: 'Practise', endIcon: 'hand', quick: btn, go: () => open() ? start() : toast('Finish the slides first'), done: start, moved: (last, b) => { if (last && !open()) { lab().seen[id] = 1; save(); } b.innerHTML = btn(); } });
    };

    /* ---------- Home ---------- */
    const parts = n => T.WORK.filter(e => e.prog === n);
    views.lab = el => {
      const P = T.PROGRAMS, L = lab(), all = T.WORK.filter(e => e.prog), done = all.filter(e => L.done[e.id]).length, ok = p => parts(p.n).every(e => L.done[e.id]), next = P.find(p => !ok(p));
      el.innerHTML = `<div class="wrap labhome"><h1 class="skip">Lab</h1><div class="lbar"><div class="row">${tool('data-l="fix"', 'probe', 'Find the fault', 'data-main')}${tool('data-l="kit"', 'why', 'Know the kit')}${tool('data-l="free"', 'hand', 'Free kit')}${tool('data-l="test"', 'quiz', L.test && !L.test.result ? 'Your test' : 'Lab test')}</div><span class="prog" role="img" aria-label="${done} of ${all.length} circuits built"><i style="width:${done / all.length * 100}%"></i><b>${done}/${all.length}</b></span></div>
        <div class="labgrid"><div class="viz sl kitbox fit" data-k></div><ol class="path tiles progs">${P.map(p => { const e = parts(p.n), d = e.filter(q => L.done[q.id]).length; return `<li class="${ok(p) ? 'done' : ''} ${next === p ? 'next' : ''}"><button type="button" class="tile" data-p="${p.n}">${mark(p.sign)}<b>${p.n}. ${p.name}</b><span class="pips" aria-label="${d} of ${e.length} done">${e.map(q => `<i class="${L.done[q.id] ? 'y' : ''}"></i>`).join('')}</span></button></li>`; }).join('')}</ol></div></div>`;
      const ex = T.work('fa'), s = T.solution(ex); let i = 0; const kit = mountKit($('[data-k]', el), { st: s, ex, fixed: true, focus: phone.matches ? ['u1.1', 'u3.8'] : null, touch: () => { clearInterval(t); t = 0; } });
      let t = calm() ? 0 : setInterval(() => { if (document.hidden || dlg.open) return; const v = i++ % 8; [4, 2, 1].forEach((b, k) => { kit.st.sw[k] = v & b ? 1 : 0; }); kit.set(kit.st, {}); }, 1300); onLeave(() => clearInterval(t));
      el.onclick = e => { const b = e.target.closest('[data-l],[data-p]'); if (!b) return; if (b.dataset.p) return program(+b.dataset.p); const l = b.dataset.l; if (l === 'kit') openDeck({ id: 'kit' }); if (l === 'fix') go('fix'); if (l === 'free') bench({ mode: 'free' }); if (l === 'test') go(L.test && !L.test.result ? 'bench' : 'labtest'), L.test && !L.test.result && bench({ mode: 'test' }); };
    };
    function program(n) {
      const p = T.PROGRAMS[n - 1], L = lab(); openDialog(`${n}. ${p.name}`, `<ul class="partlist">${parts(n).map(e => `<li class="${L.done[e.id] ? 'done' : ''}"><div><b>${esc(e.name)}</b><span class="ics">${e.chips.map(c => `<i>${c}</i>`).join('')}</span></div>${L.done[e.id] ? `<em>${ic('check')}</em>` : ''}${tool(`data-do="learn:${e.id}"`, 'book', 'Learn')}${tool(`data-do="do:${e.id}"`, L.seen[e.id] ? 'hand' : 'lock', 'Practise')}</li>`).join('')}</ul>`, { wide: true, on: d => { const [k, id] = d.split(':'); if (k === 'do' && !L.seen[id]) return toast('Finish the slides first'); dlg.close(); k === 'learn' ? openDeck({ id }) : bench({ mode: 'practice', id }); } });
    }

    /* ---------- The bench ---------- */
    function bench(q) { if (q.mode === 'practice') { const ex = exOf(q); q.st = T.blank(); } lab().now = q; save(); location.hash === '#bench' ? route() : go('bench'); }
    const plain = s => ({ chips: s.chips, wires: s.wires, bb: s.bb || [], vr: s.vr || 0, sw: s.sw, on: s.on, clk: 0, fx: s.fx || [] });
    views.bench = el => {
      const B = lab().now, L = lab(), test = B && B.mode === 'test' ? L.test : null; if (!B || (B.mode === 'test' && (!test || test.result)) || (B.mode === 'practice' && !B.own && !T.work(B.id))) return go('lab');
      const free = B.mode === 'free', made = free && L.made, Q = test ? test.qs[test.at] : B, ex = made ? exOf({ made }) : free ? null : exOf(Q); if (free && !L.free) L.free = T.blank(); const store = free ? L.free : Q.st; let solved = false, old = null;
      const S = ex && sheet(ex), rows = ex ? S.rows.slice(0, 12) : [], got = rows.map(() => null); let at = 0;
      const io = ex ? `<p class="mute small ios"><span>Switches: ${ex.in.map(q => `<b>${esc(q[1])}</b>`).join(' ')}</span> <span>${ex.out[0][2] ? 'Display' : 'LEDs'}: ${ex.out.map(q => `<b>${esc(q[1])}</b>`).join(' ')}</span></p>` : '';
      el.innerHTML = `<div class="wrap labpg"><div class="lhead"><div><a class="small" href="#lab">Lab</a><h1>${ex ? esc(ex.name) : 'Free kit'}</h1></div><div class="row">${test ? `<div class="qnav" role="group" aria-label="Questions">${test.qs.length > 1 ? test.qs.map((_, i) => `<button type="button" data-q="${i}" aria-pressed="${i === test.at}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('') : ''}</div><span class="timer" role="timer"></span><button class="btn" type="button" data-b="end">Hand in</button>` : round('data-b="zoom"', 'zoom', 'Zoom')}</div></div>
        <div class="lbody${ex ? '' : ' alone'}"><div class="viz sl kitbox fit" data-k></div><div class="lside"><div data-teach></div>${ex ? `<p class="ask">${esc(Q.kind === 'fault' ? 'One thing is wrong in this circuit. Find it and fix it. ' + ex.aim : ex.aim)}</p>${io}` : '<p class="mute small tipline">Say what you want to build, and Kiki builds it with you. Or do it yourself: tap a socket for an IC. Tap two points to join them. Tap the breadboard to go closer and add parts.</p>'}${ex ? '<div class="obs" data-obs></div>' : ''}<div data-say aria-live="polite"></div><div class="row acts">${test ? `<button class="btn main" type="button" data-b="next">${test.at < test.qs.length - 1 ? 'Next' + ic('next') : ic('check') + 'Hand in'}</button>` : free ? '' : `<button class="btn main" type="button" data-b="check">${ic('check')}Check</button>${round('data-b="hint"', 'bulb', 'Hint')}`}${round('data-b="undo"', 'undo', 'Undo')}${ex ? round('data-b="table"', 'table', 'Truth table', 'data-tb') : ''}${round('data-b="more"', 'more', 'More')}</div></div></div></div>`;
      const say = $('[data-say]', el), undoB = $('[data-b=undo]', el);
      const obs = big => { if (!ex) return ''; const cell = (q, l, i) => `<td class="o ${got[i] ? (got[i].bad ? 'n' : 'y') : ''}">${got[i] ? S.out(q, got[i].out) : ''}</td>`; return `<div class="scroll"><table class="t ot"><tr>${S.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r, i) => `<tr class="${S.clk && i === at && !solved ? 'at' : ''}">${S.I.map(q => `<td>${S.out(q, r.in)}</td>`).join('')}${S.clk ? `<td>${r.clk ? '⎍' : '–'}</td>` : ''}${S.O.map(q => cell(q, r, i)).join('')}</tr>`).join('')}</table></div>`; };
      const paint = () => { const o = $('[data-obs]', el); if (o) o.innerHTML = obs(); undoB.disabled = !kit.canUndo || !!old; };
      /* The table fills itself in while you try the rows. */
      function noted(kind, st, res) {
        if (old || kind === 'ck') return; if (kind === 'build') { if (!st.on) { got.fill(null); at = 0; } const s = plain(st); if (free) L.free = s; else Q.st = s; save(); return paint(); } if (made && kind === 'clear') { L.made = null; L.free = plain(st); save(); return setTimeout(route); } if (/wire|chip|undo|clear|part/.test(kind)) { got.fill(null); at = 0; if (say.innerHTML && !solved) say.innerHTML = ''; }
        if (ex && st.on && kind !== 'power' && kind !== 'ck') { const now = st.sw.slice(0, ex.in.length).join(), out = ex.out.map((q, i) => q[2] ? res.seg['abcdefg'.indexOf(q[2][1])] : res.led[i]); if (S.clk) { const r = rows[at]; if (r && r.in.join() === now && r.clk === (kind === 'clk')) { got[at] = { out }; at++; } } else rows.forEach((r, i) => { if (r.in.join() === now) got[i] = { out }; }); }
        const s = plain(st); if (free) L.free = s; else Q.st = s; save(); paint();
      }
      const kit = mountKit($('[data-k]', el), { st: Object.assign(plain(store)), ex, tray: !test, change: noted }); kit.test = !!test; kit.free = free;
      paint(); if (phone.matches && ex) kit.st;
      const reveal = () => { if (old) { kit.set(old, { fixed: false }); old = null; } else { old = kit.st; kit.set(T.solution(ex), { fixed: true }); } paint(); };
      function check() {
        if (old) reveal(); if (T.units(kit.st).some(q => q.c) && !kit.st.on) { kit.hint({ power: true }); return toast('Switch the kit on first'); } const r = T.test(ex, kit.st);
        const res = T.play(ex, kit.st, ex.show); rows.forEach((q, i) => { got[i] = { out: res[i].out, bad: res[i].out.join() !== q.out.join() }; });
        if (r.ok) { solved = true; kit.hint(null); kit.cheer(); if (!B.own && !L.done[ex.id]) L.done[ex.id] = 1; save(); const same = parts(ex.prog), nx = B.own ? null : same[same.indexOf(ex) + 1] || parts(ex.prog + 1)[0]; say.innerHTML = `<div class="say good"><b>Correct</b><div class="row">${nx ? `<button class="btn main" type="button" data-b="nx" data-v="${nx.id}">${esc(nx.name)}${ic('next')}</button>` : `<a class="btn main" href="#lab">${ic('lab')}Lab</a>`}</div></div>`; }
        else say.innerHTML = `<div class="say bad"><b>Wrong</b><div class="row"><button class="btn main" type="button" data-b="sol">${ic('bulb')}Solution</button></div></div>`; paint();
      }
      function hint() { if (old) reveal(); const h = T.hint(ex, kit.st); if (!h) return toast('Everything is in place. Try the switches, then check.'); if (h.drop !== undefined) toast('This IC is not needed'); else if (h.chip) toast(`Put the ${h.chip} here`); else if (h.cut !== undefined) toast('This wire does not belong here'); kit.hint(h); }
      const again = () => { Q.st = T.blank(); save(); route(); };
      function more() { openDialog('Tools', `<div class="toolgrid">${tool('data-do="power"', 'power', 'Wire the power')}${tool('data-do="clear"', 'trash', 'Clear the kit')}${tool('data-do="board"', 'board', 'Breadboard')}${tool('data-do="zoom"', 'zoom', 'Zoom')}${ex && !test ? (free ? '' : tool('data-do="learn"', 'book', 'Slides')) + tool('data-do="sol"', 'bulb', old ? 'My circuit' : 'Solution') : ''}${free ? tool('data-do="own"', 'sum', 'My function') : ''}</div>`, { on: d => { dlg.close(); if (d === 'power') { if (T.units(kit.st).some(q => q.c)) kit.power(); else toast('Put an IC in first'); } if (d === 'clear') kit.clear(); if (d === 'zoom') kit.zoom(); if (d === 'board') kit.board(); if (d === 'learn') openDeck({ id: B.id, own: B.own }); if (d === 'sol') { reveal(); say.innerHTML = ''; } if (d === 'own') ask(q => openDeck({ own: q })); } }); }
      const hand = () => openDialog('Hand in the test?', '<p>You cannot change your circuits afterwards.</p><div class="row"><button class="btn main" type="button" data-do="yes">Hand in</button><button class="btn" type="button" data-close>Keep working</button></div>', { on: () => { dlg.close(); finish(); } });
      function finish() { if (L.test !== test || test.result) return; test.result = test.qs.map(q => { const m = T.mark(exOf(q), q.st); return { total: m.total, parts: m.parts }; }); L.now = null; save(); go('labtest'); }
      if (test) { const tick = () => { const s = Math.max(0, Math.ceil((test.end - Date.now()) / 1000)), t = $('.timer', el); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; t.classList.toggle('low', s < 60); if (!s) { toast('Time is up'); finish(); } }, iv = setInterval(tick, 1000); onLeave(() => clearInterval(iv)); tick(); }
      el.onclick = e => {
        const q = e.target.closest('[data-q]'); if (q) { test.at = +q.dataset.q; save(); return route(); } const b = e.target.closest('[data-b]'); if (!b) return; const a = b.dataset.b;
        if (a === 'check') check(); if (a === 'hint') hint(); if (a === 'undo') kit.undo(); if (a === 'more') more(); if (a === 'zoom') kit.zoom(); if (a === 'nx') { const id = b.dataset.v; L.seen[id] ? bench({ mode: 'practice', id }) : openDeck({ id }); } if (a === 'end') hand();
        if (a === 'sol') { reveal(); say.innerHTML = `<div class="say"><b>Solution</b><div class="row"><button class="btn main" type="button" data-b="mine">${ic('back')}My circuit</button>${round('data-b="again"', 'reset', 'Start again')}</div></div>`; } if (a === 'mine') { reveal(); say.innerHTML = ''; } if (a === 'again') again();
        if (a === 'next') { if (test.at < test.qs.length - 1) { test.at++; save(); route(); } else hand(); } if (a === 'table') openDialog(S.clk ? 'Steps' : 'Truth table', obs(true));
      };
      root.KApp.bench = kit;
    };

    /* ---------- Any function on the kit ---------- */
    function ask(then) {
      openDialog('My function', `<div class="stackv"><label class="f">Variables<select id="on">${[2, 3, 4].map(n => `<option value="${n}" ${n === 3 ? 'selected' : ''}>${K.LETTERS.slice(0, n).join(', ')}</option>`).join('')}</select></label><label class="f">Σm: cells that are 1<input class="code" id="om" type="text" inputmode="decimal" autocomplete="off" placeholder="1, 3, 6, 7"></label><label class="f">d: don't cares<input class="code" id="od" type="text" inputmode="decimal" autocomplete="off" placeholder="–"></label><p class="err" id="oe" hidden></p><button class="btn main" type="button" data-do="ok">${ic('lab')}Use it</button></div>`, { on: () => { const n = +$('#on').value, bad = t => { $('#oe').hidden = false; $('#oe').textContent = t; }; let t; try { t = K.listTable($('#om').value, $('#od').value.replace('–', ''), n, 1); } catch (e) { return bad(e.message); } if (!T.own(n, t)) return bad('This needs more than 4 ICs. Try a shorter function.'); dlg.close(); then({ n, table: t }); } });
    }
    function build(n, table, names) { const own = { n, table: table.slice(), letters: names.slice() }; if (!T.own(n, table, own.letters)) return toast('This map needs more than 4 ICs, so it does not fit on the kit'); openDeck({ own }); }

    /* ---------- Lab test ---------- */
    let set = { progs: [], own: null, n: 2, mins: 20, level: 'empty' };
    views.labtest = el => {
      const L = lab(); if (L.test && L.test.result) return results(el, L.test); if (L.test) return bench({ mode: 'test' });
      el.innerHTML = `<div class="wrap labset"><div class="lhead"><div><a class="small" href="#lab">Lab</a><h1>Lab test</h1></div><button class="btn main" type="button" data-start>${ic('clock')}Start</button></div>
        <div class="lists four"><label class="f">Circuits<select id="tn">${[1, 2, 3, 4, 5].map(n => `<option ${n === set.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Time<select id="tt">${[10, 15, 20, 30, 45, 60, 90].map(n => `<option value="${n}" ${n === set.mins ? 'selected' : ''}>${n} minutes</option>`).join('')}</select></label><label class="f">The kit<select id="tl"><option value="empty">Empty</option><option value="ics">ICs in place</option><option value="fault">Find the fault</option></select></label></div>
        <fieldset><legend class="sr">Programs</legend><div class="tops tiles">${T.PROGRAMS.map(p => `<label class="tile pickt"><input class="sr" type="checkbox" value="${p.n}" ${set.progs.includes(p.n) ? 'checked' : ''}>${mark(p.sign)}<b>${p.n}. ${p.name}</b></label>`).join('')}<label class="tile pickt"><input class="sr" type="checkbox" value="own" ${set.own ? 'checked' : ''}>${mark('sum')}<b>My function</b></label></div></fieldset></div>`;
      $('#tl', el).value = set.level; const read = () => { set.progs = $$('fieldset input:checked', el).map(i => +i.value).filter(Boolean); set.n = +$('#tn', el).value; set.mins = +$('#tt', el).value; set.level = $('#tl', el).value; };
      el.onchange = e => { read(); if (e.target.value === 'own' && e.target.type === 'checkbox') { set.own = null; if (e.target.checked) { e.target.checked = false; ask(q => { set.own = q; const b = $('input[value=own]', el); if (b) b.checked = true; }); } } };
      $('[data-start]', el).onclick = () => { read(); if (!set.progs.length && !set.own) return toast('Choose at least one program'); L.test = { qs: paper(set), end: Date.now() + set.mins * 60000, at: 0, result: null }; bench({ mode: 'test' }); };
    };
    /* Every chosen program comes once before any comes twice, each time with another part. */
    function paper(s) {
      const mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, bags = s.progs.map(n => mix(parts(n).map(e => ({ id: e.id })))); if (s.own) bags.push([{ own: s.own }]); const all = []; let round1 = 0; while (all.length < s.n && bags.some(b => b.length)) { mix(bags.filter(b => b.length)).forEach(b => all.push(b.shift())); if (++round1 > 9) break; }
      return all.slice(0, s.n).map(q => { const ex = exOf(q), kind = ex.chips.length ? s.level : 'empty', st = kind === 'fault' ? T.fault(ex) : T.blank(); if (kind === 'ics') ex.chips.forEach((c, i) => { st.chips[i] = c; }); return Object.assign({}, q, { kind, st: plain(st) }); });
    }
    function results(el, E) {
      const got = E.result.reduce((t, r) => t + r.total, 0), of = E.result.length * 10; let at = null;
      el.innerHTML = `<div class="wrap quizpg end labres"><div class="lhead"><div><a class="small" href="#lab">Lab</a><h1>Lab test</h1></div><button class="btn main" type="button" data-new>${ic('reset')}New test</button></div><div class="viz sl fit tall kitbox" data-f></div><ol class="path tiles">${E.qs.map((q, i) => { const e = exOf(q), r = E.result[i]; return `<li class="${r.total === 10 ? 'done' : ''}"><button type="button" class="tile" data-i="${i}">${mark(String(r.total))}<b>${esc(e.name)}<small>ICs ${r.parts[0]}/2, power ${r.parts[1]}/2, circuit ${r.parts[2]}/6</small></b></button></li>`; }).join('')}</ol></div>`;
      const F = $('[data-f]', el), { B } = KS; let card = X.mountSlide(F, { v: () => [...E.result.map((r, k) => B('q' + k, k * 1.6, 0, String(r.total), { w: 1.4, h: 1.4, s: .8, z: .15 + r.total * .11, c: r.total === 10 ? 'y' : r.total > 4 ? '1' : '0' })), KS.T('t', (E.result.length - 1) * .8, 1.7, `${got} / ${of}`, { s: .8, c: got >= of * .8 ? 'g2' : 'ink' })] }, () => 0); if (got === of) setTimeout(() => card && card.cheer(), 900);
      /* Tap a circuit to see the solution on the kit. */
      el.onclick = e => { const b = e.target.closest('[data-i]'); if (e.target.closest('[data-new]')) { lab().test = null; save(); return route(); } if (!b) return; const i = +b.dataset.i, ex = exOf(E.qs[i]); if (at === i) return; at = i; card.destroy(); F.innerHTML = ''; const s = T.solution(ex); card = mountKit(F, { st: s, ex, fixed: true }); $$('[data-i]', el).forEach((q, k) => q.setAttribute('aria-pressed', k === i)); };
    }
    /* A new circuit goes on the free kit. */
    function madeKit(spec) { lab().made = spec; lab().free = T.blank(); bench({ mode: 'free' }); }
    const Fix = root.KFix(X, { mountKit, sheet, columns, parts, plain, openDeck });
    return { slide, build, deck, fix: Fix, mountKit, paper, openDeck, bench, madeKit };
  };
})(self);
