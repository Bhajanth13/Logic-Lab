/* The 3D parts, drawn with Three.js: the map board and the folding map.
   One renderer is shared, and a frame is drawn only when something moves. */
import * as T from './vendor/three.module.min.js';
import { sketch, ink } from './vector.js';
import { roller } from './roll.js';
const K = self.KM, D = self.KD;

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let gl = null;
function renderer() {
  if (gl) return gl;
  gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.setPixelRatio(Math.min(Math.max(devicePixelRatio || 1, 2), 3));   // at least double, so thin lines stay solid
  gl.domElement.className = 'gl';
  return gl;
}

/* A mounted scene: camera orbit, fitting, tap against drag, drawing on demand. */
class View {
  constructor(host, { theta = 0, phi = .62, ratio = () => 1, cap = .78, label }) {
    this.host = host; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .1, 200);
    this.home = { theta, phi }; this.theta = theta; this.phi = phi; this.ratio = ratio; this.cap = cap; this.tweens = new Set(); this.box = [-3, 3, -3, 3, 0, .5];
    const r = this.gl = renderer(); this.canvas = r.domElement; host.appendChild(this.canvas);
    this.canvas.setAttribute('role', 'img'); this.canvas.setAttribute('aria-label', label);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xb9c4d8, 1.55));
    const sun = this.sun = new T.DirectionalLight(0xffffff, 1.75); sun.position.set(-5, 13, 6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; this.scene.add(sun, sun.target);
    this.off = []; const on = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    let down = null;
    on(this.canvas, 'pointerdown', e => { down = { x: e.clientX, y: e.clientY, th: this.theta, ph: this.phi, id: e.pointerId, moved: false }; });
    on(this.canvas, 'pointermove', e => {
      if (!down) { this.hover && e.pointerType === 'mouse' && this.hover(e); return; }
      if (e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) < 8) return;
      if (!down.moved) { down.moved = true; try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* already gone */ } }
      if (this.drag && this.drag(e, dx, dy, down)) return this.draw();
      this.theta = down.th - dx * .008; if (e.pointerType === 'mouse' || this.free) this.phi = clamp(down.ph - dy * .006, this.free ? 0 : .02, 1.35);
      this.spun = true; this.draw();
    });
    on(this.canvas, 'pointerup', e => { if (down && !down.moved && this.tap) this.tap(e); down = null; });
    on(this.canvas, 'pointercancel', () => { down = null; });
    on(this.canvas, 'pointerleave', () => { this.leave && this.leave(); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host);
    this.size();
  }
  fit() { return !!this.host.closest('.fit'); }
  size() {
    const w = this.host.clientWidth; if (!w) return;
    // In a one-screen layout the page sets the height. Elsewhere it follows the width.
    const h = this.fit() ? this.host.clientHeight : Math.round(Math.min(w * this.ratio(w), Math.max(150, innerHeight * this.cap))); if (!h) return;
    if (w === this.w && h === this.h) return this.draw();
    this.w = w; this.h = h; this.gl.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.resized && this.resized(w); this.draw();
  }
  /* Put the camera where the box [x0, x1, z0, z1, y0, y1] fills the view and sits in its middle. */
  place() {
    const dir = new T.Vector3(Math.sin(this.phi) * Math.sin(this.theta), Math.cos(this.phi), Math.sin(this.phi) * Math.cos(this.theta));
    const f = Math.tan(this.cam.fov * Math.PI / 360) * .97, a = this.cam.aspect, [x0, x1, z0, z1, y0, y1] = this.box;
    const fwd = dir.clone().negate(), right = new T.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta)), up = right.clone().cross(fwd);
    const eye = new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), pts = []; let dist = 10;
    for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [y0, y1]) pts.push(new T.Vector3(x, y, z).sub(eye));
    let sx = 0, sy = 0;
    for (let k = 0; k < 6; k++) {
      let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity, more = -Infinity;
      for (const p of pts) { const d = dist - p.dot(dir), h = (p.dot(right) - sx) / d, v = (p.dot(up) - sy) / d; l = Math.min(l, h); r = Math.max(r, h); b = Math.min(b, v); t = Math.max(t, v); }
      sx += (l + r) / 2 * dist; sy += (b + t) / 2 * dist;
      for (const p of pts) more = Math.max(more, p.dot(dir) + Math.abs(p.dot(right) - sx) / (f * a), p.dot(dir) + Math.abs(p.dot(up) - sy) / f);
      dist = more;
    }
    eye.addScaledVector(right, sx).addScaledVector(up, sy);
    this.cam.up.copy(up); this.cam.position.copy(eye).addScaledVector(dir, dist); this.cam.lookAt(eye);
  }
  draw() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame(now => { this.raf = 0; this.frame(now); }); }
  frame(now) {
    if (this.dead) return;
    // Steady motion, such as a signal in a wire, runs at 30 frames a second.
    if (this.tick && !this.tweens.size && now - (this.last || 0) < 30) return this.draw(); this.last = now;
    const more = this.tick && this.tick(now);
    for (const t of [...this.tweens]) {
      if (t.start === undefined) t.start = now;
      const k = t.ms <= 0 || calm() ? 1 : clamp((now - t.start - (t.wait || 0)) / t.ms, 0, 1);
      t.run(ease(k)); if (k === 1) { this.tweens.delete(t); t.done && t.done(); }
    }
    this.place(); this.gl.toneMapping = this.tone || T.NoToneMapping; this.gl.render(this.scene, this.cam);
    if (this.tweens.size || more) this.draw();
  }
  tween(ms, run, done, wait) { const t = { ms, run, done, wait }; this.tweens.add(t); this.draw(); return t; }
  reset(phi) { const a = this.theta, b = this.phi, c = phi === undefined ? this.home.phi : phi; this.tween(450, t => { this.theta = mix(a, this.home.theta, t); this.phi = mix(b, c, t); }); }
  ray(e) {
    const r = this.canvas.getBoundingClientRect(), R = new T.Raycaster();
    R.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), this.cam); return R;
  }
  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach(f => f());
    this.scene.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (!m.shared) { m.map && !m.map.shared && m.map.dispose(); m.dispose(); } }); });
    if (this.canvas.parentNode === this.host) this.canvas.remove();
  }
}

