/* Rolls the 3D map into a pipe and then into a doughnut, so that cells which are neighbours really touch.
   Everything on the map is made of small triangles, and every corner is moved by one formula.
   t: 0 flat, 1 pipe (first pair of edges joined), 2 doughnut (second pair joined too). */
import * as T from './vendor/three.module.min.js';

const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sinc = x => Math.abs(x) < 1e-5 ? 1 : Math.sin(x) / x;

/* Cuts long edges in half until none is longer than `max`, and joins equal corners again. */
function fine(geo, max, m) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(), n = new T.Vector3(), rot = new T.Matrix3().getNormalMatrix(m), pts = [], nor = [], idx = [], seen = new Map();
  const put = (p, q) => { const k = [p.x, p.y, p.z, q.x, q.y, q.z].map(x => Math.round(x * 2000)).join(); if (seen.has(k)) return seen.get(k); const i = pts.length / 3; pts.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); seen.set(k, i); return i; };
  const cut = (a, b, c, d) => { const e = [a[0].distanceToSquared(b[0]), b[0].distanceToSquared(c[0]), c[0].distanceToSquared(a[0])], k = e.indexOf(Math.max(...e)); if (e[k] <= max * max || d > 9) return idx.push(put(...a), put(...b), put(...c)); const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], h = [p[0].clone().add(q[0]).multiplyScalar(.5), p[1].clone().add(q[1]).normalize()]; cut(p, h, r, d + 1); cut(h, q, r, d + 1); };
  for (let i = 0; i < P.count; i += 3) cut(...[0, 1, 2].map(k => [v.fromBufferAttribute(P, i + k).applyMatrix4(m).clone(), (N ? n.fromBufferAttribute(N, i + k).applyMatrix3(rot).normalize() : n.set(0, 1, 0)).clone()]), 0);
  const C = geo.attributes.color; return { p: new Float32Array(pts), n: new Float32Array(nor), idx, c: C && [C.getX(0), C.getY(0), C.getZ(0), C.itemSize > 3 ? C.getW(0) : 1] };
}

