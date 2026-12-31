/* Hears "Hey Kiki" on the device itself. A very small network looks at the last second and a half of sound, twelve times a second.
   No sound leaves the device for this, it needs no internet, no key and no speech service. The numbers of the network are in kikiname.js. */
(function (root) {
  'use strict';
  const RATE = 16000, N = 512, W = 400, H = 160, M = 32, T = 150, STEP = 8;

  /* ---------- From sound to a picture of its pitches ---------- */
  const WIN = Float32Array.from({ length: W }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / W)), COS = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float32Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N)), REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 9; b++) r |= (i >> b & 1) << (8 - b); return r; });
  const mel = f => 2595 * Math.log10(1 + f / 700), hertz = m => 700 * (10 ** (m / 2595) - 1), P = Array.from({ length: M + 2 }, (_, i) => hertz(mel(90) + (mel(5600) - mel(90)) * i / (M + 1)) * N / RATE);
  const BANK = Array.from({ length: M }, (_, i) => { const l = []; for (let k = 0; k <= N / 2; k++) { const v = Math.max(0, Math.min((k - P[i]) / (P[i + 1] - P[i]), (P[i + 2] - k) / (P[i + 2] - P[i + 1]))); if (v > 0) l.push([k, v]); } return l; });
  const re = new Float64Array(N), im = new Float64Array(N), pw = new Float64Array(N / 2 + 1);
  function frame(x, at, out, to) {
    for (let i = 0; i < N; i++) { const j = REV[i]; re[i] = j < W ? x[at + j] * WIN[j] : 0; im[i] = 0; }
    for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, d = N / s; for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, c = COS[k * d], q = SIN[k * d], r = re[b] * c - im[b] * q, m = re[b] * q + im[b] * c; re[b] = re[a] - r; im[b] = im[a] - m; re[a] += r; im[a] += m; } }
    for (let k = 0; k <= N / 2; k++) pw[k] = re[k] * re[k] + im[k] * im[k]; for (let i = 0; i < M; i++) { let s = 0; for (const [k, v] of BANK[i]) s += pw[k] * v; out[to + i] = Math.log(s + 1e-6); }
  }

  /* ---------- The network ---------- */
  let net = null;
  function load() {
    if (net || !root.KikiName) return net; const D = root.KikiName, bin = typeof atob === 'function' ? atob(D.data) : Buffer.from(D.data, 'base64').toString('binary'), raw = new Int8Array(bin.length); for (let i = 0; i < raw.length; i++) raw[i] = bin.charCodeAt(i) << 24 >> 24;
    let at = 0; net = { C: D.C, blocks: D.blocks, bias: D.bias, w: {} }; D.parts.forEach(([k, n, scale]) => { const a = new Float32Array(n); if (Array.isArray(scale)) { const per = n / scale.length; for (let i = 0; i < n; i++) a[i] = raw[at + i] * scale[Math.floor(i / per)]; } else for (let i = 0; i < n; i++) a[i] = raw[at + i] * scale; net.w[k] = a; at += n; }); Object.entries(D.shift).forEach(([k, l]) => { net.w[k] = Float32Array.from(l); }); return net;
  }
  /* `x` is bands by time. The answer is a logit: above 0 means that the name is likelier than not. */
  function run(x) {
    const { C, blocks, w } = net; let n = Math.ceil(T / 2), a = new Float32Array(C * n);
    for (let c = 0; c < C; c++) for (let t = 0; t < n; t++) { let s = w.stem_b[c]; for (let m = 0; m < M; m++) { const o = (c * M + m) * 5; for (let k = 0; k < 5; k++) { const i = t * 2 + k - 2; if (i >= 0 && i < T) s += w.stem[o + k] * x[m * T + i]; } } a[c * n + t] = s > 0 ? s : 0; }
    blocks.forEach(([z, st], b) => {
      const nn = Math.ceil(n / st), h = (z - 1) >> 1, d = new Float32Array(C * nn), o = new Float32Array(C * nn), dw = w['d' + b], p = w['p' + b], sh = w['p' + b + '_b'];
      for (let c = 0; c < C; c++) for (let t = 0; t < nn; t++) { let s = 0; for (let k = 0; k < z; k++) { const i = t * st + k - h; if (i >= 0 && i < n) s += dw[c * z + k] * a[c * n + i]; } d[c * nn + t] = s; }
      for (let c = 0; c < C; c++) { const row = o.subarray(c * nn, c * nn + nn); row.fill(sh[c]); for (let q = 0; q < C; q++) { const v = p[c * C + q], from = q * nn; for (let t = 0; t < nn; t++) row[t] += v * d[from + t]; } for (let t = 0; t < nn; t++) { if (row[t] < 0) row[t] = 0; if (st === 1) row[t] += a[c * n + t]; } } a = o; n = nn;
    });
    let s = net.bias; for (let c = 0; c < C; c++) { let m = 0, top = -1e9; for (let t = 0; t < n; t++) { const v = a[c * n + t]; m += v; if (v > top) top = v; } s += w.out[c] * m / n + w.out[C + c] * top; } return s;
  }

  /* ---------- Listening ---------- */
  /* Any sample rate goes in, block by block. `hit` is called once each time the name is heard. */
  function spotter(rate, hit, o) {
    if (!load()) return null; const need = (o && o.level) || root.KikiName.level, k = rate / RATE, ring = new Float32Array(M * T).fill(Math.log(1e-6)); let buf = new Float32Array(0), left = new Float32Array(0), pos = 0, fresh = 0, seen = 0, over = 0, rest = 0, loud = 0, last = -99, best = -99;
    const x = new Float32Array(M * T);
    return { get last() { return last; }, get best() { const b = best; best = -99; return b; }, reset() { ring.fill(Math.log(1e-6)); buf = new Float32Array(0); left = buf; pos = fresh = seen = over = 0; }, push(b) {
      const all = new Float32Array(left.length + b.length); all.set(left); all.set(b, left.length); const out = []; let p = pos; for (; p + k <= all.length; p += k) { const a = Math.floor(p), z = Math.max(a + 1, Math.floor(p + k)); let s = 0; for (let j = a; j < z; j++) s += all[j]; out.push(s / (z - a)); } const cut = Math.floor(p); left = all.slice(cut); pos = p - cut;
      const nb = new Float32Array(buf.length + out.length); nb.set(buf); nb.set(out, buf.length); buf = nb; let at = 0;
      for (; at + W <= buf.length; at += H) {
        ring.copyWithin(0, M); frame(buf, at, ring, M * (T - 1)); seen++; let e = 0; for (let i = 0; i < W; i += 4) e += buf[at + i] * buf[at + i]; loud = Math.max(loud * .985, Math.sqrt(e * 4 / W)); if (rest > 0) rest--; if (++fresh < STEP) continue; fresh = 0; if (seen < 45 || loud < .0025) { over = 0; last = -99; continue; }
        let m = 0; for (let i = 0; i < M * T; i++) m += ring[i]; m /= M * T; for (let t = 0; t < T; t++) for (let i = 0; i < M; i++) x[i * T + t] = (ring[t * M + i] - m) / 4;
        last = run(x); if (last > best) best = last; over = last > need ? over + 1 : last > need - 1.2 ? over : 0; if (over >= 2 && !rest) { over = 0; rest = 150; hit(last); }
      } buf = buf.slice(at);
    } };
  }
  const api = { load, run, frame, spotter, get ready() { return !!load(); } }; root.KikiWake = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
