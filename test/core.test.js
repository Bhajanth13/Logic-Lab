/* Run with: node test/core.test.js
   Adds real HDL simulation when iverilog and ghdl are installed. */
const K = require('../js/core.js');
const assert = require('assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const log = m => console.log('ok  ' + m);

// The worked example: 5 primes, 3 kept, both answers known.
{
  const t = K.listTable('0,2,5,7,8,10,13,14', '3,11,15', 4, 1);
  const s = K.solveTable(t, 4, 'sop'), p = K.solveTable(t, 4, 'pos');
  assert.equal(s.primes.length, 5);
  assert.deepEqual(K.answerText(s, 4, null, 'sop').split(' + ').sort(), ['AC', "B'D'", 'BD']);
  assert.deepEqual([...K.answerText(p, 4, null, 'pos').matchAll(/\([^)]*\)/g)].map(m => m[0]).sort(), ["(A + B' + D)", "(B + D')", "(B' + C + D)"]);
  assert.equal(K.gates(s.best, 4, 'sop').total, 6);
  assert.equal(K.plainGates(K.pick(t, 1), 4, 'sop').total, 13);
  log('worked example');
}

// A second, separate method: dynamic programming over covered 1s, for every 4-variable map.
{
  const n = 4, cubes = [];
  for (let care = 0; care < 16; care++) for (let v = 0; v < 16; v++) if ((v & ~care) === 0) {
    let m = 0; K.cubeCells({ care, val: v }, n).forEach(c => { m |= 1 << c; });
    cubes.push([m, 100 + K.pop(care)]);
  }
  // best[m] = cheapest set of groups whose union is exactly m.
  const best = new Int32Array(65536).fill(1e9); best[0] = 0;
  cubes.sort((a, b) => a[1] - b[1]);
  for (let m = 1; m < 65536; m++) {
    const low = m & -m;
    for (const [c, k] of cubes) if ((c & low) && (c & ~m) === 0) {
      const rest = m & ~c;
      // The other groups must cover `rest`, and may overlap this one.
      let b = 1e9; const over = m & c;
      if (rest === 0) b = 0; else for (let o = over; ; o = (o - 1) & over) { const u = rest | o; if (u !== m && best[u] < b) b = best[u]; if (!o) break; }
      if (b + k < best[m]) best[m] = b + k;
    }
  }
  for (let m = 1; m < 65536; m++) {
    const r = K.solve(K.range(16).filter(c => m >> c & 1), [], n), c = K.costOf(r.best);
    assert.equal(c.groups * 100 + c.letters, best[m], 'map ' + m);
  }
  log('all 65,535 four-variable maps are as short as possible');
}

// Every answer matches its table, on 2 to 5 variables, with Xs, both forms.
{
  const rand = K.rng(7); let worst = 0, inexact = 0;
  for (let i = 0; i < 3000; i++) {
    const n = 2 + i % 4, t = K.randomTable(n, rand, 0.2 + rand() * 0.6, rand() * 0.3);
    for (const form of ['sop', 'pos']) {
      const t0 = Date.now(), r = K.solveTable(t, n, form); worst = Math.max(worst, Date.now() - t0); if (!r.exact) inexact++;
      const f = K.tableOf(K.parseExpr(K.answerText(r, n, null, form)).tree, K.LETTERS.slice(0, n));
      t.forEach((v, c) => v === 2 || assert.equal(f[c], v));
      assert.equal(new Set(r.answers.map(a => a.map(K.cubeKey).sort().join())).size, r.answers.length);
    }
  }
  log(`3,000 random maps give correct SOP and POS (slowest ${worst} ms, ${inexact} not proved shortest)`);
}