/* ---------- Shapes and lettering ---------- */
function roundRect(x0, y0, x1, y1, r) {
  const s = new T.Shape(), w = x1 - x0, h = y1 - y0; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s;
}
function slab(shape, h, bevel, steps = 3, curve = 8) {
  const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.001, h - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: curve });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2); return g;           // now lies flat, with its foot at y = 0
}
let tileGeo; const tile = () => { if (!tileGeo) { tileGeo = slab(roundRect(-.47, -.47, .47, .47, .1), 1, .035); tileGeo.shared = true; } return tileGeo; };
let planeGeo; const plane = () => { if (!planeGeo) { planeGeo = new T.PlaneGeometry(1, 1); planeGeo.rotateX(-Math.PI / 2); planeGeo.shared = true; } return planeGeo; };

const inks = new Map();
function inkTexture(key, w, h, paint) {
  if (inks.has(key)) return inks.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; paint(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.shared = true;
  if (inks.size > 260) { inks.forEach(q => q.dispose()); inks.clear(); }
  inks.set(key, t); return t;
}
const MONO = '"IBM Plex Mono", Consolas, monospace';
const label = (text, color, size, w = 256, h = 128) => sketch(['L', text, color, size, w].join('|'), w, h, x => { x.fillStyle = color; x.font = `600 ${size}px ${MONO}`; x.fillText(text, w / 2, h / 2); });
const face = (v, cell, dark, soft) => sketch(['F', v, cell, dark, soft].join('|'), 160, 160, x => {
  if (v !== null && v !== undefined) { x.fillStyle = v === 0 ? soft : dark; x.font = `600 78px ${MONO}`; x.fillText(v === 2 ? 'X' : v, 80, 62); }
  x.fillStyle = v === 0 ? soft : dark; x.font = `600 32px ${MONO}`; x.fillText(cell, 80, 124);
});

/* ---------- The board ---------- */
const TALL = { 0: .14, 1: .4, 2: .27, null: .14 };
const GAP = 1.5;

export function board(host, o) {
  let rolled = 0, now = 0, skin = null, V, L, tiles = [], groups = [], dress = [], stacked = false, cur = null, mats = null, theme = '', built = '', hot = -1, spots = [];
  V = new View(host, { phi: 0, label: 'K-map in 3D, seen from above. Drag to turn it. Use the flat view for keyboard and screen readers.', ratio: w => ratio(w) });
  // It starts exactly from above, from so far away that no tile leans. Turning it brings the depth back.
  V.free = true; V.canvas.style.touchAction = 'none'; V.cam.near = 1; V.cam.far = 1000; const place = V.place;
  V.place = function () { this.cam.fov = mix(3, 26, clamp(this.phi / .4, 0, 1)); this.cam.updateProjectionMatrix(); place.call(this); if (skin) skin.turn(); };

  function ratio(w) { if (stacked) return wide(w) ? .85 : 1.15; const e = extent(w); return clamp((e[3] - e[2]) / (e[1] - e[0]), .5, 1.7); }
  function wide(w) { if (host.closest('.fit') && host.clientHeight) return host.clientWidth / host.clientHeight > 1.1; return (w || (V && V.w) || host.clientWidth) > 560; }
  function slot(i, w) {
    const many = L.maps.length, X = L.cols.length + GAP, Z = L.rows.length + GAP;
    if (many === 1) return [0, 0, 0];
    if (stacked) return [0, 2.3 * [0, 1, 3, 2][i], 0];       // stacked in Gray order, so touching layers differ by one letter
    const cols = many === 2 ? (wide(w) ? 2 : 1) : 2, rows = many / cols;
    return [((i % cols) - (cols - 1) / 2) * X, 0, (Math.floor(i / cols) - (rows - 1) / 2) * Z];
  }
  function extent(w) {
    if (!L) L = D.layoutFor(o); const many = L.maps.length, Q = L.cols.length, R = L.rows.length, cols = many === 1 || stacked ? 1 : many === 2 ? (wide(w) ? 2 : 1) : 2, rows = stacked ? 1 : many / cols;
    const dx = (cols - 1) / 2 * (Q + GAP), dz = (rows - 1) / 2 * (R + GAP);
    // On a computer the empty space on the right matches the row labels, so the tiles sit in the middle.
    return [-dx - Q / 2 - 1.05, dx + Q / 2 + (many === 1 && matchMedia('(min-width:760px)').matches ? 1.05 : .25), -dz - R / 2 - .95, dz + R / 2 + (many > 1 ? .75 : .2), 0, stacked ? 2.3 * (many - 1) + .4 : .3];
  }
  function materials() {
    const key = ['--card', '--ink', '--mute', '--tile1', '--tilex', '--deck'].map(css).join(); if (key === theme) return;
    theme = key; built = '';
    const m = (c, r = .62) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: .02 });
    mats = { deck: m(css('--deck'), .5), 0: m(css('--tile0')), 1: m(css('--tile1'), .45), 2: m(css('--tilex')), sel: m(css('--g0'), .4), at: m(css('--navy2'), .4), own: m(css('--litown'), .5), other: m(css('--litother'), .5), bad: m(css('--bad'), .5) };
    mats.null = mats[0]; Object.values(mats).forEach(q => { q.shared = true; });
    const dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    V.sun.intensity = dark ? 1.5 : 1.75;
  }
  function build() {
    const names = o.names || K.LETTERS; L = D.layoutFor(o); materials();
    const key = [o.n, names.join(), JSON.stringify(o.layout), o.badCols, theme].join('|'); if (key === built) return false;
    built = key; V.scene.children.filter(c => c.isGroup && !c.userData.roll && c.userData.sign === undefined).forEach(c => V.scene.remove(c)); tiles = []; groups = []; spots = [];
    const R = L.rows.length, Q = L.cols.length, dark = css('--ink');
    L.maps.forEach((m, mi) => {
      const g = new T.Group(); g.position.set(...slot(mi)); g.userData.map = mi; V.scene.add(g); spots.push(g);
      const deck = new T.Mesh(slab(roundRect(-Q / 2 - .12, -R / 2 - .12, Q / 2 + .12, R / 2 + .12, .2), .22, .05), mats.deck); deck.position.y = -.22; deck.receiveShadow = deck.castShadow = true; g.add(deck);
      const put = (tex, w, h, x, z) => { const p = new T.Mesh(tex, ink()); p.scale.set(w, 1, h); p.position.set(x, -.2, z); g.add(p); return p; };
      L.cols.forEach((c, k) => put(label(c.label, dark, 62), 1.1, .55, k - Q / 2 + .5, -R / 2 - .68));
      L.rows.forEach((c, r) => put(label(c.label, dark, 62), 1.1, .55, -Q / 2 - .62, r - R / 2 + .5));
      put(label(L.colV.map(v => names[v]).join(''), dark, 58), .92, .46, -Q / 2 - .38, -R / 2 - .66);
      put(label(L.rowV.map(v => names[v]).join(''), dark, 58), .92, .46, -Q / 2 - .82, -R / 2 - .28);
      if (m.fixed.length) put(label(D.mapTitle(m, names), dark, 64, 512), 2.6, .65, 0, R / 2 + .46);
      m.cells.forEach((row, r) => row.forEach((c, k) => {
        const t = new T.Mesh(tile(), mats[0]); t.position.set(k - Q / 2 + .5, 0, r - R / 2 + .5); t.scale.y = .16; t.castShadow = t.receiveShadow = true;
        const f = new T.Mesh(plane(), ink()); f.scale.set(.86, 1, .86); f.renderOrder = 60; g.add(t, f);
        f.position.set(t.position.x, .17, t.position.z); tiles[c] = { t, f, tall: .16, mi }; t.userData.cell = c;
      }));
    });
    return true;
  }
  // The number always sits just above the top of its tile, however the tile moves.
  const seat = q => { q.f.position.y = q.t.position.y + q.t.scale.y + .012; };
  function height(q, h, delay) {
    if (q.tall === h) return; const a = q.t.scale.y; q.tall = h; if (q.tw) V.tweens.delete(q.tw);
    q.tw = V.tween(260, t => { q.t.scale.y = mix(a, h, t); seat(q); }, null, delay || 0);
  }
  function paint() {
    const fresh = build(), text = css('--ink'), soft = css('--soft0');
    const sel = new Set(o.sel || []), lit = o.lit || {}, own = new Set(lit.own || []), other = new Set(lit.other || []), bad = new Set(o.bad || []);
    tiles.forEach((q, c) => {
      const v = o.table ? o.table[c] : null;
      const m = bad.has(c) ? 'bad' : sel.has(c) ? 'sel' : lit.at === c ? 'at' : own.has(c) ? 'own' : other.has(c) ? 'other' : v; q.t.material = mats[m];
      const dark = m === 'sel' || m === 'at' || m === 'bad';
      q.f.geometry = dark ? face(v, c, '#ffffff', '#ffffff') : face(v, c, v === 1 ? css('--on1') : text, soft);
      height(q, TALL[v === undefined ? null : v] + (sel.has(c) ? .1 : 0), fresh ? c * 9 : 0);
    });
    paintGroups(); if (now > 0) dressRoll(); else fit();
  }
  function paintGroups() {
    const key = JSON.stringify((o.groups || []).map(g => [g.cells, g.color])) + built;
    if (key !== paintGroups.key) {
      const old = new Set((paintGroups.sigs || []));
      dress.forEach(m => { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }); dress = []; groups = [];
      const R = L.rows.length, Q = L.cols.length, sigs = [];
      (o.groups || []).forEach((g, i) => {
        const col = new T.Color(css(`--g${(g.color === undefined ? i : g.color) % D.COLORS}`)), ins = .05 + (i % 4) * .035, top = .5 + (i % 4) * .035, parts = [], sig = g.cells.join(); sigs.push(sig);
        const add = (m, mi, solid) => { spots[mi].add(m); dress.push(m); parts.push({ m, solid }); };
        L.maps.forEach((m, mi) => {
          const ps = D.pieces(g.cells, m, o.n); if (!ps) return;
          ps.forEach(({ r, q }) => {
            const out = .15, x0 = q.a - Q / 2 + (q.lo ? -out : ins), x1 = q.b + 1 - Q / 2 + (q.hi ? out : -ins), z0 = r.a - R / 2 + (r.lo ? -out : ins), z1 = r.b + 1 - R / 2 + (r.hi ? out : -ins);
            const sh = roundRect(x0, -z1, x1, -z0, .2);
            const glass = new T.Mesh(slab(sh, top, 0), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })); glass.renderOrder = 4 + i;
            const pts = sh.getSpacedPoints(90).slice(0, -1).map(p => new T.Vector3(p.x, 0, -p.y));
            // Leave the wrapped side open, so the eye carries on over the edge.
            const cut = p => (q.lo && p.x < x0 + .19) || (q.hi && p.x > x1 - .19) || (r.lo && p.z < z0 + .19) || (r.hi && p.z > z1 - .19);
            const shut = !(q.lo || q.hi || r.lo || r.hi); let run = [], lines = [];
            if (shut) lines = [pts]; else { const s = pts.findIndex(cut), ring = [...pts.slice(s), ...pts.slice(0, s)]; ring.forEach(p => { if (cut(p)) { if (run.length > 1) lines.push(run); run = []; } else run.push(p); }); if (run.length > 1) lines.push(run); }
            add(glass, mi);
            lines.forEach(l => { const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(l, shut, 'catmullrom', 0), shut ? 120 : 80, .034, 8, shut), new T.MeshStandardMaterial({ color: col, roughness: .4, transparent: true })); tube.position.y = top; tube.renderOrder = 5 + i; tube.castShadow = true; add(tube, mi, true); });
          });
        });
        // Posts between layers show that the same place on the next map is a neighbour.
        const on = L.maps.map((m, mi) => mi).filter(mi => D.pieces(g.cells, L.maps[mi], o.n));
        if (on.length > 1) g.cells.filter(c => tiles[c].mi === on[0]).forEach(c => {
          const p = new T.Mesh(new T.CylinderGeometry(.045, .045, 1, 10), new T.MeshStandardMaterial({ color: col, roughness: .5, transparent: true })); p.position.copy(tiles[c].t.position); p.userData.post = on; add(p, on[0], true);
        });
        groups.push(parts);
        if (!old.has(sig)) V.tween(420, t => parts.forEach(({ m }) => { if (m.userData.post) return; m.scale.setScalar(1); m.position.y = (m.geometry.type === 'TubeGeometry' ? top : 0) + (1 - t) * .7; m.userData.fade = t; shade(); }), null, 60);
      });
      paintGroups.key = key; paintGroups.sigs = sigs; posts();
    }
    shade(); paintHint();
  }
  /* The hint: a dotted outline that draws itself around the group, in the colour the group will get. */
  let beads = [];
  function paintHint() {
    const key = o.hint ? o.hint.join() + '|' + (o.groups || []).length + built + (o.hintRun || 0) : ''; if (key === paintHint.key) return; paintHint.key = key;
    beads.forEach(b => { b.parent && b.parent.remove(b); b.geometry.dispose(); b.material.dispose(); b.dispose(); }); beads = []; if (!o.hint) return;
    const R = L.rows.length, Q = L.cols.length, col = new T.Color(css(`--g${(o.groups || []).length % D.COLORS}`)), at = new T.Matrix4();
    L.maps.forEach((m, mi) => (D.pieces(o.hint, m, o.n) || []).forEach(({ r, q }) => {
      const out = .15, ins = .05, x0 = q.a - Q / 2 + (q.lo ? -out : ins), x1 = q.b + 1 - Q / 2 + (q.hi ? out : -ins), z0 = r.a - R / 2 + (r.lo ? -out : ins), z1 = r.b + 1 - R / 2 + (r.hi ? out : -ins);
      const sh = roundRect(x0, -z1, x1, -z0, .2), n = Math.round(sh.getLength() / .19);
      const pts = sh.getSpacedPoints(n).slice(0, -1).filter(p => !((q.lo && p.x < x0 + .19) || (q.hi && p.x > x1 - .19) || (r.lo && -p.y < z0 + .19) || (r.hi && -p.y > z1 - .19)));
      const b = new T.InstancedMesh(new T.SphereGeometry(.062, 12, 10), new T.MeshStandardMaterial({ color: col, roughness: .35 }), pts.length); b.castShadow = true; b.frustumCulled = false;
      pts.forEach((p, i) => b.setMatrixAt(i, at.makeTranslation(p.x, .56, -p.y))); b.count = 0; spots[mi].add(b); beads.push(b);
      V.tween(750, t => { b.count = Math.round(pts.length * t); });
    }));
  }
  function shade() {
    const h = o.hl === undefined || o.hl === null ? -1 : o.hl;
    (skin ? skin.parts : groups).forEach((ps, i) => ps.forEach(({ m, solid }) => { const f = m.userData.fade === undefined ? 1 : m.userData.fade; m.material.opacity = f * (h < 0 ? (solid ? 1 : .2) : h === i ? (solid ? 1 : .3) : (solid ? .18 : .03)); m.castShadow = solid && (h < 0 || h === i); }));
  }
  function posts() {
    dress.forEach(m => { if (!m.userData.post) return; const ys = m.userData.post.map(i => spots[i].position.y), lo = Math.min(...ys), hi = Math.max(...ys); m.visible = stacked && hi - lo > .3; m.scale.y = Math.max(.01, hi - lo); m.position.y = (lo + hi) / 2 - spots[m.userData.post[0]].position.y + .3; });
  }
  function fit(move) {
    const to = extent(), from = V.box.slice(), y = to[5], s = Math.max(to[1] - to[0], to[3] - to[2]) * .75 + y;
    Object.assign(V.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 60 }); V.sun.shadow.camera.updateProjectionMatrix(); V.sun.position.set(-5, 15 + y, 6);
    if (!move) { V.box = to; V.draw(); return; }
    const a = spots.map(g => g.position.clone()), b = spots.map((g, i) => new T.Vector3(...slot(i))), p0 = V.phi, p1 = stacked ? 1 : V.home.phi, t0 = V.theta, t1 = stacked ? .5 : 0;
    V.moving = true; V.tween(800, t => { spots.forEach((g, i) => g.position.lerpVectors(a[i], b[i], t)); V.box = to.map((v, i) => mix(from[i], v, t)); V.phi = mix(p0, p1, t); V.theta = mix(t0, t1, t); posts(); }, () => { V.moving = false; });
  }
  /* ---------- Rolling: flat, pipe, doughnut, flat again ---------- */
  function dressRoll() {
    if (skin) skin.destroy(); const hint = [], R = L.rows.length, Q = L.cols.length;
    if (o.hint) L.maps.forEach((m, mi) => (D.pieces(o.hint, m, o.n) || []).forEach(({ r, q }) => { const x0 = q.a - Q / 2 + (q.lo ? -.15 : .05), x1 = q.b + 1 - Q / 2 + (q.hi ? .15 : -.05), z0 = r.a - R / 2 + (r.lo ? -.15 : .05), z1 = r.b + 1 - R / 2 + (r.hi ? .15 : -.05), sh = roundRect(x0, -z1, x1, -z0, .2); hint.push({ mi, colour: css(`--g${(o.groups || []).length % D.COLORS}`), pts: sh.getSpacedPoints(Math.round(sh.getLength() / .19)).slice(0, -1).filter(p => !((q.lo && p.x < x0 + .19) || (q.hi && p.x > x1 - .19) || (r.lo && -p.y < z0 + .19) || (r.hi && -p.y > z1 - .19))).map(p => new T.Vector3(p.x, 0, -p.y)) }); }));
    skin = roller({ V, L, tiles, mats, hint, spots: i => slot(i), groups: o.groups || [], pieces: (c, m) => D.pieces(c, m, o.n), round: roundRect, slab, ink, colour: (g, i) => css(`--g${(g.color === undefined ? i : g.color) % D.COLORS}`), sign: m => { const p = new T.Mesh(label(D.mapTitle(m, o.names || K.LETTERS), css('--ink'), 64, 512), ink()); p.scale.set(2.2, 1, .55); return p; } });
    spots.forEach(g => { g.visible = false; }); skin.pose(now); shade(); if (!V.moving) V.box = skin.box(now) || V.box; V.draw();
  }
  function flatAgain() { if (skin) skin.destroy(); skin = null; rolled = now = 0; spots.forEach((g, i) => { g.visible = true; g.position.set(...slot(i)); }); posts(); shade(); }
  function roll() {
    if (o.n < 3 || V.moving) return rolled; if (!skin) { now = 1e-3; dressRoll(); } rolled = rolled >= skin.last ? 0 : rolled + 1;
    const a = now, z = rolled, from = V.box.slice(), to = z ? skin.box(z) : extent(), p0 = V.phi, t0 = V.theta, [t1, p1] = z ? skin.view(z) : stacked ? [.5, 1] : [0, V.home.phi], s = 9, cam = V.sun.shadow.camera;
    Object.assign(cam, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 60 }); cam.updateProjectionMatrix(); V.moving = true;
    V.tween(z ? 1500 : 1900, t => { now = mix(a, z, t); if (skin) skin.pose(Math.max(now, 1e-3)); V.box = to.map((v, i) => mix(from[i], v, t)); V.phi = mix(p0, p1, t); V.theta = mix(t0, t1, t); }, () => { V.moving = false; if (!z) { flatAgain(); fit(); } });
    return rolled;
  }
  V.resized = () => { if (!spots.length || V.moving || skin) return; spots.forEach((g, i) => g.position.set(...slot(i))); fit(); };
  const cellAt = e => { if (skin) return skin.at(e); const hit = V.ray(e).intersectObjects(tiles.map(q => q.t), false)[0]; return hit ? hit.object.userData.cell : -1; };
  V.tap = e => { const c = cellAt(e); if (c >= 0 && o.tap) o.tap(c); };
  V.hover = e => { const c = o.tap ? cellAt(e) : -1; V.canvas.style.cursor = c >= 0 ? 'pointer' : 'grab'; if (c === hot) return; if (tiles[hot]) lift(hot, 0); hot = c; if (c >= 0) lift(c, .07); };
  V.leave = () => { if (tiles[hot]) lift(hot, 0); hot = -1; };
  const lift = (c, y) => { if (skin) return; const q = tiles[c], a = q.t.position.y; if (q.up) V.tweens.delete(q.up); q.up = V.tween(130, t => { q.t.position.y = mix(a, y, t); seat(q); }); };
  const mq = matchMedia('(prefers-color-scheme: dark)'), re = () => { paintGroups.key = ''; paintHint.key = null; paint(); }; mq.addEventListener('change', re);
  const mo = new MutationObserver(re); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  paintHint.key = ''; paintGroups.key = ''; paintGroups.sigs = []; V.box = extent(); paint(); V.w = 0; V.size();
  return {
    update(next) { const n = o.n; o = next; if (skin && n !== o.n) { V.tweens.clear(); V.moving = false; flatAgain(); } if (n !== o.n) { stacked = false; V.theta = 0; V.phi = V.home.phi; paintGroups.sigs = []; L = null; } paint(); if (n !== o.n) { V.w = 0; V.size(); } },
    reset() { if (!skin) return V.reset(stacked ? 1 : undefined); const [a, b] = skin.view(rolled), p = V.phi, q = V.theta; V.tween(450, t => { V.theta = mix(q, a, t); V.phi = mix(p, b, t); }); }, roll, get rolled() { return rolled; },
    /* Where a cell is on the screen. */
    screen(c) { const q = tiles[c]; if (!q) return null; let v; if (skin) v = skin.point(c); else { v = q.t.position.clone(); v.y += .2; q.t.parent.localToWorld(v); } v.project(V.cam); const r = V.canvas.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; },
    top() { V.reset(.02); }, get stacked() { return stacked; },
    stack() { if (skin) return stacked; stacked = !stacked; fit(true); V.w = 0; V.size(); return stacked; },
    destroy() { mq.removeEventListener('change', re); mo.disconnect(); V.destroy(); }
  };
}

