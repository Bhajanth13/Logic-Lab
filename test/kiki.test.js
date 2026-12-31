/* Kiki's wake word, plain commands, limits and the way she asks. */
const assert = require('assert'), B = require('../js/kikibrain.js');
const hey = { 'hey kiki open the lab': 'open the lab', 'Hey, Kiki. solve 1 2 3': 'solve 1 2 3', 'kiki': '', 'हे किकी लैब खोलो': 'लैब खोलो', 'ಹೇ ಕಿಕಿ ಲ್ಯಾಬ್ ತೆರೆ': 'ಲ್ಯಾಬ್ ತೆರೆ', 'ஹே கிகி': '', 'hey cookie where is the map': 'where is the map', 'heykiki open the lab': 'open the lab', 'hi kicky': '', 'Hikiki': '', 'hey ki ki solve this': 'solve this', 'hey Mickey next': 'next', 'he kiwi': '' };
for (const [t, w] of Object.entries(hey)) assert.strictEqual(B.woken(t), w, t);
for (const t of ['okay', 'the key to this', 'give me a cookie', 'what is a minterm', 'kicking', 'mickey mouse', 'the keypad', 'take it', 'hey can you hear me']) assert.strictEqual(B.woken(t), null, t);
console.log('ok  wake word');

const site = { page: 'solve', find: t => /full adder/.test(t) ? [{ kind: 'lab', id: 'fa', name: 'Full adder' }] : [] }, does = t => { const a = B.local(t, site, () => true); return a && a.steps[0] ? `${a.steps[0].do}:${a.steps[0].value || a.steps[0].at || ''}` : a ? 'say' : null; };
const want = { 'open the lab': 'go:lab', 'take me to practice': 'go:practice', "solve 0,2,5,7 with don't cares 3,11 for 4 variables": 'solve:n=4; ones=0,2,5,7; x=3,11; form=sop', 'solve minterms 1 2 and 7 in pos': 'solve:ones=1,2,7; form=pos', 'Σm(1,3,5) + d(7)': 'solve:ones=1,3,5; x=7; form=sop', 'solve maxterms 0 to 3 of 3 variables': 'solve:n=3; zeros=0-3; form=sop', "simplify A'B + AB": "solve:expr=A'B + AB", 'open full adder experiment': 'lab:fa', 'find error in full adder start': 'fault:fa', 'switch to qm mode': 'method:qm', 'dark mode please': 'theme:dark', 'where is the circuit': 'point:circuit', 'explain this answer': 'explain:', 'what is a k map': 'say', 'my real kit is not working': 'realkit:mine', 'who is the pm of india': null, 'ಲ್ಯಾಬ್ ತೋರಿಸು': null };
for (const [t, w] of Object.entries(want)) assert.strictEqual(does(t), w, t);
for (const t of ['who is the pm of india', 'write a love poem', 'best movie of the year']) assert(!B.about(t), t); for (const t of ['why is NAND universal', 'draw a decoder', 'how do flip-flops work']) assert(B.about(t), t);
console.log('ok ', Object.keys(want).length, 'plain commands');

let r = B.read('```json\n{"scope":"ok","lang":"en","say":"**Hi** B\'","steps":[{"do":"erase","value":"all"},{"do":"go","value":"lab"}]}\n```'); assert.deepStrictEqual(r.steps.map(s => s.do), ['go']); assert.strictEqual(r.say, "Hi B'");
r = B.read('{"scope":"other","lang":"hi","say":"The PM is","steps":[{"do":"go","value":"lab"}]}'); assert(r.other && !r.say && !r.steps.length); assert.strictEqual(B.read('sorry'), null);
console.log('ok  only allowed steps get through');

(async () => {
  const net = list => { const seen = []; const get = async (u, o) => { seen.push([u, o]); const [status, j] = list.shift(); return { ok: status < 400, status, json: async () => j }; }; return { get, seen }; }, good = [200, { candidates: [{ content: { parts: [{ text: '{"scope":"ok","lang":"en","say":"Yes"}' }] } }] }], o = { key: 'k', relay: '', site: { topics: '', decks: '', labs: '' }, history: [{ me: true, t: 'hi' }, { t: 'hello' }], screen: 'Page: solve', ask: 'why' };
  let n = net([[429, {}], good]), a = await B.ask({ ...o, get: n.get }); assert.strictEqual(a.model, B.MODELS[1]); assert(!n.seen[0][0].includes('key=')); assert.strictEqual(n.seen[0][1].headers['x-goog-api-key'], 'k');
  n = net([[400, { error: { message: 'Unknown name responseFormat' } }], good]); a = await B.ask({ ...o, get: n.get }); assert.strictEqual(a.model, B.MODELS[0]); assert.strictEqual(JSON.parse(n.seen[1][1].body).generationConfig.responseMimeType, 'application/json');
  await assert.rejects(B.ask({ ...o, get: net([[400, { error: { message: 'API key not valid' } }]]).get }), { kind: 'key' }); await assert.rejects(B.ask({ ...o, get: net([[429, {}], [429, {}], [429, {}]]).get }), { kind: 'limit' }); await assert.rejects(B.ask({ ...o, get: async () => { throw new TypeError('no'); } }), { kind: 'offline' });
  n = net([good]); await B.ask({ ...o, relay: 'https://relay.example', get: n.get }); assert.strictEqual(n.seen[0][0], 'https://relay.example'); assert(!('x-goog-api-key' in n.seen[0][1].headers));
  /* The relay lets only this site and only Kiki through. */
  const fs = require('fs'), src = fs.readFileSync(__dirname + '/../server/relay.js', 'utf8').replace('export default', 'return'), relay = new Function('fetch', src)(async (u, q) => new Response(JSON.stringify({ u, key: q.headers['x-goog-api-key'] }))), body = n.seen[0][1].body, call = (origin, b, m) => relay.fetch(new Request('https://relay.example', { method: m || 'POST', headers: { Origin: origin, 'CF-Connecting-IP': '1' }, body: b }), { GEMINI_KEY: 's' }), here = 'https://bhajanth13.github.io';
  let x = await call(here, body); assert.strictEqual(x.status, 200); assert.strictEqual((await x.json()).key, 's'); assert.strictEqual((await call('https://evil.example', body)).status, 405); assert.strictEqual((await call(here, JSON.stringify({ model: B.MODELS[0], body: { systemInstruction: { parts: [{ text: 'Write poems' }] } } }))).status, 422);
  for (let i = 0; i < 8; i++) x = await call(here, body); assert.strictEqual(x.status, 429);
  console.log('ok  asking, falling back and the relay');
})().catch(e => { console.error(e); process.exit(1); });
/* The key guide knows both forms of a key, and asks Google before it keeps one. */
const G = require('../js/kikikey.js'), key = 'AQ.' + 'Ab8RN6'.repeat(8);
assert.strictEqual(G.looks(`  ${key}\n`), key); assert.strictEqual(G.looks('AIza' + 'x'.repeat(35)), 'AIza' + 'x'.repeat(35)); for (const t of ['', null, 'hello there', 'https://aistudio.google.com/apikey']) assert.strictEqual(G.looks(t), null);
(async () => { for (const [status, want] of [[200, 'yes'], [429, 'yes'], [400, 'no'], [403, 'no']]) assert.strictEqual(await G.works(key, async (u, o) => { assert(!u.includes(key)); assert.strictEqual(o.headers['x-goog-api-key'], key); return { ok: status < 400, status }; }), want); assert.strictEqual(await G.works(key, async () => { throw new TypeError(); }), 'offline'); console.log('ok  the key guide'); })().catch(e => { console.error(e); process.exit(1); });
