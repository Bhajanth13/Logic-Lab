/* Keeps Kiki's natural voice at a normal talking speed, in every language.
   The voice has no speed setting, so long gaps are cut and slow speech is tightened without changing its pitch. */
(function (root) {
  'use strict';
  /* Seconds that a line takes at a normal speed: about 160 English words in a minute, and as brisk in the other scripts. */
  function normal(t) {
    const n = re => (String(t).match(re) || []).length, latin = n(/\p{Script=Latin}/gu), arab = n(/\p{Script=Arabic}/gu), num = n(/\p{Nd}/gu), rest = n(/[\p{L}\p{M}]/gu) - latin - arab;
    return latin / 13 + arab / 9 + Math.max(0, rest) / 11.5 + num * .32 + n(/[.!?।,]\s/g) * .16;
  }
  const MOST = 1.8, SPEED = { normal: 1, fast: 1.2, max: 1.42 };
  /* `slow` is how slowly she talks by herself. Before that is known, a little slow is assumed. */
  const rateFor = (slow, speed) => Math.max(1, Math.min(MOST, Math.max(.9, slow || 1.15) * (SPEED[speed] || 1)));
  /* The next rate, from how long the last line really took. One odd line does not change much. */
  const learn = (old, text, seconds) => { const w = normal(text); if (w < 1.6 || !(seconds > 0)) return old || 1; const now = Math.max(.7, Math.min(1.8, seconds / w)); return old ? old * .5 + now * .5 : now; };

  /* Sound goes in piece by piece and comes out at `rate` times the speed with the same pitch (overlap and add at the best match). */
  function pacer(hz, rate) {
    const H = Math.round(hz * .024), O = Math.round(hz * .01), S = Math.round(hz * .008), Q = Math.round(hz * .01), GAP = 22; let buf = new Float32Array(0), c = 0, t = 0, left = new Float32Array(0), still = 0, heard = 0, tail = 0;
    const join = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    /* Cuts silence longer than about a fifth of a second, and counts the time of the speech. */
    function gaps(x, last) {
      x = join(left, x); const out = [], n = Math.floor(x.length / Q); for (let i = 0; i < n; i++) { const q = x.subarray(i * Q, (i + 1) * Q); let s = 0; for (let j = 0; j < Q; j++) s += q[j] * q[j]; if (Math.sqrt(s / Q) < .004) { still++; if (heard) tail += Q; } else { still = 0; heard += Q + tail; tail = 0; } if (still <= GAP) out.push(q); }
      left = x.slice(n * Q); if (last && left.length) out.push(left); const o = new Float32Array(out.reduce((a, q) => a + q.length, 0)); let at = 0; for (const q of out) { o.set(q, at); at += q.length; } return o;
    }
    function run(last) {
      if (rate < 1.03) { const o = buf; buf = new Float32Array(0); return o; } const out = [];
      while (t + S + H + O <= buf.length) {
        const a = Math.round(t); let best = c, top = -Infinity; if (a || c) for (let s = Math.max(0, a - S); s <= a + S; s += 2) { let m = 0, e = 1e-6; for (let i = 0; i < O; i += 2) { m += buf[c + i] * buf[s + i]; e += buf[s + i] * buf[s + i]; } m /= Math.sqrt(e); if (m > top) { top = m; best = s; } }
        const o = buf.slice(best, best + H); for (let i = 0; i < O; i++) { const k = i / O; o[i] = buf[c + i] * (1 - k) + o[i] * k; } out.push(o); c = best + H; t += H * rate;
      }
      if (last) { out.push(buf.slice(c)); buf = new Float32Array(0); c = t = 0; } else { const cut = Math.max(0, Math.min(c, Math.floor(t) - S)); if (cut) { buf = buf.slice(cut); c -= cut; t -= cut; } }
      const o = new Float32Array(out.reduce((p, q) => p + q.length, 0)); let at = 0; for (const q of out) { o.set(q, at); at += q.length; } return o;
    }
    return { push(x) { buf = join(buf, gaps(x)); return run(false); }, end() { buf = join(buf, gaps(new Float32Array(0), true)); return run(true); }, get seconds() { return heard / hz; } };
  }
  const api = { SPEED, normal, rateFor, learn, pacer }; root.KikiPace = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
