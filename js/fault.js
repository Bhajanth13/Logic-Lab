/* Finding faults. What can go wrong in a circuit, what each fault would make you read, and the best point
   to test next. The same code hides a fault in the kit on the screen and finds one in a real kit. */
(function (root) {
  'use strict';
  const T = root.KT || (typeof require === 'function' ? require('./labwork.js') : null);
  const range = n => Array.from({ length: n }, (_, i) => i), U = /^u(\d+)\.(\d+)$/;

  /* ---------- Everything that can go wrong ---------- */
  function faults(ex) {
    const s = T.solution(ex), out = [], used = new Set(s.wires.flat());
    s.wires.forEach((w, i) => {
      out.push({ t: 'open', i, w, w0: 1 });
      w.forEach((id, k) => { const m = U.exec(id); if (!m) return; const C = T.CHIPS[s.chips[m[1] - 1]], own = C.pins[m[2] - 1]; if (/VCC|GND/.test(own)) return; [-1, 1].forEach(d => { const q = +m[2] + d; if (q < 1 || q > C.n || /VCC|GND/.test(C.pins[q - 1])) return; const n = w.slice(); n[k] = `u${m[1]}.${q}`; if (!s.wires.some(z => T.sameWire(z, n))) out.push({ t: 'move', i, w, k, to: n[k], w0: .3 }); }); });
    });
    ex.chips.forEach((c, u) => { out.push({ t: 'dead', u, w0: .8 }); outputs(c).forEach(p => { if (used.has(`u${u + 1}.${p}`)) [0, 1].forEach(v => out.push({ t: 'stuck', u, p, v, w0: .3 })); }); });
    ex.out.forEach((o, i) => { if (!o[2]) out.push({ t: 'lamp', i, w0: .3 }); }); return out;
  }
  const outs = {}; const outputs = c => outs[c] || (outs[c] = (() => { const C = T.CHIPS[c]; return Object.keys(C.ev([0, ...range(16).map(() => 1)], {})).map(Number); })());
  /* The circuit with this fault in it. A fault is a missing wire, a wire in the wrong pin, or a part that failed. */
  function broken(ex, f) {
    const s = T.solution(ex); if (!f) return s;
    if (f.t === 'move') { s.wires[f.i] = f.w.slice(); s.wires[f.i][f.k] = f.to; } else if (f.t === 'gone') s.wires.splice(f.i, 1); else s.fx = [f.t === 'open' ? { t: 'open', w: f.w } : f.t === 'stuck' ? { t: 'stuck', u: f.u, p: f.p, v: f.v } : f.t === 'dead' ? { t: 'dead', u: f.u } : { t: 'lamp', i: f.i }]; return s;
  }
  const lines = ex => (ex.show || T.script(ex)).slice(0, 12);
  /* A fault that you can see in the steps of the experiment. Each kind of fault is equally likely. */
  function hide(ex, rnd) {
    rnd = rnd || Math.random; const pick = l => l[Math.floor(rnd() * l.length)], all = faults(ex).flatMap(f => f.t === 'open' ? [f, Object.assign({}, f, { t: 'gone' })] : [f]), good = T.play(ex, T.solution(ex), lines(ex)).map(r => r.out.join()).join('|'), kinds = [...new Set(all.map(f => f.t))];
    for (let t = 0; t < 200; t++) { const k = pick(kinds), g = pick(all.filter(q => q.t === k)), s = broken(ex, g), r = T.play(ex, s, lines(ex)); if (r.some(q => q.short)) continue; if (r.map(q => q.out.join()).join('|') !== good) return { f: g, st: s }; }
    const f = all.find(q => q.t === 'dead'); return { f, st: broken(ex, f) };
  }

  /* ---------- What you would read ---------- */
  /* The points worth testing: every end of every wire, except the supply sockets of the kit. */
  const points = ex => { const s = T.solution(ex), l = new Set(); s.wires.flat().forEach(p => { if (!/^(vcc|gnd)/.test(p)) l.add(p); }); return [...l]; };
  function film(ex, st, pts, ls) {
    const t = { chips: st.chips, wires: st.wires, bb: [], vr: 0, sw: range(15).map(() => 0), on: true, clk: 0, fx: st.fx }, put = q => { const [k, v] = q.split('='); t.sw[ex.in.findIndex(x => x[0] === k)] = +v; }; (ex.start || '').split(' ').filter(Boolean).forEach(put); T.run(t);
    return ls.map(line => { let r; line.split(' ').forEach(q => { if (q === 'clk') r = T.pulse(t); else put(q); }); if (!line.includes('clk')) r = T.run(t); const v = {}; pts.forEach(p => { v[p] = r.v(p); }); ex.out.forEach((o, i) => { v['*' + i] = o[2] ? r.seg['abcdefg'.indexOf(o[2][1])] : r.led[i]; }); return { v, sw: t.sw.slice(), out: ex.out.map((_, i) => v['*' + i]) }; });
  }

  /* ---------- The search ----------
     Every fault gets a weight. Each answer lowers the weight of the faults that would read something else.
     An answer can be wrong, so no fault is ever ruled out completely. Answers: 1, 0, or null for no signal. */
  const FIT = { 1: { 1: .95, 0: .02, null: .03 }, 0: { 1: .02, 0: .95, null: .03 }, null: { 1: .3, 0: .04, null: .66 } };
  function search(ex) {
    const F = faults(ex), P = points(ex), ls = lines(ex), good = film(ex, T.solution(ex), P, ls), films = F.map(f => film(ex, broken(ex, f), P, ls)), clk = !!ex.steps && (ls.some(l => l.split(' ').length < ex.in.length || l.includes('clk')) || film(ex, T.solution(ex), [], ls.slice().reverse()).reverse().some((r, i) => r.out.join() !== good[i].out.join())), api = {
      ex, faults: F, lines: ls, good, clk, films,
      /* D = { row, asks: [[row, point, answer]], no: [faults that were not it] } */
      weigh(D) {
        const w = F.map((f, i) => { let x = f.w0; const m = films[i]; if (D.row !== null && D.row !== undefined) { if (m[D.row].out.join() === good[D.row].out.join()) x *= .002; if (clk) for (let k = 0; k < D.row; k++) if (m[k].out.join() !== good[k].out.join()) x *= .15; } D.asks.forEach(([r, p, a]) => { if (a === undefined || a === 'skip') return; const v = m[r].v[p]; x *= p[0] === '*' ? (v === a ? .98 : .02) : FIT[v][a]; }); if ((D.no || []).includes(i)) x = 0; return x; }), sum = w.reduce((a, b) => a + b, 0) || 1; return { w: w.map(x => x / sum), sum };
      },
      next(D) {
        const { w } = api.weigh(D), asked = new Set(D.asks.map(q => q[0] + q[1])), top = w.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]), rows = clk ? [D.row] : [D.row, ...ls.map((_, i) => i).filter(i => i !== D.row)]; let best = null;
        const live = top.filter(q => q[0] > .001), H = l => l.reduce((t, x) => x > 0 ? t - x * Math.log2(x) : t, 0);
        rows.forEach(r => { [...P, ...ex.out.map((_, i) => '*' + i)].forEach(p => {
          if (asked.has(r + p)) return; const led = p[0] === '*', A = led ? [0, 1] : [0, 1, null], pa = A.map(() => 0); let noise = 0; live.forEach(([x, i]) => { const v = films[i][r].v[p], q = A.map(a => led ? (v === a ? .98 : .02) : FIT[v][a]); q.forEach((y, k) => { pa[k] += x * y; }); noise += x * H(q); }); let gain = H(pa) - noise; if (led) gain *= 1.25; if (r !== D.row) gain *= .55; if (!best || gain > best.gain + 1e-9) best = { row: r, p, gain };
        }); });
        /* Faults that need the same repair count as one answer. */
        const [px, i] = top[0], fix = same(F[i]), sure = top.reduce((t, [x, k]) => same(F[k]) === fix ? t + x : t, 0); return { ask: best && best.gain > .04 ? best : null, top: i, sure: Math.max(px, sure), done: sure > .88 || !best || best.gain <= .04 || D.asks.length >= 16 };
      }
    }; return api;
  }
  const same = f => f.t === 'stuck' || f.t === 'dead' ? 'ic' + f.u : f.t === 'lamp' ? 'lamp' + f.i : 'w' + f.i;

  /* ---------- Words ---------- */
  const NAMES = { vcc: '+5 V', gnd: 'ground', clk: 'Hi', clkn: 'Lo', vp: 'the variable supply' };
  function name(ex, id) {
    const m = U.exec(id), q = T.base(id); if (m) return `IC ${m[1]} pin ${m[2]}`; if (NAMES[q]) return NAMES[q]; const i = /^s(\d+)$/.exec(id), o = ex.out.findIndex((x, k) => (x[2] || 'l' + k) === id); return i ? `switch ${ex.in[i[1]] ? ex.in[i[1]][1] : +i[1] + 1}` : o >= 0 ? `output ${ex.out[o][1]}` : id;
  }
  function tell(ex, f) {
    const c = f.u !== undefined ? ex.chips[f.u] : 0;
    if (f.t === 'open' || f.t === 'gone') return { what: `The cord from ${name(ex, f.w[0])} to ${name(ex, f.w[1])}`, why: f.t === 'gone' ? 'It is missing.' : 'It is loose or broken inside.', fix: 'Put in a new cord.', at: f.w };
    if (f.t === 'move') return { what: `The cord from ${name(ex, f.w[1 - f.k])}`, why: `It is in pin ${f.to.split('.')[1]} of IC ${f.w[f.k].slice(1).split('.')[0]}.`, fix: `Move it to pin ${f.w[f.k].split('.')[1]}.`, at: [f.w[f.k], f.to] };
    if (f.t === 'lamp') return { what: `LED ${ex.out[f.i][1]}`, why: 'It is burnt out. The signal reaches it.', fix: 'Use another LED.', at: ['l' + f.i] };
    return { what: `IC ${f.u + 1}, the ${c}`, why: f.t === 'dead' ? 'It has power but does nothing.' : `Pin ${f.p} is always ${f.v}.`, fix: 'Check its notch and legs, then change it.', at: f.t === 'dead' ? ['#' + f.u] : [`u${f.u + 1}.${f.p}`] };
  }
  /* The kinds of fault that can be hidden need at least one IC. */
  const usable = () => T.WORK.filter(e => e.prog && e.chips.length);
  /* Stars for finding it: few probes, no good parts thrown away, no hints. */
  const stars = D => D.shown ? 0 : (D.wrong || 0) + (D.hints || 0) === 0 && D.probes <= 8 ? 3 : (D.wrong || 0) + (D.hints || 0) <= 1 && D.probes <= 16 ? 2 : 1;

  const api = { faults, broken, hide, points, film, search, same, name, tell, usable, stars, lines, outputs }; root.KF = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
