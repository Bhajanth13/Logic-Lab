/* The trainer kit in 3D: panel, IC sockets, ICs, wires, switches, LEDs, display, clock and power.
   lab.js decides what everything does. This file only shows it and says what was touched. */
import { T, View, css, calm, mix, clamp, roundRect, slab, inkTexture, MONO, plane } from './scene.js';
import * as P from './parts.js';
const L3 = self.KT, SANS = '"IBM Plex Sans", system-ui, sans-serif';
const PANEL = '#ece8dd', PRINT = '#1c2c4c', LINES = '#8f97a6', WIRES = ['#e2a72c', '#2f7d57', '#2b63ba', '#cf6a30', '#8792a3', '#7a4a33'];
const dark = () => document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
const M = (c, r = .55, m = .05) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const mesh = (g, m, shadow = true) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = shadow; return q; };
const cyl = (r, h, n = 24, r2) => { const g = new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, n); g.translate(0, h / 2, 0); return g; };
const bigText = (t, ink, px = 100, w = 640, h = 128, font = MONO) => inkTexture(['K', t, ink, px, w, h].join('|'), w, h, x => { x.fillStyle = ink; x.font = `600 ${px}px ${font}`; x.fillText(t, w / 2, h / 2 + 4, w - 10); });
const paper = (map, w, h) => { const m = new T.Mesh(plane(), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.scale.set(w, 1, h); m.renderOrder = 3; return m; };
const wireColor = (a, b, i) => /^vcc/.test(a + b) || /vcc/.test(b) ? '#cf3a2e' : /gnd/.test(a + b) ? '#2a303c' : WIRES[i % WIRES.length];

/* The panel is drawn at 1 unit = 10 mm. The IC and its socket are 2 times larger than life, so that the pins can be read. */
const U = .1, PIN = .52, IC = PIN / P.MM.dip.pitch, made = new Map();
const part = (key, make, k = U) => { if (!made.has(key)) { const g = make(); g.scale(k, k, k); g.shared = true; made.set(key, g); } return made.get(key); };
const STEEL = () => M('#d5d9df', .28, 1), BRASS = () => M('#d9b566', .3, 1), PLASTIC = (c, r = .42) => M(c, r, 0);

/* A DIP IC with its leads. k is the size of 1 mm. */
function icBody(id, k = IC, down) {
  const C = L3.CHIPS[id], h = C.n / 2, D = P.MM.dip, g = new T.Group(), body = mesh(part(`dip${C.n}|${k}`, () => P.dipBody(C.n), k), PLASTIC('#24262b', .62)); g.add(body);
  const lead = new T.InstancedMesh(part(`lead${k}|${down}`, () => P.dipLead(down), k), M('#cfd3da', .3, 1), C.n), m = new T.Matrix4(), q = new T.Matrix4().makeRotationY(Math.PI); lead.castShadow = true;
  for (let i = 0; i < C.n; i++) { const low = i < h, x = (low ? i - (h - 1) / 2 : (h - 1) / 2 - (i - h)) * D.pitch * k; m.makeTranslation(x, 0, 0); if (!low) m.multiply(q); lead.setMatrixAt(i, m); } g.add(lead);
  const top = (D.stand + D.height) * k, dot = new T.Mesh(new T.CylinderGeometry(.5 * k, .5 * k, .02 * k, 20), PLASTIC('#17181c', .8)); dot.position.set((-(h - 1) / 2 * D.pitch + .1) * k, top + .004, D.width * .27 * k); g.add(dot); g.userData = { id, top, len: D.length[C.n] * k }; return g;
}
/* The print on the package: the type, and a date code under it. */
function icLabel(id, k = IC) { const w = 13.4 * k, y = (P.MM.dip.stand + P.MM.dip.height) * k + .008, t = 'SN74LS' + String(id).slice(2) + 'N', p = paper(bigText(t, '#dfe2e8', 112, 760, 128), w, w * 128 / 760), q = paper(bigText('2648 A' + (id % 90 + 10), '#b9bec8', 70, 760, 90), w, w * 90 / 760); p.position.set(.5 * k, y, -.95 * k); q.position.set(.5 * k, y, 1.35 * k); return [p, q]; }

export function kit(host, o) {
  const L = L3.layout(), W = L.W, H = L.H, F = L.fold, A = .2, V = new View(host, { phi: .3, theta: 0, label: 'Trainer kit in 3D. Tap two sockets to join them with a wire. Drag to turn the kit.', ratio: () => .9, cap: .6 });
  const all = new T.Group(), slope = new T.Group(); all.position.set(-W / 2, 0, -H / 2); slope.position.z = F; slope.rotation.x = A; all.add(slope); V.scene.add(all); let S = null, zoom = 1, cx = 0, cz = 0, chips = [], wires = new Map(), pickers = [], tex = null, names = '', arcs = [], rings = [], tubes = [];
  /* A point of the panel, y above it. Everything behind the fold is on the slope. */
  const pos = (x, y, z) => z < F ? new T.Vector3(x, (F - z) * Math.sin(A) + y * Math.cos(A), F - (F - z) * Math.cos(A) + y * Math.sin(A)) : new T.Vector3(x, y, z), set = (q, x, y, z) => { if (z < F) { q.position.set(x, y, z - F); slope.add(q); } else { q.position.set(x, y, z); all.add(q); } return q; };
  const add = (g, m, x, y, z) => set(mesh(g, m), x, y, z), sun = V.sun.shadow.camera, R = 17; sun.left = -R; sun.right = R; sun.top = R; sun.bottom = -R; sun.far = 70; sun.updateProjectionMatrix(); V.sun.position.set(-7, 22, 3); V.sun.shadow.mapSize.set(2048, 2048);
  const light = V.scene.children.find(l => l.isHemisphereLight), tone = () => { light.intensity = dark() ? .2 : .3; V.sun.intensity = dark() ? 1.35 : 1.7; V.scene.environmentIntensity = dark() ? .5 : .7; }; V.tone = T.NeutralToneMapping; V.scene.environment = P.room(V.gl); tone();

  /* The case: folded sheet steel, painted white, with two screwed-on panels. */
  const floor = new T.Mesh(plane(), new T.ShadowMaterial({ opacity: .22 })); floor.scale.set(120, 1, 120); floor.position.y = -2.62; floor.receiveShadow = true; V.scene.add(floor);
  const paint = PLASTIC('#dfdfdc', .5), black = PLASTIC('#14171d', .5), steel = STEEL(), E = .28, b = pos(0, -.1, -E);
  { const s = new T.Shape(); s.moveTo(-H - E, -2.4); s.lineTo(-H - E, -.1); s.lineTo(-F, -.1); s.lineTo(-b.z, b.y); s.lineTo(-b.z, -2.4); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: W + .3, bevelEnabled: true, bevelThickness: .13, bevelSize: .13, bevelOffset: -.13, bevelSegments: 3 }); g.rotateY(Math.PI / 2); const q = mesh(g, paint); q.position.set(-.15, 0, 0); all.add(q); }
  { const v = new T.InstancedMesh(slab(roundRect(-.9, -.07, .9, .07, .07), .02, 0), new T.MeshBasicMaterial({ color: '#17191d' }), 12), m = new T.Matrix4(), t = new T.Matrix4().makeRotationX(Math.PI / 2); for (let i = 0; i < 12; i++) { m.makeTranslation(W * (i < 6 ? .2 : .8), -2 + (i % 6) * .26, H + E + .005); m.multiply(t); v.setMatrixAt(i, m); } all.add(v); }
  [[1.4, 1.2], [W - 1.4, 1.2], [1.4, H - 1.2], [W - 1.4, H - 1.2]].forEach(([x, z]) => { const q = mesh(part('foot', P.foot), black); q.position.set(x, -2.4, z); all.add(q); });
  const plate = PLASTIC('#e9e9e6', .5); add(slab(roundRect(-W / 2, -F / 2 + .03, W / 2, F / 2, .12), .1, .02), plate, W / 2, -.1, F / 2 - .001).position.z = -F / 2; add(slab(roundRect(-W / 2, -(H - F) / 2, W / 2, (H - F) / 2 - .03, .12), .1, .02), plate, W / 2, -.1, (H + F) / 2);
  const bolt = (x, z, k = .055, y = 0) => { const a = (x * 7 + z * 3) % 3; add(part('screw' + k, P.screw, k), steel, x, y, z).rotation.y = a; const c = new T.Mesh(part('cross' + k, P.screwCross, k), new T.MeshBasicMaterial({ color: '#23262c' })); c.rotation.y = a; set(c, x, y + 1.95 * k, z); };
  [.16, .5, .84].forEach(f => { bolt(W * f, .2); bolt(W * f, F - .16); bolt(W * f, F + .16); bolt(W * f, H - .14); }); [.16, W - .16].forEach(x => { bolt(x, 14.2); bolt(x, 22); }); L.slot.forEach(([x, z]) => { bolt(x, z - 2.42); bolt(x, z + 2.32); });
  const face = [[F / 2, F], [(H + F) / 2, H - F]].map(([z, h]) => { const q = new T.Mesh(plane(), new T.MeshStandardMaterial({ roughness: .6 })); q.scale.set(W - .06, 1, h - .06); q.receiveShadow = true; set(q, W / 2, .004, z); if (z < F) q.position.z = -F / 2; return q; });
  const PX = 76, INK = '#16181d', RED = '#c9241a';
  function print() {
    const st = S.st, ex = S.ex, key = JSON.stringify([st.chips, ex && [ex.in, ex.out]]); if (key === names) return; names = key;
    const c = document.createElement('canvas'); c.width = Math.round(W * PX); c.height = Math.round(H * PX); const x = c.getContext('2d'); x.scale(PX, PX); x.fillStyle = '#efefec'; x.fillRect(0, 0, W, H);
    const text = (t, px, py, size, col, al, font) => { x.fillStyle = col || INK; x.font = `600 ${size}px ${font || SANS}`; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.fillText(t, px, py); }, line = (...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
    const frame = (x0, y0, x1, y1, col) => { x.beginPath(); x.roundRect(x0, y0, x1 - x0, y1 - y0, .26); x.strokeStyle = col || INK; x.lineWidth = .06; x.stroke(); };
    frame(.6, .42, W - .6, 1.62, RED); text('DIGITAL IC TRAINER', W / 2, 1.05, .66); text('K-map Studio', 1.1, 1.05, .52, RED, 'left'); text('74LS', W - 1.1, 1.05, .52, RED, 'right');
    frame(.45, 1.98, W - .45, F - .36); x.strokeStyle = INK; line([7.42, 1.98], [7.42, F - .36]); line([7.42, 5.12], [W - .45, 5.12]); text('2 DIGIT', L.bcd[0], 2.5, .42); text('7 SEGMENT DISPLAY', L.bcd[0], 3.02, .42); [...'ABCD'].forEach((t, i) => { text(t, 1.95, 4.05 + i * 1.25, .42); text(t, 5.75, 4.05 + i * 1.25, .42); }); text('TENS', 1.15, 3.42, .27); text('UNITS', 6.55, 3.42, .27);
    text('LOGIC OUTPUTS', 16, 4.86, .32); text('LOGIC INPUTS', 16, 7.66, .3); text('H', 7.72, 8, .3); text('L', 7.72, 8.72, .3);
    L.led.forEach(([a], i) => { const n = ex ? ex.out.findIndex((q, k) => (q[2] || 'l' + k) === 'l' + i) : -1, s = n >= 0 ? ex.out[n][1] : String(i + 1), m = ex && ex.in[i] ? ex.in[i][1] : '', t = m || String(i + 1); text(s, a, 3.5, Math.min(.44, 1.02 / s.length * 1.55), n >= 0 ? RED : INK, 'center', MONO); text(t, a, 6.53, Math.min(.44, 1.02 / t.length * 1.55), m ? RED : INK, 'center', MONO); if (m) text(t, a, 8.99, Math.min(.36, 1.02 / t.length * 1.55), RED, 'center', MONO); });
    [[.45, 9.95, 12.2, 18.5], [12.45, 9.95, W - .45, 18.5], [12.45, 18.72, W - .45, H - .32], [.45, 18.72, 12.2, H - .32]].forEach(q => frame(...q));
    L.slot.forEach(([a, b], i) => {
      const id = st.chips[i], C = id && L3.CHIPS[id], n = C ? C.n : 16; text(id ? String(id) : 'IC ' + (i + 1), a, b + 4.04, .44, id ? RED : '#6b7180', 'center', MONO); text('+5V', a, b - 2.98, .3, RED); text('GND', a, b + 2.92, .3);
      for (let k = 0; k < 8; k++) [[k + 1, -1], [n - k, 1]].forEach(([p, s]) => { const z = b + k - 3.5; if (k >= n / 2) return text('–', a + s * 2.62, z, .34, '#8b909b'); text(String(p), a + s * 2.62, z, .34, INK, 'center', MONO); if (!C) return; const t = C.pins[p - 1]; text(t, a + s * 1.42, z, Math.min(.37, 1.12 / t.length), t === 'VCC' ? RED : t === 'NC' ? '#8b909b' : '#1c2c4c', 'center', MONO); });
    });
    [...'BREAD BOARD'].forEach((t, i) => text(t, .75, 19.2 + i * .3, .27)); x.strokeStyle = INK; x.lineWidth = .05; line([.45, 22.55], [12.2, 22.55]); line([.45, 24.2], [12.2, 24.2]); line([.45, 25.76], [12.2, 25.76]); line([4.75, 25.76], [4.75, H - .32]);
    [['+', 3], ['−', 4.6], ['+5V', 6.3], ['GND', 7.95], ['+15V', 9.6], ['−15V', 11.25]].forEach(([t, a]) => text(t, a, 22.88, .3)); text('VARIABLE 5V/1A', 3.05, 24, .26, INK); text('D.C. FIXED POWER SUPPLY', 8.8, 24, .28, RED); ['1Hz', '10Hz', '100Hz', '1KHz', '10KHz', '100KHz', '1MHz'].forEach((t, i) => text(t, 1.2 + i * 1.68, 24.47, .29)); text('TTL CLOCKS', 6.3, 25.57, .28, RED);
    text('POWER', 1.2, 26.15, .3, RED); text('ON', 1.2, 26.95, .3, RED); [['Hi', L.node.clk[0]], ['S1', L.push[0][0]], ['S2', L.push[1][0]], ['Lo', L.node.clkn[0]]].forEach(([t, a]) => text(t, a, 26.02, .32)); text('MONO PULSE', 8.4, 27.22, .28, RED);
    if (tex) tex.forEach(t => t.dispose()); tex = face.map((q, i) => { const t = new T.CanvasTexture(c), h = (i ? H - F : F) / H; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1, h); t.offset.set(0, i ? 0 : 1 - h); q.material.map = t; q.material.needsUpdate = true; return t; });
  }

  /* Sockets. They are drawn together, and picked by the nearest one to the finger. */
  const HUE = { vcc: '#dc3a26', gnd: '#25a062', u: '#2361b4', l: '#dc3a26', s: '#24262c', k: '#f0ad1c', h: '#25a062', d: '#e8e4d8' }, ONE = { gnd7: '#3a3c42', p15: '#2361b4', n15: '#3a3c42', clk: '#dc3a26', clkn: '#3a3c42', ck1: '#25a062', ck10: '#3a3c42', ck100: '#dc3a26', ck1k: '#f0ad1c', ck10k: '#2361b4', ck100k: '#3a3c42', ck1M: '#f0ad1c' }, lift = id => /^d[a-g]$/.test(id) ? .62 : 0;
  let spots = [], sock = null, holes = null;
  function sockets() {
    const plugged = needs(), l = Object.keys(L.node).filter(id => id[0] !== 'd' || plugged).map(id => [id, ...L.node[id]]); module.visible = plugged; S.st.chips.forEach((c, i) => { const n = c ? L3.CHIPS[c].n : 16; for (let p = 1; p <= 16; p++) { const q = L.pin(i, 16, p), k = p < 9 ? p : p - 16 + n, use = c && (p < 9 ? p <= n / 2 : k > n / 2); l.push([use ? `u${i + 1}.${k}` : `-${i}.${p}`, ...q]); } });
    const key = l.map(q => q[0]).join(); if (spots.key === key) return; spots = l.filter(q => q[0][0] !== '-').map(([id, x, z]) => ({ id, at: pos(x, .2 + lift(id), z) })); spots.key = key; [sock, holes].forEach(q => { if (q) { all.remove(q); q.material.dispose(); q.dispose(); } });
    sock = new T.InstancedMesh(part('jack', P.jack), PLASTIC('#ffffff', .34), l.length); holes = new T.InstancedMesh(part('sleeve', P.jackSleeve), BRASS(), l.length); sock.castShadow = sock.receiveShadow = true; const m = new T.Matrix4(), t = new T.Matrix4().makeRotationX(A), c = new T.Color();
    l.forEach(([id, x, z], i) => { const v = pos(x, lift(id), z); m.makeTranslation(v.x, v.y, v.z); if (z < F) m.multiply(t); sock.setMatrixAt(i, m); holes.setMatrixAt(i, m); sock.setColorAt(i, c.set(ONE[id] || HUE[/^(vcc|gnd)/.test(id) ? id.slice(0, 3) : id[0] === '-' ? 'u' : id[0]])); }); all.add(sock, holes);
  }

  /* Lamps, switches, the displays, the pulse buttons and the power switch. */
  const hit = (m, t) => { m.userData.hit = t; pickers.push(m); return m; }, ghost = new T.MeshBasicMaterial({ visible: false }), box = (w, h, d, t, x, y, z) => set(hit(new T.Mesh(new T.BoxGeometry(w, h, d), ghost), t), x, y, z), nutM = STEEL(), lever = STEEL(), dressM = M('#9aa1ad', .4, 1), sk = .08;
  const levers = L.sw.map(([x, z], i) => { add(part('washer' + sk, () => P.washer(5.1, 3, .5), sk), dressM, x, 0, z); add(part('nut' + sk, () => P.hexNut(8, 5.6, 1.9), sk), nutM, x, .5 * sk, z).rotation.y = i * .9; add(part('bush' + sk, P.toggleBush, sk), nutM, x, 0, z); const p = new T.Group(); p.add(mesh(part('bat' + sk, P.bat, sk), lever)); set(p, x, 5 * sk, z); box(1.08, 1.2, 1.25, { k: 'sw', i }, x, .6, z + .1); p.rotation.x = .42; return p; });
  const halo = (key, a, b) => inkTexture('kglow' + key, 128, 128, x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, `rgba(${a},.85)`); g.addColorStop(.35, `rgba(${b},.35)`); g.addColorStop(1, `rgba(${b},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), frameM = STEEL(), bronze = M('#5a4634', .38, .7);
  /* Water-clear LEDs: they show their colour only when they are lit. */
  const lamp = ([x, z], h2) => { const k = .068, off = '#d6d2c6', m = new T.MeshPhysicalMaterial({ color: off, roughness: .1, transparent: true, opacity: .62, clearcoat: 1, clearcoatRoughness: .06 }); add(part('holder' + k, P.ledHolder, k), bronze, x, 0, z); add(part('lens' + k, P.ledLens, k), m, x, -.16, z).renderOrder = 2; const f = mesh(part('inside' + k, P.ledInside, k), frameM, false); f.rotation.y = .5; set(f, x, -.16, z); const h = paper(h2, 1.7, 1.7); h.visible = false; set(h, x, .24, z); return { m, h, off }; };
  const red = halo('r', '255,96,64', '255,70,40'), grn = halo('g', '80,235,140', '40,200,110'), leds = L.led.map(p => lamp(p, red)), inds = L.ind.map(p => lamp(p, grn));
  /* A 7-segment package. y is where it stands. */
  function digit(x, z, y, k, smoke) {
    if (!smoke) add(part('digit' + k, P.digitBody, k), black, x, y, z); const top = y + (smoke ? 0 : P.MM.digit.t * k); set(new T.Mesh(slab(roundRect(-5.9 * k, -9.1 * k, 5.9 * k, 9.1 * k, .02), .01, 0), PLASTIC(smoke ? '#4a0c0e' : '#4a4d53', .7)), x, top - .002, z);
    const off = smoke ? '#6d1517' : '#8e8a84'; set(new T.Mesh(part('dot' + k, P.digitDot, k), PLASTIC(off, .4)), x, top + .01, z); return [...'abcdefg'].map(s => { const m = PLASTIC(off, .4); set(new T.Mesh(part('seg' + s + k, () => P.segment(s), k), m), x, top + .008, z); return { m, off }; });
  }
  const glowSeg = (q, v) => { q.m.color.set(v ? '#ff4a2c' : q.off); q.m.emissive.set(v ? '#ff2a10' : '#000000'); };
  const [bx, bz] = L.bcd; add(slab(roundRect(-1.42, -.98, 1.42, .98, .05), .05, .01), black, bx, 0, bz); set(new T.Mesh(slab(roundRect(-1.36, -.92, 1.36, .92, .04), .02, 0), PLASTIC('#4a0c0e', .2)), bx, .045, bz); const bcd = [digit(bx - .62, bz, .07, .082, true), digit(bx + .62, bz, .07, .082, true)]; [-1.64, 1.64].forEach(q => bolt(bx + q, bz, .05));

  /* The breadboard. */
  { const [x0, z0, x1, z1] = L.board, w = x1 - x0, h = z1 - z0, cm = (x0 + x1) / 2, cn = (z0 + z1) / 2, px = 72, c = document.createElement('canvas'); add(slab(roundRect(-w / 2, -h / 2, w / 2, h / 2, .08), .34, .04), PLASTIC('#e6e3d8', .6), cm, 0, cn); c.width = w * px; c.height = h * px; const x = c.getContext('2d'); x.scale(px, px); x.fillStyle = '#e9e6da'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9c5b7'; x.fillRect(0, h / 2 - .1, w, .2); [.2, .8].forEach(q => { x.fillStyle = '#b9b5a8'; x.fillRect(0, h * q - .012, w, .024); });
    const s = .168, n = Math.floor((w - .4) / s), left = (w - (n - 1) * s) / 2, hole = (a, b) => { x.fillStyle = '#c0bcae'; x.fillRect(a - .05, b - .05, .1, .1); x.fillStyle = '#26282c'; x.fillRect(a - .034, b - .034, .068, .068); }; for (let i = 0; i < n; i++) { for (let r = 0; r < 5; r++) { hole(left + i * s, h / 2 - .22 - r * s); hole(left + i * s, h / 2 + .22 + r * s); } if (i % 6 !== 5) [.3, .3 + s].forEach(q => { hole(left + i * s, q); hole(left + i * s, h - q); }); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const q = new T.Mesh(plane(), new T.MeshStandardMaterial({ map: t, roughness: .65 })); q.scale.set(w - .1, 1, h - .1); q.receiveShadow = true; set(q, cm, .345, cn); }
  /* A bare 7-segment display on a small board. It is plugged in only when a circuit needs it. */
  const from = all.children.length, [dx, dz] = L.digit, jz = L.node.da[1]; add(slab(roundRect(-4.05, -(jz - dz + .5), 4.05, 1.02, .12), .12, .02), PLASTIC('#17553f', .45), dx, .5, dz); [-3.75, 3.75].forEach(a => bolt(dx + a, dz - .7, .045, .62)); [...'abcdefg'].forEach(k => { const a = L.node['d' + k]; set(paper(bigText(k, '#f1eee3', 104, 128, 128), .4, .4), a[0] - .47, .626, a[1] - .1); }); set(paper(bigText('COMMON ANODE', '#cfe3d8', 64, 640, 100, SANS), 2.2, .35), dx + 2.3, .626, dz);
  const segs = digit(dx, dz, .3, .094), module = new T.Group(); module.add(...all.children.slice(from)); all.add(module);
  const needs = () => !!((S.ex && S.ex.out.some(q => q[2])) || S.st.chips.some(c => +c === 7447) || S.st.wires.some(w => w.some(p => /^d[a-g]$/.test(p))));

  { const [x, z] = L.knob; add(part('dial', P.dial), black, x, 0, z).rotation.y = .7; const d = new T.Mesh(part('dialTop', P.dialTop), M('#e4e4e1', .35, .4)); set(d, x, 0, z); }
  const caps = L.push.map(([x, z]) => { add(part('ring6', P.pushRing, .06), black, x, 0, z); const c = add(part('cap6', P.pushCap, .06), PLASTIC('#c8321f', .32), x, .05, z); box(1.3, .9, 1.3, { k: 'clk' }, x, .4, z); return c; });
  add(part('frame', P.rockerFrame), black, L.power[0], 0, L.power[1]); const rock = add(part('key', P.rockerKey), new T.MeshPhysicalMaterial({ color: '#5b2a27', roughness: .3, clearcoat: .6 }), L.power[0], .1, L.power[1]); rock.rotation.z = .2; box(1.9, .9, 1.4, { k: 'power' }, L.power[0], .4, L.power[1]);
  [['O', -.33, .245], ['I', .33, -.245]].forEach(([t, x, a]) => { const io = paper(bigText(t, '#ffffff', 100, 128, 128), .34, .34); io.position.set(x, .215, 0); io.rotation.z = -a; rock.add(io); });
  /* A ZIF socket for every IC. The lever stands up while an IC goes in or out. */
  const zifs = L.slot.map(([x, z], n) => {
    const g = new T.Group(); g.position.set(x, -.3, z); g.rotation.y = -Math.PI / 2; const mm = IC, green = PLASTIC('#3a9d9a', .42), pit = new T.Mesh(plane(), new T.MeshBasicMaterial({ color: '#0b0d10' })); pit.scale.set(1.92, 1, 4.36); set(pit, x, .007, z);
    const base = mesh(part('zb', () => P.zifBase(20.6, 8.9, 2.4), mm), green), a = mesh(part('zt', () => P.zifTop(20.2, 2.6, 1.1, 2.4), mm), green), b = mesh(part('zt'), green); a.position.z = P.MM.dip.row / 2 * mm; b.position.z = -a.position.z; g.add(base, a, b);
    const holes = new T.InstancedMesh(new T.BoxGeometry(1.1 * mm, .02, 1.7 * mm), new T.MeshBasicMaterial({ color: '#0c1614' }), 16), m = new T.Matrix4(); for (let i = 0; i < 16; i++) holes.setMatrixAt(i, m.makeTranslation((i % 8 - 3.5) * PIN, 3.5 * mm + .004, (i < 8 ? 1 : -1) * P.MM.dip.row / 2 * mm)); g.add(holes);
    const l = new T.Group(); l.position.set(-1.98, .62, .66); l.add(mesh(part('zr', () => P.zifLever(4)[0], .12), steel), mesh(part('zk', () => P.zifLever(4)[1], .12), green)); l.rotation.z = 1.25; g.add(l); all.add(g); box(1.9, .7, 4.4, { k: 'slot', i: n }, x, .3, z); return l;
  });
  /* The top pins of a 14-pin IC go in the top of the socket. */
  const seat = (g, c, i, y) => { const [x, z] = L.slot[i]; g.rotation.y = -Math.PI / 2; g.position.set(x, y, z - (16 - L3.CHIPS[c].n) / 4 * PIN); };

  /* Wires hang in an arc between two plugs. */
  const curve = (a, b, n) => { const d = a.distanceTo(b), h = clamp(.75 + d * .12 + (n % 5) * .09, .8, 2.8) * 1.15, s = ((n * 7) % 5 - 2) * .07 * Math.min(4, d) * .5, nx = -(b.z - a.z) / (d || 1) * s, nz = (b.x - a.x) / (d || 1) * s; return new T.CubicBezierCurve3(a, new T.Vector3(mix(a.x, b.x, .1) + nx, a.y + h, mix(a.z, b.z, .1) + nz), new T.Vector3(mix(a.x, b.x, .9) + nx, b.y + h, mix(a.z, b.z, .9) + nz), b); };
  function wire(w, i, still) {
    /* Plugs stack: a second one in the same socket sits on top of the first. */
    const foot = id => lift(id) + S.st.wires.slice(0, i).filter(q => q.includes(id)).length * .52 + .2, end = id => { const p = L3.place(L, S.st.chips, id), y = foot(id); return p && { tip: pos(p[0], y + .725, p[1]), root: pos(p[0], y, p[1]), up: p[1] < F }; }, a = end(w[0]), b = end(w[1]); if (!a || !b) return null; const col = wireColor(w[0], w[1], i), m = PLASTIC(col, .45), g = new T.Group(), c = curve(a.tip, b.tip, i), t = mesh(new T.TubeGeometry(c, 34, .062, 8), m); t.userData.wire = w; g.add(t);
    [a, b].forEach(p => { const s = mesh(part('plug', P.plug, .078), m); s.position.copy(p.root); if (p.up) s.rotation.x = A; g.add(s); }); all.add(g); const n = t.geometry.index.count; if (!calm() && !still) { t.geometry.setDrawRange(0, 0); V.tween(420, k => t.geometry.setDrawRange(0, Math.floor(n * k / 3) * 3), null, Math.min(700, (wire.wait = (wire.wait || 0) + 60))); } return { g, m, t, col };
  }
  const gone = q => { q.removeFromParent(); q.traverse(m => { if (m.geometry && !m.geometry.shared) m.geometry.dispose(); if (m.material && !m.material.shared && m.material !== ghost) m.material.dispose(); }); };
  const ringGeo = new T.TorusGeometry(.4, .055, 10, 30); ringGeo.rotateX(Math.PI / 2);
  const mark = (x, z, col, big, up) => { const v = pos(x, .3 + (up || 0), z); const r = new T.Mesh(ringGeo.clone(), new T.MeshBasicMaterial({ color: col })); r.position.copy(v); if (z < F) r.rotation.x = A; r.scale.setScalar(big || 1); all.add(r); rings.push(r); };
  /* The hint: a dotted line from one socket to the other, or a dotted box. */
  function dots(list) { const m = new T.MeshBasicMaterial({ color: '#e08a12' }), g = new T.SphereGeometry(.1, 10, 8), d = new T.InstancedMesh(g, m, list.length), x = new T.Matrix4(); list.forEach(([a, b, c], i) => d.setMatrixAt(i, x.makeTranslation(a, b, c))); d.renderOrder = 4; all.add(d); arcs.push(d); }
  const boxDots = (x, z, w, h) => { const l = [], n = Math.round(w / .36), q = Math.round(h / .36); for (let i = 0; i <= n; i++) l.push([x - w / 2 + w * i / n, 1.1, z - h / 2], [x - w / 2 + w * i / n, 1.1, z + h / 2]); for (let i = 1; i < q; i++) l.push([x - w / 2, 1.1, z - h / 2 + h * i / q], [x + w / 2, 1.1, z - h / 2 + h * i / q]); dots(l.map(([a, b, c]) => pos(a, b, c).toArray())); };

  const frameBox = () => { const f = S && S.focus && zoom === 1 ? S.focus : null; if (f && f.length) { const p = f.map(id => id[0] === '#' ? L.slot[id.slice(1)] : L3.place(L, S.st.chips, id)).filter(Boolean), xs = p.map(q => q[0]), zs = p.map(q => q[1]); const pad = 3.2; let a = Math.max(-.4, Math.min(...xs) - pad), b = Math.min(W + .4, Math.max(...xs) + pad), c = Math.max(-.4, Math.min(...zs) - pad), d = Math.min(H + .4, Math.max(...zs) + pad); return [a - W / 2, b - W / 2, c - H / 2, d - H / 2, 0, c < 5 ? 1.6 : 1]; } const w = (W / 2 + .4) / zoom, h = (H / 2 + .4) / zoom; return [cx - w, cx + w, cz - h, cz + h, 0, 1.3]; };
  let aimed = null; function aim(fast) { const to = frameBox(), from = V.box.slice(); if (aimed) V.tweens.delete(aimed); if (fast || !S || !S.shown) { V.box = to; V.draw(); } else aimed = V.tween(560, k => { V.box = from.map((v, i) => mix(v, to[i], k)); }); }
  const limit = () => { const w = W / 2 * (1 - 1 / zoom), h = H / 2 * (1 - 1 / zoom); cx = clamp(cx, -w, w); cz = clamp(cz, -h, h); };
  function setZoom(z) { zoom = clamp(z, 1, 4); if (zoom === 1) cx = cz = 0; limit(); aim(true); o.zoomed && o.zoomed(zoom); }

  /* Two fingers or the wheel zoom. When zoomed in, dragging moves the kit. */
  const at = new Map(), on = (e, f, x) => { V.canvas.addEventListener(e, f, x); V.off.push(() => V.canvas.removeEventListener(e, f, x)); }; let pinch = null;
  on('pointerdown', e => { at.set(e.pointerId, e); if (at.size === 2) { const [a, b] = [...at.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; } });
  on('pointermove', e => { if (at.has(e.pointerId)) at.set(e.pointerId, e); if (pinch && at.size === 2) { const [a, b] = [...at.values()]; setZoom(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d); } });
  const up = e => { at.delete(e.pointerId); if (at.size < 2) setTimeout(() => { if (!at.size) pinch = null; }, 60); }; on('pointerup', up); on('pointercancel', up); on('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  V.drag = (e, dx, dy, d) => { if (pinch) return true; if (zoom === 1) return false; if (d.cx === undefined) { d.cx = cx; d.cz = cz; } const u = (V.box[1] - V.box[0]) / V.w * Math.max(1, (V.box[3] - V.box[2]) / (V.box[1] - V.box[0]) * V.w / V.h); cx = d.cx - dx * u; cz = d.cz - dy * u; limit(); V.box = frameBox(); return true; };

  function near(e) { const r = V.canvas.getBoundingClientRect(), v = new T.Vector3(); let best = null, bd = 1e9; spots.forEach(s => { v.copy(s.at).add(all.position).project(V.cam); const d = Math.hypot((v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v.y) / 2 * r.height + r.top - e.clientY); if (d < bd) { bd = d; best = s; } }); return [best, bd]; }
  function find(e) {
    const touch = e.pointerType !== 'mouse', [s, d] = near(e); if (s && d < (touch ? 13 : 12)) return { k: 'node', id: s.id };
    const ray = V.ray(e), h = ray.intersectObjects(pickers, false)[0], k = h && h.object.userData.hit; if (k && k.k !== 'slot') return k; if (s && S.pick && d < (touch ? 26 : 18)) return { k: 'node', id: s.id };
    const w = ray.intersectObjects(tubes, false)[0]; if (w && (!h || w.distance < h.distance)) return { k: 'wire', i: S.st.wires.indexOf(w.object.userData.wire) }; if (s && d < (touch ? 20 : 14)) return { k: 'node', id: s.id }; if (k) return k; if (s && d < (touch ? 26 : 16)) return { k: 'node', id: s.id }; return null;
  }
  V.tap = e => { if (pinch || !S) return; const h = find(e); if (o.tap) o.tap(h); }; V.hover = e => { if (S) V.canvas.style.cursor = find(e) ? 'pointer' : ''; };
  const place = id => L3.place(L, S.st.chips, id);

  function update(next) {
    const was = S; S = next; S.shown = !!was; const st = S.st, r = S.res; wire.wait = 0; print(); sockets();
    st.chips.forEach((c, i) => { const old = chips[i]; if ((old && old.id) === (c || undefined)) return; const l = zifs[i], swing = () => { if (S.shown) V.tween(760, k => { l.rotation.z = 1.25 - Math.sin(k * Math.PI) * 1.25; }); }; if (old) { gone(old.g); chips[i] = null; swing(); } if (!c) return; swing(); const g = icBody(c); g.add(...icLabel(c)); const [x, z] = L.slot[i]; const up = 3.5 * IC - .3; seat(g, c, i, up); all.add(g); chips[i] = { id: c, g }; if (S.shown || S.drop) V.tween(520, k => { g.position.y = up + (1 - k) * 4; }, null, i * 140); });
    const seen = new Set(); st.wires.forEach((w, i) => { const k = w.join('~'), n = w.map(p => st.wires.slice(0, i).filter(z => z.includes(p)).length).join(), had = wires.get(k); seen.add(k); if (had && had.n !== n) { gone(had.g); wires.delete(k); const q = wire(w, i, true); if (q) { q.n = n; wires.set(k, q); } } if (!wires.has(k)) { const q = wire(w, i); if (q) { q.n = n; wires.set(k, q); } } else wires.get(k).t.userData.wire = w; }); wires.forEach((q, k) => { if (!seen.has(k)) { gone(q.g); wires.delete(k); } }); tubes = [...wires.values()].map(q => q.t);
    st.wires.forEach((w, i) => { const q = wires.get(w.join('~')); if (!q) return; const hot = r.v(w[0]) === 1, sel = S.sel === i || S.cut === i; q.m.color.set(sel ? '#e0342b' : q.col); q.m.emissive.set(sel ? '#7a120c' : hot && !/vcc/.test(w.join()) ? q.col : '#000000'); q.m.emissiveIntensity = sel ? .9 : .42; q.t.scale.y = 1; });
    levers.forEach((p, i) => { const to = st.sw[i] ? -.42 : .42; if (Math.abs(p.rotation.x - to) < .01) return; const a = p.rotation.x; V.tween(S.shown ? 170 : 0, k => { p.rotation.x = mix(a, to, k); }); });
    inds.forEach((q, i) => { const v = st.on && st.sw[i]; q.m.color.set(v ? '#52f0a0' : q.off); q.m.opacity = v ? .9 : .62; q.m.emissive.set(v ? '#19c468' : '#000000'); q.h.visible = !!v; });
    leds.forEach((q, i) => { const v = r.led[i]; q.m.color.set(v ? '#ff4a2c' : q.off); q.m.opacity = v ? .92 : .62; q.m.emissive.set(v ? '#ff2a10' : '#000000'); q.m.emissiveIntensity = v ? 1.1 : 0; q.h.visible = !!v; });
    segs.forEach((q, i) => glowSeg(q, st.on && r.seg[i])); if (bcd) bcd.forEach((d, n) => { const v = r.bcd[n], l = v === null ? '' : L3.SEG[v]; d.forEach((q, i) => glowSeg(q, st.on && l.includes('abcdefg'[i]))); });
    const a = rock.rotation.z, b = st.on ? -.2 : .2; if (a !== b) V.tween(S.shown ? 160 : 0, k => { rock.rotation.z = mix(a, b, k); }); rock.material.color.set(st.on ? '#d8402c' : '#5b2a27'); rock.material.emissive.set(st.on ? '#8a1b0c' : '#000000');
    caps.forEach((c, i) => { c.position.y = st.clk && !i ? -.06 : .05; });
    [...rings, ...arcs].forEach(gone); rings = []; arcs = [];
    if (S.pick) { const p = place(S.pick); if (p) mark(p[0], p[1], '#1f62c8', 1.15, lift(S.pick)); }
    const h = S.hint; if (h) { if (h.wire) { const [p, q] = h.wire.map(place); if (p && q) { const c = curve(pos(p[0], .5, p[1]), pos(q[0], .5, q[1]), 1); dots(c.getPoints(Math.max(8, Math.round(c.getLength() / .34))).map(v => [v.x, v.y, v.z])); mark(p[0], p[1], '#e08a12', 1.1, lift(h.wire[0])); mark(q[0], q[1], '#e08a12', 1.1, lift(h.wire[1])); } } if (h.chip && h.slot !== undefined) boxDots(L.slot[h.slot][0], L.slot[h.slot][1], 2.3, 4.8); if (h.power) boxDots(L.power[0], L.power[1], 2, 1.4); if (h.drop !== undefined && L.slot[h.drop]) boxDots(L.slot[h.drop][0], L.slot[h.drop][1], 2.3, 4.8); if (h.clk) boxDots(L.push[0][0], L.push[0][1], 1.3, 1.3); }
    if (JSON.stringify(was && was.focus) !== JSON.stringify(S.focus) || !was) aim(); V.draw();
  }
  V.tick = now => { if (calm() || (!arcs.length && !rings.length)) return false; const k = 1 + Math.sin(now / 190) * .1; rings.forEach(r => r.scale.setScalar(1.1 * k)); arcs.forEach(d => { d.material.color.set(Math.sin(now / 240) > 0 ? '#e08a12' : '#f5b041'); }); return true; };
  const retone = () => { tone(); V.draw(); }, mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', retone); addEventListener('themechange', retone);
  /* A burst of small ceramic blocks when a circuit works. */
  function cheer() { if (calm()) return; const g = slab(roundRect(-.5, -.5, .5, .5, .12), 1, .04), t0 = performance.now(), bits = Array.from({ length: 44 }, (_, i) => { const m = mesh(g, M(['#e2a72c', '#2b63ba', '#cf6a30', '#2f7d57', '#ece8dd'][i % 5], .5)), a = i * 2.4, q = 1.5 + (i * 37 % 100) / 100 * W * .4; m.scale.setScalar(.2 + (i % 4) * .07); V.scene.add(m); return { m, x: Math.cos(a) * q, z: Math.sin(a) * q * .6, h: 1.6 + (i * 53 % 100) / 60, s: 3 + i % 5 }; }); V.tween(1500, () => { const k = Math.min(1, (performance.now() - t0) / 1450), e = 1 - (1 - k) * (1 - k); bits.forEach(q => { q.m.position.set(q.x * e, 4 * q.h * k * (1 - k) + .5, q.z * e); q.m.rotation.set(q.s * k * 2, q.s * k, 0); if (k > .8) q.m.scale.multiplyScalar(.93); }); }, () => { bits.forEach(q => { V.scene.remove(q.m); q.m.material.dispose(); }); g.dispose(); }); }
  /* Where something is on the screen: a socket, or sw3, slot0, push and power. */
  const spotOf = id => { const m = /^(sw|slot)(\d)$/.exec(id); return m ? L[m[1]][m[2]] : id === 'push' ? L.push[0] : id === 'power' ? L.power : place(id); };
  return { update, cheer, layout: L, screen: id => { const p = spotOf(id), v = pos(p[0], .2 + (L.node[id] ? lift(id) : 0), p[1]).add(all.position).project(V.cam), r = V.canvas.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; }, zoom: () => setZoom(zoom > 1.05 ? 1 : 2), reset() { V.spun = false; setZoom(1); V.reset(); }, destroy() { mq.removeEventListener('change', retone); removeEventListener('themechange', retone); V.canvas.style.cursor = ''; if (tex) tex.forEach(t => t.dispose()); V.destroy(); } };
}

/* One IC, large, with its pins and the gates inside. Tap a pin to hear about it. */
const L3D = { 14: 7.2, 16: 7.4 };
export function chip(host, o) {
  const V = new View(host, { phi: .62, theta: -.22, label: 'IC in 3D. Drag to turn it and tap a pin.', ratio: () => .66, cap: .5 }), g = new T.Group(); V.scene.add(g); let id = null, pins = [], ring = null;
  const floor = new T.Mesh(plane(), new T.ShadowMaterial({ opacity: .2 })); floor.scale.set(60, 1, 60); floor.receiveShadow = true; V.scene.add(floor);
  function inside(C) {
    const h = C.n / 2, U = 150, w = L3D[C.n] * U, d = 2.3 * U, c = document.createElement('canvas'); c.width = w; c.height = d; const x = c.getContext('2d'), X = p => w / 2 + ((p <= h ? p - 1 : C.n - p) - (h - 1) / 2) * U, low = p => p <= h; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#d8b05a'; x.lineWidth = 5; x.lineJoin = 'round';
    if (C.gates) C.gates[1].forEach(q => { const out = q[q.length - 1], ins = q.slice(0, -1), side = low(out), mid = side ? d * .66 : d * .34, edge = side ? d : 0, xo = X(out), own = ins.filter(p => low(p) === side), xi = own.map(X), dir = xo > xi[0] ? 1 : -1, gx = (xi.reduce((t, v) => t + v, 0) / xi.length + xo) / 2 + dir * U * .12, s = U * .26;
      ins.forEach((p, i) => { const y = mid + (i - (ins.length - 1) / 2) * s * .7; x.beginPath(); x.moveTo(X(p), low(p) ? d : 0); x.lineTo(X(p), y); x.lineTo(gx - dir * s * .7, y); x.stroke(); }); x.beginPath(); x.moveTo(gx + dir * s, mid); x.lineTo(xo, mid); x.lineTo(xo, edge); x.stroke();
      x.fillStyle = '#ece8dd'; x.beginPath(); const op = C.gates[0], b = gx - dir * s, f = gx + dir * s; if (op === 'NOT') { x.moveTo(b, mid - s * .75); x.lineTo(f, mid); x.lineTo(b, mid + s * .75); } else if (/AND/.test(op)) { x.moveTo(b, mid - s * .8); x.lineTo(gx, mid - s * .8); x.quadraticCurveTo(f + dir * s * .1, mid - s * .8, f, mid); x.quadraticCurveTo(f + dir * s * .1, mid + s * .8, gx, mid + s * .8); x.lineTo(b, mid + s * .8); } else { x.moveTo(b - dir * s * .1, mid - s * .8); x.quadraticCurveTo(gx + dir * s * .5, mid - s * .8, f, mid); x.quadraticCurveTo(gx + dir * s * .5, mid + s * .8, b - dir * s * .1, mid + s * .8); x.quadraticCurveTo(b + dir * s * .4, mid, b - dir * s * .1, mid - s * .8); } x.closePath(); x.fill();
      if (op === 'XOR') { x.beginPath(); x.moveTo(b - dir * s * .34, mid - s * .8); x.quadraticCurveTo(b + dir * s * .16, mid, b - dir * s * .34, mid + s * .8); x.stroke(); } if (/^N/.test(op)) { x.beginPath(); x.arc(f + dir * 8, mid, 9, 0, 7); x.fill(); x.stroke(); } });
    else { x.fillStyle = '#e8ebf1'; x.font = `600 66px ${MONO}`; x.fillText('74LS' + C.id.slice(2), w / 2, d * .4); x.fillStyle = '#aab2c1'; x.font = `600 40px ${SANS}`; x.fillText(C.name, w / 2, d * .66, w - 60); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const p = paper(t, L3D[C.n], 2.3); p.position.y = (P.MM.dip.stand + P.MM.dip.height) / P.MM.dip.pitch + .012; return p;
  }
  function update(next) {
    id = next.id; [...g.children].forEach(q => { g.remove(q); q.traverse(m => { if (m.geometry && !m.geometry.shared) m.geometry.dispose(); if (m.material) { if (m.material.map && !m.material.map.shared) m.material.map.dispose(); m.material.dispose(); } }); }); pins = []; ring = null; const C = L3.CHIPS[id], h = C.n / 2, body = icBody(id, 1 / P.MM.dip.pitch, 2.6); body.add(inside(C)); g.add(body); const ink = css('--ink'), mute = css('--mute');
    for (let p = 1; p <= C.n; p++) { const low = p <= h, x = low ? -(h - 1) / 2 + p - 1 : (h - 1) / 2 - (p - h - 1), s = low ? 1 : -1, n = C.pins[p - 1], a = paper(bigText(String(p), mute, 74, 160, 100), .5, .31), b = paper(bigText(n, n === 'VCC' ? css('--bad') : ink, n.length > 3 ? 62 : 84, 256, 120), .98, .46); a.position.set(x, .03, s * 2.1); b.position.set(x, .03, s * 2.55); const t = new T.Mesh(new T.BoxGeometry(.9, .9, 1.6), new T.MeshBasicMaterial({ visible: false })); t.position.set(x, .6, s * 2); t.userData.p = p; pins.push(t); g.add(a, b, t); }
    const rest = 2.6 / P.MM.dip.pitch; V.box = [-h / 2 - .5, h / 2 + .5, -2.8, 2.8, 0, 1.6]; V.tween(620, k => { body.position.y = rest + (1 - k) * 2.4; body.rotation.y = (1 - k) * -1.2; }); V.draw();
  }
  V.scene.environment = P.room(V.gl); V.scene.children.find(l => l.isHemisphereLight).intensity = .6; V.scene.environmentIntensity = .7; V.tone = T.NeutralToneMapping;
  V.tick = now => { if (calm() || V.spun) return false; const t = now / 1000; V.theta = -.05 + Math.sin(t / 1.9) * .16; V.phi = .55 + Math.sin(t / 2.7) * .07; return true; };
  V.tap = e => { const q = V.ray(e).intersectObjects(pins, false)[0]; if (!q) return; const p = q.object.userData.p; if (ring) g.remove(ring); ring = new T.Mesh(new T.TorusGeometry(.42, .05, 10, 30).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#e08a12' })); ring.position.set(q.object.position.x, 1.3, Math.sign(q.object.position.z) * 1.5); g.add(ring); V.draw(); o.tap && o.tap(p); }; V.hover = e => { V.canvas.style.cursor = V.ray(e).intersectObjects(pins, false)[0] ? 'pointer' : ''; };
  const redo = () => update({ id }); addEventListener('themechange', redo);
  return { update, destroy() { removeEventListener('themechange', redo); V.canvas.style.cursor = ''; V.destroy(); } };
}
