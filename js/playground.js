/* Hands-on activities for the Courses modules: switches, gates, maps to fill in and circuits to clock. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && !!module.exports;
  const K = node ? require('./core.js') : root.KM;

  /* ---------- What the circuits do ---------- */
  const GATES = { NOT: a => a ^ 1, AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => (a & b) ^ 1, NOR: (a, b) => (a | b) ^ 1, XOR: (a, b) => a ^ b, XNOR: (a, b) => a ^ b ^ 1 };
  const gray = n => n ^ (n >> 1);
  /* The next Q of a flip-flop at a clock edge, or null where the inputs are not allowed. */
  const next = (kind, x, y, q) => kind === 'D' ? x : kind === 'T' ? q ^ x : kind === 'SR' ? (x && y ? null : x ? 1 : y ? 0 : q) : x && y ? q ^ 1 : x ? 1 : y ? 0 : q;
  const step = (kind, bits, feed) => kind === 'up' || kind === 'down' ? K.bin((parseInt(bits, 2) + (kind === 'up' ? 1 : 15)) % 16, 4) : feed + bits.slice(0, -1);
  const adder = (a, b, c) => ({ sum: a ^ b ^ c, carry: (a & b) | (c & (a ^ b)) });

  /* ---------- The pieces of a page ---------- */
  const sw = (id, on, label) => `<button type="button" class="sw" data-p="${id}" aria-pressed="${!!on}"><span>${label}</span><b>${on ? 1 : 0}</b></button>`;
  const lamp = (on, label) => `<span class="plamp${on ? ' on' : ''}"><i></i>${label} = <b>${on === null ? '?' : on ? 1 : 0}</b></span>`;
  const pick = (id, all, now) => `<div class="seg" role="group">${all.map(x => `<button type="button" data-p="${id}:${x}" aria-pressed="${x === now}">${x}</button>`).join('')}</div>`;
  const row = (...x) => `<div class="prow">${x.join('')}</div>`;
  const note = t => `<p class="small">${t}</p>`;

  /* ---------- The activities. Each keeps its own state, draws itself and answers a tap. ---------- */
  function numbers(width) {
    const bits = Array(width).fill(0);
    return {
      title: 'make a number with switches',
      tap: id => { bits[+id] ^= 1; },
      html: () => { const s = bits.join(''), v = parseInt(s, 2); return row(...bits.map((b, i) => sw(i, b, 2 ** (width - 1 - i)))) + row(`<span class="big">Binary <code>${s}</code> is <b>${v}</b></span>`) + (width > 4 ? note(`In hexadecimal: <code>${v.toString(16).toUpperCase().padStart(2, '0')}</code>. In octal: <code>${v.toString(8)}</code>.`) : note('Each switch is worth the number written on it. Add the ones that are on.')); }
    };
  }
  function gates(names) {
    let gate = names[0], a = 0, b = 0;
    return {
      title: 'test a gate',
      tap: id => { if (id.startsWith('g:')) gate = id.slice(2); else if (id === 'a') a ^= 1; else b ^= 1; },
      html: () => { const one = gate === 'NOT', f = GATES[gate], rows = one ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
        return pick('g', names, gate) + row(sw('a', a, 'A'), one ? '' : sw('b', b, 'B'), lamp(f(a, b), 'Output'))
          + `<table><thead><tr><th>A</th>${one ? '' : '<th>B</th>'}<th>Output</th></tr></thead><tbody>${rows.map(r => `<tr${r[0] === a && (one || r[1] === b) ? ' class="hl"' : ''}>${r.map(x => `<td>${x}</td>`).join('')}<td><b>${f(...r)}</b></td></tr>`).join('')}</tbody></table>`; }
    };
  }
  function terms() {
    const v = [0, 0, 0];
    return {
      title: 'choose a row, see its minterm and maxterm',
      tap: id => { v[+id] ^= 1; },
      html: () => { const m = parseInt(v.join(''), 2), N = ['A', 'B', 'C'];
        return row(...v.map((x, i) => sw(i, x, N[i]))) + row(`<span class="big">Row ${m}</span>`) + row(`<span>Minterm m${m} = <code>${N.map((n, i) => n + (v[i] ? '' : "'")).join('')}</code>, which is 1 only in this row.</span>`) + row(`<span>Maxterm M${m} = <code>(${N.map((n, i) => n + (v[i] ? "'" : '')).join(' + ')})</code>, which is 0 only in this row.</span>`); }
    };
  }
  function grays() {
    let at = 0;
    return {
      title: 'walk through the Gray code',
      tap: id => { at = (at + +id + 16) % 16; },
      html: () => { const now = K.bin(gray(at), 4), before = K.bin(gray((at + 15) % 16), 4);
        return row(`<button type="button" class="btn" data-p="-1">◀ Back</button>`, `<button type="button" class="btn main" data-p="1">Next ▶</button>`) + row(`<span class="big">Position ${at}: binary <code>${K.bin(at, 4)}</code>, Gray <code class="gray">${now.split('').map((c, i) => c !== before[i] ? `<mark>${c}</mark>` : c).join('')}</code></span>`) + note('The marked digit is the only one that changed from the step before.'); }
    };
  }
  /* A map to fill in. Tapping a cell goes round 0, 1 and, if allowed, X. */
  function kmap(n, opts = {}) {
    const table = Array(1 << n).fill(0), kinds = opts.x ? 3 : 2; let form = 'sop';
    return {
      title: opts.primes ? 'choose the 1s and see the prime implicants' : `fill a ${n}-variable map and see the groups`,
      cell: c => { table[c] = (table[c] + 1) % kinds; },
      tap: id => { if (id === 'clear') table.fill(0); else form = id.slice(2) === 'POS' ? 'pos' : 'sop'; },
      html: () => {
        const res = K.solveTable(table, n, form), names = K.LETTERS;
        const groups = res.constant === null ? res.best.map((g, i) => ({ cells: K.cubeCells(g, n), color: i })) : [];
        const answer = K.answerText(res, n, names, form);
        const primes = opts.primes && res.constant === null ? `<ul>${res.primes.map(g => `<li><code>${K.termText(g, n, names, form)}</code> covers ${K.cubeCells(g, n).join(', ')}${res.essential.some(e => e.care === g.care && e.val === g.val) ? ' <b>★ must have</b>' : ''}</li>`).join('')}</ul>` : '';
        return pick('f', ['SOP', 'POS'], form.toUpperCase()) + `<div class="pmap">${root.KD.flatMap({ n, table, groups, tap: true })}</div>` + row(`<span class="big">Y = <code>${answer}</code></span>`, '<button type="button" class="btn" data-p="clear">Clear</button>') + primes
          + note(`Tap a cell to change it: 0, 1${opts.x ? ', then X (don’t care)' : ''}.${form === 'pos' ? ' For POS the zeros are grouped.' : ''}`);
      }
    };
  }
  function adding() {
    const v = { a: 0, b: 0, c: 0, s1: 0, s0: 0, i0: 1, i1: 0, i2: 1, i3: 0 };
    return {
      title: 'a full adder and a 4 to 1 multiplexer',
      tap: id => { v[id] ^= 1; },
      html: () => { const r = adder(v.a, v.b, v.c), sel = v.s1 * 2 + v.s0;
        return '<h4>Full adder</h4>' + row(sw('a', v.a, 'A'), sw('b', v.b, 'B'), sw('c', v.c, 'Carry in'), lamp(r.sum, 'Sum'), lamp(r.carry, 'Carry')) + note(`${v.a} + ${v.b} + ${v.c} = ${v.a + v.b + v.c}, which is <code>${r.carry}${r.sum}</code> in binary.`)
          + '<h4>Multiplexer</h4>' + row(...[0, 1, 2, 3].map(i => sw(`i${i}`, v[`i${i}`], `I${i}`))) + row(sw('s1', v.s1, 'S1'), sw('s0', v.s0, 'S0'), lamp(v[`i${sel}`], 'Y')) + note(`The select switches read ${sel}, so the output copies I${sel}.`); }
    };
  }
  function flipflop() {
    let kind = 'SR', x = 0, y = 0, q = 0, said = 'Set the inputs, then give a clock edge.';
    return {
      title: 'clock a flip-flop',
      tap: id => {
        if (id.startsWith('k:')) { kind = id.slice(2); x = y = q = 0; said = 'Set the inputs, then give a clock edge.'; } else if (id === 'x') x ^= 1; else if (id === 'y') y ^= 1;
        else { const n = next(kind, x, y, q); said = n === null ? 'S = 1 and R = 1 together is not allowed for an SR flip-flop. Q cannot be trusted.' : n === q ? `Clock edge: Q stays ${q}.` : `Clock edge: Q changes from ${q} to ${n}.`; if (n !== null) q = n; }
      },
      html: () => pick('k', ['SR', 'D', 'JK', 'T'], kind) + row(sw('x', x, { SR: 'S', D: 'D', JK: 'J', T: 'T' }[kind]), kind === 'SR' || kind === 'JK' ? sw('y', y, kind === 'SR' ? 'R' : 'K') : '', '<button type="button" class="btn main" data-p="clock">Clock edge</button>', lamp(q, 'Q'), lamp(q ^ 1, 'Q’')) + note(said)
    };
  }
  function register() {
    let kind = 'up', bits = '0000', feed = 1;
    return {
      title: 'clock a counter or a shift register',
      tap: id => { if (id.startsWith('k:')) { kind = { 'Count up': 'up', 'Count down': 'down', Shift: 'shift' }[id.slice(2)]; bits = '0000'; } else if (id === 'feed') feed ^= 1; else bits = step(kind, bits, feed); },
      html: () => pick('k', ['Count up', 'Count down', 'Shift'], { up: 'Count up', down: 'Count down', shift: 'Shift' }[kind]) + row(kind === 'shift' ? sw('feed', feed, 'Input') : '', '<button type="button" class="btn main" data-p="clock">Clock edge</button>')
        + row(...bits.split('').map((b, i) => lamp(+b, `Q${3 - i}`))) + note(kind === 'shift' ? 'At each edge every bit moves one place, and the input comes in on the left.' : `The four flip-flops hold <code>${bits}</code>, the number ${parseInt(bits, 2)}.`)
    };
  }

  const MAKE = {
    1: () => numbers(4), 2: () => gates(['AND', 'OR', 'NOT']), 3: terms, 4: grays, 5: () => kmap(2), 6: () => kmap(3), 7: () => kmap(4), 8: () => kmap(4, { x: true }), 9: () => kmap(5),
    10: () => kmap(4, { primes: true }), 11: () => numbers(8), 12: () => gates(['NAND', 'NOR', 'XOR', 'XNOR', 'AND', 'OR', 'NOT']), 13: adding, 14: flipflop, 15: register
  };
  function mount(host, n) {
    if (!MAKE[n]) return;
    const p = MAKE[n]();
    const draw = focus => {
      host.innerHTML = `<section class="cplay"><h3>${root.KClass ? root.KClass.mate(focus ? 'jump' : '') : ''}Try it yourself: ${p.title}</h3>${p.html()}</section>`;
      const f = focus && host.querySelector(focus); if (f) f.focus({ preventScroll: true });
    };
    host.onclick = e => {
      const c = e.target.closest('[data-cell]'), b = e.target.closest('[data-p]');
      if (c && p.cell) { p.cell(+c.dataset.cell); draw(`[data-cell="${c.dataset.cell}"]`); } else if (b) { p.tap(b.dataset.p); draw(`[data-p="${b.dataset.p}"]`); }
    };
    host.onkeydown = e => { const c = e.target.closest('[data-cell]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.dispatchEvent(new root.MouseEvent('click', { bubbles: true })); } };
    draw();
  }

  const api = { mount, MAKE, GATES, gray, next, step, adder }; root.KPlay = api; if (node) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
