/* The 3D stage for slides, drawn with Three.js. It takes the lists that decks.js makes.
   Something that keeps its id moves, turns and changes colour. New things rise, old ones sink. */
import { T, View, css, calm, mix, roundRect, slab, inkTexture, MONO, plane } from './scene.js';

const VARS = { 0: '--tile0', 1: '--g0', soft: '--tile1', x: '--tilex', a: '--g1', b: '--g2', c: '--g2', bad: '--bad', mute: '--mute' };
const color = c => c === 'y' ? '#ffd257' : css(VARS[c] || `--${c}`);
const inkOn = c => c === 'y' || c === 'soft' ? css('--on1') : c === '0' || c === 'x' ? css('--ink') : css('--onblue');
const keep = g => { g.shared = true; return g; };
const shapes = new Map(), shape = (key, make) => { if (!shapes.has(key)) shapes.set(key, keep(make())); return shapes.get(key); };
const block = (w, h, round) => shape(`b${w}|${h}|${round}`, () => slab(roundRect(-w / 2, -h / 2, w / 2, h / 2, round ? h / 2 : Math.min(.12, h / 4)), 1, .035));
const ball = () => shape('ball', () => new T.SphereGeometry(1, 20, 14)), rod = () => shape('rod', () => new T.BoxGeometry(1, 1, 1)), pin = () => shape('pin', () => { const g = new T.CylinderGeometry(1, 1, 1, 20); g.translate(0, .5, 0); return g; });
function gateShape(op) {
  const base = /AND/.test(op) ? 'AND' : /OR/.test(op) ? 'OR' : 'NOT';
  return shape('g' + base, () => {
    const s = new T.Shape();
    if (base === 'AND') { s.moveTo(-.5, -.52); s.lineTo(.1, -.52); s.absarc(.1, 0, .52, -Math.PI / 2, Math.PI / 2); s.lineTo(-.5, .52); s.closePath(); }
    else if (base === 'OR') { s.moveTo(-.56, -.52); s.quadraticCurveTo(.25, -.52, .62, 0); s.quadraticCurveTo(.25, .52, -.56, .52); s.quadraticCurveTo(-.24, 0, -.56, -.52); }
    else { s.moveTo(-.5, -.48); s.lineTo(.54, 0); s.lineTo(-.5, .48); s.closePath(); }
    return slab(s, .46, .05);
  });
}
const arcShape = () => shape('arc', () => { const s = new T.Shape(); s.moveTo(-.8, -.52); s.quadraticCurveTo(-.48, 0, -.8, .52); s.lineTo(-.68, .52); s.quadraticCurveTo(-.36, 0, -.68, -.52); s.closePath(); return slab(s, .46, .02); });