// Check my grouping: plant each mistake and expect its name.
{
  const rand = K.rng(11), n = 4, seen = {};
  for (let i = 0; i < 4000; i++) {
    const t = K.randomTable(n, rand, 0.5, 0.1), r = K.solveTable(t, n, 'sop');
    if (r.constant !== null) continue;
    const g = r.best.map(b => b.cells.slice());
    assert.ok(K.check(g, t, n).ok);
    const j = Math.floor(rand() * g.length), expect = (type, groups) => { const c = K.check(groups, t, n); assert.equal(c.type, type); seen[type] = (seen[type] || 0) + 1; };
    if (g[j].length > 1) expect('small', g.map((x, k) => k === j ? x.slice(0, x.length / 2).map((c, q) => K.cubeCells({ care: r.best[j].care | lowFree(r.best[j]), val: r.best[j].val }, n)[q]) : x));
    expect('uncovered', g.filter((_, k) => k !== j));
    const z = t.indexOf(0); if (z >= 0) expect('zero', g.map((x, k) => k === j ? [...x, z] : x));
    if (g[j].length > 2) expect('size', g.map((x, k) => k === j ? x.slice(0, 3) : x));
    const extra = r.primes.find(p => !r.best.includes(p)); if (extra) { const c = K.check([...g, extra.cells], t, n); assert.equal(c.type, 'extra'); seen.extra = (seen.extra || 0) + 1; }
  }
  function lowFree(b) { const f = 15 & ~b.care; return f & -f; }
  // The four-group answer from the guide passes six checks and fails the seventh.
  const t = [1, 1, 1, 0, 0, 1, 1, 1];
  assert.equal(K.check([[0, 1], [1, 5], [6, 7], [2, 6]], t, 3).type, 'longer');
  assert.ok(K.check([[0, 1], [2, 6], [5, 7]], t, 3).ok); assert.ok(K.check([[0, 2], [1, 5], [6, 7]], t, 3).others);
  assert.equal(K.check([[0, 1, 5, 7]], t, 3).type, 'block');
  log('grouping checks: ' + JSON.stringify(seen));
}

// QM finds the same prime implicants and essentials as the solver, for SOP and POS, with and without Xs.
{
  const rand = K.rng(21);
  for (let i = 0; i < 1500; i++) {
    const n = 2 + i % 4, t = K.randomTable(n, rand, 0.2 + rand() * 0.5, i % 2 ? 0.2 : 0);
    for (const form of ['sop', 'pos']) {
      const q = K.qm(t, n, form), r = K.solveTable(t, n, form); if (!q.ones.length) { assert.equal(r.constant, 0); continue; }
      assert.deepEqual(q.pis.map(K.cubeKey).sort(), r.primes.map(K.cubeKey).sort());
      assert.deepEqual(q.pis.filter(p => p.essential).map(K.cubeKey).sort(), r.essential.map(K.cubeKey).sort());
      q.cols.forEach((c, k) => c.forEach(p => { assert.equal(p.cells.length, 1 << k); assert.deepEqual(p.cells, K.cubeCells(p, n)); assert.equal((K.pattern(p, n).match(/-/g) || []).length, k); p.from.forEach(([a, b]) => assert.equal(Math.abs(q.cols[k - 1][a].g - q.cols[k - 1][b].g), 1)); }));
      const cover = new Set(q.pis.filter(p => p.chosen).flatMap(p => p.marks)); assert.ok(q.ones.every(c => cover.has(c)));
    }
  }
  assert.deepEqual(K.posCost("(A + B')(C + D + A')"), { groups: 2, letters: 5 }); assert.equal(K.posCost('AB + C'), null);
  log('Quine-McCluskey matches the solver on 3,000 problems');
}

// Layout never changes the answer and always holds every cell once.
for (let n = 2; n <= 5; n++) for (const swap of [false, true]) for (const reverse of [false, true]) {
  const L = K.layout(n, { swap, reverse }), all = L.maps.flatMap(m => m.cells.flat());
  assert.equal(new Set(all).size, 1 << n); assert.equal(all.length, 1 << n);
  L.maps.forEach(m => m.cells.forEach((row, r) => row.forEach((c, i) => { assert.equal(K.pop(c ^ row[(i + 1) % row.length]), 1); assert.equal(K.pop(c ^ m.cells[(r + 1) % m.cells.length][i]), 1); })));
}
assert.deepEqual(K.layout(4).maps[0].cells, [[0, 1, 3, 2], [4, 5, 7, 6], [12, 13, 15, 14], [8, 9, 11, 10]]);
log('map layouts');

