/* Find the fault: a lesson, a kit with one hidden fault, and a guide that finds the fault in a real kit. */
(function (root) {
  'use strict';
  const T = root.KT, F = root.KF, KS = root.KS;
  root.KFix = function (X, Lab) {
    const { $, $$, save, go, route, views, onLeave, openDialog, dlg, toast, ic, mark, tool, round, esc, phone } = X, { mountKit, sheet, parts, plain } = Lab;
    const lab = () => { const l = X.S().lab; l.fixed = l.fixed || {}; return l; }, use = n => parts(n).filter(e => e.chips.length), P = () => T.PROGRAMS.filter(p => use(p.n).length);
    const starsOf = n => `<span class="star3" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => ic('star', i <= n ? 'y' : '')).join('')}</span>`;
    let tab = 'kit';

    /* ---------- Choose ---------- */
    views.fix = el => {
      const L = lab(), mine = tab === 'mine', now = L.fix && L.fix.mode === tab && !L.fix.end;
      el.innerHTML = `<div class="wrap labset fixset"><div class="lhead"><div><a class="small" href="#lab">Lab</a><h1>Find the fault</h1></div><div class="row">${tool('data-f="learn"', 'book', 'Learn')}</div></div>
        <div class="two" role="group" aria-label="Which kit"><button type="button" data-tab="kit" aria-pressed="${!mine}">${ic('cube')}<span><b>Practice kit</b><small>One hidden fault. Find it and fix it.</small></span></button><button type="button" data-tab="mine" aria-pressed="${mine}">${ic('hand')}<span><b>My real kit</b><small>Answer a few questions. It finds your mistake.</small></span></button></div>
        <ol class="path tiles progs">${P().map(p => `<li><button type="button" class="tile" data-p="${p.n}">${mark(p.sign)}<b>${p.n}. ${p.name}</b>${mine ? '' : `<span class="pips" aria-label="${use(p.n).filter(e => L.fixed[e.id]).length} of ${use(p.n).length} fixed">${use(p.n).map(e => `<i class="${L.fixed[e.id] ? 'y' : ''}"></i>`).join('')}</span>`}</button></li>`).join('')}</ol>
        <div class="row fixgo">${now ? `<button class="btn" type="button" data-f="on">${ic('play')}Go on with ${esc(T.work(L.fix.id).name)}</button>` : ''}${mine ? '' : `<button class="btn main" type="button" data-f="any">${ic('dice')}Surprise me</button>`}</div></div>`;
      const start = id => mine ? guide(id) : hidden(id), ready = () => mine || L.seen.fix;
      el.onclick = e => {
        const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; return route(); }
        const b = e.target.closest('[data-f],[data-p]'); if (!b) return; if (b.dataset.f === 'learn') return Lab.openDeck({ id: 'fix' }); if (b.dataset.f === 'on') return go(mine ? 'fixmine' : 'fixkit');
        if (!ready()) { toast('A short lesson first'); return Lab.openDeck({ id: 'fix' }); } if (b.dataset.f === 'any') return hidden();
        const l = use(+b.dataset.p); if (l.length === 1) return start(l[0].id);
        openDialog(T.PROGRAMS[b.dataset.p - 1].name, `<ul class="partlist">${l.map(x => `<li><div><b>${esc(x.name)}</b><span class="ics">${x.chips.map(c => `<i>${c}</i>`).join('')}</span></div>${!mine && L.fixed[x.id] ? starsOf(L.fixed[x.id]) : ''}${tool(`data-do="${x.id}"`, mine ? 'hand' : 'probe', 'Start')}</li>`).join('')}</ul>`, { wide: true, on: d => { dlg.close(); start(d); } });
      };
    };
    const open = h => location.hash === '#' + h ? route() : go(h);
    function hidden(id) { const L = lab(), all = F.usable().filter(e => !L.fix || e.id !== L.fix.id), less = all.filter(e => !L.fixed[e.id]), from = less.length ? less : all, ex = id ? T.work(id) : from[Math.floor(Math.random() * from.length)], q = F.hide(ex); L.fix = { mode: 'kit', id: ex.id, f: q.f, st: plain(q.st), probes: 0, wrong: 0, hints: 0, end: null }; tab = 'kit'; save(); open('fixkit'); }
    function guide(id) { lab().fix = { mode: 'mine', id, row: null, asks: [], no: [], end: null }; tab = 'mine'; save(); open('fixmine'); }

    /* ---------- The table of the experiment ---------- */
    function grid(ex) { const S = sheet(ex), rows = S.rows.slice(0, 12), got = rows.map(() => null); let at = 0; return { S, rows, got,
      reset() { got.fill(null); at = 0; },
      see(kind, st, res) { if (!st.on || kind === 'power') return; const now = st.sw.slice(0, ex.in.length).join(), out = ex.out.map((q, i) => q[2] ? res.seg['abcdefg'.indexOf(q[2][1])] : res.led[i]), put = i => { got[i] = { out, bad: out.join() !== rows[i].out.join() }; }; if (S.clk) { const r = rows[at]; if (r && r.in.join() === now && r.clk === (kind === 'clk')) put(at++); } else rows.forEach((r, i) => { if (r.in.join() === now) put(i); }); },
      html(pick) { return `<div class="scroll"><table class="t ot${pick ? ' pickrow' : ''}"><tr>${S.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r, i) => `<tr class="${S.clk && i === at && !pick ? 'at' : ''}" ${pick ? `data-row="${i}" tabindex="0" role="button" aria-label="Row ${i + 1} is wrong"` : ''}>${S.I.map(q => `<td>${S.out(q, r.in)}</td>`).join('')}${S.clk ? `<td>${r.clk ? '⎍' : '–'}</td>` : ''}${S.O.map(q => { const want = S.out(q, r.out), have = !pick && got[i] ? S.out(q, got[i].out) : null; return `<td class="o ${have === null ? '' : have === want ? 'y' : 'n'}">${want}${have !== null && have !== want ? `<small>got ${have}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>`; } }; }

    /* ---------- The kit with a hidden fault ---------- */
    views.fixkit = el => {
      const L = lab(), D = L.fix; if (!D || D.mode !== 'kit' || !T.work(D.id)) return go('fix'); const ex = T.work(D.id), G = grid(ex); let mode = 'probe';
      el.innerHTML = `<div class="wrap labpg fixpg"><div class="lhead"><div><a class="small" href="#fix">Find the fault</a><h1>${esc(ex.name)}</h1></div><span class="count" data-n></span></div>
        <div class="lbody"><div class="viz sl kitbox fit" data-k></div><div class="lside"><p class="ask">One thing has failed. Flip the switches, probe the points, then fix it.</p><div class="obs" data-obs></div><div data-say aria-live="polite"></div>
        <div class="row acts"><div class="seg pf" role="group" aria-label="What a tap does"><button type="button" data-m="probe">${ic('probe')}Probe</button><button type="button" data-m="wire">${ic('cord')}Wire</button></div>${round('data-b="hint"', 'bulb', 'Hint')}${round('data-b="undo"', 'undo', 'Undo')}${round('data-b="table"', 'table', 'Truth table', 'data-tb')}${round('data-b="sol"', 'why', 'Solution')}</div></div></div></div>`;
      const say = $('[data-say]', el), kit = mountKit($('[data-k]', el), { st: Object.assign(T.blank(), plain(D.st)), ex, fault: true, probe: true, renewed: bad => { if (!bad && !D.end) D.wrong++; },
        change: (kind, st, res) => { if (kind === 'ck') return; if (kind === 'probe' && !D.end && st.on) D.probes++; if (/wire|fix|undo/.test(kind)) G.reset(); G.see(kind, st, res); D.st = plain(st); if (!D.end && /wire|fix/.test(kind) && T.test(ex, st).ok) won(); save(); paint(); } });
      const paint = () => { $('[data-obs]', el).innerHTML = G.html(); $('[data-n]', el).innerHTML = `${ic('probe')}${D.probes}`; $('[data-n]', el).setAttribute('aria-label', `${D.probes} points probed`); $('[data-b=undo]', el).disabled = !kit.canUndo; $$('[data-m]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); };
      const card = () => { el.firstElementChild.classList.add('over'); const t = F.tell(ex, D.f); say.innerHTML = `<div class="say ${D.end === 'won' ? 'good' : 'bad'}"><div><b>${D.end === 'won' ? 'Fixed' : 'Solution'}</b> ${D.end === 'won' ? starsOf(D.stars) : ''}<p>${esc(t.what)}. ${esc(D.end === 'won' ? t.why.replace(' is ', ' was ') : t.why + ' ' + t.fix)}</p></div><div class="row"><button class="btn main" type="button" data-b="new">Another${ic('next')}</button></div></div>`; };
      function won() { D.end = 'won'; D.stars = F.stars(D); L.fixed[ex.id] = Math.max(L.fixed[ex.id] || 0, D.stars); kit.hint(null); kit.cheer(); card(); }
      /* The first hint shows the area. The next one shows the place. */
      const near = D.f.at || F.tell(ex, D.f).at, area = () => { const u = near.map(p => /^u(\d+)/.exec(p)).find(Boolean); return near[0][0] === '#' ? near : u ? ['#' + (u[1] - 1)] : near; };
      G.see('sw', kit.st, kit.res); paint(); if (D.end) card();
      el.onclick = e => {
        const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; kit.probing(mode === 'probe'); return paint(); } const b = e.target.closest('[data-b]'); if (!b) return; const a = b.dataset.b;
        if (a === 'hint') { if (D.end) return; D.hints++; save(); kit.hint({ at: D.hints > 1 ? near : area() }); } if (a === 'undo') kit.undo(); if (a === 'new') hidden(); if (a === 'table') openDialog(G.S.clk ? 'Steps' : 'Truth table', G.html());
        if (a === 'sol' && D.end !== 'won') { D.end = 'shown'; save(); card(); kit.hint({ at: near }); }
      };
      root.KApp.bench = kit;
    };

    /* ---------- The guide for a real kit ---------- */
    const made = new Map(), engine = ex => { if (!made.has(ex.id)) { if (made.size > 3) made.clear(); made.set(ex.id, F.search(ex)); } return made.get(ex.id); };
    /* The working circuit after the first steps, as the real kit should look. */
    function pose(ex, S, row) { const s = T.solution(ex), put = q => { const [k, v] = q.split('='); s.sw[ex.in.findIndex(x => x[0] === k)] = +v; }; if (row === null) return s; (ex.start || '').split(' ').filter(Boolean).forEach(put); T.run(s); S.lines.slice(S.clk ? 0 : row, row + 1).forEach(l => { l.split(' ').forEach(q => q === 'clk' ? T.pulse(s) : put(q)); if (!l.includes('clk')) T.run(s); }); return s; }
    views.fixmine = el => {
      const L = lab(), D = L.fix; if (!D || D.mode !== 'mine' || !T.work(D.id)) return go('fix'); const ex = T.work(D.id), G = grid(ex), S = engine(ex); let kit = null, cur = null;
      el.innerHTML = `<div class="wrap labpg fixpg mine"><div class="lhead"><div><a class="small" href="#fix">Find the fault</a><h1>${esc(ex.name)}</h1></div></div><div class="lbody"><div class="viz sl kitbox fit" data-k></div><div class="lside" data-q aria-live="polite"></div></div></div>`;
      const side = $('[data-q]', el), kitTo = (row, point, at, focus) => { const st = pose(ex, S, row), more = { focus, point, fixed: true, hint: at ? { at } : null }; if (!kit) kit = mountKit($('[data-k]', el), Object.assign({ st, ex }, more)); else kit.set(st, more); if (at) kit.hint({ at }); root.KApp.bench = kit; };
      const set = row => (S.clk ? `<span class="mute">${row ? `Do steps 1 to ${row + 1} again` : 'Do step 1 again'}</span>` : '') + ex.in.map((q, i) => `<i class="${S.good[row].sw[i] ? 'y' : ''}">${esc(q[1])} <b>${S.good[row].sw[i]}</b></i>`).join('');
      const icOf = p => { const m = /^u(\d+)/.exec(p); return m ? +m[1] : 0; }, around = p => icOf(p) ? [p, '#' + (icOf(p) - 1)] : /^s\d/.test(p) ? [p, 's0', 's3'] : /^l\d/.test(p) ? [p, 'l0', 'l3'] : [p];
      const backBtn = () => D.row === null ? '' : round('data-b="back"', 'undo', 'Go back');
      function draw() {
        el.firstElementChild.classList.toggle('rows', D.row === null);
        if (D.row === null) { kitTo(null, null, null, null); side.innerHTML = `<p class="ask">${S.clk ? 'Do these steps on your kit. Tap the first one that is wrong.' : 'Try these on your kit. Tap a row that is wrong.'}</p><div class="obs">${G.html(true)}</div>`; return; }
        const n = S.next(D); if (n.done || !n.ask) return verdict(n); cur = n.ask; const led = cur.p[0] === '*', id = led ? (ex.out[cur.p.slice(1)][2] || 'l' + cur.p.slice(1)) : cur.p, u = icOf(id); kitTo(cur.row, led ? null : id, led ? [id] : null, around(id));
        side.innerHTML = `<div class="setsw">${set(cur.row)}</div><p class="ask">${led ? `Is ${ex.out[0][2] ? 'segment' : 'LED'} <b>${esc(ex.out[cur.p.slice(1)][1])}</b> lit?` : u ? `Touch <b>pin ${id.split('.')[1]}</b> of IC ${u}, the ${ex.chips[u - 1]}.` : `Touch the socket of <b>${esc(F.name(ex, id))}</b>.`}</p>
          <div class="answers ${led ? 'lit' : ''}">${led ? `<button type="button" class="btn" data-a="1"><i class="dot hi"></i>Lit</button><button type="button" class="btn" data-a="0"><i class="dot"></i>Dark</button>` : `<button type="button" class="btn" data-a="1"><i class="dot hi"></i>HIGH</button><button type="button" class="btn" data-a="0"><i class="dot lo"></i>LOW</button><button type="button" class="btn" data-a="null"><i class="dot"></i>Neither</button>`}</div>
          ${led ? '' : '<p class="mute small">Logic probe, or a multimeter: above 2 V is HIGH, below 0.8 V is LOW.</p>'}<div class="row acts">${backBtn()}<button class="btn" type="button" data-a="skip">Skip</button><span class="mute small">Question ${D.asks.length + 1}</span></div>`;
      }
      function verdict(n) {
        if (D.end === 'won') { side.innerHTML = `<div class="say good"><b>It works</b><div class="row"><a class="btn main" href="#fix">${ic('check')}Done</a></div></div>`; return kitTo(D.row, null, null, null); }
        const f = S.faults[n.top], t = F.tell(ex, f); if (D.tries >= 4) { kitTo(D.row, null, null, null); side.innerHTML = `<div class="say bad"><b>Not found</b><p>There may be more than one fault. Take the cords out and build it again, one part at a time.</p></div><div class="row acts">${backBtn()}<button class="btn main" type="button" data-b="again">${ic('reset')}Start again</button></div>`; return; }
        kitTo(D.row, null, t.at, t.at.flatMap(p => p[0] === '#' ? [p] : around(p))); side.innerHTML = `<div class="found"><small>${n.sure > .8 ? 'Your fault' : 'Most likely'}</small><b>${esc(t.what)}</b><p>${esc(f.t === 'open' ? 'It is loose, missing or broken inside.' : t.why)}</p><p class="do">${ic('hand')}${esc(f.t === 'open' ? 'Push it in, or change it.' : t.fix)}</p></div><div class="row acts"><button class="btn main" type="button" data-b="works">${ic('check')}It works now</button><button class="btn" type="button" data-b="still">Still wrong</button>${backBtn()}</div>`;
        D.top = n.top;
      }
      el.onclick = e => {
        const r = e.target.closest('[data-row]'); if (r) { D.row = +r.dataset.row; save(); return draw(); }
        const a = e.target.closest('[data-a]'); if (a && cur) { const v = a.dataset.a; D.asks.push([cur.row, cur.p, v === 'skip' ? 'skip' : v === 'null' ? null : +v]); cur = null; save(); return draw(); }
        const b = e.target.closest('[data-b]'); if (!b) return; const k = b.dataset.b;
        if (k === 'back') { if (D.no.length && D.mark === D.asks.length) { D.no = []; D.tries = 0; } if (D.asks.length) D.asks.pop(); else D.row = null; D.end = null; save(); draw(); }
        if (k === 'works') { D.end = 'won'; save(); draw(); kit.cheer(); if (S.next(D).done) verdict(S.next(D)); }
        if (k === 'still') { const s = F.same(S.faults[D.top]); S.faults.forEach((f, i) => { if (F.same(f) === s) D.no.push(i); }); D.tries = (D.tries || 0) + 1; D.mark = D.asks.length; save(); draw(); }
        if (k === 'again') guide(D.id);
      };
      el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-row]')) { e.preventDefault(); e.target.click(); } }; draw();
    };

    /* ---------- The lesson ---------- */
    function steps() {
      const { tour } = KS.lib, ex = T.work('fa'), kit = (f, sw, more) => { const s = F.broken(ex, f); (sw || []).forEach((v, i) => { s.sw[i] = v; }); return Object.assign({ k: 'kit', ex, probe: true, st: { chips: s.chips, wires: s.wires, sw: s.sw, on: true, fx: s.fx } }, more); }, wire = (a, b) => { const w = T.solution(ex).wires, i = w.findIndex(q => q.includes(a) && q.includes(b)); return { t: 'open', i, w: w[i] }; }, two = ['#0', '#1'];
      return [
        ['One small fault stops it all', 'You wired it like the manual, but an LED stays dark. Do not pull everything out. Test, find the one fault, and fix it.', kit(wire('gnd2', 'u2.7'), [1, 1, 0])],
        tour('What usually goes wrong', [['Loose cord', 'It looks plugged in, but nothing goes through.'], ['Wrong pin', 'The cord sits one pin too high or too low.'], ['No power', 'One IC has no +5 V or no ground.'], ['Dead IC', 'It has power and inputs, but its output is wrong.'], ['Burnt LED', 'The signal is there, but the LED stays dark.']]),
        ['The logic probe', 'Touch any point with the tip. Red is HIGH, a 1. Green is LOW, a 0. No light means no signal at all.', kit(null, [1, 0, 0], { goal: ['Find a HIGH', (r, k, id) => k === 'probe' && r.v(id) === 1] })],
        ['Power first', 'Test the supply pins of every IC before anything else. Here pin 14 must be HIGH and pin 7 must be LOW. One IC has no ground.', kit(wire('gnd2', 'u2.7'), [1, 1, 0], { focus: two, goal: ['Find the pin with no ground', (r, k, id) => k === 'probe' && id === 'u2.7'] })],
        ['Follow the signal', 'Start at the switches and go to the LED. A = 1 and B = 0, so XOR pins 1, 2 and 3 should be HIGH, LOW, HIGH.', kit({ t: 'stuck', u: 0, p: 3, v: 0 }, [1, 0, 0], { focus: ['#0'], goal: ['Find the wrong output', (r, k, id) => k === 'probe' && id === 'u1.3'] })],
        ['Test both ends of a cord', 'If one end has a signal and the other end has none, the cord is broken inside. Pin 3 of IC 1 goes to pin 4.', kit(wire('u1.3', 'u1.4'), [1, 0, 0], { focus: ['#0'], goal: ['Find the dead end', (r, k, id) => k === 'probe' && id === 'u1.4'] })],
        tour('Start in the middle', [['Switch', 'The signal starts here. It is almost always right.'], ['Middle', 'Test here first. It cuts the work in half.'], ['Right?', 'Then the fault is after the middle.'], ['Wrong?', 'Then the fault is before the middle.']]),
        tour('Then fix it', [['Cord', 'Tap it and put in a new one.'], ['Pin', 'Move the cord to the right pin.'], ['IC', 'Tap it and put in a new one.'], ['Test again', 'Try every row. Only then is it fixed.']])
      ];
    }
    function lesson(el) { const L = lab(), done = () => { document.fullscreenElement && document.exitFullscreen(); tab = 'kit'; hidden('fa'); }; X.clearMaps(); scrollTo(0, 0); X.learnView(el, { name: 'Find the fault', step: 0, steps: steps(), home: '#fix', homeName: 'Find the fault', end: 'Try it', endIcon: 'probe', quick: () => (L.seen.fix ? ic('probe') : ic('lock')) + 'Try it', go: () => L.seen.fix ? done() : toast('Finish the slides first'), done, moved: (last, b) => { if (last && !L.seen.fix) { L.seen.fix = 1; save(); } b.innerHTML = (L.seen.fix ? ic('probe') : ic('lock')) + 'Try it'; } }); }
    return { lesson, hidden, guide, choose: t => { tab = t; go('fix'); } };
  };
})(self);