/* ---------- The folding map ----------
   t: 0 truth table, 1 flat map, 2 tube, 3 ring. */
export function fold(host, opts) {
  const n = opts.n || 4, L = K.layout(n), R = L.rows.length, Q = L.cols.length, m = L.maps[0];
  const V = new View(host, { phi: 1.32, cap: opts.cap || .5, ratio: w => w > 560 ? .62 : .95, label: 'Truth table rows fly to a flat map, which rolls into a tube and then a ring.' });
  V.home.phi = 1.32; let t = opts.t || 0, sel = new Set(opts.sel || []), play = null;
  const S = 512, cv = document.createElement('canvas'); cv.width = Q * S; cv.height = R * S; const cx = cv.getContext('2d');
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
  const U = 96, W = 64, geo = new T.PlaneGeometry(1, 1, U, W), pos = geo.attributes.position;
  const surf = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: .55 })); surf.castShadow = true; surf.frustumCulled = false; V.scene.add(surf);
  V.sun.position.set(-4, 7, 12);
  const cards = [];
  m.cells.forEach((row, r) => row.forEach((c, k) => {
    const card = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .55, side: T.DoubleSide })); card.userData = { c, r, k }; V.scene.add(card); cards.push(card);
  }));
  const colors = () => ({ card: css('--foldcard'), ink: css('--foldink'), line: css('--foldline'), on: css('--g0'), hint: css('--litown') });
  const hints = n === 4 ? [0, 2, 8, 10] : [0, 2];
  function paint() {
    const c = colors(); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    m.cells.forEach((row, r) => row.forEach((cell, k) => {
      const on = sel.has(cell), hint = hints.includes(cell); cx.fillStyle = on ? c.on : hint ? c.hint : c.card; cx.fillRect(k * S, r * S, S, S);
      cx.strokeStyle = c.line; cx.lineWidth = 12; cx.strokeRect(k * S, r * S, S, S);
      cx.fillStyle = on ? '#fff' : c.ink; cx.font = `600 224px ${MONO}`; cx.fillText(cell, k * S + S / 2, r * S + S / 2 - 28); cx.font = `600 88px ${MONO}`; cx.fillText(K.bin(cell, n), k * S + S / 2, r * S + S / 2 + 140);
    }));
    tex.needsUpdate = true;
    cards.forEach(q => {
      const { c: cell } = q.userData, on = sel.has(cell), hint = hints.includes(cell);
      const make = wide => inkTexture(['K', cell, wide, on, hint, n, c.card, c.on].join('|'), wide ? 1536 : 512, wide ? 192 : 512, (x, W, H) => { const z = wide ? 3 : 2, w = W / z, h = H / z; x.scale(z, z); x.fillStyle = on ? c.on : hint ? c.hint : c.card; x.fillRect(0, 0, w, h); x.strokeStyle = c.line; x.lineWidth = wide ? 3 : 6; x.strokeRect(0, 0, w, h); x.fillStyle = on ? '#fff' : c.ink; if (wide) { x.font = `600 40px ${MONO}`; x.fillText(K.bin(cell, n), w * .6, h / 2 + 2); x.font = `600 40px ${MONO}`; x.fillText(cell, w * .22, h / 2 + 2); } else { x.font = `600 112px ${MONO}`; x.fillText(cell, 128, 114); x.font = `600 44px ${MONO}`; x.fillText(K.bin(cell, n), 128, 198); } });
      q.userData.wide = make(true); q.userData.square = make(false); q.userData.now = null;
    });
    shape();
  }
  function shape() {
    const flat = t < 1; cards.forEach(q => { q.visible = flat; }); surf.visible = !flat;
    const total = 1 << n, rh = 4.4 / total;
    if (flat) {
      cards.forEach(q => {
        const { c, r, k, wide, square } = q.userData, u = ease(clamp(t * 1.9 - c / total * .9, 0, 1));
        q.position.set(mix(0, k - Q / 2 + .5, u), mix(2.2 - (c + .5) * rh, R / 2 - r - .5, u), Math.sin(u * Math.PI) * 1.1 + c * .0004); q.scale.set(mix(2.2, 1, u), mix(rh * .97, 1, u), 1);
        const s = u > .5 ? square : wide; if (q.userData.now !== s) { q.material.map = s; q.material.needsUpdate = true; q.userData.now = s; }
      });
    } else {
      const a = ease(clamp(t - 1, 0, 1)) * Math.PI * 2, b = n === 4 ? ease(clamp(t - 2, 0, 1)) * Math.PI * 2 : 0, q = b / (Math.PI * 2), H = R * mix(1, 2.1, q);
      const cs = Math.cos(b / 2), sn = Math.sin(b / 2), turn = a / 2, ct = Math.cos(turn), st = Math.sin(turn);
      for (let i = 0; i < pos.count; i++) {
        const u = (i % (U + 1)) / U - .5, v = .5 - Math.floor(i / (U + 1)) / W; let x, y = v * H, z;
        if (a < 1e-3) { x = u * Q; z = 0; } else { const r = Q / a; x = r * Math.sin(u * a); z = r * (Math.cos(u * a) - 1) + r * Math.min(1, a / Math.PI) * a / (2 * Math.PI); const X = x * ct - z * st; z = x * st + z * ct; x = X; }
        if (b > 1e-3) { const M = H / b, w = v * b, X = M - (M - x) * Math.cos(w); y = (M - x) * Math.sin(w); x = X - M * 1 * q; }
        // Turn the ring so the four corners meet the right way up.
        pos.setXYZ(i, x * cs + y * sn, -x * sn + y * cs, z);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    }
    V.draw();
  }
  // Fit by a sphere here, since the shape itself changes.
  V.place = function () {
    const dir = new T.Vector3(Math.sin(this.phi) * Math.sin(this.theta), Math.cos(this.phi), Math.sin(this.phi) * Math.cos(this.theta));
    const f = Math.tan(this.cam.fov * Math.PI / 360), r = t < 2 ? 2.55 : mix(2.55, 2.75, t - 2); this.cam.up.set(0, 1, 0);
    this.cam.position.copy(dir.multiplyScalar(r / (f * Math.min(1, this.cam.aspect)) + 1)); this.cam.lookAt(0, 0, 0);
  };
  V.tap = e => { const hit = V.ray(e).intersectObjects(surf.visible ? [surf] : cards, false)[0]; if (!hit) return; const c = surf.visible ? m.cells[clamp(Math.floor((1 - hit.uv.y) * R), 0, R - 1)][clamp(Math.floor(hit.uv.x * Q), 0, Q - 1)] : hit.object.userData.c; api.toggle(c); };
  const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', paint); addEventListener('themechange', paint);
  const api = {
    set(v) { t = clamp(v, 0, n === 4 ? 3 : 2); shape(); }, get t() { return t; },
    toggle(c) { sel.has(c) ? sel.delete(c) : sel.add(c); paint(); opts.onSel && opts.onSel([...sel]); }, clear() { sel.clear(); paint(); },
    to(v, ms, each) { if (play) V.tweens.delete(play); const a = t; play = V.tween(ms, k => { t = mix(a, v, k); shape(); each && each(t); }); }, stop() { if (play) V.tweens.delete(play); play = null; },
    destroy() { mq.removeEventListener('change', paint); removeEventListener('themechange', paint); tex.dispose(); V.destroy(); }
  };
  paint(); document.fonts && document.fonts.ready.then(() => V.dead || paint()); return api;
}

export { T, View, css, calm, mix, clamp, roundRect, slab, label, inkTexture, MONO, plane, sketch, ink };
