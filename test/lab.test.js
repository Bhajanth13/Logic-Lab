/* Run with: node test/lab.test.js */
const assert = require('assert'), T = require('../js/labwork.js'), K = require('../js/core.js'), log = m => console.log('ok  ' + m), ex = T.work;
const range = n => Array.from({ length: n }, (_, i) => i), num = (l, a, b) => l.slice(a, b).reduce((t, x) => t * 2 + x, 0);

/* Every IC has one +5 V pin, one ground pin and the right number of pins. */
Object.values(T.CHIPS).forEach(c => { assert.ok([14, 16].includes(c.n), c.id + ' has ' + c.n + ' pins'); assert.ok(c.vcc && c.gnd); });
assert.deepEqual([7476, 7483, 7485, 7490, 7495, 7447, 74193].map(c => [T.CHIPS[c].vcc, T.CHIPS[c].gnd]), [[5, 13], [5, 12], [16, 8], [5, 10], [14, 7], [16, 8], [16, 8]]);
log(Object.keys(T.CHIPS).length + ' ICs');

/* What each circuit must do, written without looking at its wires. */
const F = {
  kit: i => i, g1: ([A, B]) => [A & B, A | B, 1 - A], g2: ([A, B]) => [1 - (A & B), 1 - (A | B)], g3: ([A, B]) => [A ^ B, 1 - (A ^ B)],
  n1: ([A, B]) => [1 - A, A & B, A | B, 1 - (A | B)], n2: ([A, B]) => [A ^ B, 1 - (A ^ B)], r1: ([A, B]) => [1 - A, A | B, A & B, 1 - (A & B)], r2: ([A, B]) => [1 - (A ^ B), A ^ B],
  fa: ([A, B, C]) => [(A + B + C) & 1, A + B + C >> 1], fs: ([A, B, C]) => [(A + B + C) & 1, +(A - B - C < 0)],
  as: l => { const a = num(l, 0, 4), b = num(l, 4, 8), v = l[8] ? a + 15 - b + 1 : a + b; return [v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1, v >> 4 & 1]; },
  c1: ([A, B]) => [+(A > B), +(A === B), +(A < B)], c4: l => { const a = num(l, 0, 4), b = num(l, 4, 8); return [+(a > b), +(a === b), +(a < b)]; },
  m2: ([a, b, S]) => [S ? b : a], m4: l => [l[l[4] * 2 + l[5]]], dm: ([D, a, b]) => range(4).map(i => i === a * 2 + b ? D : 0)
}; F.fan = F.fa; F.fsn = F.fs;
let rows = 0;
Object.entries(F).forEach(([id, f]) => T.play(ex(id), T.solution(ex(id))).forEach(r => { rows++; assert.deepEqual(r.out, f(r.in), `${id} ${r.line}`); }));
log(`${Object.keys(F).length} gate circuits, ${rows} rows`);

const outs = id => T.play(ex(id), T.solution(ex(id))).map(r => r.out.join('')).join(' ');
assert.equal(outs('srn'), '01 01 10 10 01'); assert.equal(outs('srr'), '01 01 10 10 01'); assert.equal(outs('jkn'), '01 01 10 10 01');
assert.equal(outs('ms'), '01 01 10 01 10 10'); assert.equal(outs('jk'), '01 10 10 01 10 01');
assert.equal(outs('sipo'), '1000 0100 1010 1101 0110 0011'); assert.equal(outs('siso'), '0 0 0 1 0 1 1 0'); assert.equal(outs('pipo'), '1011 0110 0110 1100'); assert.equal(outs('piso'), '1 1 0 1 0');
assert.equal(outs('ringc'), '1000 0100 0010 0001 1000'); assert.equal(outs('john'), '0000 1000 1100 1110 1111 0111 0011 0001 0000');
const cnt = id => T.play(ex(id), T.solution(ex(id))).map(r => num(r.out, 0, 4)).join(' ');
assert.equal(cnt('ud9u'), '0 0 7 8 9 0 1'); assert.equal(cnt('ud9d'), '0 0 2 1 0 9 8'); assert.equal(cnt('ud15u'), '0 0 13 14 15 0 1'); assert.equal(cnt('ud15d'), '0 0 2 1 0 15 14');
const seg = T.play(ex('s7'), T.solution(ex('s7'))).map(r => r.out.map((x, i) => x ? 'abcdefg'[i] : '').join('')); assert.deepEqual(seg, ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'cdefg', 'abc', 'abcdefg', 'abcfg']);
{ const s = T.solution(ex('jkn')); s.sw[0] = s.sw[1] = 1; T.run(s); s.clk = 1; assert.ok(T.run(s).race, 'race-around'); }
log('flip-flops, registers, counters and the display');

