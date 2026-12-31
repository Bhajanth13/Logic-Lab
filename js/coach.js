/* What Kiki needs to check an answer in Practice: every mistake with its place on the screen, exact facts for the AI, and plain lines for when there is no AI.
   Each mistake is { type, say, ask, how, cells, spots }. A spot is a list of cells or a CSS selector: that is what gets a circle. */
(function (root) {
  'use strict';
  const K = root.KM || (typeof require !== 'undefined' ? require('./core.js') : null), pow = k => k > 0 && !(k & (k - 1)), list = c => c.length < 2 ? String(c[0]) : c.slice(0, -1).join(', ') + ' and ' + c[c.length - 1], cell = c => `cell${c.length > 1 ? 's' : ''} ${list(c)}`;

  /* All the mistakes of a drawn answer. Empty exactly when the checker says it is right. */
  function review(groups, table, n, best) {
    const out = [], ones = K.range(1 << n).filter(c => table[c] === 1), at = i => `The group with ${cell(groups[i])}`, add = o => out.push(o); if (K.check(groups, table, n, best).ok) return out;
    if (!groups.length) return [{ type: 'uncovered', say: 'You have not drawn a group yet.', ask: 'Which 1 would you like to start with?', how: `Start with ${cell([ones[0]])}. Look at the 1s and Xs beside it, and make the biggest block you can.`, cells: ones, spots: [ones.slice(0, 1)] }];
    const shape = groups.map(g => K.cellsToCube(g, n)), broken = new Set();
    groups.forEach((g, i) => { const z = g.filter(c => table[c] === 0); if (z.length) { broken.add(i); add({ type: 'zero', group: i, say: `${at(i)} covers a 0 in ${cell(z)}. A group may only hold 1s and Xs.`, ask: 'Which cell would you leave out?', how: `Remove this group, and draw it again without ${cell(z)}.`, cells: z, spots: [z] }); } });
    groups.forEach((g, i) => { if (broken.has(i)) return; const k = g.length; if (!pow(k)) { const p = 1 << Math.floor(Math.log2(k)); broken.add(i); add({ type: 'size', group: i, say: `${at(i)} has ${k} cells. A group must have 1, 2, 4, 8 or 16 cells.`, ask: 'How would you change its size?', how: `Remove it, and try a block of ${p} or ${p * 2} cells.`, cells: g, spots: [g] }); } else if (!shape[i]) { broken.add(i); add({ type: 'block', group: i, say: `The cells ${list(g)} do not make one block, because some of them are not neighbours.`, ask: 'Can you see which cell does not touch the others?', how: 'Remove it, and draw a full rectangle. Neighbours differ in one bit, and the edges touch each other too.', cells: g, spots: [g] }); } });
    groups.forEach((g, i) => { if (broken.has(i)) return; for (let v = 0; v < n; v++) { const b = K.bitOf(n, v); if (!(shape[i].care & b)) continue; const more = g.map(c => c ^ b); if (more.every(c => table[c] !== 0)) return add({ type: 'small', group: i, say: `${at(i)} is allowed, but it can be bigger. A bigger group drops one more letter.`, ask: 'Which cells next to it, or across the edge, could join?', how: `Remove it, and draw it again together with ${cell(more)}.`, cells: more, spots: [g] }); } });
    const has = new Set(groups.flat()), miss = ones.filter(c => !has.has(c)); if (miss.length) add({ type: 'uncovered', say: `The 1${miss.length > 1 ? 's' : ''} in ${cell(miss)} ${miss.length > 1 ? 'have' : 'has'} no group yet. Every 1 needs one.`, ask: `Which neighbours could go together with ${cell(miss.slice(0, 1))}?`, how: `Draw the biggest group you can around ${cell(miss.slice(0, 1))}. You may use 1s that already have a group.`, cells: miss, spots: [miss] });
    if (!out.length) { const gone = new Set(); groups.forEach((g, i) => { const rest = new Set(groups.filter((_, j) => j !== i && !gone.has(j)).flat()); if (ones.every(c => rest.has(c))) { gone.add(i); add({ type: 'extra', group: i, say: `${at(i)} is not needed. Every 1 in it already has another group.`, ask: 'What happens to the 1s if you take it away?', how: 'Remove this group. All the 1s stay covered.', cells: g, spots: [g] }); } }); }
    if (!out.length) { const id = g => g.slice().sort((a, b) => a - b).join(), sets = best.answers.map(a => new Set(a.map(c => id(K.cubeCells(c, n))))), near = sets.reduce((a, b) => groups.filter(g => b.has(id(g))).length > groups.filter(g => a.has(id(g))).length ? b : a), odd = groups.filter(g => !near.has(id(g)));
      add({ type: 'longer', say: `Every 1 is covered, but you used ${groups.length} group${groups.length > 1 ? 's' : ''}, and a shorter answer exists.`, ask: 'Can one group do the work of two of these?', how: 'Remove the groups I circled, and look for one block that covers their 1s together.', cells: odd.flat(), spots: odd.length ? odd : groups }); }
    return out;
  }

  /* The same for the Quine-McCluskey tables. */
  function reviewQM(pad, n) {
    if (pad.state.at === 'join') { const m = pad.left(), two = pad.nextJoin(); return [m ? { type: 'qjoin', say: `The joining is not finished. ${m} more ${m > 1 ? 'rows' : 'row'} can still be made.`, ask: 'Do you see how many bits are different in the two rows I circled?', how: 'Tap the two circled rows. They differ in one bit, so they join and that bit becomes a dash.', cells: [], spots: two.map(i => `[data-row="${i}"]`) } : { type: 'qjoin', say: 'All the rows are joined. The answer is not picked yet.', ask: 'Can you open the chart and pick the rows you need?', how: 'Tap To the chart. Then pick the fewest rows that cover every column.', cells: [], spots: ['[data-w="chart"].btn'] }]; }
    const c = pad.check(); if (c.ok) return []; const rows = pad.picked(), row = r => `[data-pi="${r.care}:${r.val}"]`, got = new Set(rows.flatMap(r => r.marks)), miss = pad.q.ones.filter(o => !got.has(o));
    if (miss.length) return [{ type: 'uncovered', say: `${miss.length > 1 ? 'Columns' : 'Column'} ${list(miss)} ${miss.length > 1 ? 'have' : 'has'} no row yet.`, ask: `Which row has a cross under ${miss[0]}?`, how: `Look down column ${miss[0]} for a cross, and tap that row. If there is only one cross, that row is essential.`, cells: miss, spots: miss.map(o => `.qchart tr:first-child th:nth-child(${pad.q.ones.indexOf(o) + 3})`) }];
    const spare = rows.filter(r => { const o = new Set(rows.filter(x => x !== r).flatMap(x => x.marks)); return pad.q.ones.every(q => o.has(q)); }); if (spare.length) return [{ type: 'extra', say: `Row ${spare[0].name} is not needed. Its columns are already covered by the other rows.`, ask: 'What happens if you leave that row out?', how: `Tap row ${spare[0].name} again to take it away.`, cells: [], spots: [row(spare[0])] }];
    const key = r => r.care + ':' + r.val, near = pad.q.res.answers.map(a => new Set(a.map(key))).reduce((a, b) => rows.filter(r => b.has(key(r))).length > rows.filter(r => a.has(key(r))).length ? b : a), odd = rows.filter(r => !near.has(key(r)));
    return [{ type: 'longer', say: 'Every column is covered, but fewer rows or letters are enough.', ask: 'Can one other row replace the rows I circled?', how: 'Take the circled rows away, and look for a row with more crosses.', cells: [], spots: (odd.length ? odd : rows).map(row) }];
  }

  /* The facts for the AI. They come from exact logic, so the AI never has to work out a map. */
  function facts(c) {
    const L = [`COACH. ${c.what} Tries so far: ${c.tries}.`]; if (c.drawn) L.push(`The student's answer now: ${c.drawn()}.`); if (c.given) L.push(`The map: ${c.given}`);
    const I = c.issues(); if (c.shown) L.push('The student asked for the answer, and it is on the page now. You may explain SECRET.'); else if (!I.length) L.push('VERDICT: the answer is RIGHT and the shortest.'); else { L.push('VERDICT: not right yet. Mistakes, the most important first:'); I.slice(0, 5).forEach((q, i) => L.push(`${i + 1}. ${q.say} To correct it: ${q.how}`)); }
    L.push(`SECRET, only if the student asks to see the answer: ${c.secret()}`); return L.join('\n');
  }
  /* Orders that need no AI. */
  function intent(t, c) {
    t = ' ' + String(t).toLowerCase().replace(/[^\p{L}\p{M}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim() + ' '; if (/ (i give up|(show|tell|give)( me)? (the )?(full |right |correct |final )?(answer|solution)) /.test(t)) return c.over ? '' : 'reveal';
    if (/ (next|another|new) (one|question|problem|map) | next $/.test(t) || (c.over && /^ (yes|yeah|yep|sure|ok|okay|next|haan)( please| kiki| let's go)? $/.test(t))) return c.over ? 'next' : '';
    return / (check (it|this|again|now|my \w+|the answer)|check|is (it|this) (right|correct|ok|okay)( now)?|am i right|(i am|i'm) done|done) $/.test(t) && !/ (how|why|what) /.test(t) && !c.over ? 'check' : '';
  }
  /* Her part of the talk without the AI. `t` is what the student said, or nothing right after Check. */
  function reply(c, t) {
    const I = c.issues(), q = I[0], next = c.again || 'Shall we do the next one?'; if (c.shown && !t) return `Here is the answer. ${c.secret()} Look at it for a moment. ${c.again || 'Then we do the next one.'}`; if (c.over || !q) return t ? 'This one is finished. ' + next : `Well done, that is right! ${c.praise ? c.praise() : `${c.drawn ? c.drawn() + ' is' : 'It is'} the shortest answer.`} ${next}`;
    if (!t) return `${q.say} ${I.length > 1 ? 'I circled what else is wrong too, but let us fix this one first. ' : ''}${q.ask}`;
    const said = (String(t).match(/\d+/g) || []).map(Number); if (said.length && q.cells.length) return said.every(x => q.cells.includes(x)) ? `Yes, exactly! ${q.how} Then press Check.` : `Not quite. ${q.how}`;
    return q.how + ' Then press Check, and we look again.';
  }
  const api = { review, reviewQM, facts, intent, reply }; root.KCoach = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
