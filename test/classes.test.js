const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
global.self = global;
require('../js/core.js'); require('../js/draw.js');
const T = require('../js/classes.js'), P = require('../js/playground.js'), D = require('../js/lessons.js');
const ROOT = path.join(__dirname, '..');
const lines = D.chapters.flatMap(c => c.lessons.flatMap(l => T.script(c, l).flatMap(s => s.lines.map(x => x.t)))).concat(Object.values(T.SAY));

test('every lesson has a class that starts with the name and ends', () => {
  D.chapters.forEach(c => c.lessons.forEach(l => {
    const s = T.script(c, l);
    assert.equal(s[0].lines[0].t, 'Welcome to LogicLab.', l.id);
    assert.equal(s[s.length - 1].kind, 'end', l.id);
    assert.equal(s.filter(x => x.kind === 'ask').length, JSON.stringify(l.blocks).match(/"type":"(question|halfSolved)"/g)?.length || 0, `${l.id}: every question of the lesson is asked`);
  }));
});

test('every line is recorded, and reads as words', () => {
  const files = new Map();
  lines.forEach(t => {
    const f = T.clip(t);
    assert.ok(!files.has(f) || files.get(f) === t, `two lines share ${f}`);
    files.set(f, t);
    assert.ok(fs.existsSync(path.join(ROOT, f)), `not recorded, run tools/class-voice.py: ${t}`);
    assert.doesNotMatch(T.spoken(t), /[`*\[\]ΣΠ⊕·{}^_]|[A-Z]'/, t);
  });
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'voice/class')).filter(n => !files.has(`voice/class/${n}`)), [], 'recordings that no line uses');
});

test('rules are read aloud as logic', () => {
  assert.equal(T.spoken("`A'B + C`"), 'not A and B, or C');
  assert.equal(T.spoken('`Σm(1, 3) + d(2)`'), 'sigma m of 1, 3, and d of 2');
  assert.equal(T.spoken('Row `0110` gives 1s.', 'eh'), 'Row 0 1 1 0 gives ones.');
  assert.equal(T.spoken('A is 0. A lamp is off.', 'eh'), 'eh is 0. A lamp is off.');
});

test('a group is read from its cells', () => {
  assert.match(T.mapLines({ vars: 4, ones: [4, 5, 12, 13], groups: [[4, 5, 12, 13]] }).groups[0], /gives `BC'`/);
  assert.match(T.mapLines({ vars: 2, ones: [3], groups: [[0, 1]] }).groups[0], /gives `A`/);
});

test('the activities behave like the circuits', () => {
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    assert.equal(P.GATES.NAND(a, b), 1 - (a & b)); assert.equal(P.GATES.XNOR(a, b), +(a === b));
    for (let c = 0; c < 2; c++) { const r = P.adder(a, b, c); assert.equal(r.carry * 2 + r.sum, a + b + c); }
  }
  for (let n = 1; n < 16; n++) assert.equal((P.gray(n) ^ P.gray(n - 1)).toString(2).split('1').length, 2);
  assert.equal(P.next('SR', 1, 1, 0), null); assert.equal(P.next('SR', 1, 0, 0), 1); assert.equal(P.next('SR', 0, 1, 1), 0);
  assert.equal(P.next('JK', 1, 1, 1), 0); assert.equal(P.next('D', 1, 0, 0), 1); assert.equal(P.next('T', 1, 0, 1), 0); assert.equal(P.next('T', 0, 0, 1), 1);
  assert.equal(P.step('up', '1111'), '0000'); assert.equal(P.step('down', '0000'), '1111'); assert.equal(P.step('shift', '0110', 1), '1011');
  assert.deepEqual(Object.keys(P.MAKE).map(Number), D.chapters.map(c => c.id));
});

/* Kiki teaches with her own drawing: the pointer is put into her left hand, so that hand must still be there. */
const kiki = require('fs').readFileSync(require('path').join(__dirname, '../js/kiki.js'), 'utf8');
require('assert').ok(kiki.includes('<path d="M24 62q-13 4-15 17"/><circle cx="9" cy="80" r="4.6"/>') && kiki.includes('root.Kiki = { art: SVG,'));
