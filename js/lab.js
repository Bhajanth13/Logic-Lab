/* The lab without the picture: what each 74-series IC does, how a wired kit behaves, and checking.
   A point on the kit is written s0-s14 (switch), l0-l14 (LED), da-dg (display segment), h0-h3 and k0-k3
   (BCD display, units and tens), clk and clkn (mono pulse), ck1 to ck1M (clocks), vcc, gnd,
   or u1.3 (IC socket 1, pin 3). */
(function (root) {
  'use strict';
  const K = root.KM || (typeof require === 'function' ? require('./core.js') : null);
  const range = n => Array.from({ length: n }, (_, i) => i);

  /* ---------- ICs ---------- */
  /* Four gates in one IC: [input, input, output]. */
  const QUAD = [[1, 2, 3], [4, 5, 6], [9, 10, 8], [12, 13, 11]], NORQ = [[2, 3, 1], [5, 6, 4], [8, 9, 10], [11, 12, 13]];
  const gates = (l, f) => p => { const o = {}; l.forEach(g => { o[g[g.length - 1]] = f(...g.slice(0, -1).map(i => p[i])) ? 1 : 0; }); return o; };
  const quadPins = '1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC';
  const and = (...a) => a.every(Boolean), or = (...a) => a.some(Boolean), xor = (a, b) => a !== b;
  /* True once when a clock input changes the right way. */
  const edge = (m, k, now, dir) => { const was = m[k]; m[k] = now; return was !== undefined && was !== now && now === dir; };
  const keep = (m, k) => { if (m[k] === undefined) m[k] = 0; return m[k]; };
  const flip = (m, k, pre, clr, go, next) => { let q = keep(m, k); if (go) q = next(q) ? 1 : 0; if (!pre) q = 1; if (!clr) q = 0; m[k] = q; return [q, !pre && !clr ? 1 : 1 - q]; };

  /* What a 7447 shows for 0 to 15. */
  const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'cdefg', 'abc', 'abcdefg', 'abcfg', 'deg', 'cdg', 'bfg', 'adfg', 'defg', ''];
  /* 74192 counts 0 to 9 and 74193 counts 0 to 15. Each has one clock for up and one for down. */
  const updown = top => (p, m) => { keep(m, 'q'); if (edge(m, 'u', p[5], 1) && p[4]) m.q = m.q >= top ? (m.q === top ? 0 : (m.q + 1) & 15) : m.q + 1; if (edge(m, 'd', p[4], 1) && p[5]) m.q = m.q ? m.q - 1 : top; if (!p[11]) m.q = p[15] + 2 * p[1] + 4 * p[10] + 8 * p[9]; if (p[14]) m.q = 0; return { 3: m.q & 1, 2: m.q >> 1 & 1, 6: m.q >> 2 & 1, 7: m.q >> 3 & 1, 12: m.q === top && !p[5] ? 0 : 1, 13: m.q === 0 && !p[4] ? 0 : 1 }; };
  const UD = "B QB QA DOWN UP QC QD GND D C LOAD' CO' BO' CLR A VCC";

  const CHIPS = {
    7400: { name: 'Quad 2-input NAND', does: 'Four NAND gates. The output is 0 only when both inputs are 1.', pins: quadPins, gates: ['NAND', QUAD], ev: gates(QUAD, (a, b) => !and(a, b)) },
    7402: { name: 'Quad 2-input NOR', does: 'Four NOR gates. Careful: pin 1 is an output here, not an input.', pins: '1Y 1A 1B 2Y 2A 2B GND 3A 3B 3Y 4A 4B 4Y VCC', gates: ['NOR', NORQ], ev: gates(NORQ, (a, b) => !or(a, b)) },
    7404: { name: 'Hex inverter', does: 'Six NOT gates. Each one turns its input over.', pins: '1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC', gates: ['NOT', [[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]]], ev: gates([[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]], a => !a) },
    7408: { name: 'Quad 2-input AND', does: 'Four AND gates. The output is 1 only when both inputs are 1.', pins: quadPins, gates: ['AND', QUAD], ev: gates(QUAD, and) },
    7410: { name: 'Triple 3-input NAND', does: 'Three NAND gates with three inputs each.', pins: '1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC', gates: ['NAND', [[1, 2, 13, 12], [3, 4, 5, 6], [9, 10, 11, 8]]], ev: gates([[1, 2, 13, 12], [3, 4, 5, 6], [9, 10, 11, 8]], (...a) => !and(...a)) },
    7411: { name: 'Triple 3-input AND', does: 'Three AND gates with three inputs each.', pins: '1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC', gates: ['AND', [[1, 2, 13, 12], [3, 4, 5, 6], [9, 10, 11, 8]]], ev: gates([[1, 2, 13, 12], [3, 4, 5, 6], [9, 10, 11, 8]], and) },
    7420: { name: 'Dual 4-input NAND', does: 'Two NAND gates with four inputs each. Pins 3 and 11 are not connected.', pins: '1A 1B NC 1C 1D 1Y GND 2Y 2A 2B NC 2C 2D VCC', gates: ['NAND', [[1, 2, 4, 5, 6], [9, 10, 12, 13, 8]]], ev: gates([[1, 2, 4, 5, 6], [9, 10, 12, 13, 8]], (...a) => !and(...a)) },
    7432: { name: 'Quad 2-input OR', does: 'Four OR gates. The output is 1 when at least one input is 1.', pins: quadPins, gates: ['OR', QUAD], ev: gates(QUAD, or) },
    7486: { name: 'Quad 2-input XOR', does: 'Four XOR gates. The output is 1 when the inputs are different.', pins: quadPins, gates: ['XOR', QUAD], ev: gates(QUAD, xor) },
    7447: { name: 'BCD to 7-segment decoder', does: "Lights the segments for a digit from 0 to 9. Its outputs work at 0, for a common anode display.", pins: "B C LT' BI' RBI' D A GND e d c b a g f VCC",
      ev: p => { const v = 8 * p[6] + 4 * p[2] + 2 * p[1] + p[7], on = !p[4] ? '' : !p[3] ? 'abcdefg' : SEG[v], o = {}; [13, 12, 11, 10, 9, 15, 14].forEach((q, i) => { o[q] = on.includes('abcdefg'[i]) ? 0 : 1; }); return o; } },
    7474: { name: 'Dual D flip-flop', does: 'Two D flip-flops. Q takes D when the clock rises. PRE and CLR work at 0.', pins: "1CLR' 1D 1CLK 1PRE' 1Q 1Q' GND 2Q' 2Q 2PRE' 2CLK 2D 2CLR' VCC",
      ev: (p, m) => { const a = flip(m, 'a', p[4], p[1], edge(m, 'ca', p[3], 1), () => p[2]), b = flip(m, 'b', p[10], p[13], edge(m, 'cb', p[11], 1), () => p[12]); return { 5: a[0], 6: a[1], 9: b[0], 8: b[1] }; } },
    7476: { name: 'Dual JK flip-flop', does: 'Two JK flip-flops. They change when the clock falls. PRE and CLR work at 0. Power is on pins 5 and 13.', pins: "1CLK 1PRE' 1CLR' 1J VCC 2CLK 2PRE' 2CLR' 2J 2Q' 2Q 2K GND 1Q' 1Q 1K",
      ev: (p, m) => { const jk = (j, k) => q => j ? (k ? !q : 1) : k ? 0 : q, a = flip(m, 'a', p[2], p[3], edge(m, 'ca', p[1], 0), jk(p[4], p[16])), b = flip(m, 'b', p[7], p[8], edge(m, 'cb', p[6], 0), jk(p[9], p[12])); return { 15: a[0], 14: a[1], 11: b[0], 10: b[1] }; } },
    7483: { name: '4-bit adder', does: 'Adds two 4-bit numbers and a carry in. Power is on pins 5 and 12.', pins: 'A4 S3 A3 B3 VCC S2 B2 A2 S1 A1 B1 GND C0 C4 S4 B4',
      ev: p => { const v = 8 * p[1] + 4 * p[3] + 2 * p[8] + p[10] + 8 * p[16] + 4 * p[4] + 2 * p[7] + p[11] + p[13]; return { 9: v & 1, 6: v >> 1 & 1, 2: v >> 2 & 1, 15: v >> 3 & 1, 14: v >> 4 & 1 }; } },
    7485: { name: '4-bit comparator', does: 'Compares A with B. When they are equal, the inputs on pins 2, 3 and 4 decide.', pins: 'B3 A<Bi A=Bi A>Bi A>B A=B A<B GND B0 A0 B1 A1 A2 B2 A3 VCC',
      ev: p => { const a = 8 * p[15] + 4 * p[13] + 2 * p[12] + p[10], b = 8 * p[1] + 4 * p[14] + 2 * p[11] + p[9]; if (a !== b) return { 5: +(a > b), 6: 0, 7: +(a < b) }; if (p[3]) return { 5: 0, 6: 1, 7: 0 }; return { 5: 1 - p[2], 6: 0, 7: 1 - p[4] }; } },
    7490: { name: 'Decade counter', does: 'Counts 0 to 9 when QA is joined to CKB. It changes when the clock falls. Power is on pins 5 and 10.', pins: 'CKB R0 R0 NC VCC R9 R9 QC QB GND QD QA NC CKA',
      ev: (p, m) => { keep(m, 'a'); keep(m, 'b'); if (edge(m, 'ca', p[14], 0)) m.a = 1 - m.a; if (edge(m, 'cb', p[1], 0)) m.b = (m.b + 1) % 5; if (p[2] && p[3]) m.a = m.b = 0; if (p[6] && p[7]) { m.a = 1; m.b = 4; } return { 12: m.a, 9: m.b & 1, 8: m.b >> 1 & 1, 11: m.b >> 2 & 1 }; } },
    7493: { name: '4-bit binary counter', does: 'Counts 0 to 15 when QA is joined to CKB. It changes when the clock falls. Power is on pins 5 and 10.', pins: 'CKB R0 R0 NC VCC NC NC QC QB GND QD QA NC CKA',
      ev: (p, m) => { keep(m, 'a'); keep(m, 'b'); if (edge(m, 'ca', p[14], 0)) m.a = 1 - m.a; if (edge(m, 'cb', p[1], 0)) m.b = (m.b + 1) % 8; if (p[2] && p[3]) m.a = m.b = 0; return { 12: m.a, 9: m.b & 1, 8: m.b >> 1 & 1, 11: m.b >> 2 & 1 }; } },
    7495: { name: '4-bit shift register', does: 'MODE 0: shifts right on CLK1. MODE 1: loads A to D on CLK2. It changes when the clock falls.', pins: 'SER A B C D MODE GND CLK2 CLK1 QD QC QB QA VCC',
      ev: (p, m) => { let q = m.q || [0, 0, 0, 0]; const c1 = edge(m, 'c1', p[9], 0), c2 = edge(m, 'c2', p[8], 0); if (p[6] ? c2 : c1) q = p[6] ? [p[2], p[3], p[4], p[5]] : [p[1], q[0], q[1], q[2]]; m.q = q; return { 13: q[0], 12: q[1], 11: q[2], 10: q[3] }; } },
    74138: { name: '3 to 8 decoder', does: 'The chosen output goes to 0 and the others stay 1. It works when G1 is 1 and both G2 are 0.', pins: "A B C G2A' G2B' G1 Y7 GND Y6 Y5 Y4 Y3 Y2 Y1 Y0 VCC",
      ev: p => { const on = p[6] && !p[4] && !p[5], v = p[1] + 2 * p[2] + 4 * p[3], o = {}; [15, 14, 13, 12, 11, 10, 9, 7].forEach((q, i) => { o[q] = on && i === v ? 0 : 1; }); return o; } },
    74139: { name: 'Dual 2 to 4 decoder', does: "Two decoders. The chosen output goes to 0 when G' is 0.", pins: "1G' 1A 1B 1Y0 1Y1 1Y2 1Y3 GND 2Y3 2Y2 2Y1 2Y0 2B 2A 2G' VCC",
      ev: p => { const o = {}, d = (g, a, b, y) => y.forEach((q, i) => { o[q] = !p[g] && i === p[a] + 2 * p[b] ? 0 : 1; }); d(1, 2, 3, [4, 5, 6, 7]); d(15, 14, 13, [12, 11, 10, 9]); return o; } },
    74153: { name: 'Dual 4 to 1 multiplexer', does: "Two multiplexers that share the select pins B and A. Each works when its G' is 0.", pins: "1G' B 1C3 1C2 1C1 1C0 1Y GND 2Y 2C0 2C1 2C2 2C3 A 2G' VCC",
      ev: p => { const s = p[14] + 2 * p[2]; return { 7: p[1] ? 0 : p[[6, 5, 4, 3][s]], 9: p[15] ? 0 : p[[10, 11, 12, 13][s]] }; } },
    74192: { name: 'Up-down decade counter', does: "Counts 0 to 9, up or down. LOAD' = 0 puts in the number D C B A. CLR = 1 makes it 0.", pins: UD, ev: updown(9) },
    74193: { name: 'Up-down binary counter', does: "Counts 0 to 15, up or down. LOAD' = 0 puts in the number D C B A. CLR = 1 makes it 0.", pins: UD, ev: updown(15) },
    74194: { name: 'Universal shift register', does: 'S1 S0 choose: 00 hold, 01 shift right, 10 shift left, 11 load. It changes when the clock rises.', pins: "CLR' SR A B C D SL GND S0 S1 CLK QD QC QB QA VCC",
      ev: (p, m) => { let q = m.q || [0, 0, 0, 0]; if (edge(m, 'c', p[11], 1)) { const s = 2 * p[10] + p[9]; if (s === 1) q = [p[2], q[0], q[1], q[2]]; if (s === 2) q = [q[1], q[2], q[3], p[7]]; if (s === 3) q = [p[3], p[4], p[5], p[6]]; } if (!p[1]) q = [0, 0, 0, 0]; m.q = q; return { 15: q[0], 14: q[1], 13: q[2], 12: q[3] }; } }
  };
  Object.entries(CHIPS).forEach(([id, c]) => { c.id = id; c.pins = c.pins.split(' '); c.n = c.pins.length; c.vcc = c.pins.indexOf('VCC') + 1; c.gnd = c.pins.indexOf('GND') + 1; });

  /* ---------- A wired kit ---------- */
  const CLOCKS = ['ck1', 'ck10', 'ck100', 'ck1k', 'ck10k', 'ck100k', 'ck1M'];
  /* On the breadboard the five holes of a short row are one point, and so is a whole rail. */
  const HOLE = /^bb\.([PMpma-j])(\d+)$/, base = id => { const m = HOLE.exec(id); return m ? (/[a-e]/.test(m[1]) ? 'bu' + m[2] : /[f-j]/.test(m[1]) ? 'bl' + m[2] : 'br' + m[1]) : id.replace(/^(vcc|gnd)\d+$/, '$1'); };
  const blank = () => ({ chips: range(SLOTS).map(() => null), wires: [], bb: [], vr: 0, sw: range(15).map(() => 0), on: false, clk: 0, fx: [] });
  /* ---------- Parts on the breadboard ----------
     { t: 'ic', id, c } and { t: 'seg', c } sit with pin 1 in column c. { t: 'led', a, b } has its long leg
     in hole a. { t: 'res', a, b } is a 330 ohm resistor. */
  const COLS = 50, SEGPIN = ['e', 'd', 'COM', 'c', 'DP', 'b', 'a', 'COM', 'f', 'g'];
  const legs = q => q.t === 'ic' ? range(CHIPS[q.id].n).map(i => { const n = CHIPS[q.id].n; return i < n / 2 ? `bb.f${q.c + i}` : `bb.e${q.c + n - 1 - i}`; }) : q.t === 'seg' ? range(10).map(i => i < 5 ? `bb.h${q.c + i}` : `bb.d${q.c + 9 - i}`) : [q.a, q.b];
  const isHole = id => { const m = HOLE.exec(id); return !!m && +m[2] >= 1 && +m[2] <= COLS && (/[a-j]/.test(m[1]) || (m[2] - 1) % 6 !== 5); };
  /* Holes under the 7-segment package cannot be reached. */
  const taken = st => new Set([...st.wires.flat().filter(p => HOLE.test(p)), ...(st.bb || []).flatMap(q => q.t === 'seg' ? range(5).flatMap(i => [...'defgh'].map(k => `bb.${k}${q.c + i}`)) : legs(q))]);
  /* The hole itself, or the nearest free one that is joined to it. */
  function freeHole(st, id) { const m = HOLE.exec(id); if (!m) return id; const t = taken(st); if (!t.has(id)) return id; const rows = /[a-e]/.test(m[1]) ? 'abcde' : 'fghij', l = /[a-j]/.test(m[1]) ? [...rows].map(k => `bb.${k}${m[2]}`).sort((a, b) => Math.abs(a.charCodeAt(3) - id.charCodeAt(3)) - Math.abs(b.charCodeAt(3) - id.charCodeAt(3))) : range(COLS).map(i => `bb.${m[1]}${i + 1}`).filter(isHole).sort((a, b) => Math.abs(a.slice(4) - m[2]) - Math.abs(b.slice(4) - m[2])); return l.find(q => !t.has(q)) || null; }
  /* Can this part go here? Says why not. */
  function fits(st, q) { const l = legs(q), t = taken(st); if (!l.every(isHole)) return 'It does not fit there. Go a little to the left.'; if ((q.t === 'seg' ? [...taken({ wires: [], bb: [q] })] : l).some(p => t.has(p))) return 'Something is already there'; if ((q.t === 'led' || q.t === 'res') && base(q.a) === base(q.b)) return 'Those two holes are joined. Use another column for the second leg.'; return null; }
  /* Every IC in use, in a socket or on the breadboard, and the name of its pins. */
  const units = st => [...st.chips.map((c, i) => ({ c, at: p => `u${i + 1}.${p}` })), ...(st.bb || []).filter(q => q.t === 'ic').map(q => { const l = legs(q); return { c: q.id, at: p => l[p - 1] }; })];
  /* Points that are joined by wires become one net. */
  function nets(wires) {
    const up = new Map(), find = a => { a = base(a); while (up.has(a) && up.get(a) !== a) a = up.get(a); return a; };
    wires.forEach(([a, b]) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); }); return find;
  }
  /* Parts that have failed, in st.fx: { t: 'open', w } is a cord that is broken inside, { t: 'dead', u } is an IC
     that does nothing, { t: 'stuck', u, p, v } is an output that never changes, { t: 'lamp', i } is a burnt LED. */
  const sameWire = (a, b) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
  /* Works out every level. An input with no wire reads 1, as TTL inputs do. */
  function run(st) {
    const fx = st.fx || [], open = fx.filter(f => f.t === 'open'), stuck = fx.filter(f => f.t === 'stuck'), net = nets(open.length ? st.wires.filter(w => !open.some(f => sameWire(f.w, w))) : st.wires), bad = new Set(), res = { v: () => null, led: range(15).map(() => 0), bcd: [null, null], volt: false, seg: range(7).map(() => 0), live: [], short: false, clash: false, race: false, bled: [], bseg: [] };
    if (!st.on) { st.mem = []; st.out = []; return res; }
    const vr = st.vr || 0, vp = net('vp'), hot = net('vcc'), low = net('gnd'), U = units(st), good = k => k === hot || (k === vp && vr >= 4.75); if (hot === low || (vp === low && vr > 0)) { res.short = true; st.mem = []; st.out = []; return res; }
    const pin = (q, p) => net(q.at(CHIPS[q.c][p])), live = U.map((q, i) => !!q.c && good(pin(q, 'vcc')) && pin(q, 'gnd') === low && !fx.some(f => f.t === 'dead' && f.u === i));
    res.live = live; res.back = U.map(q => !!q.c && pin(q, 'vcc') === low && pin(q, 'gnd') === hot); res.weak = vr < 4.75 && vp !== hot && U.some(q => q.c && pin(q, 'vcc') === vp);
    st.mem = U.map((q, i) => live[i] ? (st.mem && st.mem[i]) || {} : {}); st.out = U.map((q, i) => live[i] ? (st.out && st.out[i]) || {} : {});
    const R = (st.bb || []).filter(q => q.t === 'res').map(q => [net(q.a), net(q.b)]); let level, soft;
    /* Outputs first. Then a resistor passes the level on to a point that nothing else drives. The variable
       supply counts as 1 from 1.4 V, where a real TTL input is about to change. */
    const levels = () => { level = new Map(); soft = new Map(); bad.clear(); const put = (id, v) => { const k = net(id); if (level.has(k) && level.get(k) !== v) { bad.add(k); level.set(k, 0); } else level.set(k, v); }; put('vcc', 1); put('gnd', 0); if (vp !== hot && vp !== low) put('vp', vr >= 1.4 ? 1 : 0); st.sw.forEach((v, i) => put('s' + i, v)); put('clk', st.clk); put('clkn', 1 - st.clk); CLOCKS.forEach(k => put(k, st.ck && st.ck[k] ? 1 : 0)); st.out.forEach((o, i) => Object.keys(o).forEach(p => put(U[i].at(p), o[p]))); for (let t = 0; t <= R.length; t++) { let more = false; R.forEach(([a, b]) => [[a, b], [b, a]].forEach(([x, y]) => { if (level.has(x) && !level.has(y)) { level.set(y, level.get(x)); soft.set(y, soft.has(x) ? soft.get(x) : x); more = true; } })); if (!more) break; } };
    let race = false;
    for (let t = 0; t < 160; t++) {
      levels(); let one = false, moved = false;
      const next = U.map((u, i) => { if (!live[i]) return {}; const C = CHIPS[u.c], p = [0]; for (let q = 1; q <= C.n; q++) { const v = level.get(net(u.at(q))); p.push(v === undefined ? 1 : v); } const o = C.ev(p, st.mem[i]); stuck.forEach(f => { if (f.u === i) o[f.p] = f.v; }); return o; });
      next.forEach((o, i) => Object.keys(o).forEach(p => { if (st.out[i][p] === o[p]) return; if (t > 40 && one) return; one = moved = true; if (t > 40) st.out[i] = Object.assign({}, st.out[i], { [p]: o[p] }); }));
      if (t <= 40) st.out = next; if (!moved) break; race = t >= 40;           // after 40 rounds one gate wins the race, as in a real latch
    }
    levels(); res.v = id => { const v = level.get(net(id)); return v === undefined ? null : v; }; res.clash = bad.size > 0; res.race = race;
    /* Volts, for the LEDs and the display on the breadboard: they need about 1.7 V. */
    const volts = id => { const k = net(id), o = soft.has(k) ? soft.get(k) : k; return !level.has(k) ? null : o === vp && vp !== hot ? vr : level.get(k) ? 5 : 0; }, glow = (a, b) => { const x = volts(a), y = volts(b); return x === null || y === null || x - y <= 1.7 ? 0 : Math.min(1, .15 + (x - y - 1.7) / 3); };
    res.bled = (st.bb || []).map(q => q.t === 'led' ? glow(q.a, q.b) : 0); res.burn = (st.bb || []).some((q, i) => q.t === 'led' && res.bled[i] && !soft.has(net(q.a)) && !soft.has(net(q.b)));
    res.bseg = (st.bb || []).map(q => { if (q.t !== 'seg') return null; const l = legs(q); return range(7).map(i => { const p = l[SEGPIN.indexOf('abcdefg'[i])]; return glow(l[2], p) || glow(l[7], p); }); });
    res.vp = { v: vr, used: st.wires.some(w => w.includes('vp')) };
    res.led = range(15).map(i => res.v('l' + i) === 1 && !fx.some(f => f.t === 'lamp' && f.i === i) ? 1 : 0);
    res.bcd = ['k', 'h'].map(q => { const v = range(4).map(i => res.v(q + i)); return v.every(x => x === null) ? null : v.reduce((t, x, i) => t + (x ? 1 << i : 0), 0); });
    res.volt = st.wires.some(w => w.some(p => /^[pn]15$/.test(p)));
    res.seg = range(7).map(i => res.v('d' + 'abcdefg'[i]) === 0 ? 1 : 0);        // common anode: a segment lights at 0
    return res;
  }
  const pulse = st => { st.clk = 1; run(st); st.clk = 0; return run(st); };

  /* ---------- Where everything sits on the panel, in units of one pin ---------- */
  /* Two panels that meet at the fold: displays, outputs and inputs on the sloped one, the six IC sockets,
     breadboard, supplies, clocks and pulses on the flat one. */
  const SLOTS = 6, layout = () => {
    const W = 24.6, H = 27.7, node = {}, L = { W, H, fold: 9.6, node, led: [], ind: [], sw: [], slot: [], push: [], row: 1 }, l = (ids, x, dx, z) => ids.forEach((id, i) => { node[id] = [x + i * dx, z]; });
    range(15).forEach(i => { const x = 8.35 + i * 1.09; L.led.push([x, 2.8]); node['l' + i] = [x, 4.2]; node['s' + i] = [x, 5.85]; L.ind.push([x, 7.2]); L.sw.push([x, 8.3]); });
    range(4).forEach(i => { node['k' + i] = [1.15, 4.05 + i * 1.25]; node['h' + i] = [6.55, 4.05 + i * 1.25]; }); L.bcd = [3.85, 6.1];
    [[3.3, 14.2], [9.2, 14.2], [15.4, 14.2], [21.3, 14.2], [15.4, 23.1], [21.3, 23.1]].forEach(([x, z], i) => { L.slot.push([x, z]); node['vcc' + (i + 1)] = [x, z - 3.5]; node['gnd' + (i + 1)] = [x, z + 3.5]; });
    l(['vp', 'gnd7'], 3, 1.6, 23.45); l(['vcc9', 'gnd9', 'p15', 'n15'], 6.3, 1.65, 23.45); l(['ck1', 'ck10', 'ck100', 'ck1k', 'ck10k', 'ck100k', 'ck1M'], 1.2, 1.68, 25.05); node.clk = [5.6, 26.65]; node.clkn = [11.2, 26.65]; L.push = [[7.4, 26.65], [9.2, 26.65]]; L.power = [2.6, 26.6]; L.knob = [1.45, 23.4];
    L.board = [1.05, 18.95, 11.95, 22.4]; L.digit = [6.5, 20.12]; l([...'abcdefg'].map(c => 'd' + c), 3.2, 1.1, 21.78);
    { const q = .205, [x0, z0, x1, z1] = L.board, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, z = { P: -7.7, M: -6.7, a: -5.5, b: -4.5, c: -3.5, d: -2.5, e: -1.5, f: 1.5, g: 2.5, h: 3.5, i: 4.5, j: 5.5, p: 6.7, m: 7.7 }; L.bb = { q, cx, cz, rows: z, x: c => cx + (c - (COLS + 1) / 2) * q, z: k => cz + z[k] * q }; }
    L.pin = (slot, pins, p) => { const [x, z] = L.slot[slot], k = p <= pins / 2 ? p - 1 : pins - p; return [x + (p <= pins / 2 ? -2.1 : 2.1), z + k - 3.5]; }; return L;
  };
  /* The place of any point, for the ICs that are in now. */
  const place = (L, chips, id) => { const o = HOLE.exec(id); if (o) return [L.bb.x(+o[2]), L.bb.z(o[1])]; const m = /^u(\d+)\.(\d+)$/.exec(id); if (!m) return L.node[id] || L.node[id + '1'] || null; const c = chips[m[1] - 1]; return c && +m[2] <= CHIPS[c].n ? L.pin(m[1] - 1, CHIPS[c].n, +m[2]) : null; };

  /* ---------- Checking ---------- */
  /* The wires of an experiment as pairs of points. A name such as A or SUM stands for its switch or LED. */
  const point = (ex, t) => { const i = ex.in.findIndex(q => q[0] === t), o = ex.out.findIndex(q => q[0] === t); return i >= 0 ? 's' + i : o >= 0 ? ex.out[o][2] || 'l' + o : t; };
  const pairs = (ex, text) => text.trim().split(/\s+/).filter(Boolean).map(w => w.split('-').map(t => point(ex, t))).map(([a, b]) => { const m = /^u(\d+)/.exec(a + b) || /u(\d+)/.exec(b); return [a, b].map(t => /^(vcc|gnd)$/.test(t) && m ? t + m[1] : t); });
  const supply = ex => ex.chips.flatMap((c, i) => [[`vcc${i + 1}`, `u${i + 1}.${CHIPS[c].vcc}`], [`gnd${i + 1}`, `u${i + 1}.${CHIPS[c].gnd}`]]);
  const solution = (ex, slots, upto) => { const s = blank(); ex.chips.forEach((c, i) => { s.chips[i] = c; }); s.wires = [...supply(ex), ...ex.parts.slice(0, upto === undefined ? 99 : upto).flatMap(p => pairs(ex, p[2]))]; s.on = true; return s; };
  /* The things to try: every row for a circuit of gates, or the written steps when there is a clock. */
  function script(ex) { if (ex.steps) return ex.steps; const n = ex.in.length; return range(1 << n).map(i => ex.in.map((q, k) => `${q[0]}=${i >> (n - 1 - k) & 1}`).join(' ')); }
  function play(ex, st, only) {
    const t = { chips: st.chips.slice(), wires: st.wires, bb: st.bb, vr: st.vr, sw: range(15).map(() => 0), on: true, clk: 0, fx: st.fx }; (ex.start || '').split(' ').filter(Boolean).forEach(q => { const [k, v] = q.split('='); t.sw[ex.in.findIndex(x => x[0] === k)] = +v; }); run(t);
    return (only || script(ex)).map(line => {
      let r; line.split(' ').forEach(q => { if (q === 'clk') r = pulse(t); else { const [k, v] = q.split('='); t.sw[ex.in.findIndex(x => x[0] === k)] = +v; } }); if (!line.includes('clk')) r = run(t);
      return { line, clk: line.includes('clk'), in: t.sw.slice(0, ex.in.length), out: ex.out.map((o, i) => o[2] ? r.seg['abcdefg'.indexOf(o[2][1])] : r.led[i]), short: r.short };
    });
  }
  function test(ex, st) {
    const want = play(ex, solution(ex)), got = play(ex, st), rows = want.map((w, i) => ({ line: w.line, clk: w.clk, in: w.in, want: w.out, got: got[i].out, ok: w.out.join() === got[i].out.join() }));
    return { rows, ok: rows.every(r => r.ok), right: rows.filter(r => r.ok).length, short: got.some(r => r.short) };
  }
  /* Which of your sockets holds each IC of the experiment. */
  function match(ex, chips) { const used = new Set(), at = ex.chips.map((c, i) => { if (chips[i] === c && !used.has(i)) { used.add(i); return i; } return -1; }); ex.chips.forEach((c, i) => { if (at[i] >= 0) return; const j = chips.findIndex((x, k) => x === c && !used.has(k)); if (j >= 0) { used.add(j); at[i] = j; } }); return at; }
  /* The next thing to do: put an IC in, take a wrong wire out, add a wire, or switch on. */
  function hint(ex, st) {
    const U = units(st), at = match(ex, U.map(q => q.c)), miss = at.indexOf(-1); if (miss >= 0) { const free = st.chips[miss] ? st.chips.indexOf(null) : miss; return free < 0 ? { drop: st.chips.findIndex((_, i) => !at.includes(i)), chip: ex.chips[miss] } : { slot: free, chip: ex.chips[miss] }; }
    /* An IC on the breadboard takes its wires in the free holes next to its legs. */
    const move = id => { const m = /^(u|vcc|gnd)(\d+)(?:\.(\d+))?$/.exec(id); if (!m) return id; const k = at[m[2] - 1]; return k < SLOTS ? m[1] + (k + 1) + (m[3] ? '.' + m[3] : '') : m[3] ? U[k].at(+m[3]) : m[1] + 9; }, open = id => freeHole(st, id) || id, book = solution(ex).wires.map(w => w.map(move)), bn = nets(book), sn = nets(st.wires), known = new Set(book.flat().map(base));
    const wrong = st.wires.findIndex(([a, b]) => known.has(base(a)) && known.has(base(b)) && bn(a) !== bn(b)); if (wrong >= 0) return { cut: wrong };
    const need = book.find(([a, b]) => sn(a) !== sn(b)); if (need) return { wire: need.map(open) }; return st.on ? null : { power: true };
  }
  /* Marks out of 10 in a lab test: ICs 2, supply 2, working circuit 6. */
  function mark(ex, st) {
    const t = test(ex, st), r = run(Object.assign({}, st, { on: true, mem: [], out: [] })), U = units(st), ics = ex.free ? U.some(q => q.c) : match(ex, U.map(q => q.c)).every(i => i >= 0), power = ics && U.every((q, i) => !q.c || r.live[i]);
    if (t.ok) return { total: 10, parts: [2, 2, 6], test: t }; const parts = [ics ? 2 : 0, power ? 2 : 0, power && t.right >= t.rows.length * .75 ? 2 : 0]; return { total: parts[0] + parts[1] + parts[2], parts, test: t };
  }
  /* A working circuit with one mistake in it. */
  function fault(ex, rnd) {
    rnd = rnd || Math.random; const pick = l => l[Math.floor(rnd() * l.length)];
    for (let t = 0; t < 200; t++) {
      const s = solution(ex), i = Math.floor(rnd() * s.wires.length), kind = rnd(); let w = s.wires[i];
      if (kind < .45) s.wires.splice(i, 1); else { const k = /^u/.test(w[1]) ? 1 : /^u/.test(w[0]) ? 0 : -1; if (k < 0) continue; const [u, p] = w[k].split('.'), C = CHIPS[s.chips[u.slice(1) - 1]], q = +p + pick([-1, 1]); if (q < 1 || q > C.n || /VCC|GND/.test(C.pins[q - 1]) || /VCC|GND/.test(C.pins[p - 1])) continue; w = w.slice(); w[k] = `${u}.${q}`; s.wires[i] = w; }
      const r = test(ex, s); if (!r.ok && !r.short) return s;
    } const s = solution(ex); s.wires.splice(1, 1); return s;
  }

  /* ---------- Any function as a circuit of ICs ---------- */
  function own(n, table, letters) {
    const names = letters || K.LETTERS.slice(0, n), key = names.map((_, i) => 'V' + i), make = form => {
      const sol = K.solveTable(table, n, form), pool = { 7404: [], 7408: [], 7432: [] }, order = [], parts = [];
      if (sol.constant !== null && sol.constant !== undefined) return { chips: [], parts: [['The output', `F is always ${sol.constant ? 1 : 0}.`, `${sol.constant ? 'vcc1' : 'gnd1'}-OUT`]] };
      const G = { 7404: CHIPS[7404].gates[1], 7408: QUAD, 7432: QUAD }, get = t => { let l = pool[t]; if (!l.length) { order.push(t); const u = order.length; l = pool[t] = G[t].map(g => g.map(p => `u${u}.${p}`)); } return l.shift(); };
      const inner = form === 'sop' ? '7408' : '7432', outer = form === 'sop' ? '7432' : '7408', inv = {}, terms = sol.best.map(c => K.term(c, n, names, form)), nots = [];
      names.forEach((v, i) => { if (terms.some(t => t.some(l => l.v === i && l.neg))) { const g = get('7404'); inv[i] = g[1]; nots.push(`${key[i]}-${g[0]}`); } }); if (nots.length) parts.push(['Turn the letters over', "The inverters make the letters that have a '.", nots.join(' ')]);
      const chain = (l, t, w) => l.reduce((a, b) => { const g = get(t); w.push(`${a}-${g[0]}`, `${b}-${g[1]}`); return g[2]; }), ends = [];
      terms.forEach((t, i) => { const w = [], e = chain(t.map(l => l.neg ? inv[l.v] : key[l.v]), inner, w); ends.push(e); if (w.length) parts.push([`Term ${i + 1}`, `This gives ${K.termText(sol.best[i], n, names, form)}.`, w.join(' ')]); });
      const w = [], e = chain(ends, outer, w); w.push(`${e}-OUT`); parts.push([ends.length > 1 ? 'Join the terms' : 'The output', 'The last output goes to the LED.', w.join(' ')]); return { chips: order, parts, text: K.answerText(sol, n, names, form) };
    };
    const best = ['sop', 'pos'].map(make).sort((a, b) => a.chips.length - b.chips.length || a.parts.length - b.parts.length)[0]; if (best.chips.length > 4) return null;
    return Object.assign(best, { id: 'own', own: { n, table, letters }, name: 'Your own function', tips: [], refs: [], in: names.map((v, i) => [key[i], v]), out: [['OUT', 'F']], aim: `Build F(${names.join(', ')}) = Σm(${K.pick(table, 1).join(', ')})${K.pick(table, 2).length ? ` + d(${K.pick(table, 2).join(', ')})` : ''}.`, free: true });
  }

  const api = { SLOTS, COLS, SEGPIN, HOLE, legs, isHole, taken, freeHole, fits, units, CHIPS, SEG, CLOCKS, base, blank, nets, sameWire, run, pulse, layout, place, point, pairs, supply, solution, script, play, test, match, hint, mark, fault, own };
  root.KT = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