/* A line of text as a picture, cut to its own width. */
const probe = document.createElement('canvas').getContext('2d');
function text(t, ink) {
  probe.font = `600 96px ${MONO}`; const w = Math.min(3000, Math.ceil(probe.measureText(t).width) + 16);
  return { map: inkTexture(['S', t, ink].join('|'), w, 128, x => { x.fillStyle = ink; x.font = `600 96px ${MONO}`; x.fillText(t, w / 2, 68); }), ratio: w / 128 };
}
const paper = () => { const m = new T.Mesh(plane(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.renderOrder = 30; return m; };
/* Writes on a paper: s is the height of the letters and room the widest it may be. */
function write(m, t, s, room, ink) {
  m.visible = !!t; if (!t) return; const q = text(t, ink); let h = s * 1.32, w = h * q.ratio; if (room && w > room) { h *= room / w; w = room; }
  m.material.map = q.map; m.material.needsUpdate = true; m.scale.set(w, 1, h);
}

export function stage(host, o) {
  const V = new View(host, { phi: .52, theta: -.1, label: 'Slide in 3D. Drag to turn it.', ratio: () => .66, cap: .5 });
  const all = new Map(); let list = [], hot = [], pulses = [], first = true;
  V.scene.children.filter(l => l.isHemisphereLight).forEach(l => { l.intensity = 1.35; });
  const floor = new T.Mesh(plane(), new T.ShadowMaterial({ opacity: .2 })); floor.scale.set(60, 1, 60); floor.receiveShadow = true; floor.position.y = -.01; V.scene.add(floor);
  const sun = V.sun.shadow.camera; sun.left = -9; sun.right = 9; sun.top = 9; sun.bottom = -9; sun.updateProjectionMatrix();
  const mat = c => new T.MeshStandardMaterial({ color: new T.Color(color(c)), roughness: .5, metalness: .04 });
  const solid = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };

  function build(q) {
    const g = new T.Group(), it = { g, q: null, kind: q.k }; V.scene.add(g);
    if (q.k === 'b') { it.m = solid(block(q.w, q.h, q.round), mat(q.c)); it.f = paper(); it.s = paper(); it.m.userData.it = it; g.add(it.m, it.f, it.s); }
    if (q.k === 't') { it.f = paper(); g.add(it.f); }
    if (q.k === 'g') {
      const m = mat('soft'); it.m = solid(gateShape(q.op), m); it.f = paper(); g.add(it.m, it.f);
      if (/^(N|XN)/.test(q.op)) { const b = solid(pin(), mat('soft')); b.scale.set(.12, .34, .12); b.position.set(.72, .06, 0); it.b = b; g.add(b); }
      if (/^X/.test(q.op)) { const a = solid(arcShape(), m); g.add(a); }
    }
    if (q.k === 'w') {
      it.mat = mat(q.v ? '1' : '0'); const p = q.p, th = q.still ? .11 : .09, y = .09 + (q.lift || 0); it.len = 0; it.path = [];
      p.forEach((a, i) => { const j = new T.Mesh(ball(), it.mat); j.scale.setScalar(th / 2 * 1.02); j.position.set(a[0], y, a[1]); g.add(j); if (!i) return; const b = p[i - 1], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!d) return; const r = solid(rod(), it.mat); r.scale.set(d, th, th); r.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); r.rotation.y = -Math.atan2(a[1] - b[1], a[0] - b[0]); g.add(r); it.path.push([it.len, d, b, a]); it.len += d; });
      it.y = y; it.dots = [];
    }
    if (q.k === 'l') {
      const w = q.x1 - q.x0, h = q.y1 - q.y0, r = .22, t = q.slim ? .05 : .09, out = roundRect(-w / 2, -h / 2, w / 2, h / 2, r), hole = roundRect(-w / 2 + t, -h / 2 + t, w / 2 - t, h / 2 - t, r - t / 2); out.holes.push(new T.Path(hole.getPoints(6)));
      it.m = new T.Mesh(slab(out, .2, 0), mat(q.c)); it.gl = new T.Mesh(slab(roundRect(-w / 2, -h / 2, w / 2, h / 2, r), .2, 0), new T.MeshBasicMaterial({ color: color(q.c), transparent: true, opacity: .12, depthWrite: false })); g.add(it.m, it.gl); it.size = [w, h].map(x => x.toFixed(3)).join();
    }
    return it;
  }
  const tall = q => q.z !== undefined ? q.z : q.c === '0' ? .16 : q.c === 'soft' ? .24 : .42;
  const spot = q => q.k === 'l' ? [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2] : q.k === 'w' ? [0, 0] : [q.x, q.y];
  const paint = (m, c, k) => { if (m.from) m.material.color.lerpColors(m.from, m.to, k); };
  function aim(m, c) { m.from = m.material.color.clone(); m.to = new T.Color(color(c)); }
  function face(it, q) {
    if (q.k === 'b') { write(it.f, q.t, q.s || q.h * .6, q.w * .9, inkOn(q.c));
      if (q.sub === undefined) it.s.visible = false; else { write(it.s, String(q.sub), .34, 0, css('--ink')); const w = it.s.scale.x / 2; it.s.position.set(q.side === 'l' ? -q.w / 2 - .16 - w : q.side === 'r' ? q.w / 2 + .16 + w : 0, .02, q.side === 'l' || q.side === 'r' ? 0 : (q.side === 't' ? -1 : 1) * (q.h / 2 + (q.side === 't' ? .24 + tall(q) * .6 : .3))); } }
    if (q.k === 't') { write(it.f, q.t, q.s, 0, q.c ? color(q.c) : css(q.lift ? '--on1' : '--ink')); it.f.position.y = .03 + (q.lift || 0); }
    if (q.k === 'g') { write(it.f, q.op, .3, .82, inkOn(q.v ? '1' : 'soft')); it.f.position.set(/OR/.test(q.op) ? -.02 : q.op === 'NOT' ? -.17 : -.02, .475, 0); if (q.op === 'NOT') it.f.scale.multiplyScalar(.8); }
  }
  /* One thing goes from how it looks now to how `q` describes it. */
  function move(it, q, isNew, wait) {
    const p = it.q || q, a = spot(p), b = spot(q), g = it.g, x0 = g.position.x, z0 = g.position.z, turn = !isNew && q.k === 'b' && p.t !== q.t, h0 = it.h === undefined ? tall(q) : it.h, h1 = q.k === 'b' ? tall(q) : 0, y0 = isNew ? (q.up || 0) : g.position.y, y1 = q.up || 0; let faced = false; it.q = q; it.gone = false;
    if (q.k === 'b') { const geo = block(q.w, q.h, q.round); if (it.m.geometry !== geo) it.m.geometry = geo; aim(it.m, q.c); it.m.material.emissive.set(q.c === 'y' ? '#7a5200' : '#000000'); }
    if (q.k === 'g') { aim(it.m, q.v ? '1' : 'soft'); }
    if (q.k === 'l') { aim(it.m, q.c); it.gl.material.color.set(color(q.c)); }
    if (q.k === 'w') { it.m = it.m || { material: it.mat }; aim(it.m, q.c || (q.v ? '1' : '0')); }
    if (!turn) { face(it, q); faced = true; }
    if (it.tw) V.tweens.delete(it.tw); const flat = isNew && q.k !== 'w' && q.k !== 't';
    const far = Math.hypot(b[0] - x0, b[1] - z0) > .05 && !isNew;
    if (isNew) g.position.set(b[0], y0, b[1]); if (isNew) g.visible = false;
    it.tw = V.tween(isNew ? 420 : 460, k => {
      g.visible = true; g.position.x = isNew ? b[0] : mix(x0, b[0], k); g.position.z = isNew ? b[1] : mix(z0, b[1], k); g.position.y = mix(y0, y1, k) + (far && (q.hop || q.up) ? Math.sin(k * Math.PI) * .55 : 0) + (isNew && flat ? (1 - k) * 1.6 : 0);
      const s = isNew ? Math.max(.02, k) : 1; g.scale.setScalar(q.k === 'w' ? 1 : s); if (q.k === 'w' && isNew) g.scale.set(1, Math.max(.02, k), 1);
      if (it.m) paint(it.m, 0, k);
      if (q.k === 'b') { const h = it.h = mix(h0, h1, k); it.m.scale.y = h; if (turn && k >= .5 && !faced) { face(it, q); faced = true; } it.f.position.y = h + .014; const r = turn ? Math.sin(k * Math.PI) * (k < .5 ? 1 : -1) * .9 : 0; it.m.rotation.x = r; it.f.rotation.x = r; }
    }, null, wait || 0);
  }
  function drop(id, it) {
    if (it.gone) return; it.gone = true; if (it.tw) V.tweens.delete(it.tw); const y = it.g.position.y;
    it.tw = V.tween(260, k => { it.g.scale.setScalar(Math.max(.01, 1 - k)); it.g.position.y = y - k * .2; }, () => { clear(it); if (all.get(id) === it) all.delete(id); });
  }
  function clear(it) { V.scene.remove(it.g); it.g.traverse(m => { if (m.geometry && !m.geometry.shared) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function set(next, box) {
    list = next; const want = new Set(); let n = 0;
    next.forEach(q => {
      const id = q.k + q.id; want.add(id); let it = all.get(id);
      const remake = it && ((q.k === 'w' && !same(it.q.p, q.p)) || (q.k === 'g' && it.q.op !== q.op) || (q.k === 'l' && it.size !== [q.x1 - q.x0, q.y1 - q.y0].map(x => x.toFixed(3)).join()));
      if (remake) { clear(it); if (it.tw) V.tweens.delete(it.tw); all.delete(id); it = null; }
      if (!it) { it = build(q); all.set(id, it); move(it, q, true, remake ? 0 : Math.min(500, n++ * (first ? 16 : 9))); } else if (it.gone || !same(it.q, q)) { const back = it.gone; move(it, q, false); if (back) it.g.scale.setScalar(1); }
    });
    all.forEach((it, id) => { if (!want.has(id)) drop(id, it); });
    hot = [...all.values()].filter(it => !it.gone && it.kind === 'b' && it.q.tap).map(it => it.m); signals();
    if (box) { const to = [box[0] - .2, box[2] + .2, box[1] - .2, box[3] + .2, 0, Math.max(.45, box[4] || 0)], from = V.box.slice(); if (first) V.box = to; else if (!same(from, to)) V.tween(520, k => { V.box = from.map((v, i) => mix(v, to[i], k)); }); }
    first = false; V.draw();
  }
  /* Small balls run along every wire that carries a 1. */
  function signals() {
    pulses = []; all.forEach(it => { if (it.kind !== 'w') return; const on = it.q.v && !it.q.still && !it.gone && !calm(), n = on ? Math.max(1, Math.round(it.len / 1.5)) : 0; while (it.dots.length > n) it.g.remove(it.dots.pop()); while (it.dots.length < n) { const d = new T.Mesh(ball(), it.dm || (it.dm = new T.MeshBasicMaterial({ color: '#ffd257' }))); d.scale.setScalar(.085); it.dots.push(d); it.g.add(d); } if (n) pulses.push(it); });
  }
  V.tick = now => {
    if (calm()) return false; const t = now / 1000;
    pulses.forEach(it => { const n = it.dots.length; it.dots.forEach((d, i) => { const at = ((t * 1.7 / it.len + i / n) % 1) * it.len, s = it.path.find(([a, l]) => at <= a + l) || it.path[it.path.length - 1], k = (at - s[0]) / s[1]; d.position.set(mix(s[2][0], s[3][0], k), it.y + .05, mix(s[2][1], s[3][1], k)); }); });
    if (!V.spun) { V.theta = -.02 + Math.sin(t / 1.9) * .1; V.phi = .5 + Math.sin(t / 2.7) * .05; } return true;
  };
  const under = e => { const h = V.ray(e).intersectObjects(hot, false)[0]; return h && h.object.userData.it.q.tap; };
  /* Every block answers a tap: a switch changes, anything else jumps. */
  function jump(it) { const y = it.g.position.y, a = it.g.rotation.y; V.tween(520, k => { it.g.position.y = y + Math.sin(k * Math.PI) * .9; it.g.rotation.y = a + k * Math.PI * 2; }, () => { it.g.rotation.y = 0; it.g.position.y = it.q.up || 0; }); }
  V.tap = e => { const k = under(e); if (k && o.tap) return o.tap(k); const h = V.ray(e).intersectObjects([...all.values()].filter(it => it.kind === 'b' && !it.gone).map(it => it.m), false)[0]; if (h) jump(h.object.userData.it); };
  /* A burst of small blocks when a challenge is done. */
  function cheer() {
    if (calm()) return; const b = V.box, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, g = shape('bit', () => slab(roundRect(-.5, -.5, .5, .5, .12), 1, .04));
    const bits = Array.from({ length: 46 }, (_, i) => { const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: ['#ffd257', '#4f8bff', '#ff8a4c', '#35c48d', '#b07bff'][i % 5], roughness: .5 })), a = i * 2.4, r = 1.5 + (i * 37 % 100) / 100 * (b[1] - b[0]) * .55; m.scale.setScalar(.1 + (i % 4) * .035); m.castShadow = true; V.scene.add(m); return { m, x: Math.cos(a) * r, z: Math.sin(a) * r * .6, h: 1.4 + (i * 53 % 100) / 60, s: 3 + i % 5 }; });
    V.tween(1500, () => 0, () => bits.forEach(q => { V.scene.remove(q.m); q.m.material.dispose(); })); const t0 = performance.now();
    V.tween(1500, () => { const k = Math.min(1, (performance.now() - t0) / 1450), e = 1 - (1 - k) * (1 - k); bits.forEach(q => { q.m.position.set(cx + q.x * e, Math.max(.06, 4 * q.h * k * (1 - k) + .1), cz + q.z * e); q.m.rotation.set(q.s * k * 2, q.s * k, 0); q.m.scale.multiplyScalar(k > .8 ? .93 : 1); }); });
  } V.hover = e => { V.canvas.style.cursor = under(e) ? 'pointer' : ''; };
  const redo = () => { const l = list, b = V.box; all.forEach(clear); all.clear(); V.tweens.clear(); first = true; set(l); V.box = b; }, mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', redo); addEventListener('themechange', redo);
  return { set, cheer, reset() { V.spun = false; V.draw(); }, destroy() { mq.removeEventListener('change', redo); removeEventListener('themechange', redo); V.canvas.style.cursor = ''; V.destroy(); } };
}
