/* A small relay for Kiki, for Cloudflare Workers (free plan). It keeps the Google key secret, so that
   every visitor can ask questions without a key of their own.

   1. On dash.cloudflare.com make a Worker and paste this file into it.
   2. In the Worker's settings add a secret with the name GEMINI_KEY and your key from Google AI Studio.
   3. Put the address of the Worker into RELAY at the top of js/kikibrain.js.

   Never write the key in this file. The limits below protect the free allowance, but a determined person
   can still use it up, so do not add a payment method to the Google project. */
const SITES = ['https://bhajanth13.github.io'];
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const PER_MINUTE = 8, MAX = 60000, seen = new Map();

export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin') || '', head = { 'Access-Control-Allow-Origin': SITES.includes(from) ? from : SITES[0], 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin', 'Content-Type': 'application/json' };
    const no = (status, message) => new Response(JSON.stringify({ error: { message } }), { status, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (req.method !== 'POST' || !SITES.includes(from)) return no(405, 'Not allowed');
    const who = req.headers.get('CF-Connecting-IP') || '', now = Date.now(), last = (seen.get(who) || []).filter(t => now - t < 60000);
    if (last.length >= PER_MINUTE) return no(429, 'Too many questions'); last.push(now); seen.set(who, last); if (seen.size > 5000) seen.clear();
    const text = await req.text(); if (text.length > MAX) return no(413, 'Too long'); let q; try { q = JSON.parse(text); } catch (_) { return no(422, 'Not readable'); }
    const rules = q && q.body && q.body.systemInstruction && q.body.systemInstruction.parts, first = rules && rules[0] && rules[0].text;
    if (!q || !MODELS.includes(q.model) || typeof first !== 'string' || !first.startsWith('You are Kiki')) return no(422, 'Not a question for Kiki');
    const body = { systemInstruction: { parts: [{ text: first }] }, contents: q.body.contents, generationConfig: Object.assign({}, q.body.generationConfig, { maxOutputTokens: 1500 }) };
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${q.model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body: JSON.stringify(body) });
    return new Response(await r.text(), { status: r.status, headers: head });
  }
};
