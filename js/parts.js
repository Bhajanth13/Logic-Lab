/* Lab parts as solid models. Every size is in millimetres, from the usual drawing of the part, and each
   function returns geometry in mm with the panel at y = 0. Round parts are turned from a profile, moulded
   parts are lofted between outlines, and bent metal is swept along its path. */
import * as T from './vendor/three.module.min.js';

export const MM = {
  dip: { pitch: 2.54, row: 7.62, width: 6.35, length: { 14: 19.05, 16: 19.56 }, height: 3.3, stand: .51, lead: 1.52, tip: .46, thick: .25, draft: 7, notch: 1.02, below: 3.2 },   // JEDEC MS-001 DIP
  led: { d: 5, flange: 5.8, h: 8.6, base: 1 },                          // 5 mm round LED
  toggle: { thread: 6, pitch: .75, nut: 8, washer: 10.5, bat: 10.4, tip: 2.9, root: 2.1, swing: 12.5 },     // MTS miniature toggle, 1/4 inch bush
  jack: { d: 6.4, bore: 2.05, h: 4.6 }, plug: { pin: 2, body: 9.5, thick: 5.2, tip: [5.35, 10.9] },   // 2 mm patch socket and stacking plug
  digit: { w: 12.6, h: 19, t: 8, tall: 14.2, slant: 10, line: 1.9 },    // 0.56 inch 7-segment display
  rocker: { w: 15, d: 10.5, open: 13, h: 2 },                           // KCD11 rocker switch
  push: { d: 15, cap: 9.6 }, screw: { d: 5.5, h: 2 }                    // push button, M3 pan head
};

/* Turned part: points of [radius, height]. A corner that should stay sharp is written twice. */
export const turn = (pts, n = 32) => { const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n); g.computeVertexNormals(); return g; };
const join = list => { const pos = [], nor = [], idx = []; let at = 0; list.forEach(g => { g = g.index ? g : (() => { const c = g.clone(); c.setIndex([...Array(c.attributes.position.count).keys()]); return c; })(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...[...g.index.array].map(i => i + at)); at += g.attributes.position.count; }); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setIndex(idx); return o; };
export { join };

/* Outline of a rounded rectangle, with an optional half-round notch in its left end. Same number of points every time. */
function outline(w, d, r, notch = 0, nr = 0) {
  const p = [], q = 6; const arc = (cx, cz, a) => { for (let i = 0; i <= q; i++) { const t = a + i / q * Math.PI / 2; p.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } };
  arc(w / 2 - r, d / 2 - r, 0); arc(-w / 2 + r, d / 2 - r, Math.PI / 2); if (nr) for (let i = 0; i <= 14; i++) { const t = Math.PI / 2 - i / 14 * Math.PI; p.push([-w / 2 + Math.cos(t) * notch, Math.sin(t) * nr]); } arc(-w / 2 + r, -d / 2 + r, Math.PI); arc(w / 2 - r, -d / 2 + r, Math.PI * 1.5); return p;
}
/* Moulded part: outlines at rising heights, closed at both ends. Faces are flat unless they turn a small angle. */
export function loft(rings, open) {
  const pos = [], n = rings[0].p.length, v = (a, b, c) => pos.push(...a, ...b, ...c), at = (r, i) => [r.p[(i + n) % n][0], r.y, r.p[(i + n) % n][1]];
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const a = at(rings[k - 1], i), b = at(rings[k - 1], i + 1), c = at(rings[k], i + 1), d = at(rings[k], i); v(a, d, b); v(b, d, c); }
  const cap = (r, up) => { const s = r.p.map(([x, z]) => new T.Vector2(x, z)); T.ShapeUtils.triangulateShape(s, []).forEach(([a, b, c]) => { const A = [s[a].x, r.y, s[a].y], B = [s[b].x, r.y, s[b].y], C = [s[c].x, r.y, s[c].y], f = (B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0]) < 0; f === up ? v(A, B, C) : v(A, C, B); }); };
  if (!open) cap(rings[0], false); cap(rings[rings.length - 1], true); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/* Bent strip of metal: stations of [across, height, width], with one thickness. */
