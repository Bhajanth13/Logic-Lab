/* Lettering and line art as real geometry. `sketch` takes a function that draws with the usual canvas calls and
   returns triangles in a 1 by 1 square, so the edges stay sharp at every size and every zoom. */
import * as T from './vendor/three.module.min.js';
import { MONO, SANS } from './glyphs.js';

const area = p => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2;
const within = ([x, y], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const clean = p => p.filter(([x, y], i) => { const [a, b] = p[(i + p.length - 1) % p.length]; return Math.abs(x - a) + Math.abs(y - b) > 1e-6; });
/* Outlines to a list of triangle corners. Outlines inside another one are its holes. */
function fillOf(outlines) {
  const l = outlines.map(clean).filter(p => p.length > 2 && Math.abs(area(p)) > 1e-9), tri = [], depth = l.map((p, i) => l.filter((q, j) => j !== i && within(p[0], q)).length);
  l.forEach((p, i) => { if (depth[i] % 2) return; const holes = l.filter((q, j) => depth[j] === depth[i] + 1 && within(q[0], p)), v = q => q.map(([x, y]) => new T.Vector2(x, y)), all = [p, ...holes].flat(); T.ShapeUtils.triangulateShape(v(p), holes.map(v)).forEach(f => f.forEach(k => tri.push(all[k]))); });
  return tri;
}
const curve = (p, [x0, y0], cx, cy, x, y, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y]); } };
const cut = new Map();
/* One letter as triangles, 1 unit high, y up from the baseline. */
function letter(set, ch) {
  const key = (set === MONO ? 'm' : 's') + ch; if (cut.has(key)) return cut.get(key); const g = set[ch] || MONO[ch] || SANS[ch] || set['?'], out = []; if (!set[ch] && !MONO[ch] && !SANS[ch]) (self.__noGlyph = self.__noGlyph || new Set()).add(ch); let p;
  for (const [, op, a] of g[1].matchAll(/([MLQ])([^MLQ]*)/g)) { const n = a.split(' ').map(Number); if (op === 'M') out.push(p = [n]); else if (op === 'L') p.push(n); else curve(p, p[p.length - 1], n[0], n[1], n[2], n[3], 5); }
  const r = { w: g[0] / 1000, tri: fillOf(out).map(([x, y]) => [x / 1000, y / 1000]) }; cut.set(key, r); return r;
}
const setOf = font => /Sans/.test(font) ? SANS : MONO, sizeOf = font => +/([\d.]+)px/.exec(font)[1];
export const widthOf = (t, font) => [...String(t)].reduce((w, c) => w + letter(setOf(font), c).w, 0) * sizeOf(font);

