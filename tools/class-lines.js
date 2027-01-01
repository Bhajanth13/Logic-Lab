/* Prints every line of the animated classes as { file: words to read }. tools/class-voice.py records them. */
const T = require('../js/classes.js'), D = require('../js/lessons.js');
const lines = [...D.chapters.flatMap(c => c.lessons.flatMap(l => T.script(c, l).flatMap(s => s.lines.map(x => x.t)))), ...Object.values(T.SAY)];
process.stdout.write(JSON.stringify(Object.fromEntries(lines.map(t => [T.clip(t), T.spoken(t, 'eh')]))));