function strip(st, thick) {
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), sec = st.map(([z, y, w], i) => { const p = st[Math.max(0, i - 1)], q = st[Math.min(st.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nz = -(q[1] - p[1]) / l * thick / 2, ny = (q[0] - p[0]) / l * thick / 2; return [[-w / 2, y + ny, z + nz], [w / 2, y + ny, z + nz], [w / 2, y - ny, z - nz], [-w / 2, y - ny, z - nz]]; });
  for (let i = 1; i < sec.length; i++) for (let k = 0; k < 4; k++) quad(sec[i - 1][k], sec[i - 1][(k + 1) % 4], sec[i][(k + 1) % 4], sec[i][k]); quad(...sec[0].slice().reverse()); quad(...sec[sec.length - 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

/* ---------- DIP package ---------- */
export function dipBody(n) {
  const D = MM.dip, L = D.length[n], W = D.width, y0 = D.stand, mid = y0 + D.height * .5, top = y0 + D.height, s = Math.tan(D.draft * Math.PI / 180), r = .18, o = (w, d, k) => outline(w, d, r, k ? D.notch * 1.1 : 0, D.notch), a = s * (mid - y0), b = s * (top - mid);
  return loft([{ y: y0, p: o(L - 2 * a - .3, W - 2 * a - .3) }, { y: y0 + .15, p: o(L - 2 * a, W - 2 * a) }, { y: mid - .06, p: o(L, W) }, { y: mid + .06, p: o(L, W) }, { y: mid + .55, p: o(L - 2 * s * .55, W - 2 * s * .55) }, { y: mid + .56, p: o(L - 2 * s * .55, W - 2 * s * .55, 1) }, { y: top - .12, p: o(L - 2 * b, W - 2 * b, 1) }, { y: top, p: o(L - 2 * b - .24, W - 2 * b - .24, 1) }]);
}
/* One lead, on the +z side: out of the body, round the bend, down past the shoulder to the thin tip. */
export function dipLead(down = MM.dip.below) {
  const D = MM.dip, y = D.stand + D.height * .5, z0 = D.width / 2 - .3, z1 = D.row / 2, r = .55, st = [[z0, y, D.lead], [z1 - r, y, D.lead]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 2; st.push([z1 - r + Math.sin(t) * r, y - r + Math.cos(t) * r, D.lead]); }
  st.push([z1 + .04, .12, D.lead], [z1 + .05, -.18, D.tip * 1.5], [z1 + .06, -.42, D.tip], [z1 + .06, -down + .35, D.tip], [z1 + .06, -down, D.tip * .45]); return strip(st, D.thick);
}
/* ---------- ZIF socket: a moulded base with a slot for each lead, and a cam lever ---------- */
export function zifBase(l, w, h) { const o = (a, b, r = .7) => outline(a, b, r); return loft([{ y: 0, p: o(l, w) }, { y: h - .5, p: o(l, w) }, { y: h, p: o(l - .9, w - .9) }]); }
export function zifTop(l, w, h, y) { const o = (a, b) => outline(a, b, .5); return loft([{ y, p: o(l, w) }, { y: y + h - .35, p: o(l, w) }, { y: y + h, p: o(l - .7, w - .7) }]); }
export const zifLever = len => { const rod = turn([[0, 0], [.55, 0], [.55, len], [0, len]], 14), knob = turn([[0, len - .4], [.9, len - .4], [1.15, len], [1.2, len + 1.6], [.95, len + 2.3], [0, len + 2.5]], 18), axle = new T.CylinderGeometry(.6, .6, 4.2, 14); axle.rotateX(Math.PI / 2); return [join([rod, axle]), knob]; };

/* ---------- 2 mm patch socket and stacking plug ---------- */
/* The socket: a flange on the panel, a waist, a collar with a round rim, and a funnel that guides the pin. */
export const jack = () => { const { d, bore, h } = MM.jack, R = d / 2, b = bore / 2, p = [[R + .1, 0], [R + .1, .45], [R + .1, .45], [R - .15, .6], [R - .15, .6], [R - .45, .95], [R - .45, 1.45], [R - .1, 1.8], [R - .1, 1.8], [R + .05, 2.1], [R + .05, h - .7]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 2; p.push([R - .5 + Math.cos(t) * .55, h - .7 + Math.sin(t) * .7]); } p.push([b + .85, h], [b + .85, h], [b + .55, h - .25], [b + .4, h - .9]); return turn(p, 22); };
export const jackSleeve = () => { const { bore, h } = MM.jack, b = bore / 2; return turn([[b + .42, h - .9], [b + .38, h - .78], [b + .08, h - .78], [b, h - .92], [b, h - .92], [b, .4], [0, .4]], 18); };
/* The plug lies flat against its cable: a housing with a stepped shoulder for the thumb, ribs on both sides,
   a slot, a second socket on top for the next plug, and a sprung pin. The pin is on the axis x = 0. */
export const plugBody = () => {
  const { thick } = MM.plug, s = new T.Shape(), pts = [[-2.6, .5], [2.5, .5], [2.7, 1.15], [3.55, 1.6], [3.4, 2.05], [4.45, 2.5], [4.3, 2.95], [5.35, 3.4], [5.2, 3.85], [6.2, 4.35], [6.2, 8.8], [5.6, 9.45], [-2.05, 9.45], [-2.6, 8.9]]; pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: thick - .7, bevelEnabled: true, bevelThickness: .35, bevelSize: .3, bevelOffset: -.3, bevelSegments: 3 }); g.translate(0, 0, -(thick - .7) / 2); const list = [g];
  [-1, 1].forEach(z => { for (let i = 0; i < 6; i++) { const b = new T.BoxGeometry(.32, i < 2 ? 5.2 : 4.1 - i * .12, .22); b.translate(-1.5 + i * 1.02, i < 2 ? 5 : 6.1, z * (thick / 2 + .05)); list.push(b); } });
  const n = turn([[1.75, 0], [1.75, .5], [1.35, .9], [1.3, 1.7], [1.1, 1.9], [0, 1.9]], 18); n.rotateZ(-.5); n.translate(4.45, 9.25, 0); list.push(n); return join(list);
};
export const plugMetal = () => { const R = MM.plug.pin / 2, list = [turn([[1.35, -.2], [1.35, .55], [1.1, .6]], 20), turn([[0, -8.4], [.35, -8.35], [R * .95, -7.2], [R, -6.9], [R, -6.9], [R * .62, -6.8], [R * .62, -1.2], [R, -1.1], [R, -1.1], [R, -.2], [1.35, -.2]], 18), turn([[1.75, 9.4], [1.75, 9.62], [1.45, 9.68], [1.05, 9.66], [1.02, 9.4], [1.02, 6]], 24)]; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; q.push([R * .72 + Math.sin(t * Math.PI) * .42, -6.7 + t * 5.4, .75]); } const g = strip(q, .14); g.rotateY(a); list.push(g); } return join(list); };
export const plugDark = () => { const h = new T.CylinderGeometry(1, 1, .04, 20), b = new T.BoxGeometry(.75, 1.35, MM.plug.thick + .06); h.translate(0, 9.45, 0); b.translate(5.1, 7.6, 0); return join([h, b]); };