/* The part of a canvas context that the labels use. */
class Pen {
  constructor() { this.pos = []; this.col = []; this.m = [1, 0, 0, 1, 0, 0]; this.old = []; this.path = []; this.fillStyle = this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1; this.font = '600 10px mono'; this.textAlign = 'left'; this.textBaseline = 'alphabetic'; this.inks = new Map(); }
  save() { this.old.push([this.m.slice(), this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.font]); } restore() { [this.m, this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.font] = this.old.pop(); }
  mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  scale(x, y) { this.mul(x, 0, 0, y, 0, 0); } translate(x, y) { this.mul(1, 0, 0, 1, x, y); } rotate(a) { this.mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); }
  put(tri, style) { let c = this.inks.get(style); if (!c) this.inks.set(style, c = new T.Color(style)); const m = this.m; for (const [x, y] of tri) { this.pos.push(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]); this.col.push(c.r, c.g, c.b, this.globalAlpha); } }
  fillRect(x, y, w, h) { this.put([[x, y], [x + w, y], [x + w, y + h], [x, y], [x + w, y + h], [x, y + h]], this.fillStyle); }
  strokeRect(x, y, w, h) { this.beginPath(); this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); this.stroke(); }
  beginPath() { this.path = []; } moveTo(x, y) { this.path.push({ p: [[x, y]] }); } get now() { return this.path[this.path.length - 1]; }
  lineTo(x, y) { this.path.length ? this.now.p.push([x, y]) : this.moveTo(x, y); } quadraticCurveTo(a, b, x, y) { const p = this.now.p; curve(p, p[p.length - 1], a, b, x, y, 12); } closePath() { if (this.path.length) this.now.shut = true; }
  arc(x, y, r, a, b) { const n = Math.max(6, Math.ceil(Math.min(Math.abs(b - a), Math.PI * 2) / .26)), full = Math.abs(b - a) >= Math.PI * 2 - 1e-3; if (full) { b = a + Math.PI * 2; this.path.push({ p: [], shut: true }); } for (let i = 0; i <= n - full; i++) this.lineTo2(x + Math.cos(a + (b - a) * i / n) * r, y + Math.sin(a + (b - a) * i / n) * r); }
  lineTo2(x, y) { if (this.path.length) this.now.p.push([x, y]); else this.moveTo(x, y); }
  roundRect(x, y, w, h, r) { this.path.push({ p: [], shut: true }); [[x + w - r, y + r, -.5], [x + w - r, y + h - r, 0], [x + r, y + h - r, .5], [x + r, y + r, 1]].forEach(([a, b, q]) => { for (let i = 0; i <= 8; i++) { const t = (q + i / 16) * Math.PI; this.now.p.push([a + Math.cos(t) * r, b + Math.sin(t) * r]); } }); }
  fill() { this.put(fillOf(this.path.map(q => q.p)), this.fillStyle); }
  /* A line is a strip for each piece, with a round joint where two pieces meet. */
  stroke() {
    const h = this.lineWidth / 2, tri = []; this.path.forEach(({ p, shut }) => { const n = p.length; for (let i = 0; i < n - (shut ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue; const x = -(b[1] - a[1]) / d * h, y = (b[0] - a[0]) / d * h; tri.push([a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] + x, a[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]); }
      if (n > 2) for (let i = shut ? 0 : 1; i < n - (shut ? 0 : 1); i++) for (let k = 0; k < 8; k++) tri.push(p[i], [p[i][0] + Math.cos(k * Math.PI / 4) * h, p[i][1] + Math.sin(k * Math.PI / 4) * h], [p[i][0] + Math.cos((k + 1) * Math.PI / 4) * h, p[i][1] + Math.sin((k + 1) * Math.PI / 4) * h]); });
    this.put(tri, this.strokeStyle);
  }
  measureText(t) { return { width: widthOf(t, this.font) }; }
  fillText(t, x, y, room) {
    t = String(t); const s = sizeOf(this.font), set = setOf(this.font), w = widthOf(t, this.font), k = room && w > room ? room / w : 1, tri = []; let at = x - (this.textAlign === 'center' ? w * k / 2 : this.textAlign === 'right' ? w * k : 0); const base = y + (this.textBaseline === 'middle' ? .345 * s : 0);
    for (const c of t) { const l = letter(set, c); for (const [a, b] of l.tri) tri.push([at + a * s * k, base - b * s]); at += l.w * s * k; } this.put(tri, this.fillStyle);
  }
}
const made = new Map();
/* Without a key the caller owns the geometry and must dispose of it. */
export function sketch(key, w, h, paint) {
  if (key && made.has(key)) return made.get(key); const x = new Pen(); x.textAlign = 'center'; x.textBaseline = 'middle'; paint(x, w, h);
  const n = x.pos.length / 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = x.pos[i * 2] / w - .5; pos[i * 3 + 2] = x.pos[i * 2 + 1] / h - .5; nor[i * 3 + 1] = 1; }
  // Every triangle faces up, so that lit print is lit from above.
  for (let i = 0; i + 2 < n; i += 3) { const a = i * 3, b = a + 3, c = a + 6; if ((pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) - (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) > 0) for (const k of [0, 2]) { const t = pos[b + k]; pos[b + k] = pos[c + k]; pos[c + k] = t; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(x.col), 4));
  if (key) { if (made.size > 700) { made.forEach(q => q.dispose()); made.clear(); } g.shared = true; made.set(key, g); } return g;
}
/* Ink keeps its own colour in any light. */
export const ink = () => new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
