/* What may count as heard. */
const E = require('../js/kikiears.js'), assert = require('assert'), HZ = 48000, make = (s, f) => Float32Array.from({ length: HZ * s }, (_, i) => f(i / HZ, i));
let q = 0; assert(E.voice(make(1.5, () => (Math.random() - .5) * .4), HZ) < .16, 'hiss'); assert(E.voice(make(1.5, () => { q = q * .97 + (Math.random() - .5) * .1; return q; }), HZ) < .3, 'rumble'); assert(E.voice(make(1.5, t => (t % .5) < .01 ? .6 * Math.sin(t * 9000) : 0), HZ) < .16, 'knocks');
assert(E.voice(make(1, t => .2 * (Math.sin(t * 1256) + .5 * Math.sin(t * 2512) + .3 * Math.sin(t * 5024))), HZ) > .6, 'voice');
assert(E.real('Hey Kiki, open the lab.', 1.6)); assert(!E.real('What is a K-map and how do I use it to simplify a function of four variables?', 1)); assert(!E.real('', 1)); assert(!E.real('three bits and gives a sum', 2, 'A full adder adds three bits and gives a sum and a carry.')); assert(E.real('ಲ್ಯಾಬ್ ತೆರೆ', 1.2));
assert(!/minterm|K-map|Kiki/.test(JSON.stringify(E.body('x', 'English'))), 'no hints that can come back as words'); console.log('ok  noise, echoes and made-up words are thrown away');
