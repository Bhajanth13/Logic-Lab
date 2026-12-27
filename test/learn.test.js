/* Run with: node test/learn.test.js */
const K = require('../js/core.js'), L = require('../js/learn.js'), assert = require('assert');
const log = m => console.log('ok  ' + m), r = K.rng(42);

// Every kind of question has one right answer, and the right answer is accepted.
for (const s of L.SKILLS) for (const lv of [1, 2, 3]) for (let i = 0; i < 150; i++) {
  const q = L.question(s.id, lv, r);
  if (q.kind === 'choice') { assert.equal(q.options.filter(o => o.ok).length, 1, s.id + lv + q.ask); assert.equal(new Set(q.options.map(o => o.t)).size, q.options.length); assert.ok(q.options.length >= 2); assert.ok(q.options.filter(o => !o.ok).every(o => o.why), q.ask); }
  if (q.kind === 'text') { assert.ok(L.markText(q, q.answer).ok, q.ask + q.answer); assert.ok(!L.markText(q, q.num ? '99' : 'AB+').ok); }
  if (q.kind === 'draw') { const g = q.res.best.map(b => K.cubeCells(b, q.n)); assert.ok(K.check(g, q.table, q.n).ok); q.given.forEach(x => assert.ok(g.some(y => y.join() === x.join()))); let have = q.given.slice(), h, k = 0; while ((h = L.nextHint(q.res, q.n, have))) { have.push(h); assert.ok(++k < 40); } assert.ok(K.check(have, q.table, q.n).ok); }
}
log('questions for ten skills at three levels');

// Lessons: every group drawn fits its map, and a finished example is a shortest answer.
for (const s of L.SKILLS) { const st = L.LESSONS[s.id].steps; assert.ok(st.length >= 4); for (const [h, p, v] of st) { assert.ok(h && v.k); if (v.k !== 'map') continue; const t = K.listTable(v.ones, v.xs, v.n, 1); for (const g of [...(v.show || []), ...(v.dots ? [v.dots] : [])]) { const c = L.groupOf(g, v.n); assert.ok(K.cellsToCube(c, v.n), g); assert.ok(c.every(x => t[x] !== 0), s.id + ' ' + g); } if (v.show && v.show.length > 1) assert.ok(K.check(v.show.map(g => L.groupOf(g, v.n)), t, v.n).ok, s.id + h); assert.ok(p || v.hl !== undefined); } }
assert.ok(K.check([L.groupOf("BCD'", 4), L.groupOf("AC'", 4)], K.listTable('6,8,9,12,13,14', '', 4, 1), 4).ok);
for (const id of ['qdash', 'qcomb', 'qsop', 'qdc', 'qpos']) for (const [h, p, v] of L.LESSONS[id].steps) if (v.k === 'qm') { const q = K.qm(K.listTable(v.ones, v.xs || '', v.n, 1), v.n, v.form || 'sop'); assert.ok(['group', 'chart', 'answer', ...q.cols.slice(1).map((_, i) => 'col' + (i + 1))].includes(v.step), id + v.step); }
{ const q = K.qm(K.listTable('6,8,9,12,13,14', '', 4, 1), 4, 'sop'); assert.deepEqual(q.pis.map(p => K.pattern(p, 4)).sort(), ['-110', '1-0-', '11-0']); assert.equal(q.pis.filter(p => p.essential).length, 2); assert.equal(K.answerText(q.res, 4), "AC' + BCD'"); }
log('lesson steps match their maps');
for (const kind of ['without', 'with', 'pos']) for (const n of [3, 4, 5]) for (let i = 0; i < 150; i++) { const p = L.qmProblem(kind, n, r), q = K.qm(p.table, p.n, p.form); assert.equal(p.form, kind === 'pos' ? 'pos' : 'sop'); if (kind !== 'pos') assert.equal(p.table.includes(2), kind === 'with'); assert.ok(q.res.best.length >= 2 && q.cols.length > 1); assert.ok(L.markText({ like: true, short: true, n: p.n, table: p.table, res: p.res, form: p.form }, K.answerText(p.res, p.n, null, p.form)).ok); }
for (const type of Object.keys(L.QM_FIND)) for (let i = 0; i < 60; i++) { const b = L.qmBroken(4, r, type); assert.equal(b.type, type); assert.ok(b.at && b.rows.length); assert.ok(!L.markText({ like: true, short: true, n: b.n, table: b.table, res: b.res, form: b.form, answer: b.right }, b.shown).ok, type + ' must show a wrong answer'); }
log('QM problems: without Xs, with Xs and POS');

// Mistakes planted for "Find the mistake".
for (const type of L.FIND) for (const n of [3, 4, 5]) for (let i = 0; i < 40; i++) { const b = L.broken(n, r, type); assert.equal(b.type, type); }
log('planted mistakes');

