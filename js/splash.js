/* The opening scene: white tiles settle on a slate board as the K of the logo, under soft studio
   light. It has its own small renderer, thrown away at the end. A tap or a key skips it. */
import * as T from './vendor/three.module.min.js';
import { roundRect, slab } from './scene.js';

const K = new Set(['0,0', '1,0', '2,0', '0,2', '1,1', '2,2']);
const lim = t => Math.min(1, Math.max(0, t)), soft = t => 1 - Math.pow(1 - t, 4), ease = t => t * t * (3 - 2 * t);

/* A dark room with three soft lamps. The tiles and the brass reflect it. */
function studio(gl) {
  const room = new T.Scene(), box = new T.BoxGeometry(1, 1, 1), put = (color, power, x, y, z, w, h, d) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m); };
  put('#23262c', 1, 0, 0, 0, 24, 16, 24); put('#ffffff', 11, -3, 7, 1, 7, .1, 4); put('#fff1dc', 6, 8, 3, 4, .1, 5, 5); put('#dfe8f5', 4, -9, 2, -5, .1, 4, 7);
  const p = new T.PMREMGenerator(gl), map = p.fromScene(room, .03).texture; p.dispose(); room.traverse(o => o.material && o.material.dispose()); box.dispose(); return map;
}

export function play(host, done) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = .95; host.appendChild(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 100); const env = scene.environment = studio(gl); scene.environmentIntensity = .75;
  const sun = new T.DirectionalLight('#fff4e4', 2.1); sun.position.set(-4.5, 8, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; const s = sun.shadow.camera; s.left = s.bottom = -4; s.right = s.top = 4; scene.add(sun);
  const add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
  const board = add(slab(roundRect(-2.15, -2.15, 2.15, 2.15, .42), .34, .05), new T.MeshStandardMaterial({ color: '#2b2f36', roughness: .72, metalness: .05 })); board.position.y = -.34;
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.34; floor.receiveShadow = true; scene.add(floor);
  const geo = slab(roundRect(-.47, -.47, .47, .47, .09), .3, .035), dark = slab(roundRect(-.47, -.47, .47, .47, .09), .03, 0), ceramic = new T.MeshPhysicalMaterial({ color: '#f4f0e8', roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .22 }), inlay = new T.MeshStandardMaterial({ color: '#191b20', roughness: .5, metalness: .1 }), tiles = [];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const x = (q - 1) * 1.07, z = (r - 1) * 1.07, d = new T.Mesh(dark, inlay); d.position.set(x, -.015, z); d.receiveShadow = true; scene.add(d); if (K.has(`${r},${q}`)) { const m = add(geo, ceramic); m.position.set(x, 9, z); tiles.push({ m, at: .15 + (r * .8 + q) * .13 }); } }
  const path = roundRect(-.62, -1.69, .62, 1.69, .22).getPoints(12).map(p => new T.Vector3(p.x - 1.07, .035, p.y)), line = new T.TubeGeometry(new T.CatmullRomCurve3(path, true, 'catmullrom', .05), 240, .026, 10, true), brass = add(line, new T.MeshStandardMaterial({ color: '#c79a5b', roughness: .26, metalness: 1 })); line.setDrawRange(0, 0); brass.visible = false;
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; gl.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  let raf = 0, t0 = 0, dead = false, told = false;
  function frame(now) {
    if (dead) return; if (!t0) t0 = now; const t = (now - t0) / 1000;
    tiles.forEach(q => { const k = soft(lim((t - q.at) / .75)); q.m.visible = t >= q.at; q.m.position.y = 2.4 * (1 - k) + .015; });
    const l = ease(lim((t - 1.05) / .75)); brass.visible = l > 0; line.setDrawRange(0, Math.floor(line.index.count * l / 6) * 6);
    const v = soft(lim(t / 2.4)), th = -.62 + .27 * v + t * .015, ph = 1.02 - .4 * v, d = Math.max(12.8, 11.6 / Math.min(1, cam.aspect)) * (1.12 - .12 * v); cam.position.set(Math.sin(ph) * Math.sin(th) * d, Math.cos(ph) * d, Math.sin(ph) * Math.cos(th) * d); cam.lookAt(0, -.1, 0);
    gl.render(scene, cam); if (!told && t > .95) { told = true; host.parentNode.classList.add('named'); } if (t > 2.6) return done(); raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', size); scene.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); env.dispose(); gl.dispose(); gl.forceContextLoss(); };
}