/* The programs are written in full: every wire has its place, no output drives another, and the hints lead to the end. */
let wires = 0;
T.WORK.forEach(e => {
  assert.ok(e.in.length <= 15 && e.out.length <= 15 && e.chips.length <= 6, e.id); const s = T.solution(e), seen = new Set();
  { const L = T.layout(); s.wires.flat().forEach(p => { const at = T.place(L, s.chips, p); assert.ok(at && at[0] > 0 && at[0] < L.W && at[1] > 0 && at[1] < L.H, `${e.id}: no place for ${p}`); }); }
  s.wires.forEach(w => { wires++; const k = w.slice().sort().join(); assert.ok(!seen.has(k), `${e.id}: ${k} twice`); seen.add(k); }); const r = T.run(s); assert.ok(!r.short && !r.clash, e.id + ' has a short'); e.chips.forEach((_, i) => assert.ok(r.live[i], e.id));
  const m = T.blank(Math.max(2, e.chips.length)); for (let i = 0; i < 120; i++) { const h = T.hint(e, m); if (!h) break; if (h.chip) m.chips[h.slot] = h.chip; else if (h.wire) m.wires.push(h.wire); else if (h.power) m.on = true; else assert.fail(e.id + ' ' + JSON.stringify(h)); } assert.equal(T.hint(e, m), null); assert.ok(T.test(e, m).ok, e.id + ' by hints'); assert.equal(T.mark(e, m).total, 10); assert.ok(!T.test(e, T.blank(4)).ok);
  if (e.prog) for (let i = 0; i < 6; i++) { const f = T.fault(e); assert.ok(!T.test(e, f).ok, e.id + ' fault'); }
});
assert.equal(T.PROGRAMS.length, 12); T.PROGRAMS.forEach(p => assert.ok(T.WORK.some(e => e.prog === p.n), p.name)); assert.equal(new Set(T.WORK.map(e => e.id)).size, T.WORK.length);
log(`${T.WORK.length} circuits, ${wires} wires, hints and faults`);

/* ICs in other sockets are found, and a wrong wire is pointed out. */
{ const e = ex('fa'), s = T.solution(e), sw = id => id.replace(/^(u|vcc|gnd)([12])/, (_, a, n) => a + (3 - n)), t = T.blank(3); t.chips = [e.chips[1], e.chips[0], e.chips[2]]; t.wires = s.wires.map(w => w.map(sw)); assert.ok(T.test(e, t).ok); assert.deepEqual(T.hint(e, t), { power: true }); t.wires.push(['s0', 'l1']); assert.deepEqual(T.hint(e, t), { cut: t.wires.length - 1 }); }
/* Sockets are far enough apart to tap. */
{ const L = T.layout(), p = Object.entries(L.node).filter(q => !/^d/.test(q[0])).map(q => q[1]); range(6).forEach(i => range(16).forEach(q => p.push(L.pin(i, 16, q + 1)))); p.forEach((a, i) => p.slice(0, i).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > .9, `${a} ${b}`))); }
log('sockets, other places and wrong wires');

