/* The pace keeper: speed, pitch, gaps and the normal length of a line. */
const P = require('../js/kikipace.js'), assert = require('assert'), HZ = 24000;
const tone = (s, f, a = .3) => Float32Array.from({ length: Math.round(HZ * s) }, (_, i) => a * Math.sin(2 * Math.PI * f * i / HZ));
const feed = (x, r, size) => { const p = P.pacer(HZ, r), o = []; for (let i = 0; i < x.length; i += size) o.push(...p.push(x.slice(i, i + size))); o.push(...p.end()); return [Float32Array.from(o), p.seconds]; };
const pitch = x => { let n = 0; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) n++; return n / (x.length / HZ); };
for (const r of [1, 1.15, 1.35, 1.7]) for (const size of [480, 1000, 9600]) { const [o, s] = feed(tone(3, 180), r, size); assert(Math.abs(o.length / HZ - 3 / r) < .07, `length ${r} ${o.length / HZ}`); assert(Math.abs(pitch(o) - 180) < 4, `pitch ${pitch(o)}`); assert(Math.abs(s - 3) < .05); let j = 0; for (let i = 1; i < o.length; i++) j = Math.max(j, Math.abs(o[i] - o[i - 1])); assert(j < .06, `click ${j}`); }
{ const x = Float32Array.from([...tone(1, 200), ...new Float32Array(HZ * 1.2), ...tone(1, 200), ...new Float32Array(HZ)]), [o] = feed(x, 1, 960); assert(Math.abs(o.length / HZ - 2.44) < .06, 'gaps ' + o.length / HZ); }
const w = P.normal('A full adder adds three bits and gives a sum and a carry, so that you can join many of them to add long numbers.'); assert(w > 5.5 && w < 9, 'english ' + w);
for (const t of ['एक फुल ऐडर तीन बिट जोड़ता है और योग तथा कैरी देता है।', 'ಫುಲ್ ಆಡರ್ ಮೂರು ಬಿಟ್‌ಗಳನ್ನು ಕೂಡಿಸಿ ಮೊತ್ತ ಮತ್ತು ಕ್ಯಾರಿ ಕೊಡುತ್ತದೆ.', 'ஒரு முழு கூட்டி மூன்று பிட்களை கூட்டும்.']) { const n = P.normal(t); assert(n > 1.6 && n < 7, t + n); }
let k = 0; const long = 'This is a normal line that is long enough to measure how fast she really talks today.'; for (let i = 0; i < 4; i++) k = P.learn(k, long, P.normal(long) * 1.3); assert(Math.abs(P.rateFor(k) - 1.3) < .02); assert.equal(P.rateFor(.8), 1); assert.equal(P.rateFor(9), 1.8); assert(P.rateFor(1, 'max') > P.rateFor(1, 'fast'));
console.log('ok  speed changes, pitch stays, long gaps go, every script measured');