/* ---------- Logic probe ---------- */
/* A pen with a steel needle, a ribbed grip, three lamps and its cable at the end. The tip is at the origin. */
export const probeBody = () => { const p = [[1.5, 13], [2.6, 14], [3.4, 20], [6.2, 32]]; for (let i = 0; i < 7; i++) { const y = 34 + i * 3.4; p.push([6.6, y], [7.3, y + .7], [7.3, y + 2.1], [6.6, y + 2.8]); } p.push([7.3, 60], [7.3, 112], [7.3, 112], [6.4, 118], [3.4, 122], [3, 122], [3, 134], [0, 134]); return turn(p, 28); };
export const probeTip = () => turn([[0, 0], [.4, .7], [.95, 6], [.95, 13.5], [0, 13.5]], 16);
export const probeLamp = () => { const g = new T.SphereGeometry(2, 16, 10); g.scale(1, 1.25, .75); return g; };

/* ---------- Miniature toggle switch ---------- */
export const toggleBush = () => { const { thread, pitch } = MM.toggle, R = thread / 2, p = [[R, 0]]; for (let y = 1.9; y < 5.4; y += pitch) p.push([R, y], [R - .32, y + pitch / 2]); p.push([R, 5.5], [R, 5.5], [R - .3, 5.8], [1.9, 5.8], [1.9, 5.8], [1.7, 5.2], [0, 5.2]); return turn(p, 26); };
export const hexNut = (af, bore, h) => { const R = af / Math.sqrt(3), s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(R, 0); } s.closePath(); const o = new T.Path(); o.absarc(0, 0, bore / 2, 0, Math.PI * 2, true); s.holes.push(o); const g = new T.ExtrudeGeometry(s, { depth: h - .4, bevelEnabled: true, bevelThickness: .2, bevelSize: .25, bevelOffset: -.25, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, .2); g.rotateX(-Math.PI / 2); return g; };
export const washer = (R, r, h) => turn([[r, 0], [R, 0], [R, 0], [R, h * .7], [R - .15, h], [r, h], [r, h], [r, 0]], 30);
export const bat = () => { const { bat: l, tip, root } = MM.toggle, a = root / 2, b = tip / 2, p = [[0, -.6], [a + .55, -.6], [a + .75, 0], [a + .5, .55], [a, .8], [a, 1.2]]; p.push([b, l - 1.6]); for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2; p.push([Math.cos(t) * b, l - 1.6 + Math.sin(t) * 1.5]); } return turn(p, 22); };