/* kit: { V, L, tiles, mats, spots(i), groups, pieces, round, slab, face, tile, label, ink, colour, hint } */
export function roller(kit) {
  const { V, L, tiles, mats } = kit, R = L.rows.length, Q = L.cols.length, many = L.maps.length, first = Q >= R ? 'x' : 'z', A = Math.max(Q, R), B = Math.min(Q, R), ring = B === 4, I = new T.Matrix4();
  const maps = L.maps.map(() => { const g = new T.Group(); g.userData.roll = true; V.scene.add(g); return g; }), soft = [], beads = [], links = [], own = []; let t = 0;
  const out = new T.Vector3(), o2 = new T.Vector3(), UP = 2.75, SIDE = (first === 'x' ? 1 : -1) * PI / 2;      // on the doughnut the numbers turn, to stand upright

  /* ---------- The formula ---------- */
  let a = 0, b = 0, rho = 1, mid = 0, ct = 1, st = 0, M = 1, back = 0, stretch = 1, cr = 1, sr = 0;
  function shape(v) {
    t = v; a = clamp(v, 0, 1); b = clamp(v - 1, 0, 1); const turn = PI * a;
    rho = a > 1e-4 ? A / (2 * PI * a) : 1e9; mid = a > 1e-4 ? rho * (sinc(PI * a) - 1) : 0; ct = Math.cos(turn); st = Math.sin(turn);
    stretch = mix(1, 2.5, b); M = b > 1e-4 ? B * stretch / (2 * PI * b) : 1e9; back = b > 1e-4 ? M * (1 - sinc(PI * b)) : 0; cr = Math.cos(-PI / 2 * b); sr = Math.sin(-PI / 2 * b);
  }
  /* From a place on the flat map (x, height, z) to its place in space. */
  function bend(x, h, z, to) {
    let u = first === 'x' ? x : -z, w = first === 'x' ? z : x, X, Y, Z = w;
    if (a > 1e-4) { const f = u / rho; X = (rho + h) * Math.sin(f); Y = (rho + h) * Math.cos(f) - rho - mid; const q = X * ct + Y * st; Y = Y * ct - X * st; X = q; } else { X = u; Y = h; }
    if (b > 1e-4) { const f = 2 * PI * b * w / B, r = M - X; X = M - r * Math.cos(f) - back; Z = r * Math.sin(f); const q = X * cr + Z * sr; Z = Z * cr - X * sr; X = q; }
    return first === 'x' ? to.set(X, Y, Z) : to.set(Z, Y, -X);
  }
  const low = h => h * mix(1, .5, a);      // tiles are flatter on a pipe, or they would open like the teeth of a gear

  /* ---------- What is bent ---------- */
  function add(mi, d, material, o) {
    const g = new T.BufferGeometry(), s = Object.assign({ g, d, mi, at: null, tall: 1, lift: 0 }, o); g.setAttribute('position', new T.BufferAttribute(new Float32Array(d.p.length), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(d.p.length), 3)); g.setIndex(d.idx); if (d.c) g.setAttribute('color', new T.BufferAttribute(new Float32Array(Array.from({ length: d.p.length / 3 }, () => d.c).flat()), 4));
    const m = s.m = new T.Mesh(g, material); m.frustumCulled = false; maps[mi].add(m); soft.push(s); return s;
  }
  const mine = m => { own.push(m); return m; }, basic = (c, op) => mine(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })), solid = c => mine(new T.MeshStandardMaterial({ color: c, roughness: .4, transparent: true }));
  const deckGeo = fine(new T.PlaneGeometry(Q, R).rotateX(-PI / 2), .34, I), under = mine(mats.deck.clone()); under.side = T.DoubleSide;
  if (!roller.tile) roller.tile = fine(kit.slab(kit.round(-.47, -.47, .47, .47, .1, 2), 1, .035, 1, 2), .32, I);
  L.maps.forEach((m, mi) => {
    add(mi, deckGeo, under, { deck: true });
    m.cells.forEach((row, r) => row.forEach((c, k) => {
      const at = [k - Q / 2 + .5, r - R / 2 + .5], s = add(mi, roller.tile, tiles[c].t.material, { at, cell: c, tall: tiles[c].tall }); s.m.userData.cell = c; s.m.castShadow = s.m.receiveShadow = true;
      if (tiles[c].f.geometry.attributes.position) add(mi, fine(tiles[c].f.geometry, .2, new T.Matrix4().makeScale(.86, 1, .86)), kit.ink(), { at, letter: true, tall: 0, lift: tiles[c].tall }).m.renderOrder = 60;
    }));
  });
  /* Groups. An open side now runs right up to the edge, where it meets its other half. */
  const parts = kit.groups.map((g, i) => {
    const list = [], col = kit.colour(g, i), ins = .05 + (i % 4) * .035, top = .5 + (i % 4) * .035, on = [];
    L.maps.forEach((m, mi) => {
      const ps = kit.pieces(g.cells, m); if (!ps) return; on.push(mi);
      ps.forEach(({ r, q }) => {
        const wx = q.a === 0 && q.b === Q - 1 && Q === 4, wz = r.a === 0 && r.b === R - 1 && R === 4, xl = q.lo || wx, xh = q.hi || wx, zl = r.lo || wz, zh = r.hi || wz, e = .2;
        const x0 = q.a - Q / 2 + (xl ? -e : ins), x1 = q.b + 1 - Q / 2 + (xh ? e : -ins), z0 = r.a - R / 2 + (zl ? -e : ins), z1 = r.b + 1 - R / 2 + (zh ? e : -ins), sh = kit.round(x0, -z1, x1, -z0, .2), keep = d => { for (let k = 0; k < d.p.length; k += 3) { d.p[k] = clamp(d.p[k], -Q / 2, Q / 2); d.p[k + 2] = clamp(d.p[k + 2], -R / 2, R / 2); } return d; };
        const glass = add(mi, keep(fine(new T.ShapeGeometry(sh, 6).rotateX(-PI / 2), .3, I)), basic(col, .24), { tall: 0, lift: top * .9, near: .235 + i % 4 * .006 }); glass.m.renderOrder = 4 + i; list.push({ m: glass.m });
        const inside = p => p.x > -Q / 2 - .001 && p.x < Q / 2 + .001 && p.z > -R / 2 - .001 && p.z < R / 2 + .001, edge = p => (xl && p.x < x0 + .199) || (xh && p.x > x1 - .199) || (zl && p.z < z0 + .199) || (zh && p.z > z1 - .199);
        const pts = sh.getSpacedPoints(260).slice(0, -1).map(p => new T.Vector3(p.x, 0, -p.y)), runs = []; if (!(xl || xh || zl || zh)) runs.push([...pts, pts[0]]); else { const s = pts.findIndex(edge); let run = []; [...pts.slice(s), ...pts.slice(0, s)].forEach(p => { if (edge(p) || !inside(p)) { if (run.length > 2) runs.push(run); run = []; } else run.push(p); }); if (run.length > 2) runs.push(run); }
        runs.forEach(l => { const s = add(mi, fine(new T.TubeGeometry(new T.CatmullRomCurve3(l, false, 'catmullrom', 0), Math.min(90, l.length), .036, 6, false), 9, I), solid(col), { tall: 1, lift: top, pipe: true, near: .25 + i % 4 * .014 }); s.m.renderOrder = 5 + i; list.push({ m: s.m, solid: true }); });
      });
    });
    if (on.length > 1) g.cells.filter(c => tiles[c].mi === on[0]).forEach(c => { const l = link(c, solid(col), .05); list.push({ m: l.m, solid: true, on: () => l.m.visible = a > .6 }); });
    return list;
  });
  /* The joined edges, as thin gold lines. */
  const gold = mine(new T.MeshBasicMaterial({ color: '#d9a441', transparent: true, opacity: 0 })), gold2 = mine(gold.clone());
  L.maps.forEach((_, mi) => { const along = (len, turn, dx, dz) => fine(new T.PlaneGeometry(.07, len).rotateX(-PI / 2), .22, new T.Matrix4().makeTranslation(dx, 0, dz).multiply(new T.Matrix4().makeRotationY(turn))), X = along(R, 0, -Q / 2, 0), Z = along(Q, PI / 2, 0, -R / 2); add(mi, first === 'x' ? X : Z, gold, { tall: 0, lift: .2 }); if (ring) add(mi, first === 'x' ? Z : X, gold2, { tall: 0, lift: .2 }); });

  /* ---------- Two maps: the same place on both is a neighbour, so a curved line joins them ---------- */
  function link(c, material, w) { const q = L.maps[0].cells.flatMap((row, r) => row.map((x, k) => [x, k - Q / 2 + .5, r - R / 2 + .5])).find(x => x[0] === c), m = new T.Mesh(new T.BufferGeometry(), material), l = { m, x: q[1] + .36, z: q[2] + .36, w }; m.frustumCulled = false; V.scene.add(m); links.push(l); return l; }
  if (many === 2) { const grey = mine(new T.MeshBasicMaterial({ color: '#8d9ab6', transparent: true, opacity: .75 })); L.maps[0].cells.flat().forEach(c => { const l = link(c, grey, .018); l.all = true; }); }
  const signs = many > 1 ? L.maps.map((m, mi) => { const s = kit.sign(m); s.rotation.x = PI / 2; const g = new T.Group(); g.add(s); g.userData.sign = mi; V.scene.add(g); return g; }) : [];

  /* ---------- Placing everything ---------- */
  const spot = mi => { const s = kit.spots(mi), k = clamp(t * 1.4, 0, 1); return [mix(s[0], 0, k), mix(s[1], many > 1 ? (mi - (many - 1) / 2) * UP : 0, k), mix(s[2], 0, k)]; };
  function pose(v) {
    shape(v); const lc = Math.cos(b * SIDE), ls = Math.sin(b * SIDE), edge = 1 + .06 * (1 - a);
    soft.forEach(s => {
      const { p, n } = s.d, P = s.g.attributes.position.array, N = s.g.attributes.normal.array; let kx = 1, kz = 1, base = s.near ? mix(s.lift, s.near, a) : low(s.lift), up = s.pipe ? 1 : low(s.tall), cx = 0, cz = 0;
      if (s.at) { [cx, cz] = s.at; if (s.letter) { base += .02; bend(cx, base, cz, out); bend(cx + .01, base, cz, o2); kx = Math.min(1.25, .01 / o2.distanceTo(out)); bend(cx, base, cz + .01, o2); kz = Math.min(1.25, .01 / o2.distanceTo(out)); const g = mix(1, 1.5, b); kx *= g; kz *= g; } } if (s.deck) { kx = kz = edge; base = -.03; }
      for (let i = 0; i < p.length; i += 3) {
        let lx = p[i], lz = p[i + 2]; if (s.letter && b > 0) { const e = ls * s.side, q = lx * lc - lz * e; lz = lx * e + lz * lc; lx = q; } const x = cx + lx * kx, h = base + p[i + 1] * up, z = cz + lz * kz; bend(x, h, z, out); P[i] = out.x; P[i + 1] = out.y; P[i + 2] = out.z;
        bend(x + n[i] * .01, h + n[i + 1] * .01, z + n[i + 2] * .01, o2); const X = o2.x - out.x, Y = o2.y - out.y, Z = o2.z - out.z, q = Math.hypot(X, Y, Z) || 1; N[i] = X / q; N[i + 1] = Y / q; N[i + 2] = Z / q;
      }
      s.g.attributes.position.needsUpdate = s.g.attributes.normal.needsUpdate = true; s.g.boundingSphere = null; s.g.boundingBox = null;
    });
    maps.forEach((g, i) => g.position.set(...spot(i))); gold.opacity = clamp((a - .85) / .15, 0, 1); gold2.opacity = clamp((b - .85) / .15, 0, 1);
    links.forEach(l => {
      l.m.visible = a > .6; if (!l.m.visible) return; const end = (mi, h) => bend(l.x, h, l.z, new T.Vector3()).add(maps[mi].position), p0 = end(0, .2), p1 = end(many - 1, .2), away = bend(l.x, .9, l.z, new T.Vector3()).sub(bend(l.x, 0, l.z, o2)).setY(0); away.setLength(b > .5 ? .62 : .75);
      l.m.geometry.dispose(); l.m.geometry = new T.TubeGeometry(new T.CubicBezierCurve3(p0, p0.clone().add(away), p1.clone().add(away), p1), 26, l.w * clamp((a - .6) / .4, .05, 1), 6, false);
    });
    beads.forEach(q => q.pts.forEach((p, i) => q.m.setMatrixAt(i, new T.Matrix4().setPosition(bend(p.x, low(.56), p.z, out))))); beads.forEach(q => { q.m.instanceMatrix.needsUpdate = true; });
    turn();
  }
  /* The names of the two maps always face you. */
  function turn() { signs.forEach((g, i) => { const e = box(Math.max(t, .01)), w = (e[1] - .35) * Math.cos(V.theta) + e[3] * Math.abs(Math.sin(V.theta)) + .6; g.position.set(-Math.cos(V.theta) * w, maps[i].position.y, Math.sin(V.theta) * w); g.rotation.y = V.theta; g.visible = t > .6; }); }
  (kit.hint || []).forEach(({ mi, pts, colour }) => { const m = new T.InstancedMesh(new T.SphereGeometry(.062, 10, 8), mine(new T.MeshStandardMaterial({ color: colour, roughness: .35 })), pts.length); m.frustumCulled = false; maps[mi].add(m); beads.push({ m, pts }); });

  /* On the inner side of the doughnut up is the other way. */
  shape(2); soft.forEach(s => { if (s.letter) { bend(s.at[0], .2, s.at[1], out); s.side = Math.hypot(out.x, out.z) < M ? -1 : 1; } });

  /* The room it needs, and the best side to see it from. */
  function box(v) { const p = clamp(v, 0, 1), q = clamp(v - 1, 0, 1), tall = many > 1 ? UP / 2 : 0, r = A / (2 * PI) + .25, x = mix(r, B * 2.5 / (2 * PI) + r, q), z = mix(B / 2 + .1, B * 2.5 / (2 * PI) + r, q), X = first === 'x' ? x : z, Z = first === 'x' ? z : x, w = many > 1 ? 1.4 : 0; return p === 0 ? null : [-X - w, X + w / 4, -Z, Z, -r - tall, r + tall]; }
  return {
    pose, parts, turn, box, last: ring ? 2 : 1, view: v => v < 1.5 ? [first === 'x' ? .42 : 1.15, many > 1 ? .98 : .78] : [.42, many > 1 ? 1.02 : .8],
    at: e => { const h = V.ray(e).intersectObjects(soft.filter(s => s.cell !== undefined).map(s => s.m), false)[0]; return h ? h.object.userData.cell : -1; },
    point: c => { const s = soft.find(q => q.cell === c); return s ? bend(s.at[0], .2, s.at[1], new T.Vector3()).add(maps[s.mi].position) : null; },
    destroy() { soft.forEach(s => s.g.dispose()); links.forEach(l => { l.m.geometry.dispose(); V.scene.remove(l.m); }); beads.forEach(q => { q.m.geometry.dispose(); q.m.dispose(); }); maps.forEach(g => V.scene.remove(g)); signs.forEach(g => V.scene.remove(g)); own.forEach(m => m.dispose()); }
  };
}
