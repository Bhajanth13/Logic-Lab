/* Kiki's own ears, for phones and browsers whose speech service does not start.
   They take the plain microphone, wait until somebody speaks, cut out that one clip and let Gemini write it down.
   Silence is never sent. */
(function (root) {
  'use strict';
  const RATE = 16000, B = () => root.KikiBrain;

  /* ---------- Cutting speech out of the sound ---------- */
  /* Feed it blocks of samples. It calls `start` when speech begins and `clip` with the whole sentence when it ends. */
  function cutter(rate, on) {
    let floor = .004, pre = [], preLen = 0, buf = null, len = 0, loud = 0, voiced = 0, quiet = 0, skip = false, name = -1;
    const reset = () => { pre = []; preLen = 0; buf = null; len = loud = voiced = quiet = 0; name = -1; };
    /* `mark` remembers where in this sentence her name was heard. */
    return { reset, mark() { name = buf ? len : -1; return !!buf; }, push(b, longest) {
      let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; const rms = Math.sqrt(s / b.length), dt = b.length / rate, hot = rms > Math.max(.007, floor * (buf ? 2 : 2.8));
      if (on.level) on.level(rms); floor = Math.min(.05, hot ? floor * (1 + .06 * dt) : floor + (rms - floor) * Math.min(1, dt * 2));
      if (skip) { quiet = hot ? 0 : quiet + dt; if (quiet > .6) { skip = false; quiet = 0; } return; }
      if (!buf) {
        pre.push(b); preLen += b.length; while (preLen - pre[0].length > rate * .35) preLen -= pre.shift().length;
        loud = hot ? loud + dt : 0; if (loud < .06) return; buf = pre; len = preLen; pre = []; preLen = 0; voiced = loud; quiet = loud = 0; if (on.start) on.start(); return;
      }
      buf.push(b); len += b.length; if (hot) { voiced += dt; quiet = 0; } else quiet += dt;
      const long = len / rate > (longest || 12); if (quiet < (voiced < .9 ? .45 : .6) && !long) return;
      while (quiet > .2 && buf.length > 1) { const q = buf.pop(); len -= q.length; quiet -= q.length / rate; }
      const all = new Float32Array(len); let at = 0; for (const q of buf) { all.set(q, at); at += q.length; } const good = voiced > .22, named = name; reset(); skip = long; if (long) floor = Math.min(.05, floor * 1.5); on.clip(good ? all : null, named);
    } };
  }
  /* A voice hums at 75 to 400 Hz. Knocks, fans and rustling do not, and are never sent. */
  function voice(x, rate) {
    const k = Math.max(1, Math.round(rate / 8000)), n = Math.floor(x.length / k), y = new Float32Array(n), hz = rate / k; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += x[i * k + j]; y[i] = s / k; }
    const W = Math.round(hz * .03), lo = Math.floor(hz / 400), hi = Math.ceil(hz / 75); let good = 0;
    for (let a = 0; a + W + hi < n; a += Math.round(hz * .02)) { let e = 0; for (let i = 0; i < W; i++) e += y[a + i] ** 2; if (Math.sqrt(e / W) < .006) continue; let top = 0; for (let L = lo; L <= hi; L++) { let m = 0, f = 1e-9; for (let i = 0; i < W; i++) { m += y[a + i] * y[a + i + L]; f += y[a + i + L] ** 2; } const r = m / Math.sqrt(e * f); if (r > top) top = r; } if (top > .72) good++; }
    return good * .02;
  }
  /* Words that cannot have been said: more than a mouth can say in the time, or her own last line coming back. */
  const words = t => String(t).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  function real(t, seconds, own) { const w = words(t); if (!w.length || t.length > 12 + seconds * 26 || /write down|recording/i.test(t)) return false; if (own && w.length > 2) { const o = new Set(words(own)); if (w.filter(q => o.has(q)).length / w.length > .8) return false; } return true; }
  /* 16-bit mono sound at 16 kHz with its file header. */
  function wav(x, rate) {
    const k = rate / RATE, n = Math.floor(x.length / k), v = new DataView(new ArrayBuffer(44 + n * 2)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    let top = .02; for (let i = 0; i < x.length; i++) top = Math.max(top, Math.abs(x[i])); const gain = Math.min(12, .85 / top);
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)); let s = 0; for (let j = a; j < b; j++) s += x[j] || 0; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / (b - a) * gain)) * 32767, true); }
    return new Uint8Array(v.buffer);
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };

  /* ---------- Writing it down ---------- */
  const RULE = 'You write down speech. Reply with only the words that are spoken in the recording, in the language and script of the speaker, and nothing else. Never answer, translate or explain. Never guess: write only what you clearly hear. If there is only noise, music, breathing, a far voice, or nothing you can make out, reply with a single hyphen.';
  const body = (data, lang) => ({ systemInstruction: { parts: [{ text: RULE }] }, contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'audio/wav', data } }, { text: `Write down the words. The speaker most likely uses ${lang} or English.` }] }], generationConfig: { temperature: 0, maxOutputTokens: 600 } });
  const clean = t => { t = String(t || '').replace(/\s+/g, ' ').replace(/^["“'\s]+|["”'\s]+$/g, '').trim(); return /[\p{L}\p{N}]/u.test(t) ? t.slice(0, 300) : ''; };
  let good = '';
  async function write(o) {
    const get = o.get || root.fetch.bind(root), list = [...new Set([good, ...B().MODELS].filter(Boolean))]; let why = 'busy';
    for (const model of list) {
      let r; const c = new AbortController(), T = setTimeout(() => c.abort(), 15000);
      try { r = await get(`${B().API}${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.key }, body: JSON.stringify(body(o.data, o.lang)), signal: c.signal }); if (r.ok) { const j = await r.json(), p = j.candidates && j.candidates[0] && j.candidates[0].content; good = model; return { t: clean(((p && p.parts) || []).filter(q => q.text && !q.thought).map(q => q.text).join('')) }; } }
      catch (_) { return { why: 'offline' }; } finally { clearTimeout(T); }
      if (r.status === 401 || r.status === 403) return { why: 'key' };
      if (r.status === 400) { const t = await r.text().catch(() => ''); if (/api.?key/i.test(t)) return { why: 'key' }; }
      why = r.status === 429 ? 'limit' : 'busy';
    }
    return { why };
  }

  /* ---------- The microphone ---------- */
  const TAP = "registerProcessor('kk-tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===1024){this.port.postMessage(this.b.slice(0));this.n=0}}return true}})";
  let ctx = null, ready = null;
  const able = () => !!(root.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && root.AudioWorkletNode);
  /* Opens the microphone. Resolves to { close, ctx } or throws the browser's own error. */
  async function open(on, longest) {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }), end = () => s.getTracks().forEach(t => t.stop());
    try {
      if (!ctx || ctx.state === 'closed') { ctx = new (root.AudioContext || root.webkitAudioContext)(); ready = null; }
      if (!ready) { const u = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); ready = ctx.audioWorklet.addModule(u).finally(() => URL.revokeObjectURL(u)); } await ready;
      const src = ctx.createMediaStreamSource(s), tap = new AudioWorkletNode(ctx, 'kk-tap'), cut = cutter(ctx.sampleRate, on), past = [], /* A knock or a fan is never her name: there must be a voice in the last second. */
        spot = on.name && root.KikiWake ? root.KikiWake.spotter(ctx.sampleRate, () => { const n = past.reduce((a, q) => a + q.length, 0), x = new Float32Array(n); let at = 0; past.forEach(q => { x.set(q, at); at += q.length; }); if (voice(x, ctx.sampleRate) >= .14 && on.name()) cut.mark(); }) : null; let live = true;
      tap.port.onmessage = e => { if (!live) return; if (spot && on.wanted()) { past.push(e.data); if (past.length * 1024 > ctx.sampleRate * 1.2) past.shift(); spot.push(e.data); } if (live) cut.push(e.data, longest()); }; src.connect(tap); tap.connect(ctx.destination); if (ctx.state !== 'running') ctx.resume().catch(() => {});
      s.getTracks().forEach(t => { t.onended = () => { if (live && on.lost) on.lost(); }; });
      return { ctx, spot, rate: ctx.sampleRate, close() { live = false; tap.port.onmessage = null; try { src.disconnect(); tap.disconnect(); } catch (_) { /* already apart */ } end(); } };
    } catch (e) { ready = null; end(); throw e; }
  }
  const wake = () => { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
  const api = { able, open, write, cutter, voice, real, wav, b64, body, clean, wake }; root.KikiEars = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