// The learning-speed rules, on made-up learners.
function learner(p, fast) {
  const S = L.blank(); let T = L.sitting(1);
  for (let i = 1; i < 500; i++) { const q = { skill: 'gray', level: T.level, secs: 20 }, right = r() < p, a = L.record(S, q, { right, secs: fast ? 10 : 20, sure: fast, hints: 0 }); if (a.finished) return i; L.step(T, a.path); }
  return 500;
}
assert.equal(learner(1, true), 5); { const S = L.blank(), T = L.sitting(1); let i = 0, a; do { a = L.record(S, { skill: 'gray', level: T.level, secs: 20 }, { right: true, secs: 20, sure: false, hints: 0 }); L.step(T, a.path); i++; } while (!a.finished); assert.equal(i, 8); }
log('5 quick or 8 slower right answers finish a skill; median questions at 95/85/75/50%: ' + [.95, .85, .75, .5].map(p => { const a = Array.from({ length: 2000 }, () => learner(p, true)).sort((x, y) => x - y); return a[1000]; }).join(' / '));
{ const S = L.blank(); S.skills.gray = Object.assign(L.of(S, 'gray'), { score: 60 }); L.record(S, { skill: 'gray', level: 2, secs: 20 }, { right: true, secs: 100, sure: true }); assert.equal(Math.round(S.skills.gray.score), 68); }

// Reviews on day 1, 3 and 7, and the exam date rule.
{ const S = L.blank(), d = '2026-12-30'; L.of(S, 'gray').score = 85; L.finish(S, 'gray', d); assert.equal(S.skills.gray.due, '2026-12-31'); L.reviewed(S, 'gray', true, '2026-12-31'); assert.equal(S.skills.gray.due, '2027-01-02'); L.reviewed(S, 'gray', true, '2027-01-02'); assert.equal(S.skills.gray.due, '2027-01-06'); L.reviewed(S, 'gray', true, '2027-01-06'); assert.ok(S.skills.gray.secure);
  L.finish(S, 'gray', d); L.setExam(S, '2026-12-31', d); assert.equal(S.skills.gray.due, d); }
// Quiz placement.
{ const S = L.blank(), Z = { i: 0, known: [] }; assert.equal(L.quizMove(Z, 'sure'), null); L.quizMove(Z, 'unsure'); L.quizMove(Z, 'right'); assert.equal(L.quizMove(Z, 'none'), 'minterms'); L.quizDone(S, Z, '2026-12-27'); assert.equal(S.skills.binary.due, '2026-12-30'); assert.equal(S.skills.logic.due, '2026-12-28'); assert.equal(L.nextSkill(S).id, 'minterms'); for (let i = 0; i < 6; i++) for (const s of [false, true]) { const q = L.quizItem(i, s, r); assert.ok(q.kind === 'text' ? L.markText(q, q.answer).ok : q.options.filter(o => o.ok).length === 1); } }
log('reviews, exam date and placement quiz');

// Daily puzzle: same date, same map. Exam: a perfect paper gets 10, one wrong cell loses one mark.
for (let i = 0; i < 60; i++) { const d = L.plus('2026-12-27', i), a = L.daily(d), b = L.daily(d); assert.deepEqual(a.table, b.table); assert.equal(a.res.constant, null); for (const n of [2, 3, 4, 5, 6]) { const p = L.daily(d, n); assert.equal(p.n, n, d + n); assert.deepEqual(p.table, L.daily(d, n).table); assert.equal(p.res.constant, null); } assert.deepEqual(L.daily(d, L.dailySize(d)).table, a.table); }
for (const id of ['map3', 'map4', 'dontcare', 'map5']) { const Q = L.paper([id], 1, r)[0], fill = t => { Q.map = t; const s = K.solveTable(t, Q.n, 'sop'); Q.groups = s.best.map(g => K.cubeCells(g, Q.n)); Q.terms = s.best.map(g => K.termText(g, Q.n)); Q.final = K.answerText(s, Q.n); };
  fill(Q.table.slice()); assert.equal(L.markPaper(Q).total, 10); const w = Q.table.slice(); const z = w.indexOf(0); w[z] = 1; fill(w); assert.equal(L.markPaper(Q).total, 9); }
log('daily puzzle and exam marking');

// Random puzzles do not repeat until a size has nothing new left.
for (const [n, want] of [[3, 60], [4, 400], [5, 400], [6, 200]]) { const S = L.blank(), keys = new Set(), t0 = Date.now(); for (let i = 0; i < want; i++) { const p = L.surprise(S, n, r); assert.equal(p.n, n); assert.equal(K.solveTable(p.table, n, 'sop').constant, null); keys.add(p.table.join('')); } assert.equal(keys.size, want, n + ' variables'); if (n === 6) log(`${want} six-variable puzzles in ${Date.now() - t0} ms`); }
{ const S = L.blank(); let last = ''; for (let i = 0; i < 60; i++) { const k = L.surprise(S, 2, r).table.join(''); assert.notEqual(k, last); last = k; } }
{ const S = L.blank(), asks = Array.from({ length: 12 }, () => L.unseen(S, () => L.question('binary', 3, r)).ask); assert.equal(new Set(asks).size, 12); }
log('no repeats');
