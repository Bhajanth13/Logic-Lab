/* Following the guided mode must build every circuit, and every sentence it says must have its recording. */
const T = require('../js/labwork.js'), G = require('../js/guide.js'), M = require('../js/maker.js'), fs = require('fs'), path = require('path'), assert = require('assert');
const files = new Map(); let moves = 0;
for (const ex of T.WORK) {
  const st = T.blank(); let a, n = 0;
  while ((a = G.next(ex, st)).k !== 'test') { assert(++n < 200, `${ex.id} never ends`); const s = G.step(ex, a); assert(s.say && !/undefined|NaN/.test(s.say + (s.detail || '')), `${ex.id}: ${s.say}`); G.apply(st, a); moves++; }
  assert(T.test(ex, st).ok, `${ex.id} works`);
  /* The rows, set on the kit as the student does, one after the other. */
  const kit = JSON.parse(JSON.stringify(st)); (ex.start || '').split(' ').filter(Boolean).forEach(q => { const [k, v] = q.split('='); kit.sw[ex.in.findIndex(x => x[0] === k)] = +v; }); T.run(kit);
  for (const r of G.rows(ex)) { r.in.forEach((v, i) => { if (kit.sw[i] !== v) { kit.sw[i] = v; T.run(kit); } }); const res = r.clk ? T.pulse(kit) : T.run(kit); assert.deepStrictEqual(G.outputs(ex, res), r.out, `${ex.id} ${r.line}`); }
  for (const t of G.script(ex)) { assert(!/undefined|NaN/.test(t), `${ex.id}: ${t}`); const f = G.clip(t), had = files.get(f); assert(had === undefined || had === G.spoken(t), `two sentences share ${f}`); files.set(f, G.spoken(t)); }
}
/* Mistakes. */
const ex = T.work('g1'), st = T.blank();
st.chips[0] = '7432'; assert.strictEqual(G.next(ex, st).k, 'wrongChip');
st.chips.splice(0, 3, ...ex.chips); st.wires = [['vcc1', 'u1.14']];
const good = G.next(ex, st); assert.strictEqual(good.k, 'wire');
st.wires.push([good.wire[0], 'u1.6']); let a = G.next(ex, st); assert(a.k === 'wrongWire' && a.i === 1 && a.near, 'a wire to a pin that is not used is wrong, and near');
st.wires[1] = ['s5', 'u1.6']; a = G.next(ex, st); assert(a.k === 'wrongWire' && !a.near);
st.wires.pop(); st.on = true; assert.strictEqual(G.next(ex, st).k, 'off');
assert(G.spoken("Ci, Co and A'B to A<Bi, then A+B.") === 'C I, C O and A bar B to A less than B I, then A or B.', G.spoken("Ci, Co and A'B to A<Bi, then A+B."));
/* The recordings. */
const gone = [...files.keys()].filter(f => !fs.existsSync(path.join(__dirname, '..', f)));
assert(!gone.length, `${gone.length} sentences have no recording: run tools/lab-voice.py`);
console.log(`ok  ${T.WORK.length} circuits guided in ${moves} moves, ${files.size} sentences recorded`);
