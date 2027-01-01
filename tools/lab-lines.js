/* Prints every sentence of the guided Lab as { file: words to read }. tools/lab-voice.py records them. */
const T = require('../js/labwork.js'), G = require('../js/guide.js');
process.stdout.write(JSON.stringify(Object.fromEntries(T.WORK.flatMap(G.script).map(t => [G.clip(t), G.spoken(t)]))));
