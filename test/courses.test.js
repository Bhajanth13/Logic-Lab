/* Every lesson part must draw, and every question must accept its own answer and refuse a wrong one. */
const C = require('../js/courses.js'), D = require('../js/lessons.js'), assert = require('assert');
global.self = global; global.KLessons = D; require('../js/draw.js');   // draw.js is a browser script

const parts = [], questions = [];
for (const c of D.chapters) {
  for (const l of c.lessons) { const qs = []; for (const b of l.blocks) { const html = C.block(b, qs); assert(html, `${l.id} ${b.type}`); assert(!/undefined|NaN|\[object/.test(html), `${l.id} ${b.type}: ${html.slice(0, 200)}`); parts.push(html); } questions.push(...qs); }
  questions.push(...c.test);
}
const right = q => q.type === 'choice' ? q.options.findIndex(o => o.correct) : q.type === 'fillBlanks' || q.type === 'fillMap' ? q.answer
  : q.type === 'fillTable' ? Object.values(q.table.outputs)[0].map((v, i) => v === '' ? q.answer[i] : null).filter(v => v !== null) : q.type === 'cellList' ? q.answer.join(', ') : String(q.answer);
const wrong = q => q.type === 'choice' ? q.options.findIndex(o => !o.correct) : q.type === 'fillBlanks' ? q.answer.map(() => 'zz') : q.type === 'fillMap' ? [] : q.type === 'fillTable' ? [] : q.type === 'number' ? String(q.answer + 1)
  : ['kmap', 'qm', 'expression'].includes(q.type) ? `(${q.answer})'` : '999';
const bad = [];
for (const q of questions) {
  if (!C.check(q, right(q)).ok) bad.push(`${q.id} ${q.type}: refused ${JSON.stringify(right(q))} ${C.check(q, right(q)).note || ''}`);
  if (C.check(q, wrong(q)).ok) bad.push(`${q.id} ${q.type}: accepted ${JSON.stringify(wrong(q))}`);
  for (const other of q.allShortest || []) if (!C.check(q, other).ok) bad.push(`${q.id}: refused the other shortest answer ${other}`);
}
assert.deepStrictEqual(bad.slice(0, 12), [], `${bad.length} questions marked wrongly`);
console.log(`ok  ${D.chapters.length} modules, ${D.chapters.reduce((t, c) => t + c.lessons.length, 0)} lessons, ${parts.length} parts, ${questions.length} questions`);

/* A lesson shows the pictures of its own module, and each one is there. */
for (const c of D.chapters) (function walk(o) { if (o && typeof o === 'object') { if (typeof o.pic === 'string') assert(D.pictures[o.pic] && o.pic.startsWith(c.id + '.'), `module ${c.id}: picture ${o.pic}`); Object.values(o).forEach(walk); } })(c);

/* Every lesson number named in the text, and in the recap table of 15.7, is a lesson that exists. */
const ids = new Set(D.chapters.flatMap(c => c.lessons.map(l => l.id)));
const recap = D.chapters[14].lessons[6].blocks.find(b => b.type === 'table');
const named = [...JSON.stringify(D.chapters).matchAll(/lessons? (\d+\.\d+)/gi)].map(m => m[1]).concat(recap.rows.flatMap(r => r[2].match(/\d+\.\d+/g)));
assert.deepStrictEqual(named.filter(n => !ids.has(n)), []);
