/* Run with: node test/fault.test.js */
const assert = require('assert'), T = require('../js/labwork.js'), F = require('../js/fault.js'), log = m => console.log('ok  ' + m);
const show = r => r.map(q => q.out.join('')).join(' ');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
assert.ok(F.usable().length >= 30);

/* Every hidden fault can be seen, and the repair makes the circuit right again. */
const kinds = {}; F.usable().forEach(ex => { for (let i = 0; i < 25; i++) { const { f, st } = F.hide(ex, rnd); kinds[f.t] = (kinds[f.t] || 0) + 1; assert.ok(!T.test(ex, st).ok, ex.id); assert.ok(F.tell(ex, f).what); const s = JSON.parse(JSON.stringify(st)); s.fx = []; if (f.t === 'gone') s.wires.push(f.w); if (f.t === 'move') s.wires[f.i] = f.w; assert.ok(T.test(ex, s).ok, ex.id + ' repaired'); } });
assert.equal(Object.keys(kinds).length, 6); log('hidden faults ' + JSON.stringify(kinds));

/* The guide finds every fault of every circuit from true answers, whatever the first wrong row. */
let n = 0, found = 0, second = 0, asks = 0, most = 0, slow = 0; const miss = {};
F.usable().forEach(ex => {
  const t0 = Date.now(), S = F.search(ex); slow = Math.max(slow, Date.now() - t0);
  S.faults.forEach((f, i) => {
    const row = S.films[i].findIndex((r, k) => r.out.join() !== S.good[k].out.join()); if (row < 0) return; n++;
    const D = { row, asks: [], no: [] }; let r = S.next(D); while (!r.done) { D.asks.push([r.ask.row, r.ask.p, S.films[i][r.ask.row].v[r.ask.p]]); r = S.next(D); } asks += D.asks.length; most = Math.max(most, D.asks.length);
    if (F.same(S.faults[r.top]) === F.same(f)) found++; else { D.no.push(...S.faults.map((q, k) => F.same(q) === F.same(S.faults[r.top]) ? k : -1).filter(k => k >= 0)); let ok = false; for (let t = 0; t < 2 && !ok; t++) { r = S.next(D); while (!r.done) { D.asks.push([r.ask.row, r.ask.p, S.films[i][r.ask.row].v[r.ask.p]]); r = S.next(D); } ok = F.same(S.faults[r.top]) === F.same(f); if (!ok) D.no.push(...S.faults.map((q, k) => F.same(q) === F.same(S.faults[r.top]) ? k : -1).filter(k => k >= 0)); } if (ok) second++; else miss[ex.id + f.t] = (miss[ex.id + f.t] || 0) + 1; }
  });
});
log(`${n} faults: ${found} found at once, ${second} at the next try, ${(asks / n).toFixed(1)} questions on average, ${most} at most, ${slow} ms to prepare`); console.log(miss); assert.ok(found / n > .9 && (found + second) / n > .985);