/* ---------- 5 mm LED in a panel holder ---------- */
export const ledLens = () => { const { d, flange, h, base } = MM.led, R = d / 2, F = flange / 2, p = [[0, 0], [F, 0], [F, 0], [F, base - .1], [F - .1, base], [R, base], [R, base], [R, h - R]]; for (let i = 1; i <= 10; i++) { const t = i / 10 * Math.PI / 2; p.push([Math.cos(t) * R, h - R + Math.sin(t) * R]); } return turn(p, 28); };
export const ledHolder = () => turn([[4.1, 0], [4.1, .7], [3.95, 1], [3.95, 1], [3.5, 2.1], [3.2, 2.3], [2.62, 2.3], [2.62, 2.3], [2.62, .2]], 30);
/* The two plates inside the lens: the cup that holds the crystal, and the post with the bond wire. */
export const ledInside = () => { const a = new T.BoxGeometry(1.5, 2.6, .5), b = new T.BoxGeometry(.7, 3, .5), cup = turn([[.3, 0], [.85, .75], [.7, .75], [.2, .15], [0, .15]], 14); a.translate(-.6, 2.4, 0); b.translate(.95, 2.6, 0); cup.translate(-.5, 3.7, 0); return join([a, b, cup]); };

/* ---------- 0.56 inch 7-segment display ---------- */
export const digitBody = () => { const { w, h, t } = MM.digit, o = (a, b) => outline(a, b, .25); return loft([{ y: 0, p: o(w, h) }, { y: t - .3, p: o(w, h) }, { y: t, p: o(w - .5, h - .5) }]); };
/* A segment is a bar with pointed ends, leaning 10 degrees. */
export function segment(k) {
  const { tall, slant, line } = MM.digit, H = tall / 2, W = 7.7, t = line / 2, gap = .28, s = new T.Shape(), flat = 'adg'.includes(k), y = { a: H, g: 0, d: -H }[k], x = { b: W / 2, c: W / 2, e: -W / 2, f: -W / 2 }[k], up = 'bf'.includes(k); let p;
  if (flat) { const a = -W / 2 + gap, b = W / 2 - gap; p = [[a, y], [a + t, y + t], [b - t, y + t], [b, y], [b - t, y - t], [a + t, y - t]]; } else { const a = up ? gap : -H + gap, b = up ? H - gap : -gap; p = [[x, a], [x + t, a + t], [x + t, b - t], [x, b], [x - t, b - t], [x - t, a + t]]; }
  const lean = Math.tan(slant * Math.PI / 180); p.forEach(([a, b], i) => i ? s.lineTo(a + b * lean, b) : s.moveTo(a + b * lean, b)); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
}
export const digitDot = () => { const g = new T.CylinderGeometry(.95, .95, .12, 22); g.translate(5.1, .06, MM.digit.tall / 2 + .4); return g; };