// Messages for bad input.
{
  const msg = f => { try { f(); } catch (e) { return e; } throw new Error('no error'); };
  assert.equal(msg(() => K.parseList('20', 4)).fix.n, 5);
  assert.match(msg(() => K.listTable('5', '5', 4, 1)).message, /both 1 and X/);
  const e = msg(() => K.parseExpr('A + * B')); assert.equal(e.message, 'Something is missing between + and *.'); assert.equal(e.at, 4);
  assert.match(msg(() => K.exprTable('ABCDEFG')).message, /up to 5/); assert.match(msg(() => K.parseList('40', 5)).message, /^This app solves up to cell 31/); assert.equal(K.exprTable('A + F').n, 2);
  for (const bad of ['(A+B', 'A+B)', 'A+', '', "'A", 'A ? B', '()']) assert.ok(msg(() => K.parseExpr(bad)) instanceof K.InputError, bad);
  assert.equal(K.exprTable("A'B + C(D + A)").n, 4); assert.deepEqual(K.exprTable('X+Y').names, ['X', 'Y']);
  assert.deepEqual(K.exprTable("F = !(A^B)").table, [1, 0, 0, 1]);
  assert.deepEqual(K.parseList('Σm(0, 5-7)', 4), [0, 5, 6, 7]);
  assert.deepEqual(K.parseVars('w, x y,z'), ['w', 'x', 'y', 'z']); assert.deepEqual(K.parseVars('ABC'), ['A', 'B', 'C']);
  for (const bad of ['A', 'A, a', 'A1, B', 'ABCDEFG', '']) assert.ok(msg(() => K.parseVars(bad)) instanceof K.InputError, bad);
  assert.deepEqual(K.moreVars(['w', 'x', 'y', 'z'], 5), ['w', 'x', 'y', 'z', 'a']); assert.deepEqual(K.moreVars([], 3), ['A', 'B', 'C']);
  assert.equal(K.freeOutput(['f', 'g']), 'Y'); assert.deepEqual(K.parseList('0.2.5', 3), [0, 2, 5]);
  assert.deepEqual(K.exprTable('xz', 0, ['x', 'y', 'z']).table, [0, 0, 0, 0, 0, 1, 0, 1]);
  log('input messages');
}

// Compile and run the generated Verilog and VHDL.
{
  const have = c => spawnSync(c, ['--version']).status === 0 || spawnSync(c, ['-V']).status === 0;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kmap-')); const rand = K.rng(3); let runs = 0;
  const jobs = [];
  for (let i = 0; i < 30; i++) { const n = 2 + i % 4; jobs.push([n, K.randomTable(n, rand, 0.2 + rand() * 0.6, i % 3 ? 0.15 : 0)]); }
  jobs.push([3, Array(8).fill(1)], [3, Array(8).fill(0)], [2, [0, 0, 1, 1]], [2, [1, 1, 0, 0]], [3, [1, 1, 1, 1, 0, 0, 0, 1]]);
  const iv = have('iverilog'), gh = have('ghdl');
  for (const [n, table] of jobs) for (const form of ['sop', 'pos']) for (const style of ['flow', 'gates', 'table']) {
    const names = K.LETTERS.slice(0, n), p = { n, names, table, form, res: K.solveTable(table, n, form), module: 'kmap', out: K.freeOutput(names) };
    if (iv) {
      fs.writeFileSync(dir + '/a.v', K.hdl('verilog', style, p)); fs.writeFileSync(dir + '/tb.v', K.hdl('verilog', 'bench', p));
      execFileSync('iverilog', ['-Wall', '-Wno-timescale', '-o', dir + '/a.out', dir + '/tb.v', dir + '/a.v'], { stdio: 'pipe' });
      assert.match(execFileSync('vvp', [dir + '/a.out']).toString(), /PASS/); runs++;
    }
    if (gh) {
      fs.writeFileSync(dir + '/a.vhd', K.hdl('vhdl', style, p)); fs.writeFileSync(dir + '/tb.vhd', K.hdl('vhdl', 'bench', p));
      const o = { cwd: dir, stdio: 'pipe' };
      execFileSync('ghdl', ['-a', '--std=08', 'a.vhd', 'tb.vhd'], o);
      const r = spawnSync('ghdl', ['--elab-run', '--std=08', 'kmap_tb'], { cwd: dir }); assert.match(r.stdout + '' + r.stderr, /PASS/); runs++;
      execFileSync('ghdl', ['-a', '--std=93', '--workdir=.', 'a.vhd'], o);
    }
  }
  log(`${runs} HDL simulations pass (iverilog ${iv}, ghdl ${gh})`);
}
