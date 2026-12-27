/* The teaching side without any screens: skills, questions, scores, reviews,
   practice problems, exam marking and the daily puzzle. */
(function (root) {
  'use strict';
  const K = root.KM || require('./core.js');
  const N = K.LETTERS, range = K.range;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const code = s => `<code>${esc(s)}</code>`;

  /* ---------- Skills ---------- */
  const SKILLS = [
    { id: 'binary', name: 'Binary digits', on: [], secs: 20 },
    { id: 'logic', name: 'Logic and truth tables', on: ['binary'], secs: 25 },
    { id: 'minterms', name: 'Minterms and maxterms', on: ['logic'], secs: 25 },
    { id: 'gray', name: 'Gray code', on: ['binary'], secs: 20 },
    { id: 'map2', name: '2-variable maps', on: ['minterms', 'gray'], secs: 30, n: 2 },
    { id: 'map3', name: '3-variable maps', on: ['map2'], secs: 45, n: 3 },
    { id: 'map4', name: '4-variable maps', on: ['map3'], secs: 60, n: 4 },
    { id: 'dontcare', name: "Don't cares", on: ['map4'], secs: 60, n: 4 },
    { id: 'map5', name: '5-variable maps', on: ['dontcare'], secs: 90, n: 5 },
    { id: 'map6', name: '6-variable maps', on: ['map5'], secs: 120, n: 6 },
    { id: 'qdash', name: 'Rows and dashes', on: ['minterms'], secs: 30, track: 'qm' },
    { id: 'qcomb', name: 'Joining rows', on: ['qdash'], secs: 35, track: 'qm' },
    { id: 'qsop', name: "QM without don't cares", on: ['qcomb'], secs: 150, track: 'qm' },
    { id: 'qdc', name: "QM with don't cares", on: ['qsop'], secs: 150, track: 'qm' },
    { id: 'qpos', name: 'QM for POS', on: ['qsop'], secs: 150, track: 'qm' }
  ];
  const track = t => SKILLS.filter(s => (s.track === 'qm') === (t === 'qm'));
  const skill = id => SKILLS.find(s => s.id === id);
  const allBelow = id => { const out = new Set(), go = i => skill(i).on.forEach(p => { if (!out.has(p)) { out.add(p); go(p); } }); go(id); return SKILLS.map(s => s.id).filter(s => out.has(s)); };

  /* ---------- Lessons ----------
     Each topic is a few short steps: one idea, with something to look at or play with.
     v is the picture. For maps, `show` lists the groups drawn, `dots` one dotted group,
     `hl` the group to explain, and `near` a cell whose neighbours light up. */
  const EX = { n: 4, ones: '0,2,5,7,8,10,13,14', xs: '3,11,15' }, FIVE = { n: 5, ones: '5,7,13,15,21,23,29,31' }, SIX = { n: 6, ones: '5,7,21,23,37,39,53,55' };
  const map = (m, o) => Object.assign({ k: 'map', xs: '' }, m, o);
  const LESSONS = {
    binary: { tag: 'Each digit is worth double the one to its right.', steps: [
      ['A bit is a 0 or a 1', 'Computers count with only two digits. Tap the bits to switch them on and off.', { k: 'bits', bits: '0101', flip: true }],
      ['Each place is worth double', 'From the right, the places are worth 1, 2, 4 and 8. Tap a bit and watch the total change.', { k: 'bits', bits: '0110', flip: true, sum: true }],
      ['To read a number, add the 1s', '`1011` has a 1 in the 8, 2 and 1 places. 8 + 2 + 1 = 11. Places with a 0 add nothing.', { k: 'bits', bits: '1011', sum: true }],
      ['To write a number, start big', 'For 13: 8 fits, and 5 is left. 4 fits, and 1 is left. 2 does not fit, so write 0. 1 fits. The answer is `1101`.', { k: 'bits', bits: '1101', sum: true }]] },
    logic: { tag: 'Three small rules build every circuit.', steps: [
      ['NOT flips a value', "If A is 1, then A' is 0. The ' mark means NOT. Tap the switch.", { k: 'gate', op: 'NOT' }],
      ['AND needs every input to be 1', 'It is written `AB`. Think of two switches in a row: the light works only if both are on.', { k: 'gate', op: 'AND' }],
      ['OR needs at least one 1', 'It is written `A + B`. Think of two switches side by side: either one turns on the light.', { k: 'gate', op: 'OR' }],
      ['A truth table lists every case', 'Three inputs give 8 rows. The last column is the output for that row.', { k: 'truth', expr: 'AB + C', n: 3 }],
      ["Work in order: ' then AND, then OR", "For `A'B + C` with A = 0, B = 1, C = 0: A' is 1, then A'B is 1, then 1 + 0 is 1.", { k: 'truth', expr: "A'B + C", n: 3, hide: -1, mark: 2 }]] },
    minterms: { tag: 'Every row of a truth table has a cell number.', steps: [
      ['Every row has a number', 'Read the inputs as a binary number. `101` is 5, so that row is cell 5. Tap the switches.', { k: 'cell', bits: '101' }],
      ['A minterm describes one row', "Write every letter, and put a ' on each one that is 0. Row `101` gives `AB'C`.", { k: 'cell', bits: '101', min: true }],
      ['A maxterm is the opposite', "Join the letters with +, and put the ' on each one that is 1. Row `101` gives `A' + B + C'`.", { k: 'cell', bits: '101', max: true }],
      ['A list of cells is the whole question', '`Σm(1,3,5)` means the output is 1 in cells 1, 3 and 5, and 0 everywhere else.', map({ n: 3, ones: '1,3,5' })]] },
    gray: { tag: 'Neighbours differ in exactly one bit.', steps: [
      ['Normal counting can change two bits', 'From `01` to `10`, both bits change at once.', { k: 'codes', list: ['00', '01', '10', '11'] }],
      ['Gray code changes one bit at a time', 'Swap the last two: `00, 01, 11, 10`. K-map rows and columns use this order.', { k: 'codes', list: ['00', '01', '11', '10'] }],
      ['The end meets the start', 'From `10` back to `00` is one bit too. So the order is really a loop.', { k: 'codes', list: ['00', '01', '11', '10'], loop: true }],
      ['That is why the edges touch', 'Press Tube. The left and right columns meet, because their labels differ by one bit.', { k: 'fold', n: 3, t: 1 }]] },
    map2: { tag: 'Group neighbouring 1s and a letter disappears.', steps: [
      ['A K-map is a truth table in a square', 'Each cell is one row. The row label gives A and the column label gives B. Cell 2 is A = 1, B = 0.', map({ n: 2, ones: '1,3' })],
      ['Cells that share a side are neighbours', 'Neighbours differ in one letter. Tap any cell to light up its neighbours.', map({ n: 2, ones: '1,3' }, { near: 1 })],
      ['Look for 1s side by side', 'Cells 1 and 3 are both 1 and share a side, so they can form a group.', map({ n: 2, ones: '1,3' }, { dots: 'B' })],
      ['The letter that changes drops out', '', map({ n: 2, ones: '1,3' }, { show: ['B'], hl: 0 })],
      ['The rules for groups', 'Groups have 1, 2 or 4 cells, and never cover a 0. They may overlap. Here two groups give `A + B`.', map({ n: 2, ones: '1,2,3' }, { show: ['A', 'B'] })]] },
    map3: { tag: 'The left and right edges touch.', steps: [
      ['Three letters need eight cells', 'A is on the side, and BC is along the top in Gray code order. That is why 3 comes before 2.', map({ n: 3, ones: '0,2,4,6' })],
      ['Edge cells are neighbours too', 'Cell 0 has three neighbours: 1, 4 and also 2 on the far side. Tap other cells to see theirs.', map({ n: 3, ones: '0,2,4,6' }, { near: 0 })],
      ['See the edges meet', 'Press Tube. The map rolls up, and cells 0 and 2 end up side by side.', { k: 'fold', n: 3, t: 1 }],
      ['So a group can wrap around', '', map({ n: 3, ones: '0,2,4,6' }, { show: ["C'"], hl: 0 })],
      ['Put it together', "Cells 0, 2, 4 and 6 give `C'`. Cell 7 joins 6 and gives `AB`. The answer is `C' + AB`.", map({ n: 3, ones: '0,2,4,6,7' }, { show: ["C'", 'AB'] })]] },
    map4: { tag: 'All four edges touch, so the corners are one group.', steps: [
      ['Four letters make a 4 by 4 map', 'AB is down the side and CD is along the top, both in Gray code order.', map(EX, { xs: '', ones: '0,2,5,7,8,10,13,15' })],
      ['The four corners are one group', '', map({ n: 4, ones: '0,2,5,7,8,10,13,15' }, { show: ["B'D'"], hl: 0 })],
      ['Always make groups as big as you can', "Cells 5 and 7 alone give `A'BD`. Add 13 and 15, and one more letter goes: `BD`.", map({ n: 4, ones: '0,2,5,7,8,10,13,15' }, { show: ["A'BD"], dots: 'BD' })],
      ['Start with a 1 that has only one choice', 'Cell 6 can only join cell 14. That group must be in the answer, so draw it first.', map({ n: 4, ones: '6,8,9,12,13,14' }, { dots: "BCD'" })],
      ['Then cover what is left', "Cells 8, 9, 12 and 13 make one group of four: `AC'`.", map({ n: 4, ones: '6,8,9,12,13,14' }, { show: ["BCD'"], dots: "AC'" })],
      ['Join the terms with +', "Every 1 is covered with as few groups as possible. F = `AC' + BCD'`.", map({ n: 4, ones: '6,8,9,12,13,14' }, { show: ["AC'", "BCD'"] })]] },
    dontcare: { tag: 'Use an X only when it makes a group bigger.', steps: [
      ['X means the output does not matter', 'Some inputs never happen. You may treat each X as a 0 or as a 1, whichever helps.', map(EX)],
      ['An X can make a group bigger', 'Without the Xs, cells 10 and 14 make a group of 2. Count 11 and 15 as 1, and it becomes a group of 4.', map(EX, { show: ["ACD'"], dots: 'AC' })],
      ['A bigger group is a shorter term', '', map(EX, { show: ['AC'], hl: 0 })],
      ['You never have to cover an X', "The X in cell 3 is left alone, because no group needs it. F = `AC + BD + B'D'`.", map(EX, { show: ['AC', 'BD', "B'D'"] })]] },
    map5: { tag: 'The same place on both maps is a neighbour.', steps: [
      ['Five letters need two maps', 'One map is for A = 0 and the other for A = 1. The rest of the labels are the same.', map(FIVE)],
      ['The same place is a neighbour', 'Tap a cell. Its fifth neighbour lights up in the same place on the other map.', map(FIVE, { near: 5 })],
      ['A group can cover both maps', 'The same four cells are 1 on both maps. Press Stack layers to see one sit above the other.', map(FIVE, { show: ['CE'] })],
      ['Then A drops out', '', map(FIVE, { show: ['CE'], hl: 0 })]] },
    map6: { tag: 'Four maps, joined like a small K-map of their own.', steps: [
      ['Six letters need four maps', 'There is one map for each value of A and B.', map(SIX)],
      ['Six neighbours for every cell', 'Tap a cell. It has four neighbours on its own map and two on other maps.', map(SIX, { near: 5 })],
      ['Diagonal maps never join', 'Between diagonal maps both A and B change. Groups cover 1, 2 or 4 maps, with the same cells in each.', map({ n: 6, ones: '5,7,21,23' }, { show: ["A'C'DF"] })],
      ['Four maps, two letters gone', '', map(SIX, { show: ["C'DF"], hl: 0 })]] }
  };
  Object.assign(LESSONS, {
    qdash: { tag: 'QM does the K-map\'s job with lists instead of a picture.', steps: [
      ['The same groups, without a picture', 'The Quine-McCluskey (QM) method uses lists of binary numbers. It works for any number of variables, and it never misses a group.', { k: 'qm', n: 4, ones: '0,2,5,7,8,10,13,15', step: 'group' }],
      ['Two rows can join if one bit differs', '`0000` and `0010` differ in one bit, so they are neighbours. `0010` and `0101` differ in three, so they are not.', { k: 'codes', list: ['0000', '0010', '0101'] }],
      ['A dash means the letter dropped out', "Tap a place to change it. `00-0` covers cells 0 and 2, so C is gone: `A'B'D'`.", { k: 'dash', bits: '00-0' }],
      ['More dashes, bigger groups', 'One dash covers 2 cells, two dashes cover 4, and three dashes cover 8.', { k: 'dash', bits: '-0-0' }]] },
    qcomb: { tag: 'Join rows until nothing more joins.', steps: [
      ['Sort by the number of 1s', 'Two rows can only join if they are in neighbouring groups, so sorting saves a lot of checking.', { k: 'qm', n: 4, ones: '0,2,5,7,8,10,13,15', step: 'group' }],
      ['Join pairs and tick them', '0 and 2 give `00-0`. Tick both, because they are now inside a bigger group. Tap a pair to see its two rows.', { k: 'qm', n: 4, ones: '0,2,5,7,8,10,13,15', step: 'col1' }],
      ['Then join pairs into fours', 'The dashes must be in the same place, and one other bit must differ.', { k: 'qm', n: 4, ones: '0,2,5,7,8,10,13,15', step: 'col2' }],
      ['No tick means prime implicant', 'A row that never joined cannot grow. Those rows, marked P, go on to the chart.', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'col2' }]] },
    qsop: { tag: 'The whole method, from the question to the answer.', steps: [
      ['The question', 'F(A,B,C,D) = `Σm(6,8,9,12,13,14)`. Write each cell in binary and sort by the number of 1s.', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'group' }],
      ['Join pairs', '', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'col1', say: 1 }],
      ['Join fours', 'Two pairs never join: `-110` and `11-0`. They are prime implicants too.', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'col2' }],
      ['Draw the chart', 'Columns 8, 9 and 13 have one ×, and so does column 6. Their rows are essential.', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'chart' }],
      ['Write the answer', 'The two essential rows already cover every column, so the third row is not needed.', { k: 'qm', n: 4, ones: '6,8,9,12,13,14', step: 'answer' }],
      ['When no row is essential', "Here every column has two ×. Petrick's method lists the choices and takes the shortest.", { k: 'qm', n: 3, ones: '0,1,2,5,6,7', step: 'answer' }]] },
    qdc: { tag: 'Xs help you join, but never need covering.', steps: [
      ['Put the Xs in the first list', 'F = `Σm(0,2,5,7,8,10,13,14) + d(3,11,15)`. The Xs join the list, marked X.', map(EX, { k: 'qm', step: 'group' })],
      ['Join as usual', 'Treat an X like any other row. It can make a pair or a four that was not possible before.', map(EX, { k: 'qm', step: 'col1' })],
      ['Bigger groups appear', '10, 11, 14 and 15 join into `1-1-`. Without the Xs, only 10 and 14 would join.', map(EX, { k: 'qm', step: 'col2' })],
      ['Leave the Xs out of the chart', 'Only the 1s get a column. 3, 11 and 15 have none.', map(EX, { k: 'qm', step: 'chart' })],
      ['Write the answer', "It is the same answer that the K-map gives: `AC + BD + B'D'`.", map(EX, { k: 'qm', step: 'answer' })]] },
    qpos: { tag: 'Do the same work on the 0s, then read it the opposite way.', steps: [
      ['For POS, list the 0s', 'The 0s of the same question are cells 1, 4, 6, 9 and 12. The Xs join in as before.', map(EX, { k: 'qm', form: 'pos', step: 'group' })],
      ['Join them in the same way', 'Nothing changes here: one bit different, put a dash, tick both.', map(EX, { k: 'qm', form: 'pos', step: 'col2' })],
      ['Read each row the opposite way', "Tap the places. For POS, 0 is the plain letter and 1 gets the ' mark: `-0-1` gives `B + D'`.", { k: 'dash', bits: '-0-1', pos: true }],
      ['The chart covers the 0s', 'Each column is a 0 that needs covering.', map(EX, { k: 'qm', form: 'pos', step: 'chart' })],
      ['Multiply the sums', "F = `(B + D')(A + B' + D)(B' + C + D)`. Each bracket is one row.", map(EX, { k: 'qm', form: 'pos', step: 'answer' })]] }
  });
  /* "BD" on a 4-variable map becomes the group of its cells. */
  function groupOf(term, n) { const f = K.tableOf(K.parseExpr(term).tree, N.slice(0, n)); return range(1 << n).filter(c => f[c]); }

  /* ---------- Small helpers ---------- */
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const one = (r, list) => list[int(r, 0, list.length - 1)];
  const mix = (r, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cubeAt = (r, n, free) => { const vs = mix(r, range(n)).slice(0, free); let care = (1 << n) - 1; vs.forEach(v => { care &= ~K.bitOf(n, v); }); return { care, val: int(r, 0, (1 << n) - 1) & care }; };
  const choice = (r, right, wrong) => mix(r, [Object.assign({ ok: true }, right), ...wrong.filter((w, i, a) => w.t !== right.t && a.findIndex(q => q.t === w.t) === i).slice(0, 3)]);
  const opt = (t, why) => ({ t, why });

  /* ---------- Random maps with a purpose ---------- */
  const SAVED = () => K.listTable('0,2,5,7,8,10,13,14', '3,11,15', 4, 1);
  /* Joins a few random groups, so the map has something worth finding. */
  function builtMap(r, n, xs) {
    const t = Array(1 << n).fill(0), count = n <= 2 ? int(r, 1, 2) : int(r, 2, 3);
    for (let i = 0; i < count; i++) K.cubeCells(cubeAt(r, n, Math.min(n - 1, int(r, n > 4 ? n - 3 : n > 2 ? 1 : 0, n > 4 ? n - 1 : n > 3 ? 2 : n - 1))), n).forEach(c => { t[c] = 1; });
    if (n > 2 && r() < .45) t[int(r, 0, t.length - 1)] = 1;
    if (xs) for (let i = 0, k = int(r, 2, 4); i < k; i++) t[int(r, 0, t.length - 1)] = 2;
    return t;
  }
  const spans = (g, n) => n > 4 && [0, 1].slice(0, n - 4).some(v => !(g.care & K.bitOf(n, v)));
  const wraps = (g, n) => {
    if (n < 3) return false; const L = K.layout(n), m = L.maps.find(q => (q.base & g.care & ~15) === (g.val & ~15)) || L.maps[0]; const rs = new Set(), cs = new Set();
    m.cells.forEach((row, i) => row.forEach((c, k) => { if (K.inCube(g, c)) { rs.add(i); cs.add(k); } }));
    const w = (s, size) => size === 4 && s.has(0) && s.has(3) && s.size === 2; return w(rs, L.rows.length) || w(cs, L.cols.length);
  };
  function findMap(r, n, xs, want) {
    for (let i = 0; i < 500; i++) {
      const table = builtMap(r, n, xs), res = K.solveTable(table, n, 'sop');
      if (res.constant !== null || res.best.length > 4 || (n > 2 && res.best.length < 2)) continue;
      if (!want || want(res, table)) return { n, table, res };
    }
    const table = SAVED(); return { n: 4, table, res: K.solveTable(table, 4, 'sop') };
  }
  const usesX = (res, t) => {
    if (!res.best.some(g => K.cubeCells(g, 4).some(c => t[c] === 2))) return false;
    const plain = K.solve(K.pick(t, 1), [], 4); const a = K.costOf(plain.best), b = K.costOf(res.best); return a.groups * 100 + a.letters > b.groups * 100 + b.letters;
  };
  function mapFor(r, id) {
    const s = skill(id), n = s.n;
    const want = { map3: q => r() < .5 || q.best.some(g => wraps(g, 3)), map4: q => q.best.some(g => K.letters(g) <= 2), dontcare: usesX, map5: q => q.best.some(g => spans(g, 5)), map6: q => q.best.some(g => spans(g, 6)) }[id];
    return findMap(r, n, id === 'dontcare', want);
  }
  const cellsOf = (g, n) => K.cubeCells(g, n);
  const asGroups = (list, n) => list.map(g => ({ cells: cellsOf(g, n) }));

  /* ---------- Hint for a map ----------
     The next group to draw. It follows the shortest answer that is closest to what is already there. */
  function nextHint(res, n, have) {
    const key = c => c.slice().sort((a, b) => a - b).join(), done = new Set((have || []).map(key));
    const lists = res.answers.map(a => a.map(g => cellsOf(g, n))), hits = a => a.filter(c => done.has(key(c))).length;
    const best = lists.reduce((x, y) => hits(y) > hits(x) ? y : x); return best.find(c => !done.has(key(c))) || null;
  }

  /* ---------- Questions ----------
     kind: choice | text | draw. Every question carries its level, normal time and explanation. */
  const GEN = {
    binary(r, lv) {
      const v = int(r, 3, 15), b = K.bin(v, 4), on = [8, 4, 2, 1].filter(p => v & p);
      if (lv === 1) { const p = one(r, on); return { ask: `${code(b)} is ${v}. Why does it include ${p}?`, fig: { kind: 'places', bits: b, sum: true }, options: choice(r, { t: `The ${p}s place holds a 1` }, [opt(`The number has ${p} digits`, 'The number always has 4 digits here.'), opt(`The ${p}s place holds a 0`, 'A place with 0 adds nothing.'), opt('Every place is always added', 'Only places with a 1 are added.')]), tell: `The places are 8, 4, 2 and 1. Add those that hold a 1: ${on.join(' + ')} = ${v}.` }; }
      if (lv === 2) { const p = one(r, on), rest = on.filter(q => q !== p); return { kind: 'text', num: true, ask: `Fill the gap: ${code(b)} = ${[...rest, '?'].join(' + ')}`, fig: { kind: 'places', bits: b }, answer: String(p), tell: `${on.join(' + ')} = ${v}, so the gap is ${p}.` }; }
      if (r() < .6) return { kind: 'text', num: true, ask: `What is ${code(b)} in decimal?`, answer: String(v), tell: `${on.join(' + ')} = ${v}.` };
      return { kind: 'text', ask: `Write ${v} in binary, with 4 digits.`, answer: b, tell: `${v} = ${on.join(' + ')}, which is ${b}.` };
    },
    logic(r, lv) {
      const op = one(r, ['AND', 'OR']), e = op === 'AND' ? 'AB' : 'A + B';
      if (lv === 1) return { ask: `This is ${op}. Why is the output 1 in the last row?`, fig: { kind: 'truth', expr: e, n: 2 }, options: choice(r, { t: op === 'AND' ? 'Every input is 1' : 'At least one input is 1' }, [opt('The last row is always 1', 'It depends on the inputs, not the place in the table.'), opt(op === 'AND' ? 'At least one input is 0' : 'Every input must be 0', 'Look at the inputs in the last row.'), opt('The inputs are different', 'In the last row both inputs are 1.')]), tell: op === 'AND' ? 'AND gives 1 only when every input is 1.' : 'OR gives 1 when at least one input is 1.' };
      const ex = lv === 2 ? one(r, ["A'B", "A + B'", "A'B'", "A' + B", "AB'"]) : one(r, ["AB + C", "A'B + C", "A(B + C)", "AB' + C'", "(A + B)C'", "A'C + B"]), n = lv === 2 ? 2 : 3;
      const t = K.exprTable(ex, n).table, row = int(r, 0, t.length - 1), vals = range(n).map(v => `${N[v]} = ${(row >> (n - 1 - v)) & 1}`).join(', ');
      return { ask: lv === 2 ? `Fill the empty output for F = ${code(ex)}.` : `F = ${code(ex)}, with ${vals}. What is F?`, fig: lv === 2 ? { kind: 'truth', expr: ex, n, hide: row } : null, options: ['0', '1'].map(x => ({ t: x, ok: +x === t[row], why: 'Work out the brackets and the \' marks first, then AND, then OR.' })), tell: `With ${vals}, ${code(ex)} is ${t[row]}. Do the ' marks first, then AND, then OR.` };
    },
    minterms(r, lv) {
      const c = int(r, 1, 6), full = v => ({ care: 7, val: v }), min = v => K.termText(full(v), 3), max = v => K.termText(full(v), 3, null, 'pos').slice(1, -1), b = K.bin(c, 3);
      if (lv === 1) { const v = one(r, range(3).filter(i => !(c & K.bitOf(3, i)))); return { ask: `Cell ${c} is ${code(b)}, and its minterm is ${code(min(c))}. Why does ${N[v]} have a ' mark?`, options: choice(r, { t: `${N[v]} is 0 in this row` }, [opt(`${N[v]} is 1 in this row`, 'A letter that is 1 is written plain in a minterm.'), opt(`${N[v]} does not matter`, 'In a minterm every letter matters.'), opt('Every minterm has one', 'Cell 7 is ABC, with none.')]), tell: "In a minterm, a letter that is 0 gets the ' mark, so that the AND comes out as 1." }; }
      if (lv === 2) { const w = [c ^ 7, c ^ 1, c ^ 4]; return { ask: `Row ${code(b)} is cell ${c}. Which minterm is it?`, fig: { kind: 'bits', bits: b }, options: choice(r, { t: min(c) }, w.map(x => opt(min(x), `That is cell ${x}, which is ${K.bin(x, 3)}.`))), tell: `A, B, C are ${b.split('').join(', ')}. Mark each 0 with a ': ${min(c)}.` }; }
      const k = r();
      if (k < .5) return { kind: 'text', num: true, ask: `Which cell number is ${code(min(c))}?`, answer: String(c), tell: `${min(c)} means ABC = ${b}, which is cell ${c}.` };
      if (k < .75) return { ask: `Which maxterm belongs to cell ${c}?`, options: choice(r, { t: max(c) }, [c ^ 7, c ^ 2, c ^ 1].map(x => opt(max(x), `That is the maxterm of cell ${x}.`))), tell: `Cell ${c} is ${b}. In a maxterm a letter that is 1 gets the ' mark: ${max(c)}.` };
      return { kind: 'text', ask: `Write the minterm for cell ${c}, using A, B and C.`, answer: min(c), like: true, tell: `Cell ${c} is ${b}, so the minterm is ${min(c)}.` };
    },
    gray(r, lv) {
      const G = ['00', '01', '11', '10'], i = int(r, 0, 3), nx = G[(i + 1) % 4], w3 = range(8).map(q => K.bin(q ^ (q >> 1), 3));
      if (lv === 1) return { ask: `The labels go ${code('00, 01, 11, 10')}. Why does 11 come before 10?`, fig: { kind: 'steps' }, options: choice(r, { t: 'So only one bit changes at each step' }, [opt('11 is the bigger number', 'The order is not about size.'), opt('It is the normal counting order', 'Normal counting goes 01, then 10.'), opt('So the 1s sit in the middle', 'That is a side effect, not the reason.')]), tell: 'From 01 to 10 two bits would change. From 01 to 11 only one does.' };
      if (lv === 2) return { ask: `Fill the gap: ${code(G.map((g, q) => q === (i + 1) % 4 ? '??' : g).join(', '))}`, options: choice(r, { t: nx }, G.filter(g => g !== nx).map(g => opt(g, 'That label is already in the row.'))), tell: `Gray code is 00, 01, 11, 10, so the gap is ${nx}.` };
      if (r() < .5) { const j = int(r, 0, 3); return { kind: 'text', ask: j === 3 ? `After ${code('10')}, Gray code loops round. Which label comes next?` : `What comes after ${code(G[j])} in 2-bit Gray code?`, answer: G[(j + 1) % 4], tell: `The loop is 00, 01, 11, 10 and back to 00. After ${G[j]} comes ${G[(j + 1) % 4]}.` }; }
      const a = one(r, w3), good = K.bin(parseInt(a, 2) ^ (1 << int(r, 0, 2)), 3), bad = range(8).map(q => K.bin(q, 3)).filter(q => K.pop(parseInt(q, 2) ^ parseInt(a, 2)) > 1);
      return { ask: `Which label could sit next to ${code(a)}?`, options: choice(r, { t: good }, mix(r, bad).map(q => opt(q, `${K.pop(parseInt(q, 2) ^ parseInt(a, 2))} bits change from ${a} to ${q}.`))), tell: `Neighbours differ in one bit. ${a} and ${good} do.` };
    }
  };
  function mapQuestion(r, id, lv) {
    const p = mapFor(r, id), { n, table, res } = p, base = { n, table, res };
    if (lv === 1) {
      const gi = int(r, 0, res.best.length - 1), g = res.best[gi], txt = K.termText(g, n), out = range(n).filter(v => !(g.care & K.bitOf(n, v))), fig = { kind: 'solved', n, table, groups: asGroups(res.best, n), hl: gi };
      if (out.length && r() < .5) { const v = one(r, out); return Object.assign(base, { ask: `The highlighted group is ${code(txt)}. Why is ${N[v]} missing?`, fig, options: choice(r, { t: `${N[v]} is 0 in some cells and 1 in others` }, [opt(`${N[v]} is 0 in every cell`, `Then the term would contain ${N[v]}'.`), opt(`${N[v]} is 1 in every cell`, `Then the term would contain ${N[v]}.`), opt('The group is too small', 'Small groups keep more letters, not fewer.')]), tell: `${N[v]} changes inside the group, so it cannot affect the result there. It drops out.` }); }
      const flip = v => K.termText({ care: g.care, val: g.val ^ v }, n), bits = range(n).map(v => K.bitOf(n, v)), wrong = [...bits.filter(b => g.care & b).map(b => opt(flip(b), 'Check which value each letter keeps.')), ...bits.filter(b => !(g.care & b)).map(b => opt(K.termText({ care: g.care | b, val: g.val }, n), 'One of these letters changes inside the group.')), ...bits.filter(b => (g.care & b) && K.letters(g) > 1).map(b => opt(K.termText({ care: g.care & ~b, val: g.val & ~b }, n), 'That would be a group twice this size.'))];
      return Object.assign(base, { ask: 'Which term is the highlighted group?', fig, hideTerms: true, options: choice(r, { t: txt }, mix(r, wrong)), tell: explain(g, n) });
    }
    if (lv === 2) { const keep = res.best.length > 1 ? int(r, 1, res.best.length - 1) : 0; return Object.assign(base, { kind: 'draw', ask: keep ? `${keep === 1 ? 'One group is' : keep + ' groups are'} drawn. Draw the missing one${res.best.length - keep > 1 ? 's' : ''}.` : 'Draw the one group that covers every 1.', given: asGroups(res.best.slice(0, keep), n).map(g => g.cells) }); }
    if (r() < .3 && n < 6) return Object.assign(base, { kind: 'text', like: true, short: true, ask: 'Type the shortest sum of products for this map.', fig: { kind: 'solved', n, table, groups: [] }, answer: K.answerText(res, n), tell: `F = ${code(K.answerText(res, n))}` });
    return Object.assign(base, { kind: 'draw', ask: 'Draw the groups for the shortest answer.', given: [] });
  }
  /* "A is always 1 and C is always 1. B and D change, so they drop out." */
  function explain(g, n, names, form) {
    names = names || N; const keep = [], drop = [];
    range(n).forEach(v => { const b = K.bitOf(n, v); g.care & b ? keep.push(`${names[v]} is always ${g.val & b ? 1 : 0}`) : drop.push(names[v]); });
    const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    return (keep.length ? list(keep) + '. ' : '') + (drop.length ? `${list(drop)} change${drop.length > 1 ? '' : 's'}, so ${drop.length > 1 ? 'they drop' : 'it drops'} out. ` : 'No letter changes. ') + `This group is ${K.termText(g, n, names, form)}.`;
  }
  const RULES = {
    binary: ['Look at which places hold a 1.', 'From the right, the places are worth 1, 2, 4 and 8.'], logic: ["Start with the letters that have a ' mark.", 'AND needs every input to be 1. OR needs only one.'],
    minterms: ['Write the cell number in binary first.', "In a minterm, 0 gets the ' mark. In a maxterm, 1 gets it."], gray: ['Compare the labels one bit at a time.', 'Exactly one bit may change.'],
    map: ['Look at one letter at a time across the group.', 'A letter stays only if it has the same value in every cell.']
  };
  /* ---------- Quine-McCluskey questions ---------- */
  const QCASE = { qsop: 'without', qdc: 'with', qpos: 'pos' };
  /* A problem that is worth doing by hand: a few prime implicants and not too many rows. */
  function qmMap(r, n, kind, small) {
    for (let i = 0; i < 400; i++) {
      let t = builtMap(r, n, false); if (kind === 'pos') t = t.map(v => 1 - v); if (kind === 'with' || (kind === 'pos' && r() < .4)) for (let k = 0; k < (n < 4 ? 1 : 2) + int(r, 0, 1); k++) t[int(r, 0, t.length - 1)] = 2;
      if (kind === 'with' && !t.includes(2)) continue; const form = kind === 'pos' ? 'pos' : 'sop', q = K.qm(t, n, form);
      if (q.res.constant !== null || q.cols.length < 2 || q.res.best.length < 2 || q.res.best.length > 4 || q.cols[0].length > (small ? 9 : n < 5 ? 11 : 16)) continue;
      return { n, table: t, res: q.res, form, q };
    }
    const t = kind === 'without' ? K.listTable('6,8,9,12,13,14', '', 4, 1) : SAVED(), form = kind === 'pos' ? 'pos' : 'sop', q = K.qm(t, 4, form); return { n: 4, table: t, res: q.res, form, q };
  }
  const givenList = p => `F(${N.slice(0, p.n).join(',')}) = ${p.form === 'pos' ? 'ΠM' : 'Σm'}(${K.pick(p.table, p.form === 'pos' ? 0 : 1).join(',')})${p.table.includes(2) ? ` ${p.form === 'pos' ? '·' : '+'} d(${K.pick(p.table, 2).join(',')})` : ''}`;
  const pat = (g, n) => K.pattern(g, n);
  Object.assign(GEN, {
    qdash(r, lv) {
      const n = 4, one = int(r, 1, 14), b = K.bin(one, n), cnt = K.pop(one);
      if (lv === 1) return { ask: `Which group does ${code(b)} go in?`, options: choice(r, { t: `The group with ${cnt} one${cnt > 1 ? 's' : ''}` }, [cnt - 1, cnt + 1, cnt + 2, cnt - 2].filter(x => x >= 0 && x <= 4).map(x => opt(`The group with ${x} one${x === 1 ? '' : 's'}`, `Count the 1s in ${b}.`))), tell: `${b} has ${cnt} one${cnt > 1 ? 's' : ''}. QM sorts rows by that count.` };
      const free = lv === 2 ? 1 : int(r, 1, 2), g = cubeAt(r, n, free), p = pat(g, n), cs = cellsOf(g, n);
      if (lv === 2) return { kind: 'text', dash: true, ask: `Join ${code(K.bin(cs[0], n))} and ${code(K.bin(cs[1], n))}. Use a - for the bit that differs.`, answer: p, tell: `One bit differs, so it becomes a dash: ${p}.` };
      if (r() < .5) { const wrong = range(3).map(i => K.cubeCells({ care: g.care, val: g.val ^ K.bitOf(n, range(n).filter(v => g.care & K.bitOf(n, v))[i % (n - free)]) }, n)); return { ask: `Which cells does ${code(p)} cover?`, options: choice(r, { t: 'Cells ' + cs.join(', ') }, wrong.map(w => opt('Cells ' + w.join(', '), 'Put 0 and 1 in place of each dash, then read the numbers.'))), tell: `Put 0 and 1 in place of each dash: ${cs.map(c => K.bin(c, n)).join(', ')}, which are cells ${cs.join(', ')}.` }; }
      return { kind: 'text', like: true, n, ask: `Which product term is ${code(p)}? Use A, B, C and D.`, answer: K.termText(g, n), tell: `1 is the plain letter, 0 gets the ' mark, and a dash is left out: ${K.termText(g, n)}.` };
    },
    qcomb(r, lv) {
      const n = 4;
      if (lv < 3) {
        const free = lv - 1, g = cubeAt(r, n, free), fixed = range(n).filter(v => g.care & K.bitOf(n, v)), f = (...vs) => ({ care: g.care, val: vs.reduce((t, v) => t ^ K.bitOf(n, v), g.val) }), m = mix(r, fixed), good = f(m[0]);
        const bad = [f(m[0], m[1]), f(m[1], m[2] === undefined ? m[0] : m[2]), f(...m.slice(0, 3))]; if (free) { const o = fixed.find(v => v !== m[0]); bad.push({ care: (g.care | K.bitOf(n, range(n).find(v => !(g.care & K.bitOf(n, v))))) & ~K.bitOf(n, o), val: g.val & ~K.bitOf(n, o) }); }
        return { ask: `Which row can join ${code(pat(g, n))}?`, options: choice(r, { t: pat(good, n) }, mix(r, bad).map(x => opt(pat(x, n), x.care !== g.care ? 'The dashes must be in the same place.' : `${K.pop(x.val ^ g.val)} bits differ. Only one may differ.`))), tell: `${pat(g, n)} and ${pat(good, n)} differ in one bit, so they join into ${pat({ care: g.care & ~(g.val ^ good.val), val: g.val & good.val }, n)}.` };
      }
      const p = qmMap(r, n, 'without', true), prime = one(r, p.q.pis.filter(z => z.k < p.q.cols.length || true)), others = mix(r, p.q.cols.slice(0, -1).flat().filter(z => z.used));
      return { n, table: p.table, ask: `In this table, which row is a prime implicant?`, fig: { kind: 'qm', n, table: p.table, form: 'sop', step: 'all', hide: true }, options: choice(r, { t: pat(prime, n) }, others.map(x => opt(pat(x, n), 'This row has a tick, because it joined into a bigger one.'))), tell: `${pat(prime, n)} never joined another row, so it has no tick.` };
    }
  });
  function qmWork(r, id, lv) {
    const kind = QCASE[id], p = qmMap(r, r() < .35 || lv === 2 ? 3 + int(r, 0, 1) : 4, kind, true), { n, q, form } = p, base = { n, table: p.table, res: p.res, form }, txt = z => K.termText(z, n, null, form), lead = code(givenList(p));
    if (lv === 1) {
      const ess = q.pis.filter(z => z.essential), k = r();
      if (id === 'qdc' && k < .5) { const x = one(r, q.xs); return Object.assign(base, { ask: `${lead}. Does cell ${x} get a column in the chart?`, options: [{ t: "No, it is a don't care", ok: true }, { t: 'Yes, every cell in the list gets one', why: 'Only the 1s need covering.' }, { t: 'Only if its row has no tick', why: 'Ticks decide the rows of the chart, not the columns.' }], tell: "Don't cares help rows to join, but they never need covering, so they have no column." }); }
      if (id === 'qpos' && k < .6) { const z = one(r, q.chart), t = txt(z); return Object.assign(base, { ask: `For POS, how do you read the row ${code(pat(z, n))}?`, options: choice(r, { t }, [opt(K.termText(z, n), 'That is how to read it for SOP. POS needs a sum.'), opt(K.termText({ care: z.care, val: z.care & ~z.val }, n, null, 'pos'), "The marks are the wrong way round. For POS, 0 is plain and 1 gets the ' mark."), opt(K.termText({ care: z.care, val: z.care & ~z.val }, n), 'POS needs a sum, not a product.')]), tell: `For POS, 0 is the plain letter and 1 gets the ' mark: ${t}.` }); }
      if (ess.length && q.chart.length > 1) { const z = one(r, ess), c = z.marks.find(m => q.chart.filter(w => w.marks.includes(m)).length === 1), no = q.chart.filter(w => !w.essential); return Object.assign(base, { ask: `Column ${c} has a single ×. Which row is essential because of it?`, fig: { kind: 'qm', n, table: p.table, form, step: 'chart' }, options: choice(r, { t: z.name }, [...no, ...ess.filter(w => w !== z)].map(w => opt(w.name, `${w.name} has no × in column ${c}.`))), tell: `Only ${z.name} covers cell ${c}, so ${z.name} must be in the answer.` }); }
      const m = one(r, q.chart); return Object.assign(base, { ask: `Which term is row ${m.name}?`, fig: { kind: 'qm', n, table: p.table, form, step: 'last' }, options: choice(r, { t: txt(m) }, [...q.chart.filter(w => w !== m).map(w => opt(txt(w), `That is ${w.name}.`)), opt(K.termText({ care: m.care, val: m.care & ~m.val }, n, null, form), "Check which value gets the ' mark.")]), tell: `${pat(m, n)} reads as ${txt(m)}.` });
    }
    if (lv === 3 && r() < .3) return Object.assign(base, { kind: 'text', like: true, short: true, ask: `Type the shortest ${form === 'pos' ? 'product of sums' : 'sum of products'}: ${lead}`, fig: { kind: 'qm', n, table: p.table, form, step: 'chart' }, answer: K.answerText(p.res, n, null, form), tell: `F = ${code(K.answerText(p.res, n, null, form))}` });
    return Object.assign(base, { kind: 'qm', ask: lead, start: lv === 2 ? { at: 'chart', found: q.cols.slice(1).flat().map(K.cubeKey), pick: [] } : null });
  }
  Object.assign(RULES, { qdash: ['Compare the two rows place by place.', "1 is the plain letter, 0 gets the ' mark, and a dash is left out."], qcomb: ['Dashes must line up.', 'Exactly one other bit may differ.'], qsop: ['Read down each column of the chart.', 'A column with one × needs that row.'], qdc: ['Xs are used for joining only.', 'Only the 1s need covering.'], qpos: ['For POS you work on the 0s.', "0 is the plain letter, 1 gets the ' mark, joined with +."] });
  function qmProblem(kind, n, r) { r = r || Math.random; if (!kind || kind === 'any') kind = one(r, ['without', 'with', 'pos']); const p = qmMap(r, n, kind), id = { without: 'qsop', with: 'qdc', pos: 'qpos' }[kind]; return { n: p.n, table: p.table, res: p.res, form: p.form, kind: 'qm', skill: id, level: 3, secs: skill(id).secs, start: null, ask: code(givenList(p)) }; }

  /* Someone else's QM work with one mistake in it. */
  const QM_FIND = { join: ['Two rows were joined that differ in 2 bits', 'Rows join only when one bit differs.'], tick: ['A prime implicant was forgotten', 'Every row with no tick goes into the chart.'], xcol: ["A don't care was given a column", 'Only the cells that must be covered get a column.'], ess: ['An essential row was left out', 'A column with one × needs that row.'], read: ['A row was read the wrong way round', "SOP: 0 gets the ' mark. POS: 1 gets it."] };
  /* The answer that someone would reach from this chart: the fewest rows that cover every column that can be covered. */
  function coverOf(rows, cols) {
    const can = cols.filter(c => rows.some(w => w.marks.includes(c))); let best = null;
    for (let m = 0; m < 1 << rows.length; m++) {
      const pick = rows.filter((_, i) => m >> i & 1), cost = pick.reduce((t, w) => t + 100 + K.pop(w.z.care), 0);
      if ((!best || cost < best.cost) && can.every(c => pick.some(w => w.marks.includes(c)))) best = { pick, cost };
    }
    return best;
  }
  function qmBroken(n, r, type) {
    r = r || Math.random; type = type || one(r, Object.keys(QM_FIND));
    for (let i = 0; i < 600; i++) {
      const p = qmMap(r, n, type === 'xcol' ? one(r, ['with', 'with', 'pos']) : one(r, ['without', 'with', 'pos'])), { q, form } = p, txt = z => K.termText(z, p.n, null, form), rows = q.chart.map(z => ({ name: z.name, pattern: pat(z, p.n), term: txt(z), marks: z.marks.slice(), ok: z.chosen, z })), cols = q.ones.slice(); let list = q.res.best.map(b => rows.find(w => K.cubeKey(w.z) === K.cubeKey(b))), at = null;
      if (type === 'join') { const a = one(r, q.cols[0]), b = q.cols[0].find(z => K.pop(z.val ^ a.val) === 2); if (!b) continue; const d = a.val ^ b.val, low = d & -d, z = { care: ((1 << p.n) - 1) & ~low, val: a.val & ~low }; if (q.pis.concat(q.cols.flat()).some(w => K.cubeKey(w) === K.cubeKey(z))) continue; at = `${a.val} and ${b.val} (${K.bin(a.val, p.n)}, ${K.bin(b.val, p.n)}) were joined into ${pat(z, p.n)}`; rows.push({ name: 'P' + (rows.length + 1), pattern: pat(z, p.n), term: txt(z), z, marks: [a.val, b.val].filter(c => q.ones.includes(c)), note: `${a.val},${b.val}` }); }
      if (type === 'tick') { const z = one(r, rows.filter(w => w.ok)); if (!z || rows.length < 2) continue; at = `${z.pattern} (${z.term}) has no tick, but it is missing from the chart`; rows.splice(rows.indexOf(z), 1); rows.missing = z; }
      if (type === 'xcol') { const x = q.xs.find(c => q.chart.some(z => K.inCube(z, c))); if (x === undefined) continue; cols.push(x); cols.sort((a, b) => a - b); rows.forEach(w => { if (K.inCube(w.z, x)) w.marks.push(x); }); at = `Cell ${x} is an X`; }
      if (type === 'ess') { const z = list.find(w => w.z.essential); if (!z || list.length < 2) continue; list = list.filter(w => w !== z); at = `${z.name} is the only row for some columns`; }
      if (type === 'read') { const z = one(r, list); if (K.letters(z.z) < 1) continue; const bad = K.termText({ care: z.z.care, val: z.z.care & ~z.z.val }, p.n, null, form); at = `${z.name} is ${z.pattern}, which reads as ${z.term}`; z.term = bad; }
      if (type === 'join' || type === 'tick' || type === 'xcol') {
        if (rows.length > 10) continue;
        const c = coverOf(rows, cols), right = q.res.best.reduce((t, b) => t + 100 + K.letters(b), 0), gap = cols.some(v => !rows.some(w => w.marks.includes(v)));
        if (!c.pick.length || (type === 'join' ? !c.pick.some(w => w.note) : type === 'tick' ? !gap && c.cost <= right : c.cost <= right)) continue; list = c.pick;
      }
      const joinList = list.map(w => w.term).join(form === 'pos' ? '' : ' + ');
      return { n: p.n, table: p.table, res: p.res, form, type, rows, cols, at, shown: joinList, lead: givenList(p), listed: q.pis.filter(z => z.marks.length).map(z => pat(z, p.n)), right: K.answerText(p.res, p.n, null, form), skill: { without: 'qsop', with: 'qdc', pos: 'qpos' }[form === 'pos' ? 'pos' : p.table.includes(2) ? 'with' : 'without'], level: 3, secs: 45, kind: 'find' };
    }
    return qmBroken(n, r, 'read');
  }

  function question(id, lv, r) {
    r = r || Math.random; const q = GEN[id] ? GEN[id](r, lv) : QCASE[id] ? qmWork(r, id, lv) : mapQuestion(r, id, lv);
    q.kind = q.kind || 'choice'; q.skill = id; q.level = lv; q.secs = skill(id).secs * (q.kind === 'draw' || q.kind === 'qm' ? 1 : lv === 1 ? .6 : .9);
    if (q.kind !== 'draw' && q.kind !== 'qm') { const R = RULES[id] || RULES.map; const last = q.kind === 'choice' ? q.options.find(o => !o.ok) : null; q.hints = [R[0], R[1], last ? `It is not "${last.t}".` : `The answer starts with ${q.answer[0]}.`]; }
    return q;
  }
  /* Marks a typed answer. `like` accepts any equal expression; `short` also needs it to be the shortest. */
  function markText(q, text) {
    const t = text.trim(); if (q.dash) return { ok: t.replace(/[–—_−xX]/g, '-').replace(/\s/g, '') === q.answer };
    if (!q.like) return { ok: q.num ? /^\d+$/.test(t) && +t === +q.answer : t.replace(/\s/g, '') === q.answer };
    let f, cost; const n = q.n || 3;
    try { const e = K.parseExpr(t); if (e.vars.some(v => !N.slice(0, n).includes(v))) return { ok: false, note: `Use only the letters ${N.slice(0, n).join(', ')}.` }; f = K.tableOf(e.tree, N.slice(0, n)); cost = q.form === 'pos' ? K.posCost(t) : K.sopCost(t); } catch (e) { return { ok: false, retry: true, note: e.message }; }
    if (!q.short) return { ok: f.join() === K.tableOf(K.parseExpr(q.answer).tree, N.slice(0, n)).join() };
    const wrong = q.table.findIndex((v, c) => v !== 2 && v !== f[c]); if (wrong >= 0) return { ok: false, note: `Your answer gives ${f[wrong]} in cell ${wrong}, but the map has ${q.table[wrong]}.`, mistake: f[wrong] ? 'zero' : 'uncovered' };
    const best = K.costOf(q.res.best); if (!cost) return { ok: false, retry: true, note: q.form === 'pos' ? 'Write it as sums in brackets, such as (A + B)(C + D).' : 'Write it without brackets, as terms joined by +.' };
    if (cost.groups > best.groups || cost.letters > best.letters) return { ok: false, note: 'That is correct for every cell, but a shorter answer exists.', mistake: 'letter' };
    return { ok: true };
  }

  /* ---------- Learning speed and scores ---------- */
  const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const fresh = () => ({ score: null, level: 1, last3: [], done: false, stage: 0, due: null, secure: false });
  const blank = () => ({ v: 1, goal: null, examDate: null, skills: {}, answers: [], ratios: [], mistakes: {}, daily: {}, seen: [], play: {}, solved: 0, quiz: false });
  const of = (S, id) => S.skills[id] || (S.skills[id] = fresh());
  const pace = S => S.ratios.length ? Math.min(2, Math.max(.5, median(S.ratios))) : 1;
  const isQuick = (S, q, secs) => secs <= 1.3 * q.secs * pace(S);

  /* a: {right, secs, hints, sure, mistake}. Changes the score and says how it went. */
  function record(S, q, a) {
    const k = of(S, q.skill), quick = isQuick(S, q, a.secs);
    const points = a.right ? (quick && a.sure && !a.hints ? 100 : 85) : (quick || a.sure ? 0 : 20);
    k.score = .7 * (k.score || 0) + .3 * points;
    if (q.level === 3) k.last3 = [...k.last3, !!a.right].slice(-2);
    if (a.right) S.ratios = [...S.ratios, a.secs / q.secs].slice(-10);
    if (!a.right && a.mistake) S.mistakes[a.mistake] = (S.mistakes[a.mistake] || 0) + 1;
    S.answers = [...S.answers, { skill: q.skill, right: !!a.right, secs: Math.round(a.secs), hints: a.hints || 0, sure: !!a.sure, mistake: a.right ? null : a.mistake || null }].slice(-20);
    const path = a.right ? (quick && a.sure && !a.hints ? 'fast' : 'steady') : (quick || a.sure ? 'idea' : 'lost');
    return { quick, points, path, finished: k.score >= 80 && k.last3.length === 2 && k.last3.every(Boolean) };
  }
  /* A sitting keeps the streaks. Returns what to do next. */
  const sitting = level => ({ level, run: { fast: 0, right: 0, lost: 0, wrong: 0 }, count: 0 });
  function step(T, path) {
    const r = T.run; T.count++; let act = 'more';
    r.fast = path === 'fast' ? r.fast + 1 : 0; r.lost = path === 'lost' ? r.lost + 1 : 0;
    if (path === 'fast' || path === 'steady') { r.right++; r.wrong = 0; } else { r.right = 0; r.wrong++; }
    if (r.wrong >= 3) { T.level = Math.max(1, T.level - 1); Object.assign(r, { fast: 0, right: 0, lost: 0, wrong: 0 }); act = 'show'; }
    else if (r.fast >= 2 && T.level < 3) { T.level = 3; r.right = 0; act = 'up'; }
    else if (r.right >= 2 && T.level < 3) { T.level++; r.right = 0; act = 'up'; }
    else if (r.lost >= 2) { r.lost = 0; if (T.level > 1) { T.level--; act = 'down'; } else act = 'earlier'; }
    return act;
  }

  /* ---------- Dates and reviews ---------- */
  const day = d => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const plus = (s, k) => { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + k)); };
  const GAPS = [1, 2, 4];
  function plan(S, id, stage, today) {
    const k = of(S, id); k.stage = stage; k.secure = false; let due = plus(today, stage === 1 && k.jump ? 3 : GAPS[stage]); delete k.jump;
    if (S.examDate && S.examDate > today && due >= S.examDate) { const before = plus(S.examDate, -1); due = before > today ? before : today; }
    k.due = due;
  }
  function finish(S, id, today) { const k = of(S, id); k.done = true; plan(S, id, 0, today); }
  function reviewed(S, id, right, today) { const k = of(S, id); if (!right) return plan(S, id, 0, today); if (k.stage >= 2) { k.secure = true; k.due = null; } else plan(S, id, k.stage + 1, today); }
  const dueNow = (S, today) => SKILLS.map(s => s.id).filter(id => S.skills[id] && S.skills[id].due && S.skills[id].due <= today).sort((a, b) => S.skills[a].score - S.skills[b].score).slice(0, 5);
  function setExam(S, date, today) { S.examDate = date || null; if (date && date > today) SKILLS.forEach(s => { const k = S.skills[s.id]; if (k && k.due && k.due >= date) k.due = plus(date, -1) > today ? plus(date, -1) : today; }); }
  const known = (S, id) => S.skills[id] && S.skills[id].score >= 80;
  const gap = (S, id) => allBelow(id).filter(p => !known(S, p)).sort((a, b) => score(S, a) - score(S, b))[0] || null;
  const score = (S, id) => S.skills[id] && S.skills[id].score !== null ? S.skills[id].score : -1;
  const nextQm = S => track('qm').find(s => !(S.skills[s.id] && S.skills[s.id].done)) || null;
  const MAPS = track('kmap');
  const nextMap = S => (MAPS.find(s => S.start && s.id === S.start && !(S.skills[s.id] && S.skills[s.id].done)) || MAPS.slice(S.start ? MAPS.findIndex(s => s.id === S.start) : 0).find(s => !(S.skills[s.id] && S.skills[s.id].done)) || MAPS.find(s => !(S.skills[s.id] && S.skills[s.id].done)) || null);
  const nextSkill = (S, t) => t === 'qm' ? nextQm(S) : nextMap(S);

  /* ---------- Placement quiz: walk up, stop at the first gap ---------- */
  const QUIZ = [['Binary numbers', 'binary'], ['Logic', 'logic'], ['Minterms', 'minterms'], ['Gray code', 'gray'], ['Neighbours', 'map2'], ['Largest group', 'map4']];
  function quizItem(i, second, r) {
    r = r || Math.random; const yes = (ok, tell) => ['Yes', 'No'].map(t => ({ t, ok: (t === 'Yes') === ok })), id = QUIZ[i][1]; let q;
    if (i === 0) { const v = second ? int(r, 9, 14) : 5; q = { kind: 'text', num: true, ask: `What is ${code(K.bin(v, second ? 4 : 3))} in decimal?`, answer: String(v) }; }
    else if (i === 1) q = second ? { ask: 'A = 1 and B = 0. What is A OR B?', options: [{ t: '0' }, { t: '1', ok: true }] } : { ask: 'A = 1 and B = 0. What is A AND B?', options: [{ t: '0', ok: true }, { t: '1' }] };
    else if (i === 2) q = { kind: 'text', num: true, ask: `Which cell number is ${code(second ? "AB'C" : "A'BC")}?`, answer: second ? '5' : '3' };
    else if (i === 3) q = { kind: 'text', ask: `What comes after ${code(second ? '11' : '01')} in Gray code?`, answer: second ? '10' : '11' };
    else if (i === 4) q = { ask: `On a 3-variable map, are cells ${second ? '1 and 7' : '0 and 2'} neighbours?`, options: yes(!second) };
    else { const p = second ? { t: K.listTable('5,7,13,15,1', '', 4, 1), c: 7, right: [5, 7, 13, 15], bad: [[5, 7], [7, 15], [1, 5]] } : { t: K.listTable('0,2,8,10,5,13', '', 4, 1), c: 8, right: [0, 2, 8, 10], bad: [[0, 8], [8, 10], [8]] }; q = { ask: `Which is the largest group that covers cell ${p.c}?`, fig: { kind: 'solved', n: 4, table: p.t, groups: [] }, options: mix(r, [{ t: 'Cells ' + p.right.join(', '), ok: true }, ...p.bad.map(b => ({ t: (b.length > 1 ? 'Cells ' : 'Cell ') + b.join(', ') }))]) }; }
    q.kind = q.kind || 'choice'; q.skill = id; q.level = 3; q.secs = 25; return q;
  }
  /* answer: 'sure' | 'unsure' | 'wrong' | 'none' for question 1, then 'right' | 'wrong' for question 2. */
  function quizMove(Z, ans) {
    const cur = QUIZ[Z.i][1];
    if (!Z.second) { if (ans === 'sure') { Z.known.push([cur, true]); Z.i++; } else if (ans === 'none') Z.stop = cur; else Z.second = true; }
    else { Z.second = false; if (ans === 'right') { Z.known.push([cur, false]); Z.i++; } else Z.stop = cur; }
    if (!Z.stop && Z.i >= QUIZ.length) Z.stop = 'dontcare';
    return Z.stop || null;
  }
  function quizDone(S, Z, today) {
    Z.known.forEach(([id, sure]) => { const k = of(S, id); if (id === 'map2') { const m = of(S, 'map3'); Object.assign(m, { score: 80, done: true, level: 3 }); plan(S, 'map3', 0, today); } Object.assign(k, { score: 80, done: true, level: 3 }); if (sure) k.jump = true; plan(S, id, sure ? 1 : 0, today); });
    S.start = Z.stop; S.quiz = true;
  }

  /* ---------- Practice ---------- */
  const MISTAKES = {
    small: ['Group too small', 'Always make groups as big as possible.'], zero: ['Covers a 0', 'Check every cell in the group.'], uncovered: ['A 1 is left out', 'Check that every 1 is covered.'],
    extra: ['A group is not needed', 'Stop when all the 1s are covered.'], label: ['Wrong label order', 'Gray code goes 00, 01, 11, 10.'], letter: ['A letter was not removed', 'Read a term from the letters that stay the same.'],
    qjoin: ['QM rows not joined', 'Compare every row with the next group.'],
    size: ['Wrong group size', 'Sizes must be 1, 2, 4, 8, 16, 32 or 64.'], block: ['Not one full block', 'Every cell needs its neighbours in the group.'], longer: ['Too many groups', 'Fewer groups means fewer gates.']
  };
  const topMistake = S => { const c = {}; S.answers.forEach(a => { if (a.mistake) c[a.mistake] = (c[a.mistake] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || null; };
  function practice(S, n, r) {
    r = r || Math.random; const top = topMistake(S), aim = top && r() < .7 ? top : null;
    const want = { small: (q) => q.best.some(g => wraps(g, n) || spans(g, n) || K.letters(g) <= n - 2), block: q => q.best.some(g => wraps(g, n)), uncovered: q => q.best.some(g => K.letters(g) === n), extra: q => q.primes.length > q.best.length, longer: q => q.searched || q.answers.length > 1, zero: (q, t) => q.best.some(g => range(n).some(v => { const b = K.bitOf(n, v); return (g.care & b) && K.cubeCells(g, n).filter(c => t[c ^ b] === 0).length === 1; })), size: q => q.best.some(g => K.cubeCells(g, n).length >= 4) }[aim];
    const p = findMap(r, n, n === 4 && r() < .4, want); return Object.assign(p, { kind: 'draw', skill: n === 4 && p.table.includes(2) ? 'dontcare' : 'map' + p.n, level: 3, secs: skill('map' + p.n).secs, given: [], aim, ask: 'Draw the groups for the shortest answer.' });
  }
  const FIND = ['small', 'zero', 'uncovered', 'extra', 'label', 'letter'];
  function broken(n, r, type) {
    r = r || Math.random; type = type || one(r, FIND);
    for (let i = 0; i < 500; i++) {
      const p = findMap(r, n, false), best = p.res.best; n = p.n; let gs = best.map(g => cellsOf(g, n)), terms = best.map(g => K.termText(g, n)), at = -1, extra = {};
      if (type === 'small') { const j = best.findIndex(g => cellsOf(g, n).length > 1); if (j < 0) continue; const free = one(r, range(n).filter(v => !(best[j].care & K.bitOf(n, v)))), b = K.bitOf(n, free), h = { care: best[j].care | b, val: best[j].val | (r() < .5 ? b : 0) }; gs[j] = cellsOf(h, n); terms[j] = K.termText(h, n); at = j; }
      if (type === 'zero') { const j = int(r, 0, best.length - 1), v = one(r, range(n).filter(q => best[j].care & K.bitOf(n, q))); if (v === undefined || K.letters(best[j]) < 2) continue; const h = { care: best[j].care & ~K.bitOf(n, v), val: best[j].val & ~K.bitOf(n, v) }; gs[j] = cellsOf(h, n); terms[j] = K.termText(h, n); at = j; }
      if (type === 'uncovered') { if (best.length < 2) continue; const j = int(r, 0, best.length - 1); gs.splice(j, 1); terms.splice(j, 1); }
      if (type === 'extra') { const e = p.res.primes.find(q => !best.some(b => K.cubeKey(b) === K.cubeKey(q))); if (!e) continue; gs.push(e.cells); terms.push(K.termText(e, n)); at = gs.length - 1; }
      if (type === 'label') { if (n < 3) continue; extra.badCols = true; }
      if (type === 'letter') { const j = best.findIndex(g => cellsOf(g, n).length > 1); if (j < 0) continue; const v = one(r, range(n).filter(q => !(best[j].care & K.bitOf(n, q)))); terms[j] = K.termText({ care: best[j].care | K.bitOf(n, v), val: best[j].val }, n); at = j; }
      const c = K.check(gs, p.table, n, p.res); if (['label', 'letter'].includes(type) ? !c.ok : c.type !== type) continue;
      return Object.assign({ n, table: p.table, res: p.res, type, groups: gs, terms, at, skill: 'map' + n, level: 3, secs: 40, kind: 'find' }, extra);
    }
    return broken(4, r, 'uncovered');
  }

  /* ---------- Daily puzzle: the date is the seed ---------- */
  const DAYS = [[5, 'Hardest'], [3, 'Easy'], [3, 'Easy, with Xs'], [4, 'Medium'], [4, 'Medium, with Xs'], [4, 'Hard'], [4, 'Harder, with Xs']];
  const LEVEL = { 2: 'Quick', 3: 'Easy', 4: 'Medium', 5: 'Hard', 6: 'Hardest' };
  /* The weekday picks the size. Another size gives another puzzle, also the same for everyone. */
  const dailySize = date => { const [y, m, d] = date.split('-').map(Number); return DAYS[new Date(y, m - 1, d).getDay()][0]; };
  function daily(date, size) {
    const [y, m, d] = date.split('-').map(Number), wd = new Date(y, m - 1, d).getDay(), own = !size || size === DAYS[wd][0], n = own ? DAYS[wd][0] : size, name = own ? DAYS[wd][1] : LEVEL[n] + (n > 2 && [2, 4, 6].includes(wd) ? ', with Xs' : ''), r = K.rng((y * 10000 + m * 100 + d) * (own ? 1 : 10) + (own ? 0 : n)), xs = (own || n > 2) && (wd === 2 || wd === 4 || wd === 6);
    const other = { 2: () => true, 3: () => true, 4: q => q.best.length >= 3, 5: q => q.best.length >= 3 && q.best.some(g => spans(g, 5)), 6: q => q.best.length >= 3 && q.best.some(g => spans(g, 6)) }[n];
    const need = !own ? other : { 0: q => q.best.length >= 3 && q.best.some(g => spans(g, 5)), 1: q => q.best.length === 2, 2: () => true, 3: q => q.best.length === 3, 4: q => q.best.length === 3, 5: q => q.best.length >= 3 && q.best.some(g => wraps(g, 4)) && q.primes.length > q.best.length, 6: q => q.best.length >= 3 && q.primes.length >= q.best.length + 2 }[wd];
    const p = findMap(r, n, false, q => need(q));
    if (xs) for (let i = 0; i < 300; i++) { const t = p.table.map(v => r() < .14 ? 2 : v), q = K.solveTable(t, p.n, 'sop'); if (t.includes(2) && q.constant === null && q.best.length >= 2 && need(q)) { p.table = t; p.res = q; break; } }
    return Object.assign(p, { date, name, kind: 'draw', given: [], ask: 'Draw the groups for the shortest answer.' });
  }

  /* ---------- No repeats ----------
     Every problem leaves a short fingerprint. New ones are drawn until one is unseen.
     When all of a small set are used up, the one seen longest ago comes back. */
  function print(q) {
    const s = q.table ? 'm' + q.n + q.table.join('') : 'q' + q.ask; let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  function mark(S, q) { const k = print(q), i = S.seen.indexOf(k); if (i >= 0) S.seen.splice(i, 1); S.seen.push(k); if (S.seen.length > 4000) S.seen.splice(0, S.seen.length - 4000); return q; }
  function unseen(S, make, tries) {
    let old = null, at = Infinity;
    for (let i = 0; i < (tries || 60); i++) { const q = make(), k = S.seen.indexOf(print(q)); if (k < 0) return mark(S, q); if (k < at) { at = k; old = q; } }
    return mark(S, old);
  }
  /* A random puzzle of any size, made on the device. */
  function surprise(S, n, r) {
    r = r || Math.random; const hard = { 4: q => q.best.length >= 3, 5: q => q.best.some(g => spans(g, 5)), 6: q => q.best.some(g => spans(g, 6)) }[n];
    const p = unseen(S, () => { let q; do q = findMap(r, n, n > 2 && r() < .4, hard && r() < .7 ? hard : null); while (q.n !== n); return q; });
    return { n, table: p.table, name: LEVEL[n] + (p.table.includes(2) ? ', with Xs' : '') };
  }

  /* ---------- Exam ---------- */
  function paper(ids, count, r, S) { r = r || Math.random; return range(count).map(i => { const p = S ? unseen(S, () => mapFor(r, ids[i % ids.length])) : mapFor(r, ids[i % ids.length]); return { skill: ids[i % ids.length], n: p.n, table: p.table, map: Array(1 << p.n).fill(0), groups: [], terms: [], final: '' }; }); }
  function qmPaper(kinds, count, S) { return range(count).map(i => { const p = unseen(S, () => qmProblem(kinds[i % kinds.length], Math.random() < .4 ? 3 : 4)); return { qm: true, skill: p.skill, n: p.n, table: p.table, form: p.form, state: {}, final: '' }; }); }
  /* QM: joining 4, picking rows 3, final answer 3. Picking is marked on the right chart, so an early slip counts once. */
  function markQm(Q) {
    const { n, table, form } = Q, q = K.qm(table, n, form), all = q.cols.slice(1).flat(), found = (Q.state.found || []).length, names = N.slice(0, n), steps = [], w = form === 'pos' ? '0' : '1';
    steps.push({ name: 'Join rows', got: Math.floor(4 * found / all.length), of: 4, note: `${found} of ${all.length} joined rows found.`, mistake: found < all.length ? 'qjoin' : null });
    const pick = (Q.state.pick || []).map(k => q.pis.find(p => K.cubeKey(p) === k)).filter(Boolean), got = new Set(pick.flatMap(p => p.marks)), miss = q.ones.filter(c => !got.has(c)), a = K.costOf(pick), b = K.costOf(q.res.best), best = !miss.length && a.groups === b.groups && a.letters === b.letters;
    steps.push({ name: 'Pick rows', got: best ? 3 : !pick.length ? 0 : !miss.length ? 2 : 1, of: 3, note: best ? 'Every column is covered with the fewest rows.' : !pick.length ? 'No rows picked.' : miss.length ? `Not covered: ${miss.join(', ')}.` : 'Everything is covered, but fewer rows or letters are enough.', mistake: best ? null : miss.length ? 'uncovered' : 'extra' });
    const m = markText({ like: true, short: true, n, table, res: q.res, form }, Q.final || ''), wrote = (Q.final || '').trim(); let right = false; try { const f = K.tableOf(K.parseExpr(wrote).tree, names); right = table.every((v, c) => v === 2 || v === f[c]); } catch (_) { /* not readable */ }
    steps.push({ name: 'Final answer', got: m.ok ? 3 : right ? 2 : 0, of: 3, note: m.ok ? 'Correct, and as short as possible.' : !wrote ? 'No answer written.' : right ? 'Correct, but a shorter answer exists.' : `It does not match the ${w}s in the question.`, mistake: m.ok ? null : 'letter' });
    return { steps, total: steps.reduce((t, s) => t + s.got, 0), answer: K.answerText(q.res, n, null, form) };
  }
  function markPaper(Q) {
    if (Q.qm) return markQm(Q);
    const { n, table, map } = Q, wrong = range(1 << n).filter(c => map[c] !== table[c]), res = K.solveTable(map, n, 'sop'), names = N.slice(0, n), steps = [];
    steps.push({ name: 'Fill the map', got: Math.max(0, 3 - wrong.length), of: 3, note: wrong.length ? `Wrong cell${wrong.length > 1 ? 's' : ''}: ${wrong.slice(0, 8).join(', ')}${wrong.length > 8 ? '...' : ''}.` : 'Every cell is right.' });
    const c = K.check(Q.groups, map, n, res), part = { longer: 3, extra: 3, uncovered: 2, small: 2, block: 1, size: 1, zero: 1 }; const nothing = !Q.groups.length;
    steps.push({ name: 'Draw the groups', got: c.ok ? (nothing && res.constant !== 0 ? 0 : 4) : nothing ? 0 : part[c.type], of: 4, note: c.ok ? 'These are the best groups for your map.' : c.msg, mistake: c.ok ? null : c.type });
    const cubes = Q.groups.map(g => K.cellsToCube(g, n)); let hit = 0;
    const same = (a, b) => { try { const e = K.parseExpr(a); return e.vars.every(v => names.includes(v)) && K.tableOf(e.tree, names).join() === b; } catch (_) { return false; } };
    Q.groups.forEach((g, i) => { if (cubes[i] && same(Q.terms[i] || '', range(1 << n).map(x => +g.includes(x)).join()) && (K.sopCost(Q.terms[i]) || {}).letters === K.letters(cubes[i])) hit++; });
    const all = Q.groups.length; steps.push({ name: 'Read the terms', got: all ? Math.floor(2 * hit / all) : 0, of: 2, note: all ? `${hit} of ${all} terms match your groups.` : 'No groups to read.', mistake: hit < all ? 'letter' : null });
    let fin = false; const cover = range(1 << n).map(x => +Q.groups.some(g => g.includes(x))).join();
    if (all && same(Q.final || '', cover)) { const k = K.sopCost(Q.final), b = K.costOf(res.best); fin = !!k && k.groups <= b.groups && k.letters <= b.letters; }
    steps.push({ name: 'Final answer', got: fin ? 1 : 0, of: 1, note: fin ? 'Joined correctly, and as short as possible.' : (Q.final || '').trim() ? 'It does not match your groups, or it can be shorter.' : 'No answer written.' });
    return { steps, total: steps.reduce((t, s) => t + s.got, 0), answer: K.answerText(K.solveTable(table, n, 'sop'), n) };
  }

  const API = { SKILLS, skill, allBelow, LESSONS, track, nextQm, qmProblem, qmBroken, QM_FIND, givenList, qmMap, groupOf, question, markText, nextHint, dailySize, explain, asGroups, blank, of, pace, isQuick, record, sitting, step, day, plus, plan, finish, reviewed, dueNow, setExam, known, gap, score, nextSkill, QUIZ, quizItem, quizMove, quizDone, MISTAKES, topMistake, practice, FIND, broken, daily, mark, unseen, surprise, paper, qmPaper, markPaper, wraps, spans };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.KL = API;
})(typeof self !== 'undefined' ? self : this);