/* ---------- Rocker switch, push button, screw ---------- */
export function rockerFrame() { const { w, d, h } = MM.rocker, r = (a, b, q) => { const s = new T.Shape(outline(a, b, q).map(([x, z]) => new T.Vector2(x, z))); return s; }, s = r(w, d, 1.2); s.holes.push(new T.Path(outline(w - 3.2, d - 3, .5).map(([x, z]) => new T.Vector2(x, z)))); const g = new T.ExtrudeGeometry(s, { depth: h - .7, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelOffset: -.35, bevelSegments: 3 }); g.translate(0, 0, .35); g.rotateX(-Math.PI / 2); return g; }
/* The key is two faces that meet in a shallow V. */
export function rockerKey() { const w = MM.rocker.w - 3.6, d = MM.rocker.d - 3.4, s = new T.Shape(); s.moveTo(-w / 2, -3); s.lineTo(w / 2, -3); s.lineTo(w / 2, 2.5); s.quadraticCurveTo(w / 2 - .1, 2.9, w / 2 - .6, 2.75); s.lineTo(.4, 1.12); s.quadraticCurveTo(0, 1, -.4, 1.12); s.lineTo(-w / 2 + .6, 2.75); s.quadraticCurveTo(-w / 2 + .1, 2.9, -w / 2, 2.5); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - .4, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelOffset: -.2, bevelSegments: 2 }); g.translate(0, 0, -(d - .4) / 2); return g; }
export const pushRing = () => turn([[7.5, 0], [7.5, 1], [7.5, 1], [7, 2], [6.4, 2.6], [5.6, 2.9], [5.1, 2.9], [5.1, 2.9], [5, 2.4], [5, .2]], 40);
export const pushCap = () => { const R = MM.push.cap / 2; return turn([[R, 0], [R, 3.9], [R, 3.9], [R - .2, 4.5], [R - .7, 4.8], [R - 1.4, 4.7], [2, 4.42], [0, 4.3]], 36); };
export const screw = () => { const { d, h } = MM.screw, R = d / 2; return turn([[R, 0], [R, .5], [R - .15, 1.1], [R - .7, 1.7], [R - 1.5, h], [0, h]], 26); };
export const screwCross = () => { const a = new T.BoxGeometry(2.9, .1, .62), b = new T.BoxGeometry(.62, .1, 2.9); return join([a, b]); };
/* Jumper wire end: a square crimp housing, 2.5 mm wide, with its latch window and pin. Axial resistor, a quarter watt. */
export const jumper = () => { const o = (a, r = .35) => outline(a, a, r); return loft([{ y: .1, p: o(2.1) }, { y: .3, p: o(2.4) }, { y: 8.6, p: o(2.4) }, { y: 8.8, p: o(2.2) }]); };
export const jumperPin = () => { const p = new T.BoxGeometry(.64, 3.4, .64), w = [0, 1].map(i => { const b = new T.BoxGeometry(i ? 2.46 : .9, 1.9, i ? .9 : 2.46); b.translate(0, 5.6, 0); return b; }); p.translate(0, -1.4, 0); return join([p, ...w]); };
export const resistor = () => turn([[0, -3.15], [.6, -3.15], [1, -2.85], [1.2, -2.4], [1.18, -1.9], [.98, -1.5], [.98, 1.5], [1.18, 1.9], [1.2, 2.4], [1, 2.85], [.6, 3.15], [0, 3.15]], 22);
/* Control knob: a skirt, a grooved grip and a bright cap. */
export const dial = () => { const s = new T.Shape(), n = 24; for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, R = 5.2 + (i % 4 < 2 ? 0 : -.35); i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(R, 0); } const g = new T.ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelOffset: -.4, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, 1.6, 0); const b = turn([[7, 0], [7, .7], [6.6, 1.5], [5, 1.8], [0, 1.8]], 40); return join([g, b]); };
export const dialTop = () => { const a = turn([[4.1, 8.9], [4.1, 9.5], [3.8, 9.8], [0, 9.8]], 32), b = new T.BoxGeometry(.7, .16, 3); b.translate(0, 9.86, -2.3); return join([a, b]); };
export const foot = () => turn([[0, -9], [6, -9], [7, -8.4], [8, 0], [0, 0]], 26);

/* A room with lamps, made once, so that metal has something to reflect. */
let sky = null;
export function room(gl) {
  if (sky) return sky; const s = new T.Scene(), box = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(0, 5, 0, 24, 14, 24, '#c9ced8', .55); box(0, -1.9, 0, 23, .1, 23, '#8d8577', .5); box(-4, 11.6, -2, 5, .1, 9, '#ffffff', 7); box(5, 11.6, 3, 3, .1, 8, '#fff4e2', 5); box(-11.6, 5, 2, .1, 6, 8, '#eaf1ff', 3.2); box(6, 4, 11.6, 6, 3, .1, '#59616f', .8); const p = new T.PMREMGenerator(gl); sky = p.fromScene(s, .03).texture; p.dispose(); return sky;
}
