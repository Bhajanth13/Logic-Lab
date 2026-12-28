/* K-map logic: solver, grouping checks, expression parser and HDL writer.
   No drawing here, so it runs in the browser and in Node (see test/). */
(function (root) {
  'use strict';

  const LETTERS = ['A', 'B', 'C', 'D', 'E'], MAX = LETTERS.length;
  const GRAY = [0, 1, 3, 2];
  const bin = (v, w) => v.toString(2).padStart(w, '0');
  const range = n => Array.from({ length: n }, (_, i) => i);

  /* ---------- Groups ----------
     A group (cube) is {care, val}: bits in `care` are fixed to the bits in `val`.
     Variable 0 is the most significant bit of the cell number. */
  const bitOf = (n, v) => 1 << (n - 1 - v);
  const inCube = (g, c) => (c & g.care) === g.val;
  const cubeCells = (g, n) => range(1 << n).filter(c => inCube(g, c));
  const letters = g => { let k = 0, m = g.care; while (m) { k += m & 1; m >>= 1; } return k; };
  const cubeKey = g => g.care + ':' + g.val;

  /* The cube that exactly matches a list of cells, or null. */
  function cellsToCube(cells, n) {
    if (!cells.length) return null;
    let and = (1 << n) - 1, or = 0;
    for (const c of cells) { and &= c; or |= c; }
    const free = or & ~and;
    let k = 0; for (let m = free; m; m >>= 1) k += m & 1;
    if (new Set(cells).size !== 1 << k) return null;
    return { care: ((1 << n) - 1) & ~free, val: and };
  }

  /* 64-bit cell sets as two 32-bit halves. */
  const has = (s, c) => c < 32 ? (s[0] >>> c) & 1 : (s[1] >>> (c - 32)) & 1;
  const setOf = cells => { const s = [0, 0]; for (const c of cells) c < 32 ? s[0] |= 1 << c : s[1] |= 1 << (c - 32); return s; };

  /* ---------- Solver ---------- */
  function primes(allowed, n) {
    // Every group whose cells are all allowed, built from smaller groups upwards.
    const full = (1 << n) - 1, ok = new Set(), out = [];
    const frees = range(1 << n).sort((a, b) => pop(a) - pop(b));
    for (const free of frees) {
      const care = full & ~free, low = free & -free;
      for (let v = 0; v <= full; v++) {
        if (v & free) continue;
        const good = free === 0 ? allowed.has(v)
          : ok.has((care | low) + ':' + v) && ok.has((care | low) + ':' + (v | low));
        if (good) ok.add(care + ':' + v);
      }
    }
    // Keep a group only if no single variable can be freed to double it.
    for (const key of ok) {
      const [care, val] = key.split(':').map(Number);
      let prime = true;
      for (let b = 1; b <= full; b <<= 1) {
        if ((care & b) && ok.has((care & ~b) + ':' + (val & ~b))) { prime = false; break; }
      }
      if (prime) out.push({ care, val });
    }
    return out;
  }
  function pop(x) { let k = 0; while (x) { k += x & 1; x >>= 1; } return k; }

  const MAX_ANSWERS = 20;

  /* ones, xs: arrays of cell numbers. Returns the shortest covers. */
  function solve(ones, xs, n) {
    const total = 1 << n;
    if (!ones.length) return { constant: 0, primes: [], essential: [], answers: [[]], best: [], more: false, exact: true };
    const P = primes(new Set([...ones, ...xs]), n);
    P.forEach(p => { p.cells = cubeCells(p, n); p.set = setOf(p.cells); p.cost = 100 + letters(p); });
    P.sort((a, b) => a.cost - b.cost || a.cells[0] - b.cells[0]);
    if (P.length === 1 && P[0].care === 0) {
      P[0].only = ones.slice();
      return { constant: 1, primes: P, essential: P, answers: [P], best: P, more: false, exact: true };
    }
    const by = {};
    ones.forEach(c => { by[c] = P.map((p, i) => i).filter(i => has(P[i].set, c)); });
    P.forEach((p, i) => { p.only = ones.filter(c => by[c].length === 1 && by[c][0] === i); });
    const ess = range(P.length).filter(i => P[i].only.length);
    const coveredBy = list => { const s = [0, 0]; for (const i of list) { s[0] |= P[i].set[0]; s[1] |= P[i].set[1]; } return s; };

    const start = coveredBy(ess);
    const left0 = ones.filter(c => !has(start, c));
    const cost = list => list.reduce((t, i) => t + P[i].cost, 0);
    let answers = [], more = false, exact = true, nodes = 0;

    // First guess: always take the group that covers most of what is left.
    const greedy = ess.slice(); let rest = left0;
    while (rest.length) {
      let bi = -1, bs = -1;
      P.forEach((p, i) => { const k = rest.filter(c => has(p.set, c)).length * 1000 - p.cost; if (k > bs) { bs = k; bi = i; } });
      greedy.push(bi); rest = rest.filter(c => !has(P[bi].set, c));
    }
    let best = cost(greedy); let fallback = greedy;

    // Lower bound: cells that share no group each need a group of their own.
    function bound(left, banned) {
      const used = new Uint8Array(P.length); let t = 0;
      for (const c of left) {
        const opts = by[c]; let clash = false, m = Infinity;
        for (const i of opts) { if (used[i]) { clash = true; break; } if (!banned[i] && P[i].cost < m) m = P[i].cost; }
        if (clash) continue;
        if (m === Infinity) return Infinity;
        t += m; for (const i of opts) used[i] = 1;
      }
      return t;
    }
    function search(left, chosen, spent, banned) {
      if (++nodes > 150000) { exact = false; return; }
      if (!left.length) {
        if (spent < best) { best = spent; answers = []; more = false; }
        if (spent === best) { if (answers.length < MAX_ANSWERS) answers.push(chosen.slice()); else more = true; }
        return;
      }
      let cell = -1, few = Infinity;
      const open = left.map(c => { let k = 0; for (const i of by[c]) if (!banned[i]) k++; if (k < few) { few = k; cell = c; } return [k, c]; });
      if (!few) return;
      open.sort((a, b) => a[0] - b[0]);
      const need = spent + bound(open.map(o => o[1]), banned);
      if (need > best || (more && need >= best)) return;
      const tried = [];
      const opts = by[cell].filter(i => !banned[i])
        .map(i => [left.filter(c => !has(P[i].set, c)), i]).sort((a, b) => a[0].length - b[0].length || P[a[1]].cost - P[b[1]].cost);
      for (const [next, i] of opts) {
        chosen.push(i); search(next, chosen, spent + P[i].cost, banned); chosen.pop();
        banned[i] = 1; tried.push(i);           // later branches skip it, so no answer repeats
      }
      for (const i of tried) banned[i] = 0;
    }
    search(left0, ess.slice(), cost(ess), new Uint8Array(P.length));
    if (!answers.length) answers = [fallback];
    const order = a => a.map(i => P[i]).sort((x, y) => x.cost - y.cost || x.cells[0] - y.cells[0]);
    const lists = answers.map(order);
    return { constant: null, primes: P, essential: ess.map(i => P[i]), answers: lists, best: lists[0], more, exact, searched: left0.length > 0, total };
  }

  const costOf = groups => ({ groups: groups.length, letters: groups.reduce((t, g) => t + letters(g), 0) });

  /* ---------- Writing terms ---------- */
  function term(g, n, names, form) {
    names = names || LETTERS;
    const lits = [];
    for (let v = 0; v < n; v++) {
      const b = bitOf(n, v);
      if (g.care & b) lits.push({ v, name: names[v], neg: form === 'pos' ? !!(g.val & b) : !(g.val & b) });
    }
    return lits;
  }
  function termText(g, n, names, form) {
    const l = term(g, n, names, form);
    if (!l.length) return form === 'pos' ? '0' : '1';
    const w = l.map(x => x.name + (x.neg ? "'" : ''));
    return form === 'pos' ? (w.length > 1 ? '(' + w.join(' + ') + ')' : w[0]) : w.join('');
  }
  function answerText(res, n, names, form) {
    if (res.constant !== null) return String(form === 'pos' ? 1 - res.constant : res.constant);
    return res.best.map(g => termText(g, n, names, form)).join(form === 'pos' ? '' : ' + ');
  }

  /* ---------- Quine-McCluskey, step by step ----------
     Column 0 holds the cells, sorted by how many 1s they have. Each next column joins two rows
     that differ in one bit. Rows that never join are the prime implicants. POS works on the 0s. */
  const pattern = (g, n) => range(n).map(v => { const b = bitOf(n, v); return g.care & b ? (g.val & b ? '1' : '0') : '-'; }).join('');
  function qm(table, n, form) {
    const want = form === 'pos' ? 0 : 1, full = (1 << n) - 1, ones = pick(table, want), xs = pick(table, 2);
    const byOnes = (a, b) => a.g - b.g || a.val - b.val || a.care - b.care;
    let col = [...ones, ...xs].map(c => ({ care: full, val: c, g: pop(c), cells: [c], dc: table[c] === 2, from: [], used: false })).sort(byOnes);
    const cols = [];
    while (col.length) {
      cols.push(col); const next = new Map();
      for (let i = 0; i < col.length; i++) for (let j = i + 1; j < col.length; j++) {
        const a = col[i], b = col[j], d = a.val ^ b.val; if (a.care !== b.care || pop(d) !== 1) continue;
        a.used = b.used = true; const care = a.care & ~d, val = a.val & b.val, k = care + ':' + val;
        if (!next.has(k)) next.set(k, { care, val, g: pop(val), cells: [...a.cells, ...b.cells].sort((x, y) => x - y), from: [], used: false }); next.get(k).from.push([i, j]);
      }
      col = [...next.values()].sort(byOnes);
    }
    const res = solve(ones, xs, n), ess = new Set(res.essential.map(cubeKey)), best = new Set(res.best.map(cubeKey));
    const pis = cols.flatMap((c, k) => c.filter(r => !r.used).map(r => Object.assign(r, { k }))).sort((a, b) => b.k - a.k || byOnes(a, b));
    pis.forEach((p, i) => { p.name = 'P' + (i + 1); p.marks = ones.filter(c => inCube(p, c)); p.essential = ess.has(cubeKey(p)); p.chosen = best.has(cubeKey(p)); });
    const done = new Set(pis.filter(p => p.essential).flatMap(p => p.marks)), left = ones.filter(c => !done.has(c));
    return { n, form, ones, xs, cols, pis, chart: pis.filter(p => p.marks.length), left, sums: left.map(c => pis.filter(p => p.marks.includes(c)).map(p => p.name)), res };
  }

  /* ---------- Gate counts ---------- */
  function gates(groups, n, form) {
    const inv = new Set(); let first = 0;
    groups.forEach(g => { const l = term(g, n, null, form); l.forEach(x => x.neg && inv.add(x.v)); if (l.length > 1) first++; });
    const last = groups.length > 1 ? 1 : 0;
    const and = form === 'pos' ? last : first, or = form === 'pos' ? first : last;
    return { not: inv.size, and, or, total: inv.size + and + or };
  }
  const plainGates = (cells, n, form) => gates(cells.map(c => ({ care: (1 << n) - 1, val: c })), n, form);

  /* ---------- Check my grouping: seven checks, first problem wins ---------- */
  function check(groups, table, n, best) {
    const at = c => table[c];
    const ones = range(1 << n).filter(c => at(c) === 1);
    const bad = (type, group, msg, extra) => Object.assign({ ok: false, type, group, msg }, extra);
    if (!groups.length && ones.length) return bad('uncovered', -1, `The 1 in cell ${ones[0]} is not covered yet.`, { cell: ones[0] });
    for (let i = 0; i < groups.length; i++) {
      const z = groups[i].find(c => at(c) === 0);
      if (z !== undefined) return bad('zero', i, `This group covers a 0 in cell ${z}.`, { cell: z });
    }
    for (let i = 0; i < groups.length; i++) {
      const k = groups[i].length;
      if (k & (k - 1)) { const p = 1 << Math.floor(Math.log2(k)); return bad('size', i, `This group has ${k} cells. Try ${p} or ${p * 2}.`); }
    }
    const cubes = groups.map(g => cellsToCube(g, n));
    for (let i = 0; i < groups.length; i++) if (!cubes[i]) return bad('block', i, `These ${groups[i].length} cells do not join into one block.`);
    for (let i = 0; i < groups.length; i++) {
      for (let v = 0; v < n; v++) {
        const b = bitOf(n, v);
        if (!(cubes[i].care & b)) continue;
        const extra = groups[i].map(c => c ^ b);
        if (extra.every(c => at(c) !== 0)) {
          const wrap = isWrap(b, n);
          return bad('small', i, 'Almost! This group can be bigger. ' + (wrap === 'map' ? 'Look at the same place on the next map.' : 'Look at the cells beside it, and across the edge.'), { grow: extra });
        }
      }
    }
    const covered = new Set(groups.flat());
    const miss = ones.find(c => !covered.has(c));
    if (miss !== undefined) return bad('uncovered', -1, `The 1 in cell ${miss} is not covered yet.`, { cell: miss });
    for (let i = 0; i < groups.length; i++) {
      const rest = new Set(groups.filter((_, j) => j !== i).flat());
      if (ones.every(c => rest.has(c))) return bad('extra', i, 'Every 1 in this group is already covered, so it is not needed.');
    }
    const res = best || solve(ones, range(1 << n).filter(c => at(c) === 2), n);
    const mine = costOf(cubes), top = costOf(res.best);
    if (res.constant === null && (mine.groups > top.groups || (mine.groups === top.groups && mine.letters > top.letters)))
      return bad('longer', -1, 'This works, but it can be done with fewer groups or letters.');
    return { ok: true, cubes, others: res.answers.length > 1, more: res.more };
  }
  const isWrap = (b, n) => n > 4 && b >= 16 ? 'map' : 'edge';

  /* ---------- Reading what people type ---------- */
  class InputError extends Error { constructor(msg, at, fix) { super(msg); this.at = at; this.fix = fix; } }

  function parseList(text, n) {
    const out = [];
    const clean = text.replace(/^\s*[ΣΠ∑∏]?\s*[mMdD]?\s*\(([\s\S]*)\)\s*$/, '$1');
    for (const tok of clean.split(/[\s,;.]+/).filter(Boolean)) {
      const m = /^(\d+)(?:[-–](\d+))?$/.exec(tok);
      if (!m) throw new InputError(`"${tok}" is not a cell number.`);
      const a = +m[1], b = m[2] === undefined ? a : +m[2];
      if (b < a) throw new InputError(`"${tok}" counts backwards. Try ${b}-${a}.`);
      const top = Math.max(a, b);
      if (top >= 1 << n) {
        const need = range(MAX + 1).find(k => top < 1 << k);
        throw new InputError((n === MAX ? '' : `${n} variables only go up to cell ${(1 << n) - 1}.`) + (need ? '' : `${n === MAX ? '' : ' '}This app solves up to cell ${(1 << MAX) - 1}.`), null, need && need > n ? { n: need } : null);
      }
      for (let c = a; c <= b; c++) out.push(c);
    }
    return [...new Set(out)].sort((a, b) => a - b);
  }

  /* The letters in F(A, B, C): one letter each, with or without commas. */
  function parseVars(text) {
    const bad = /[^A-Za-z\s,;.]/.exec(text); if (bad) throw new InputError(`Use one letter for each variable. "${bad[0]}" does not work here.`);
    const v = text.match(/[A-Za-z]/g) || []; const twice = v.find((x, i) => v.findIndex(y => y.toLowerCase() === x.toLowerCase()) !== i);
    if (twice) throw new InputError(`${twice} is there twice. Each variable needs its own letter.`);
    if (v.length < 2) throw new InputError('Enter at least 2 variables, such as A, B.');
    if (v.length > MAX) throw new InputError(`This app solves up to ${MAX} variables.`);
    return v;
  }
  /* Adds the next free letters, for "Switch to 5 variables". */
  function moreVars(names, n) {
    const out = names.slice(0, n), low = names.length && names.every(v => v === v.toLowerCase()), has = c => out.some(v => v.toUpperCase() === c); let i = names.length ? names[names.length - 1].toUpperCase().charCodeAt(0) - 65 : -1;
    while (out.length < n) { i = (i + 1) % 26; const c = String.fromCharCode(65 + i); if (!has(c)) out.push(low ? c.toLowerCase() : c); }
    return out;
  }

  /* main: the listed value (1 for minterms, 0 for maxterms). */
  function listTable(mainText, xText, n, main) {
    const list = parseList(mainText, n), xs = parseList(xText || '', n);
    const both = list.find(c => xs.includes(c));
    if (both !== undefined) throw new InputError(`Cell ${both} is listed as both ${main} and X. Which one is right?`, null, { clash: both, main });
    const t = Array(1 << n).fill(1 - main);
    list.forEach(c => { t[c] = main; }); xs.forEach(c => { t[c] = 2; });
    return t;
  }

  /* Expression: letters, brackets, + | OR, * . & or side by side for AND, ' after or ! ~ before for NOT, ^ for XOR. */
  function parseExpr(text) {
    const src = text.replace(/[’′‘`]/g, "'").replace(/·|∙/g, '*').replace(/⊕/g, '^').replace(/−/g, '-');
    let body = src, shift = 0;
    const eq = /^\s*[A-Za-z]\w*\s*(\([^)]*\))?\s*=/.exec(src);
    if (eq) { shift = eq[0].length; body = src.slice(shift); }
    const toks = [];
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (/\s/.test(ch)) continue;
      const at = i + shift;
      if (/[A-Za-z]/.test(ch)) toks.push({ t: 'v', v: ch.toUpperCase(), at, s: ch });
      else if (ch === '0' || ch === '1') toks.push({ t: 'k', v: +ch, at, s: ch });
      else if ('+|'.includes(ch)) { toks.push({ t: '+', at, s: ch }); if (ch === '|' && body[i + 1] === '|') i++; }
      else if ('*.&'.includes(ch)) { toks.push({ t: '*', at, s: ch }); if (ch === '&' && body[i + 1] === '&') i++; }
      else if (ch === '^') toks.push({ t: '^', at, s: ch });
      else if (ch === "'") toks.push({ t: "'", at, s: ch });
      else if ('!~'.includes(ch)) toks.push({ t: '!', at, s: ch });
      else if ('([{'.includes(ch)) toks.push({ t: '(', at, s: ch });
      else if (')]}'.includes(ch)) toks.push({ t: ')', at, s: ch });
      else throw new InputError(`"${ch}" is not something this app can read here.`, at);
    }
    if (!toks.length) throw new InputError("Type an expression, such as A'B + CD.", 0);
    let p = 0;
    const peek = () => toks[p], end = src.length;
    function missing() {
      const prev = toks[p - 1], cur = toks[p];
      if (!cur) throw new InputError(prev ? `Something is missing after ${prev.s}.` : 'Something is missing.', end);
      if (!prev) throw new InputError(`Something is missing before ${cur.s}.`, cur.at);
      throw new InputError(`Something is missing between ${prev.s} and ${cur.s}.`, cur.at);
    }
    const or = () => { let a = xor(); while (peek() && peek().t === '+') { p++; a = ['+', a, xor()]; } return a; };
    const xor = () => { let a = and(); while (peek() && peek().t === '^') { p++; a = ['^', a, and()]; } return a; };
    const and = () => {
      let a = unary();
      for (;;) {
        const k = peek();
        if (k && k.t === '*') { p++; a = ['*', a, unary()]; }
        else if (k && 'vk(!'.includes(k.t)) a = ['*', a, unary()];
        else return a;
      }
    };
    const unary = () => {
      if (peek() && peek().t === '!') { p++; return ['!', unary()]; }
      let a; const k = peek();
      if (!k || !'vk('.includes(k.t)) missing();
      p++;
      if (k.t === 'v') a = ['v', k.v]; else if (k.t === 'k') a = ['k', k.v];
      else { a = or(); if (!peek()) throw new InputError('A bracket is opened here but never closed.', k.at); if (peek().t !== ')') missing(); p++; }
      while (peek() && peek().t === "'") { p++; a = ['!', a]; }
      return a;
    };
    const tree = or();
    if (peek()) { if (peek().t === ')') throw new InputError('This closing bracket has no opening bracket.', peek().at); missing(); }
    return { tree, vars: [...new Set(toks.filter(t => t.t === 'v').map(t => t.v))].sort() };
  }
  function evalTree(e, env) {
    switch (e[0]) {
      case 'v': return env[e[1]]; case 'k': return e[1]; case '!': return 1 - evalTree(e[1], env);
      case '+': return evalTree(e[1], env) | evalTree(e[2], env);
      case '*': return evalTree(e[1], env) & evalTree(e[2], env);
      default: return evalTree(e[1], env) ^ evalTree(e[2], env);
    }
  }
  function exprTable(text, minVars, keep) {
    const { tree, vars } = parseExpr(text);
    if (vars.length > MAX) throw new InputError(`This app solves up to ${MAX} variables.`);
    // Letters that are already on the map keep their order and case.
    if (keep && vars.every(v => keep.some(k => k.toUpperCase() === v))) return { names: keep, n: keep.length, table: tableOf(tree, keep.map(k => k.toUpperCase())) };
    let names = vars.slice();
    // Letters from the usual A, B, C... run keep their usual places.
    const last = Math.max(-1, ...vars.map(v => LETTERS.indexOf(v)));
    if (vars.every(v => LETTERS.includes(v))) names = LETTERS.slice(0, Math.max(last + 1, 2, minVars || 0));
    for (const l of LETTERS) if (names.length < 2 && !names.includes(l)) names.push(l);
    names.sort();
    return { names, n: names.length, table: tableOf(tree, names) };
  }
  const tableOf = (tree, names) => range(1 << names.length).map(c =>
    evalTree(tree, Object.fromEntries(names.map((v, i) => [v, (c >> (names.length - 1 - i)) & 1]))));

  /* Letters and terms in a flat SOP answer, or null if it has brackets. */
  function sopCost(text) {
    const { tree } = parseExpr(text); let groups = 0, lits = 0, flat = true;
    const inTerm = e => { if (e[0] === '*') { inTerm(e[1]); inTerm(e[2]); } else if (e[0] === 'v' || (e[0] === '!' && e[1][0] === 'v')) lits++; else flat = false; };
    const top = e => { if (e[0] === '+') { top(e[1]); top(e[2]); } else { groups++; if (e[0] !== 'k') inTerm(e); } };
    top(tree);
    return flat ? { groups, letters: lits } : null;
  }

  /* The same for a product of sums, such as (A + B')(C + D). */
  function posCost(text) {
    const { tree } = parseExpr(text); let groups = 0, lits = 0, flat = true;
    const inSum = e => { if (e[0] === '+') { inSum(e[1]); inSum(e[2]); } else if (e[0] === 'v' || (e[0] === '!' && e[1][0] === 'v')) lits++; else flat = false; };
    const top = e => { if (e[0] === '*') { top(e[1]); top(e[2]); } else { groups++; if (e[0] !== 'k') inSum(e); } };
    top(tree); return flat ? { groups, letters: lits } : null;
  }

  /* ---------- Map layout ----------
     Works out which cell sits where. Settings only change this, never the solver. */
  function layout(n, opts) {
    opts = opts || {};
    let ord = range(n); if (opts.reverse) ord = ord.reverse();
    const big = ord.slice(0, Math.max(0, n - 4)), small = ord.slice(big.length);
    const split = small.length === 3 ? 1 : small.length / 2;
    let rowV = small.slice(0, split), colV = small.slice(split);
    if (opts.swap) [rowV, colV] = [colV, rowV];
    const axis = vars => (vars.length === 1 ? [0, 1] : GRAY).map(code => ({
      label: bin(code, vars.length), bits: vars.reduce((t, v, i) => t | ((code >> (vars.length - 1 - i)) & 1 ? bitOf(n, v) : 0), 0)
    }));
    const rows = axis(rowV), cols = axis(colV);
    const maps = range(1 << big.length).map(k => {
      const base = big.reduce((t, v, i) => t | ((k >> (big.length - 1 - i)) & 1 ? bitOf(n, v) : 0), 0);
      return { base, fixed: big.map((v, i) => [v, (k >> (big.length - 1 - i)) & 1]), cells: rows.map(r => cols.map(c => base | r.bits | c.bits)) };
    });
    return { rowV, colV, rows, cols, maps };
  }

  /* ---------- Verilog and VHDL ---------- */
  const VERILOG_WORDS = 'always and assign begin buf case casex casez default else end endcase endfunction endmodule for function if initial inout input integer module nand negedge nor not or output parameter posedge reg signed task tri wire while xnor xor logic bit byte int'.split(' ');
  const VHDL_WORDS = 'abs access after alias all and architecture array assert attribute begin block body buffer bus case component configuration constant disconnect downto else elsif end entity exit file for function generate generic group guarded if impure in inertial inout is label library linkage literal loop map mod nand new next nor not null of on open or others out package port postponed procedure process pure range record register reject rem report return rol ror select severity signal shared sla sll sra srl subtype then to transport type unaffected units until use variable wait when while with xnor xor'.split(' ');

  function nameProblem(name) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) return 'Start with a letter, then use letters, digits or _.';
    if (/__|_$/.test(name)) return 'VHDL does not allow a double _ or a _ at the end.';
    if (name.length > 40) return 'Keep it to 40 characters.';
    const l = name.toLowerCase();
    if (VERILOG_WORDS.includes(l) || VHDL_WORDS.includes(l)) return `"${name}" is a reserved word in Verilog or VHDL.`;
    return '';
  }
  const freeOutput = names => ['F', 'Y', 'Z', 'Q', 'OUT_F'].find(x => !names.some(v => v.toUpperCase() === x));

  /* p: {n, names, table, form, res, module, out}; style: flow | gates | table | bench */
  function hdl(lang, style, p) {
    const { n, names, table, form, res, module: mod, out } = p;
    const V = lang === 'verilog', cm = V ? '//' : '--', total = 1 << n;
    const NOT = V ? '~' : 'not ', AND = V ? ' & ' : ' and ', OR = V ? ' | ' : ' or ';
    const pos = form === 'pos', inner = pos ? OR : AND, outer = pos ? AND : OR;
    const constant = res.constant === null ? null : (pos ? 1 - res.constant : res.constant);
    const bit = b => V ? `1'b${b}` : `'${b}'`;
    const lits = g => term(g, n, names, form);
    const cells = v => range(total).filter(c => table[c] === v);
    const xs = cells(2);
    const head = [
      `${cm} ${out} = ${answerText(res, n, names, form)}   (${pos ? 'POS' : 'SOP'})`,
      `${cm} 1s: ${cells(1).join(', ') || 'none'}` + (xs.length ? `   Xs: ${xs.join(', ')}` : ''),
      `${cm} ${names[0]} is the highest bit of the cell number.`, ''
    ];
    const paren = l => { const s = l.map(x => (x.neg ? NOT : '') + x.name).join(inner); return l.length > 1 || (!V && l[0].neg) ? `(${s})` : s; };
    const vec = V ? `{${names.join(', ')}}` : names.join(' & ');

    if (V) {
      const open = (reg) => [`module ${mod} (`, `    input  wire ${names.join(', ')},`, `    output ${reg ? 'reg ' : 'wire'} ${out}`, ');', ''];
      if (style === 'flow') return [...head, ...open(), `    assign ${out} = ${constant !== null ? bit(constant) : res.best.map(g => paren(lits(g))).join(outer)};`, '', 'endmodule', ''].join('\n');
      if (style === 'table') {
        const L = [...head, ...open(true), '    always @(*) begin', `        case (${vec})`];
        // List the rarer value and let default handle the rest.
        const mainV = cells(1).length <= cells(0).length ? 1 : 0;
        cells(mainV).forEach(c => L.push(`            ${n}'b${bin(c, n)}: ${out} = 1'b${mainV};   // cell ${c}`));
        xs.forEach(c => L.push(`            ${n}'b${bin(c, n)}: ${out} = 1'bx;   // cell ${c}, don't care`));
        L.push(`            default: ${out} = 1'b${1 - mainV};`, '        endcase', '    end', '', 'endmodule', '');
        return L.join('\n');
      }
      if (style === 'gates') {
        const L = [...head, ...open()];
        if (constant !== null) return [...L, `    assign ${out} = ${bit(constant)};`, '', 'endmodule', ''].join('\n');
        const g = netlist(res.best, n, names, form, out);
        if (g.wires.length) L.push(`    wire ${g.wires.join(', ')};`, '');
        g.list.forEach((k, i) => L.push(`    ${(k.op + ' ').padEnd(5)}${('u' + (i + 1)).padEnd(4)}(${[k.out, ...k.in].join(', ')});`));
        return [...L, '', 'endmodule', ''].join('\n');
      }
      const exp = range(total).map(c => table[total - 1 - c] === 1 ? 1 : 0).join('');
      const care = range(total).map(c => table[total - 1 - c] === 2 ? 0 : 1).join('');
      return [
        `// Testbench: tries all ${total} input rows` + (xs.length ? " and skips the don't cares." : '.'), '`timescale 1ns/1ps', '',
        `module ${mod}_tb;`, '',
        `    reg  [${n - 1}:0] in;`, `    wire ${out}_dut;`, `    integer i, errors;`, '',
        `    // Bit i is the wanted output for cell i.`,
        `    localparam [${total - 1}:0] EXPECTED = ${total}'b${exp};`,
        `    localparam [${total - 1}:0] CARE     = ${total}'b${care};`, '',
        `    ${mod} dut (${names.map((v, i) => `.${v}(in[${n - 1 - i}])`).join(', ')}, .${out}(${out}_dut));`, '',
        '    initial begin', '        errors = 0;', `        for (i = 0; i < ${total}; i = i + 1) begin`, `            in = i[${n - 1}:0];`, '            #10;',
        `            if (CARE[i] && ${out}_dut !== EXPECTED[i]) begin`, '                errors = errors + 1;',
        `                $display("Cell %0d: got %b, wanted %b", i, ${out}_dut, EXPECTED[i]);`, '            end', '        end',
        `        if (errors == 0) $display("PASS: every row matches the K-map.");`, '        else $display("FAIL: %0d rows are wrong.", errors);', '        $finish;', '    end', '', 'endmodule', ''
      ].join('\n');
    }

    const lib = ['library ieee;', 'use ieee.std_logic_1164.all;', ''];
    const ent = [`entity ${mod} is`, '    port (', `        ${names.join(', ')} : in  std_logic;`, `        ${out} : out std_logic`, '    );', `end entity ${mod};`, ''];
    const arch = { flow: 'dataflow', gates: 'gates', table: 'behavioral' }[style];
    const wrap = (decl, body) => [...head, ...lib, ...ent, `architecture ${arch} of ${mod} is`, ...decl, 'begin', '', ...body, '', `end architecture ${arch};`, ''].join('\n');
    if (style === 'flow') return wrap([], [`    ${out} <= ${constant !== null ? bit(constant) : res.best.map(g => paren(lits(g))).join(outer)};`]);
    if (style === 'gates') {
      if (constant !== null) return wrap([], [`    ${out} <= ${bit(constant)};`]);
      const g = netlist(res.best, n, names, form, out);
      return wrap(g.wires.length ? [`    signal ${g.wires.join(', ')} : std_logic;`] : [], g.list.map(k =>
        `    ${k.out} <= ${k.op === 'not' ? 'not ' + k.in[0] : k.op === 'buf' ? k.in[0] : k.in.join(` ${k.op} `)};`));
    }
    if (style === 'table') {
      const mainV = cells(1).length <= cells(0).length ? 1 : 0;
      const L = ['    process (sel)', '    begin', '        case sel is'];
      cells(mainV).forEach(c => L.push(`            when "${bin(c, n)}" => ${out} <= '${mainV}';   -- cell ${c}`));
      xs.forEach(c => L.push(`            when "${bin(c, n)}" => ${out} <= '-';   -- cell ${c}, don't care`));
      L.push(`            when others => ${out} <= '${1 - mainV}';`, '        end case;', '    end process;');
      return wrap([`    signal sel : std_logic_vector(${n - 1} downto 0);`], [`    sel <= ${vec};`, '', ...L]);
    }
    const exp = table.map(v => v === 1 ? 1 : 0).join(''), care = table.map(v => v === 2 ? 0 : 1).join('');
    return [
      `-- Testbench: tries all ${total} input rows` + (xs.length ? " and skips the don't cares." : '.'), 'library ieee;', 'use ieee.std_logic_1164.all;', 'use ieee.numeric_std.all;', '',
      `entity ${mod}_tb is`, `end entity ${mod}_tb;`, '', `architecture sim of ${mod}_tb is`,
      `    signal stim : std_logic_vector(${n - 1} downto 0) := (others => '0');`, '    signal result : std_logic;',
      '    -- Position i is the wanted output for cell i.',
      `    constant EXPECTED : std_logic_vector(0 to ${total - 1}) := "${exp}";`, `    constant CARE     : std_logic_vector(0 to ${total - 1}) := "${care}";`,
      'begin', '', `    dut : entity work.${mod}`, `        port map (${names.map((v, i) => `${v} => stim(${n - 1 - i})`).join(', ')}, ${out} => result);`, '',
      '    process', '        variable errors : natural := 0;', '    begin', `        for i in 0 to ${total - 1} loop`,
      `            stim <= std_logic_vector(to_unsigned(i, ${n}));`, '            wait for 10 ns;', "            if CARE(i) = '1' and result /= EXPECTED(i) then", '                errors := errors + 1;',
      '                report "Cell " & integer\'image(i) & " is wrong" severity error;', '            end if;', '        end loop;',
      '        if errors = 0 then', '            report "PASS: every row matches the K-map.";', '        else', '            report "FAIL: " & integer\'image(errors) & " rows are wrong." severity error;', '        end if;', '        wait;', '    end process;', '', 'end architecture sim;', ''
    ].join('\n');
  }

  function netlist(groups, n, names, form, out) {
    const taken = new Set([...names, out].map(s => s.toLowerCase()));
    const fresh = s => { while (taken.has(s.toLowerCase())) s += 'x'; taken.add(s.toLowerCase()); return s; };
    const list = [], wires = [], inv = {}, pos = form === 'pos';
    const T = groups.map(g => term(g, n, names, form));
    names.forEach((v, i) => { if (T.some(t => t.some(x => x.v === i && x.neg))) inv[i] = fresh(v + '_n'); });
    const single = groups.length === 1;
    Object.entries(inv).forEach(([i, w]) => { wires.push(w); list.push({ op: 'not', out: w, in: [names[i]] }); });
    const outs = T.map((t, i) => {
      const ins = t.map(x => x.neg ? inv[x.v] : x.name);
      if (ins.length === 1 && !single) return ins[0];
      const w = single ? out : fresh('t' + (i + 1));
      if (!single) wires.push(w);
      list.push({ op: ins.length === 1 ? 'buf' : pos ? 'or' : 'and', out: w, in: ins });
      return w;
    });
    if (!single) list.push({ op: pos ? 'and' : 'or', out, in: outs });
    return { wires, list };
  }

  /* ---------- Repeatable random maps ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function randomTable(n, rand, pOne, pX) {
    pOne = pOne === undefined ? 0.45 : pOne; pX = pX || 0;
    return range(1 << n).map(() => { const r = rand(); return r < pX ? 2 : r < pX + pOne * (1 - pX) ? 1 : 0; });
  }
  const pick = (table, v) => range(table.length).filter(c => table[c] === v);
  const solveTable = (table, n, form) => solve(pick(table, form === 'pos' ? 0 : 1), pick(table, 2), n);

  const API = { LETTERS, GRAY, bin, range, pop, bitOf, inCube, cubeCells, cubeKey, letters, cellsToCube, primes, solve, solveTable, costOf, term, termText, answerText, gates, plainGates, check, InputError, parseVars, moreVars, parseList, listTable, parseExpr, evalTree, exprTable, tableOf, sopCost, posCost, qm, pattern, layout, nameProblem, freeOutput, hdl, rng, randomTable, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.KM = API;
})(typeof self !== 'undefined' ? self : this);
