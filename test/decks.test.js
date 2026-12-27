/* Run with: node test/decks.test.js */
const assert = require('assert'), K = require('../js/core.js'), S = require('../js/quiz.js'), L = require('../js/learn.js');
const log = m => console.log('ok  ' + m), val = (l, id) => { const q = l.find(x => x.id === id); assert.ok(q, id); return q.t; };
let slides = 0, states = 0, goals = 0;
const each = (sl, name) => {
  if (sl.goal) { const met = s => !!sl.goal[1](s), keys = Object.keys(sl.in || {}), acts = Object.keys(sl.act || {}); let s = S.fresh(sl), ok = false; assert.ok(!met(s), name + ': the challenge is done before it starts'); for (let i = 0; i < 60000 && !ok; i++) { const r = Math.floor(Math.random() * (keys.length + acts.length)); r < keys.length ? S.tap(sl, s, keys[r]) : sl.act[acts[r - keys.length]](s); ok = met(s); if (i % 400 === 399) s = S.fresh(sl); } assert.ok(ok, name + ': the challenge cannot be done'); goals++; }
  slides++; const keys = Object.keys(sl.in || {}).slice(0, 9), opts = sl.cycle || [0, 1], total = opts.length ** keys.length, sp = S.space(sl);
  for (let m = 0; m < Math.min(total, 512); m++) for (let k = 0; k < (sl.play ? sl.play.n : 1); k++) {
    const s = S.fresh(sl); s.k = k; let r = m; keys.forEach(q => { s[q] = opts[r % opts.length]; r = Math.floor(r / opts.length); }); if (sl.on) sl.on(s);
    const l = S.things(sl, s), ids = l.map(q => q.id); states++;
    assert.equal(new Set(ids).size, ids.length, `${name}: an id is used twice: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
    l.forEach(q => { const nums = q.k === 'w' ? q.p.flat() : q.k === 'l' ? [q.x0, q.y0, q.x1, q.y1] : [q.x, q.y]; assert.ok(nums.every(Number.isFinite), `${name}: ${q.id} has no place`); assert.ok(!/undefined|NaN/.test(q.t || ''), `${name}: ${q.id} says ${q.t}`); if (q.tap) assert.ok(q.tap[0] === '@' ? sl.play && +q.tap.slice(1) < sl.play.n : q.tap in sl.in, name + ' tap ' + q.tap); });
  }
  assert.ok(sp[2] - sp[0] < 11.6 && sp[3] - sp[1] < 7.4, `${name} is too big: ${sp.map(x => x.toFixed(1))}`); Object.values(sl.act || {}).forEach(f => { const s = S.fresh(sl); f(s); f(s); S.things(sl, s); });
};
for (const tall of [false, true]) { S.tall = tall;
for (const d of S.DECKS) { assert.ok(d.steps.length >= 10 && d.steps.length <= 15, d.id + ' has ' + d.steps.length + ' slides'); d.steps.forEach(([h, t, v], i) => { const n = `${d.id} ${i + 1}`; assert.ok(h.length < 48, n + ' title'); if (!v.v && S.LESSON[v.k]) return each(S.LESSON[v.k](v), n); if (v.k === 'fold') return; if (v.k === 'map') { const T = K.listTable(v.ones, v.xs || '', v.n, 1); [...(v.show || []), ...(v.dots ? [v.dots] : [])].forEach(g => L.groupOf(g, v.n).forEach(c => assert.notEqual(T[c], 0, `${n}: ${g} covers a 0`))); return; } if (!v.v) return; for (let k = 0; k < (v.play ? v.play.n : 1); k++) { const w = S.words(t, Object.assign(S.fresh(v), { k })); assert.ok(w && w.length < 200 && !/undefined|NaN/.test(w), n + ' words ' + w); } each(v, n); }); }
for (const [id, l] of Object.entries(L.LESSONS)) l.steps.forEach((q, i) => { const f = S.LESSON[q[2].k]; if (f) each(f(q[2]), `lesson ${id} ${i + 1}`); else assert.ok(['map', 'fold'].includes(q[2].k), q[2].k); });
} S.tall = false;
log(`${slides} slides, ${states} states, ${goals} challenges that can be done`);

/* What the circuits say must be true. */
const step = (id, i) => S.DECKS.find(d => d.id === id).steps[i][2], run = (sl, o) => { const s = Object.assign(S.fresh(sl), o); if (sl.on) sl.on(s); return S.things(sl, s); };
for (let i = 0; i < 8; i++) { const [A, B, C] = [i >> 2 & 1, i >> 1 & 1, i & 1];
  let l = run(step('adders', 6), { A, B, C }); assert.equal(+val(l, 'S') + 2 * val(l, 'Co'), A + B + C); l = run(step('subtract', 6), { A, B, C }); assert.equal(+val(l, 'S') - 2 * val(l, 'Co'), A - B - C);
  l = run(step('design', 3), { A, B, C }); assert.equal(+val(l, 'F'), +(A + B + C > 1)); }
for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) for (const M of [0, 1]) { const o = { M }; for (let i = 0; i < 4; i++) { o['A' + i] = a >> i & 1; o['B' + i] = b >> i & 1; } const l = run(step('parallel', 7), o); let v = 0; for (let i = 0; i < 4; i++) v = v * 2 + +val(l, 'S' + i); assert.equal(v, (M ? a - b : a + b) & 15); }
for (let i = 0; i < 4; i++) { const [A, B] = [i >> 1, i & 1]; let l = run(step('adders', 1), { A, B }); assert.equal(+val(l, 'S') + 2 * val(l, 'C'), A + B); l = run(step('subtract', 1), { A, B }); assert.equal(+val(l, 'S') - 2 * val(l, 'C'), A - B); l = run(step('compare', 0), { A, B }); assert.deepEqual(['G', 'E', 'L'].map(x => +val(l, x)), [+(A > B), +(A === B), +(A < B)]);
  for (const j of [6, 7]) { l = run(step('boolean', j), { A, B }); assert.equal(val(l, 'F'), val(l, 'H')); } assert.equal(+val(run(step('boolean', 4), { A, B }), 'F'), A); assert.equal(+val(run(step('universal', 2), { A, B }), 'F'), A & B); assert.equal(+val(run(step('universal', 3), { A, B }), 'F'), A | B); assert.equal(+val(run(step('universal', 6), { A, B }), 'F'), A | B); assert.equal(+val(run(step('universal', 7), { A, B }), 'F'), A & B); assert.equal(+val(run(step('mux', 6), { S1: A, S0: B }), 'Y'), A ^ B); }
for (let i = 0; i < 16; i++) { const b = [3, 2, 1, 0].map(q => i >> q & 1), o = { p: b[0], q: b[1], r: b[2], s: b[3] }, read = (l, id) => [0, 1, 2, 3].reduce((t, q) => t * 2 + +val(l, id + q), 0); assert.equal(read(run(step('codes', 7), o), 'g'), i ^ (i >> 1)); const g = read(run(step('codes', 8), o), 'g'); assert.equal(g ^ (g >> 1), i); assert.equal(read(run(step('complement', 2), o), 'g'), (16 - i) & 15); }
for (const [id, i, names, next] of [['flipflops', 2, ['D'], (x, q) => x.D], ['flipflops', 3, ['T'], (x, q) => x.T ^ q], ['flipflops', 5, ['J', 'K'], (x, q) => x.J ? (x.K ? 1 - q : 1) : x.K ? 0 : q], ['conversion', 4, ['J', 'K'], (x, q) => x.J ? (x.K ? 1 - q : 1) : x.K ? 0 : q], ['conversion', 7, ['T'], (x, q) => x.T ^ q], ['conversion', 8, ['T'], (x, q) => x.T ^ q]]) for (let m = 0; m < 1 << names.length; m++) for (const Q of [0, 1]) { const sl = step(id, i), s = S.fresh(sl); s.Q = Q; names.forEach((n, j) => { s[n] = m >> j & 1; }); const want = next(s, Q); sl.act.Clock(s); assert.equal(s.Q, want, `${id} ${i}`); }
for (const [S1, R, q, want] of [[1, 0, 0, 1], [0, 0, 1, 1], [0, 1, 1, 0], [0, 0, 0, 0]]) { const sl = step('latches', 0), s = S.fresh(sl); Object.assign(s, { S: S1, R, Q: q, N: 1 - q }); sl.on(s); assert.equal(s.Q, want); assert.equal(s.N, 1 - want); }
assert.equal(new Set(Array.from({ length: 8 }, (_, k) => S.John(k).join(''))).size, 8); assert.equal(S.John(8).join(''), '0000');
log('gates, adders, codes, latches, flip-flops and counters give the right values');
for (let i = 0; i < 8; i++) { const [A, B, C] = [i >> 2 & 1, i >> 1 & 1, i & 1]; assert.equal(+val(run(step('mux', 8), { A, B, C }), 'Y'), +(A + B + C > 1)); const l = run(step('decoder', 2), { A, B, C }); for (let k = 0; k < 8; k++) assert.equal(+val(l, 'Y' + k), +(k === i)); }
for (let i = 0; i < 16; i++) { const [A1, A0, B1, B0] = [3, 2, 1, 0].map(q => i >> q & 1), a = A1 * 2 + A0, b = B1 * 2 + B0, l = run(step('compare', 5), { A1, A0, B1, B0 }); assert.deepEqual([0, 1, 2].map(k => +val(l, 'L' + k)), [+(a > b), +(a === b), +(a < b)], `compare ${a} and ${b}`); const e = run(step('decoder', 6), { D3: A1, D2: A0, D1: B1, D0: B0 }); assert.equal(+val(e, 'YV'), +(i > 0)); if (i) assert.equal(+val(e, 'YA1') * 2 + +val(e, 'YA0'), 31 - Math.clz32(i)); }
log('comparators, decoders and encoders too');

/* Quizzes: five questions, one right answer each, and the entrance quiz only asks what came before. */
assert.equal(S.DECKS.length, 40); assert.equal(new Set(S.DECKS.map(d => d.id)).size, 40);
S.DECKS.forEach((d, i) => { for (let t = 0; t < 60; t++) for (const [kind, l] of [['topic', S.topicQuiz(d.id)], ...(i ? [['entry', S.entryQuiz(d.id)]] : [])]) {
  assert.equal(l.length, 5, `${kind} quiz of ${d.id}`); l.forEach(q => { if (q.task) return assert.ok(q.task.goal && q.task.v); assert.ok(q.options.length > 2 && new Set(q.options).size === q.options.length && q.options.filter(x => x === q.right).length === 1 && !/undefined|NaN/.test(q.q + q.options), `${d.id}: ${q.q}`); if (kind === 'entry') assert.ok(S.DECKS.findIndex(x => x.id === q.id) < i, `${d.id} asks about ${q.id}`); });
} });
log('40 topic quizzes and 39 entrance quizzes');