/* The breadboard: joined holes, ICs across the gap, resistor, LED, display and the variable supply. */
{ const e = ex('g3'), b = T.blank(), put = q => { assert.equal(T.fits(b, q), null); b.bb.push(q); };
  assert.equal(T.base('bb.a7'), T.base('bb.e7')); assert.notEqual(T.base('bb.e7'), T.base('bb.f7')); assert.equal(T.base('bb.P1'), T.base('bb.P50')); assert.notEqual(T.base('bb.P1'), T.base('bb.p1'));
  put({ t: 'ic', id: '7486', c: 3 }); put({ t: 'ic', id: '7404', c: 14 }); assert.ok(T.fits(b, { t: 'ic', id: '7400', c: 9 })); assert.ok(T.fits(b, { t: 'ic', id: '7400', c: 46 }));
  for (let i = 0; i < 40; i++) { const h = T.hint(e, b); if (!h) break; if (h.wire) { h.wire.forEach(p => assert.ok(!p.startsWith('bb') || (T.isHole(p) && !T.taken(b).has(p)), p)); b.wires.push(h.wire); } else if (h.power) b.on = true; else assert.fail(JSON.stringify(h)); }
  assert.ok(T.test(e, b).ok, 'XOR and XNOR on the breadboard'); assert.equal(T.mark(e, b).total, 10);
  const ms = T.blank(), f = ex('jk'); ms.bb = [{ t: 'ic', id: '7476', c: 20 }]; for (let i = 0; i < 40; i++) { const h = T.hint(f, ms); if (!h) break; if (h.wire) ms.wires.push(h.wire); else ms.on = true; } assert.ok(T.test(f, ms).ok, '7476 on the breadboard');
  const k = T.blank(); k.on = true; k.bb = [{ t: 'res', a: 'bb.a5', b: 'bb.a10' }, { t: 'led', a: 'bb.c10', b: 'bb.c12' }]; k.wires = [['vp', 'bb.e5'], ['gnd7', 'bb.e12'], ['vp', 'l0']]; const at = v => { k.vr = v; return T.run(k); };
  assert.equal(at(0).bled[1], 0); assert.equal(at(1.5).bled[1], 0); assert.ok(at(2.5).bled[1] > 0 && at(2.5).bled[1] < at(4.5).bled[1]); assert.equal(at(.5).led[0], 0); assert.equal(at(3).led[0], 1); assert.ok(!at(5).burn); k.wires[0][1] = 'bb.e10'; assert.ok(at(5).burn); k.wires.push(['vp', 'gnd9']); assert.ok(at(3).short); assert.ok(!at(0).short);
  const w = T.blank(); w.on = true; w.chips[0] = '7404'; w.wires = [['vp', 'u1.14'], ['gnd1', 'u1.7'], ['u1.2', 'l0']]; w.vr = 3; assert.ok(!T.run(w).live[0] && T.run(w).weak); w.vr = 5; assert.ok(T.run(w).live[0]);
  const d = T.blank(); d.on = true; d.bb = [{ t: 'seg', c: 10 }]; const L = T.legs(d.bb[0]); d.wires = [['vcc9', L[2].replace('.h', '.i')], ['gnd9', L[6].replace('.d', '.c')]]; assert.deepEqual(T.run(d).bseg[0].map(x => x > 0 ? 1 : 0), [1, 0, 0, 0, 0, 0, 0]); assert.equal(T.freeHole(d, 'bb.i12'), 'bb.j12'); }
log('breadboard and variable supply');

/* Your own function becomes a circuit that works. */
let made = 0, big = 0; for (let n = 2; n <= 4; n++) for (let t = 0; t < 250; t++) { const tab = range(1 << n).map(() => [0, 0, 1, 1, 2][Math.floor(Math.random() * 5)]), e = T.own(n, tab); if (!e) { big++; continue; } made++; T.play(e, T.solution(e)).forEach((r, i) => { if (tab[i] !== 2) assert.equal(r.out[0], tab[i], JSON.stringify(tab)); }); }
[[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 1, 1], [1, 1, 0, 0]].forEach(tab => { const e = T.own(2, tab); T.play(e, T.solution(e)).forEach((r, i) => assert.equal(r.out[0], tab[i])); });
assert.ok(made > 400); log(`${made} functions built from ICs, ${big} too big for one kit`);
