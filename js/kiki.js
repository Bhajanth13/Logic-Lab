/* Kiki on the page: her body, her walk, the chat card, her ears and her voice. The thinking is in kikibrain.js. */
(function (root) {
  'use strict';
  const B = root.KikiBrain, T = root.KT, F = root.KF, SAVE = 'kmap-kiki', CHAT = 'kmap-kiki-chat', doc = document;
  const $ = (s, r) => (r || doc).querySelector(s), $$ = (s, r) => [...(r || doc).querySelectorAll(s)], wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const phone = matchMedia('(max-width:759px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let me = { lang: 'en', voice: true, who: 'warm', model: '', live: '', wake: false, key: '', at: null, met: false, guide: '', speed: 'fast' }; try { Object.assign(me, JSON.parse(localStorage.getItem(SAVE))); } catch (_) { /* nothing saved */ }
  const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(me)); } catch (_) { /* private mode */ } };
  let chat = []; try { chat = JSON.parse(sessionStorage.getItem(CHAT)) || []; } catch (_) { chat = []; }
  const file = () => { chat = chat.slice(-120); try { sessionStorage.setItem(CHAT, JSON.stringify(chat)); } catch (_) { /* private mode */ } };
  let App = null, X = null, layer, body, card, bubble, ring, list, box, pane = 'chat', open = false, run = 0, busy = false, stop = null;
  const calm = () => still.matches || X.calm(), brain = () => !!(B.RELAY || me.key);

  /* ---------- Her body: the K of the logo ---------- */
  const TILES = [[0, 0], [2, 0], [0, 1], [1, 1], [0, 2], [2, 2]], SVG = `<svg viewBox="0 0 120 138" aria-hidden="true">
    <ellipse class="kk-shadow" cx="60" cy="133" rx="34" ry="4"/>
    <g class="kk-leg l"><path d="M38 100v22"/><path class="shoe" d="M29 127q0-8 9-8h4q3 0 3 4v4z"/></g><g class="kk-leg r"><path d="M82 100v22"/><path class="shoe" d="M75 127v-4q0-4 3-4h4q9 0 9 8z"/></g>
    <g class="kk-body"><g class="kk-arm l"><path d="M24 62q-13 4-15 17"/><circle cx="9" cy="80" r="4.6"/></g>
      <path class="kk-back" d="M22 10h24q8 0 8 8v14l12-15q4-7 11-7h17q8 0 8 8v17q0 7-6 10l-13 13q-3 4 0 8l13 13q6 4 6 10v11q0 8-8 8H77q-6 0-10-6L54 78v14q0 8-8 8H22q-8 0-8-8V18q0-8 8-8z"/>
      <rect class="kk-gold" x="16.5" y="12.5" width="35" height="85" rx="7"/>${TILES.map(([c, r]) => `<rect x="${[20, 47, 73][c]}" y="${16 + r * 27}" width="${c === 1 ? 24 : 26}" height="24" rx="5" fill="url(#kk-t)"/>`).join('')}
      <g class="kk-face"><g class="kk-eyes"><g class="kk-eye"><ellipse cx="35" cy="53" rx="4.6" ry="6"/><circle cx="36.8" cy="50.4" r="1.7"/></g><g class="kk-eye"><ellipse cx="58" cy="53" rx="4.6" ry="6"/><circle cx="59.8" cy="50.4" r="1.7"/></g></g><path class="kk-mouth" d="M42.5 58q4 5 8 0"/><ellipse class="kk-talk" cx="46.5" cy="60" rx="3.4" ry="3"/><circle class="kk-blush" cx="26.5" cy="60.5" r="2.6"/><circle class="kk-blush" cx="66" cy="60.5" r="2.6"/></g>
      <g class="kk-arm r"><path d="M76 60q12 0 17 10"/><circle cx="93.5" cy="71" r="4.6"/></g></g></svg>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="kk-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffefb"/><stop offset="1" stop-color="#e3dfd6"/></linearGradient><linearGradient id="kk-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3c48d"/><stop offset=".5" stop-color="#b98d4f"/><stop offset="1" stop-color="#d9b77c"/></linearGradient></defs></svg>`;
  const pic = n => { const d = { mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3', send: 'M4 12l16-8-6 16-3-6z', on: 'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M18.5 6.5q5 5.5 0 11', off: 'M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5M22 9.5l-5 5', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0', x: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', stop: 'M7 7h10v10H7z' }[n]; return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; };

  /* ---------- Where she stands ---------- */
  const size = () => phone.matches ? 54 : 68, tall = () => size() * 1.15; let pos = { x: 0, y: 0 }, out = false;
  const put = (x, y) => { pos = { x, y }; body.style.transform = `translate3d(${x}px,${y}px,0)`; if (!bubble.hidden) speechAt(); };
  const room = () => { const s = size(), nav = phone.matches && !doc.documentElement.classList.contains('kb') ? 60 : 8, top = $('.top').getBoundingClientRect().bottom + 4; return { l: 6, t: Math.max(4, top), r: innerWidth - s - 8, b: innerHeight - tall() - nav }; };
  /* How much she would cover there. */
  const cost = (x, y) => { const s = size(), h = tall(); let c = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const e = doc.elementsFromPoint(x + s * (.12 + .38 * i), y + h * (.06 + .29 * j)).find(q => !layer.contains(q)); if (!e) continue; if (e.closest('button,a,input,select,textarea,label,[data-cell]')) c += 9; else if (/^(P|H1|H2|H3|TD|TH|CODE|B|SPAN|LI|SMALL|PRE)$/.test(e.tagName) || e.closest('table,pre,.answer')) c += 4; else if (e.closest('canvas,svg')) c += 1.2; } return c; };
  /* Her home is a free corner: she never rests on a button or on words when there is room elsewhere. */
  /* On a phone her home is always the last place of the bottom bar. */
  const slot = () => { const t = phone.matches && $('.top .tabs'), q = t && t.getBoundingClientRect(); return q && q.height > 20 && q.bottom <= innerHeight + 2 && q.top > innerHeight / 2 ? { x: innerWidth - size() - 5, y: Math.min(q.top + 54 - tall() + 2, innerHeight - tall()) } : null; };
  function home() {
    const own = slot(); if (own) return own;
    const r = room(), s = size(), h = tall(); if (open) { const c = card.getBoundingClientRect(); return c.y > h + 2 ? { x: c.right - s - 14, y: c.y - h + 5 } : { x: Math.max(4, c.x - s - 10), y: r.b }; } if (me.at) return { x: clamp(me.at[0] * innerWidth, r.l, r.r), y: clamp(me.at[1] * innerHeight, r.t, r.b) };
    let best = null; for (const x of [r.r, r.l, (r.l + r.r) / 2]) for (let y = r.b, k = 0; y > r.t; y -= 22, k++) { const c = cost(x, y) + k * .32 + (x === r.r ? 0 : x === r.l ? 5 : 7); if (!best || c < best.c) best = { x, y, c }; } return best;
  }
  let going = 0, track = 0;
  /* Always the shortest way, a straight line, but never in the same manner. The line is cut into parts, and each
     part gets its own move from a shuffled bag, so no move comes back until all the others have been used. */
  const rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.floor(Math.random() * l.length)], sin = Math.sin, PI = Math.PI, soft = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
  const bounce = (n, h) => k => Math.abs(sin(k * n * PI)) * h[Math.min(n - 1, Math.floor(k * n))], heights = (n, lo, hi) => Array.from({ length: n }, () => rnd(lo, hi)), many = (d, step) => clamp(Math.round(d / step), 1, 7);
  /* pace is in pixels for each ms. up, turn and size change along the part, from k = 0 to 1. */
  const MOVES = {
    walk: () => ({ legs: 'walk', pace: rnd(.4, .55), step: rnd(300, 380) }),
    run: () => ({ legs: 'walk', pace: rnd(.75, .95), step: 170, lean: 15 }),
    tiptoe: d => ({ legs: 'walk', pace: rnd(.28, .36), step: 230, up: bounce(many(d, 26), heights(7, 3, 6)), size: () => [.94, 1.08] }),
    march: d => { const n = many(d, 44); return { legs: 'walk', pace: .42, step: 460, turn: k => sin(k * n * PI) * 9 }; },
    hop: d => { const n = many(d, rnd(60, 100)); return { legs: 'jump', pace: rnd(.4, .5), n, up: bounce(n, heights(n, 14, 40)) }; },
    leap: d => ({ legs: 'jump', pace: rnd(.5, .65), n: 1, up: bounce(1, [clamp(d * .4, 24, 100)]), size: k => { const q = sin(k * PI); return [1 - q * .08, 1 + q * .12]; } }),
    flip: (d, w) => ({ legs: 'jump', pace: rnd(.42, .52), n: 1, up: bounce(1, [clamp(d * .4, 40, 90)]), turn: k => soft(k) * 360 * w }),
    wheel: (d, w) => { const n = clamp(Math.round(d / 190), 1, 3); return { legs: '', pace: rnd(.45, .6), turn: k => k * 360 * n * w }; },
    twirl: d => { const n = clamp(Math.round(d / 130), 1, 4); return { legs: '', pace: rnd(.4, .5), size: k => [Math.cos(k * 2 * PI * n), 1] }; },
    slide: (d, w) => ({ legs: '', pace: rnd(.6, .8), turn: k => -sin(k * PI) * 20 * w, ease: k => 1 - (1 - k) ** 3 }),
    skip: d => { const n = many(d, 58); return { legs: 'jump', pace: rnd(.42, .52), n, up: bounce(n, Array.from({ length: n }, (_, i) => i % 2 ? 26 : 9)), turn: k => sin(k * n * PI) * 7 }; },
    spring: d => { const n = many(d, 80); return { legs: 'jump', pace: .4, n, up: bounce(n, heights(n, 20, 34)), size: k => { const q = Math.abs(sin(k * n * PI)); return [1.16 - q * .22, .8 + q * .28]; } }; },
    creep: d => { const n = many(d, 70); return { legs: 'walk', pace: .34, step: 420, size: () => [1.05, .86], ease: k => k - sin(k * 2 * PI * n) / (2 * PI * n) * .9 }; }
  };
  let coached = null, marks = [], markT = 0, casual = false;
  let bag = [], used = []; const nextMove = () => { if (!bag.length) { bag = Object.keys(MOVES).sort(() => Math.random() - .5); if (bag.length && bag[bag.length - 1] === used[used.length - 1]) bag.reverse(); } const m = bag.pop(); used = [...used, m].slice(-60); return m; };
  const shape = (t, sx, sy) => { body.style.setProperty('--turn', t + 'deg'); body.style.setProperty('--sx', sx); body.style.setProperty('--sy', sy); }, tidy = () => { body.classList.remove('jump', 'walk', 'move'); body.style.setProperty('--lean', '0deg'); shape(0, 1, 1); };
  async function travel(x, y) {
    body.classList.remove('home'); const id = ++going, from = { ...pos }, d = Math.hypot(x - from.x, y - from.y); tidy(); if (d < 3) return; if (calm()) return put(x, y);
    const n = d < 130 ? 1 : d < 380 ? any([1, 2]) : any([2, 3]), cuts = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n + rnd(-.12, .12)), ends = [...cuts, 1]; let at = 0;
    for (const e of ends) { if (id !== going) return; await leg(from, x - from.x, y - from.y, at, e, d, id); at = e; if (e < 1 && Math.random() < .25 && id === going) await wait(rnd(60, 200)); }
    if (id === going) { put(x, y); tidy(); }
  }
  function leg(from, dx, dy, a, b, d, id) {
    const L = d * (b - a), way = dx < 0 ? -1 : 1, m = MOVES[nextMove()](L, way), ms = clamp(L / m.pace, 280, 1300), t0 = performance.now(), ease = m.ease || (m.legs === 'jump' ? k => k : soft);
    body.classList.remove('jump', 'walk'); body.classList.add('move'); if (m.legs) body.classList.add(m.legs); body.style.setProperty('--lean', clamp(dx / 40, -1, 1) * (m.lean || 5) + 'deg'); body.style.setProperty('--hop', ms / (m.n || 1) + 'ms'); body.style.setProperty('--step', (m.step || 340) + 'ms'); look(Math.sign(dx) * 2.4, clamp(dy / 80, -2, 2));
    return new Promise(done => { const T0 = setTimeout(() => { if (id === going) put(from.x + dx * b, from.y + dy * b); done(); }, ms + 500);
      const f = now => { if (id !== going) { clearTimeout(T0); return done(); } const k = clamp((now - t0) / ms, 0, 1), e = a + (b - a) * ease(k), z = m.size ? m.size(k) : [1, 1]; if (k < 1) shape(m.turn ? m.turn(k) : 0, z[0], z[1]); else shape(0, 1, 1); put(from.x + dx * e, Math.max(0, from.y + dy * e - (m.up && k < 1 ? m.up(k) : 0))); if (k < 1) requestAnimationFrame(f); else { clearTimeout(T0); done(); } }; requestAnimationFrame(f); });
  }
  const look = (x, y) => { body.style.setProperty('--ex', x + 'px'); body.style.setProperty('--ey', y + 'px'); };
  const rest = () => { ring.hidden = true; body.classList.remove('point'); look(0, 0); };
  async function goHome() { out = false; rest(); hush(); const h = home(), n = going + 1; await travel(h.x, h.y); if (going <= n) body.classList.toggle('home', !!slot()); }
  /* Stands beside a thing without covering it, turns an arm to it and puts a dotted line round it. */
  async function pointTo(find, id, area) {
    let r = typeof find === 'function' ? find() : find; if (!r) return false; const s = size(), h = tall(), m = room(), g = 12; if (open) { const c = card.getBoundingClientRect(); if (phone.matches || !(r.x + r.w < c.x || r.x > c.right || r.y + r.h < c.y || r.y > c.bottom)) show(false); }
    out = true; rest(); const cx = r.x + r.w / 2, cy = r.y + r.h / 2, big = r.w > innerWidth * .55 && r.h > innerHeight * .3;
    const spots = big ? [[r.x + r.w - s - 6, r.y + r.h - h - 6]] : [[r.x - s - g, cy - h / 2], [r.x + r.w + g, cy - h / 2], [cx - s / 2, r.y + r.h + g], [cx - s / 2, r.y - h - g], [r.x + r.w + g - 4, r.y + r.h + 4], [r.x - s - g + 4, r.y + r.h + 4]];
    if (area) spots.push([area.r + g, cy - h / 2], [area.x - s - g, cy - h / 2], [cx - s / 2, area.b + g], [area.r - s, area.b + g], [cx - s / 2, area.y - h - g], [area.r + g, (area.y + area.b - h) / 2]);
    const over = (x, y) => area ? Math.max(0, Math.min(x + s, area.r) - Math.max(x, area.x)) * Math.max(0, Math.min(y + h, area.b) - Math.max(y, area.y)) : 0, hit = (x, y) => over(x, y) + Math.max(0, Math.min(x + s, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + h, r.y + r.h) - Math.max(y, r.y)), low = innerHeight - h - (phone.matches ? 4 : 8);
    const at = spots.map(([x, y], i) => { const a = clamp(x, 6, m.r), b = clamp(y, 4, low); return { a, b, c: hit(a, b) * 3 + Math.hypot(a - x, b - y) * 9 + i * 6 + cost(a, b) * 4 + Math.hypot(a - pos.x, b - pos.y) * .05 }; }).sort((p, q) => p.c - q.c)[0];
    await travel(at.a, at.b); if (id !== undefined && id !== run) return false; if (typeof find === 'function') r = find() || r;
    const R = 6; Object.assign(ring.style, { left: r.x - R + 'px', top: r.y - R + 'px', width: r.w + R * 2 + 'px', height: r.h + R * 2 + 'px' }); ring.classList.toggle('small', r.w < 40 && r.h < 40); ring.hidden = false;
    clearInterval(track); if (typeof find === 'function') track = setInterval(() => { if (ring.hidden) return clearInterval(track); const q = find(); if (q) Object.assign(ring.style, { left: q.x - R + 'px', top: q.y - R + 'px', width: q.w + R * 2 + 'px', height: q.h + R * 2 + 'px' }); }, 160);
    const tx = clamp(pos.x + s / 2, r.x, r.x + r.w), ty = clamp(pos.y + h * .5, r.y, r.y + r.h), px = pos.x + s * .5, py = pos.y + h * .5, left = (big ? cx : tx) < px, ang = Math.atan2((big ? cy : ty) - py, (big ? cx : tx) - px) * 180 / Math.PI;
    body.classList.toggle('left', left); body.style.setProperty('--arm', (left ? ang - 126 : ang - 30) + 'deg'); body.classList.add('point'); look(clamp((tx - px) / 20, -2.6, 2.6), clamp((ty - py) / 20, -2.6, 2.6)); return true;
  }

  /* ---------- What is on the screen ---------- */
  const solid = e => { if (!e || !e.isConnected || layer.contains(e)) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; };
  const stage = () => X.dlg.open ? [X.dlg] : [$('.top'), $('#main')], words = e => (e.getAttribute('aria-label') || e.innerText || e.value || e.title || '').replace(/\s+/g, ' ').trim();
  let seen = new Map();
  const things = () => stage().flatMap(s => $$('button,a[href],input,select,textarea,[role=button]', s)).filter(solid);
  function kitNow() {
    const k = App.bench, here = $('.kitbox canvas'); if (!k || !here || !k.st || !k.ex || !solid(here) || !['bench', 'fixkit', 'fixmine', 'labdeck'].includes(X.page())) return null; const ex = k.ex, st = k.st, h = X.page(), D = App.state().lab.fix, o = { ex, st, k };
    if (h === 'fixkit' && D) { o.f = D.f; o.ended = !!D.end; if (st.on) { const good = T.solution(ex); good.sw = st.sw.slice(); good.on = true; const a = ex.clk || /clk/.test(JSON.stringify(ex.parts)) ? null : T.run(good); if (a) { const q = k.res, pts = [...new Set([...good.wires.flat(), ...good.chips.flatMap((c, i) => c ? Object.keys(T.CHIPS[c].pins || {}).map(p => `u${i + 1}.${p}`) : [])])].filter(p => !/^(vcc|gnd|vp)/.test(p)); o.bad = pts.filter(p => a.v(p) !== q.v(p)).map(p => ({ p, want: a.v(p), got: q.v(p) })); } } }
    return o;
  }
  const big1 = t => t[0].toUpperCase() + t.slice(1), lv = v => v === 1 ? 'HIGH' : v === 0 ? 'LOW' : 'without a level', called = (ex, p) => { const m = /^u(\d+)\.(\d+)$/.exec(p); return m ? `pin ${m[2]} of IC ${m[1]}, the ${ex.chips[m[1] - 1] || 'IC'}` : F.name(ex, p); };
  function screen() {
    seen = new Map(); const L = [], h = X.page(), S = App.state(); L.push(`Page: ${h}. Method: ${S.method === 'qm' ? 'QM' : 'K-map'}. Theme: ${S.settings.theme}. ${phone.matches ? 'Phone' : 'Computer'}.`);
    if (X.busy()) L.push('A QUIZ OR TEST IS RUNNING. Do not give the answer, even if asked. Explain the idea only.'); if (App.coach) L.push(root.KCoach.facts(App.coach));
    if (h === 'solve') { const a = X.answer(); L.push(a.own ? `The student is drawing the groups. Give hints only, unless the answer is asked for. Cells that are 1: ${a.ones.join(',')}. X: ${a.xs.join(',') || 'none'}. Variables: ${a.names.join(',')}. Shortest answer: ${a.text}.` : `Shown now: ${a.n} variables ${a.names.join(',')}, ones ${a.ones.join(',') || 'none'}, don't cares ${a.xs.join(',') || 'none'}, ${a.form.toUpperCase()} answer: ${a.text}. Groups: ${a.groups.map(g => `${g.term} covers ${g.cells.join(',')}`).join('; ') || 'none'}. ${a.gates} gates.`); }
    if (h === 'bench' && App.bench && App.bench.st && !App.bench.test) { const b = App.bench, ex = b.ex; if (ex) L.push((b.free ? '' : 'The right circuit of this program. When the student builds it alone, give hints first. ') + U.facts(ex)); const st = b.st, nm = p => { if (ex) return U.pointName(ex, p, true); const m = /^u(\d+)\.(\d+)$/.exec(p), c = m && st.chips[m[1] - 1]; return c ? `pin ${m[2]} of IC ${m[1]}, the ${c}, ${U.pinRole(c, +m[2])}` : /^s\d/.test(p) ? `input ${+p.slice(1) + 1}` : /^l\d/.test(p) ? `LED ${+p.slice(1) + 1}` : p; }; L.push(`ON THE KIT NOW: ${st.on ? 'on' : 'off'}. ICs: ${st.chips.map((c, i) => c ? `socket ${i + 1} ${c}` : '').filter(Boolean).join(', ') || 'none'}. Cords: ${st.wires.slice(0, 60).map(w => `${nm(w[0])} to ${nm(w[1])}`).join('; ') || 'none'}. LEDs that are lit: ${b.res.led.map((v, i) => v ? nm('l' + i) : '').filter(Boolean).join(', ') || 'none'}.${b.res.short ? ' +5 V and ground are joined!' : ''}${b.res.clash ? ' Two outputs are joined!' : ''}`); if (lesson()) L.push(`LESSON. Step ${course.at + 1} of ${course.L.length} is shown: ${course.L[Math.min(course.at, course.L.length - 1)].say}`); }
    const k = kitNow(); if (k) { const c = k.st.chips.map((q, i) => q ? `u${i + 1} is ${q}` : '').filter(Boolean).join(', '); L.push(`KIT: ${k.ex.name}. ${k.st.on ? 'On' : 'Off'}. ICs: ${c || 'none'}. Inputs: ${k.ex.in.map((q, i) => `${q[1]}=${k.st.sw[i]} (kit:s${i})`).join(', ')}. Outputs: ${k.ex.out.map((q, i) => q[2] ? '' : `${q[1]}=${k.k.res.led[i]} (kit:l${i})`).filter(Boolean).join(', ')}.`); if (k.f && !k.ended) { const t = F.tell(k.ex, k.f); L.push(`Hidden fault (say it only if the student asks for the solution): ${t.what}. ${t.why}`); if (k.bad) L.push(`Points with a wrong level now: ${k.bad.slice(0, 10).map(q => `kit:${q.p} is ${lv(q.got)}, should be ${lv(q.want)}`).join('; ') || 'none with these switches, so try other switches'}`); } }
    things().slice(0, 70).forEach((e, i) => { const id = 'e' + (i + 1), t = words(e).slice(0, 60); seen.set(id, e); L.push(`${id} ${e.tagName === 'SELECT' ? `menu [${[...e.options].map(o => o.text).join('|').slice(0, 120)}] now ${e.options[e.selectedIndex] ? e.options[e.selectedIndex].text : ''}` : /INPUT|TEXTAREA/.test(e.tagName) ? `box "${(e.getAttribute('aria-label') || '').slice(0, 40)}" has "${e.value.slice(0, 60)}"` : `${e.tagName === 'A' ? 'link' : 'button'} "${t}"`}${e.disabled ? ' (off)' : e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-current') ? ' (chosen)' : ''}`); });
    L.push('Text: ' + (X.dlg.open ? X.dlg : $('#main')).innerText.replace(/\s+/g, ' ').slice(0, 1100)); return L.join('\n');
  }
  const pick = s => stage().flatMap(q => $$(s, q)).find(solid);
  const SPOT = { map: '.mapbox,.b-map,.mapwrap', answer: '.readout .answer', question: '.ask-eq,#lst,#exp', groups: '[data-r=why]', circuit: '.cir', code: '[data-r=out]:has(.hdl)', kit: '.kitbox', table: '.obs table,.tt', slide: '.words', next: '[data-to="1"]', menu: '.tabs' };
  /* Opens the part of the page that holds a place, so that it can be seen. */
  async function ready(at) {
    if (!['answer', 'question', 'groups', 'circuit', 'code', 'map'].includes(at) || pick(SPOT[at])) return; if (X.dlg.open) X.dlg.close(); if (at === 'map' ? !pick(SPOT.map) : X.page() !== 'solve') { X.go('solve'); await settle(); }
    const tap = s => { const b = pick(s); if (b) b.click(); return !!b; }; if (at === 'question') tap('[data-act=pane][data-v=ask],.qline'); if (at === 'groups') tap('[data-act=pane][data-v=why]');
    if (at === 'circuit') tap('[data-act=pane][data-v=circuit],[data-act=tab][data-v=circuit]'); if (at === 'code') tap('[data-act=pane][data-v=verilog],[data-act=pane][data-v=vhdl],[data-act=tab][data-v=verilog],[data-act=tab][data-v=vhdl]'); await wait(160);
  }
  const rect = e => { const r = e.getBoundingClientRect(), x = Math.max(4, r.x), y = Math.max(4, r.y); return { x, y, w: Math.min(innerWidth - 4, r.right) - x, h: Math.min(innerHeight - 4, r.bottom) - y }; };
  const norm = t => String(t).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  /* From a name to an element, a map cell or a point of the kit. */
  function find(at) {
    at = String(at || '').trim(); if (!at) return null; let m; if (seen.has(at)) { const e = seen.get(at); if (solid(e)) return { e, r: () => rect(e) }; return null; }
    if ((m = /^cell:?\s*(\d+)$/i.exec(at))) return X.cell(+m[1]) ? { cell: +m[1], r: () => X.cell(+m[1]) } : null;
    if ((m = /^kit:(.+)$/i.exec(at))) { const k = App.bench, id = m[1].trim(); if (!k || !k.view || !pick('.kitbox canvas')) return null; const q = () => { try { const p = k.view.screen(id); return p && isFinite(p[0]) ? { x: p[0] - 11, y: p[1] - 11, w: 22, h: 22 } : null; } catch (_) { return null; } }; return q() ? { kit: id, r: q } : null; }
    if (Object.hasOwn(SPOT, at.toLowerCase())) { const e = pick(SPOT[at.toLowerCase()]); return e ? { e, r: () => rect(e) } : null; }
    const w = norm(at), all = things().map(e => [e, norm(words(e))]).filter(q => q[1]), e = (all.find(q => q[1] === w) || all.find(q => q[1].startsWith(w)) || (w.length > 2 && all.find(q => q[1].includes(w))) || [])[0]; return e ? { e, r: () => rect(e) } : null;
  }
  const settle = async () => { await wait(120); for (let i = 0; i < 14; i++) { const v = $('.kitbox,.viz.sl'); if (!v || $('canvas', v)) break; await wait(120); } await wait(120); };

  /* ---------- Checking an answer in Practice ---------- */
  const live = () => App && App.coach && App.coach === coached && coached.box && coached.box.isConnected ? coached : null, line3 = () => { const c = panel(); return c ? $('[data-cl]', c.box) : null; };
  function unmark() { clearInterval(markT); marks.forEach(m => m.e.remove()); marks = []; }
  /* Cells that touch on the screen share one circle. */
  function blocks(cells) {
    const r = cells.map(c => X.cell(c)).filter(Boolean), out = []; while (r.length) { const g = [r.pop()]; for (let i = 0; i < g.length; i++) for (let j = r.length - 1; j >= 0; j--) if (Math.hypot(r[j].x - g[i].x, r[j].y - g[i].y) < Math.max(r[j].w, r[j].h) * 1.35) g.push(...r.splice(j, 1)); const box = g => { const x = Math.min(...g.map(q => q.x)), y = Math.min(...g.map(q => q.y)); return { x, y, w: Math.max(...g.map(q => q.x + q.w)) - x, h: Math.max(...g.map(q => q.y + q.h)) - y }; }, B = box(g); /* An L shape would take in cells that are fine. */ out.push(...(Math.round(B.w / g[0].w) * Math.round(B.h / g[0].h) === g.length ? [B] : g)); } return out;
  }
  /* The whole map, so that she stands beside it and covers no cell. */
  function field() { const r = K2(X.cell(0) && App.coach && App.coach.size || 0).map(c => X.cell(c)).filter(Boolean); if (!r.length) return null; const x = Math.min(...r.map(q => q.x)), y = Math.min(...r.map(q => q.y)); return { x, y, r: Math.max(...r.map(q => q.x + q.w)), b: Math.max(...r.map(q => q.y + q.h)) }; }
  const K2 = n => Array.from({ length: n }, (_, i) => i), rects = s => typeof s === 'string' ? $$(s, $('#main')).filter(solid).slice(0, 1).map(e => { /* only the part that is not scrolled away */ const r = rect(e), b = e.closest('.qbody'), q = b && rect(b); if (!q) return r; const x = Math.max(r.x, q.x), y = Math.max(r.y, q.y), w = Math.min(r.x + r.w, q.x + q.w) - x, h = Math.min(r.y + r.h, q.y + q.h) - y; return w > 8 && h > r.h * .6 ? { x, y, w, h } : null; }).filter(Boolean) : blocks(s);
  function circle(C) {
    unmark(); const all = C.issues().slice(0, 5).flatMap(q => q.spots), sig = C.sig(); if (!all.length) return;
    const e0 = typeof all[0] === 'string' && $(all[0], $('#main')), q0 = e0 && e0.closest('.qbody'); if (q0) { const a = e0.getBoundingClientRect(), b = q0.getBoundingClientRect(), e1 = typeof all[1] === 'string' && $(all[1], q0), z = (e1 || e0).getBoundingClientRect(), top = Math.min(a.top, z.top); if (top < b.top || Math.max(a.bottom, z.bottom) > b.bottom) q0.scrollTop += top - b.top - 6; if (a.left < b.left || a.right > b.right) q0.scrollLeft += a.left - b.left - 40; }
    const draw = () => { if (live() !== C || C.sig() !== sig || C.over) return unmark(); const R = all.flatMap(rects); while (marks.length > R.length) marks.pop().e.remove(); R.forEach((r, i) => { if (!marks[i]) { const e = doc.createElement('div'); e.className = 'kk-mark'; layer.prepend(e); marks.push({ e }); } Object.assign(marks[i].e.style, { left: r.x - 5 + 'px', top: r.y - 5 + 'px', width: r.w + 10 + 'px', height: r.h + 10 + 'px' }); }); }; draw(); markT = setInterval(draw, 160);
  }
  /* The app calls this after Check, after "Show answer", and with nothing when the problem is over. */
  function coach(C, how) {
    if (!C) { const was = coached; coached = null; unmark(); if (was) { halt(); if (ear === 'turn') endTurn(); hush(); goHome(); } return; }
    coached = C; if (!C.box || !C.box.isConnected) { C.host.innerHTML = `<div class="say kk-coach"><p data-cl dir="auto" aria-live="polite"></p><form class="kk-in"><input type="text" autocomplete="off" enterkeyhint="send" maxlength="300" aria-label="Reply to Kiki" placeholder="Reply to Kiki" dir="auto"><button type="button" data-mic aria-label="Speak">${pic('mic')}</button><button type="submit" aria-label="Send">${pic('send')}</button></form></div>`; C.box = C.host.firstChild; const i = $('input', C.box); $('form', C.box).onsubmit = e => { e.preventDefault(); const t = i.value; i.value = ''; i.blur(); ask(t); }; $('[data-mic]', C.box).onclick = micTap; }
    show(false); hush(); circle(C); C.host.scrollIntoView({ block: 'nearest' }); ask({ right: 'I pressed Check. The answer is right.', wrong: 'I pressed Check. Tell me what is wrong with the first mistake in COACH, why it is wrong and how to correct it, and end with one short question. The place is circled already. Give no steps.', shown: 'I asked to see the answer. It is on the page now. Explain in two short sentences why it is right, using SECRET.' }[how], null, how);
  }

  /* ---------- The lab instructor ----------
     A lesson is a list of steps from KMaker. Every step can be repeated, so a question in the middle does no harm. */
  let course = null; const U = root.KMaker;
  const lesson = () => { if (course && !(course.box && course.box.isConnected)) course = null; return course; }, panel = () => live() || lesson();
  const kitAt = (id, pad) => { const f = find('kit:' + id), r = f && f.r(); return r && pad ? { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad } : r; };
  function frame() {
    const c = lesson(); if (!c) return; const q = c.L[Math.min(c.at, c.L.length - 1)]; $('[data-no]', c.box).textContent = `${Math.min(c.at + 1, c.L.length)} / ${c.L.length}`; $('[data-t]', c.box).textContent = q.t; const p = $('[data-g=play]', c.box), run2 = busy && c.on; p.innerHTML = pic(run2 ? 'pause' : 'play'); p.setAttribute('aria-label', run2 ? 'Pause' : 'Go on'); $('[data-g=back]', c.box).disabled = c.at < 1; $('[data-g=next]', c.box).disabled = c.at >= c.L.length - 1;
  }
  function openCourse(ex, l) {
    const host = $('[data-teach]'); if (!host) return false; const L = U.lesson(ex); host.innerHTML = `<div class="say kk-coach kk-teach"><div class="kk-step"><b data-t></b><span data-no></span><button type="button" data-g="back" aria-label="One step back">${pic('back')}</button><button type="button" data-g="play" aria-label="Pause"></button><button type="button" data-g="next" aria-label="Next step">${pic('next')}</button></div><p data-cl dir="auto" aria-live="polite"></p><p class="kk-wire" data-w hidden></p><form class="kk-in"><input type="text" autocomplete="off" enterkeyhint="send" maxlength="300" aria-label="Ask Kiki" placeholder="Ask about this step" dir="auto"><button type="button" data-mic aria-label="Speak">${pic('mic')}</button><button type="submit" aria-label="Send">${pic('send')}</button></form></div>`;
    course = { ex, L, at: 0, box: host.firstChild, lang: l, on: true, said: null }; const c = course, i = $('input', c.box); $('form', c.box).onsubmit = e => { e.preventDefault(); const t = i.value; i.value = ''; i.blur(); ask(t); }; $('[data-mic]', c.box).onclick = micTap; c.box.onclick = e => { const g = e.target.closest('[data-g]'); if (g) turnPage(g.dataset.g); }; frame(); return true;
  }
  /* back, next, play (or pause), or again. */
  async function turnPage(g) {
    const c = lesson(); if (!c) return; const was = busy && c.on; halt(); state(); if (g === 'play' && was) { c.on = false; frame(); hush(); return goHome(); }
    if (g === 'next') c.at = Math.min(c.at + 1, c.L.length - 1); if (g === 'back') c.at = Math.max(0, c.at - 1); if (g === 'play' && c.at >= c.L.length) c.at = 0; const id = ++run; busy = true; show(false); state(); await play(id); if (id !== run) return; busy = false; state(); frame(); await wait(200); if (id === run) goHome();
  }
  async function play(id) {
    const c = lesson(), T0 = root.KT; if (!c) return; c.on = true; while (id === run && lesson() === c && c.at < c.L.length) {
      const q = c.L[c.at], K0 = App.bench, cap = $('[data-w]', c.box), before = U.stateAt(c.ex, c.L, c.at), after = q.k === 'try' ? null : U.stateAt(c.ex, c.L, c.at + 1), ok = () => id === run && lesson() === c, close = phone.matches || c.ex.chips.length > 2; if (!K0 || !K0.view) { await wait(300); if (!ok() || !App.bench || !App.bench.view) return; continue; } cap.hidden = true; frame();
      const talk = () => { const t = c.said && c.said[c.at] || q.say, l = c.said ? c.lang : 'en'; bubbleText(t); state(); return speak(t, l, id, q.k === 'end' ? 'excited' : q.k === 'intro' ? 'happy' : 'calm'); };
      if (q.k === 'intro') { K0.focus(null); K0.build(before); await pointTo(() => { const e = $('.kitbox'); return e && rect(e); }, id); if (!ok()) return; await talk(); }
      else if (q.k === 'chip') { K0.focus(close ? ['#' + q.i] : null); K0.build(before); K0.hint({ slot: q.i, chip: q.c }); await wait(close ? 620 : 120); if (!ok()) return; await pointTo(() => kitAt('slot' + q.i, 16), id); if (!ok()) return; const s = talk(); await wait(420); if (!ok()) return; K0.build(after); await s; }
      else if (q.wires) {
        const pts = q.k === 'part' ? [...new Set(q.wires.flat())] : null; K0.focus(close && pts ? pts : null); K0.build(before); await wait(close ? 620 : 120); if (!ok()) return; const to = q.wires[0][1]; await pointTo(() => kitAt(to, 6), id); if (!ok()) return; const s = talk(), t = c.said && c.said[c.at] || q.say, each = clamp(t.length * 62 / q.wires.length, q.k === 'power' ? 420 : 900, 2600), st = JSON.parse(JSON.stringify(before));
        for (const w of q.wires) { if (!ok()) return; K0.hint({ wire: w }); cap.hidden = false; cap.textContent = U.wireName(c.ex, w); await wait(each * .55); if (!ok()) return; st.wires = [...st.wires, w.slice()]; K0.build(Object.assign({}, st, { mem: undefined, out: undefined })); await wait(each * .45); } if (!ok()) return; await s;
      }
      else if (q.k === 'on') { K0.focus(null); K0.build(before); await wait(200); if (!ok()) return; await pointTo(() => kitAt('power', 12), id); if (!ok()) return; const s = talk(); await wait(500); if (!ok()) return; K0.build(after); await s; }
      else if (q.k === 'try') {
        K0.focus(null); K0.build(before); const set = q.row.line.split(/\s+/); for (const x of set) { if (!ok()) return; if (x === 'clk') { K0.clock(); await wait(420); } else { const [n, v] = x.split('='), i = c.ex.in.findIndex(z => z[0] === n); if (K0.st.sw[i] !== +v) { K0.sw(i); await wait(260); } } } if (!ok()) return; if (!set.includes('clk')) K0.note();
        const i = Math.max(0, q.row.out.indexOf(1)), o = c.ex.out[i]; await pointTo(() => kitAt(o[2] || 'l' + i, 4), id); if (!ok()) return; await talk();
      }
      else { K0.focus(null); K0.build(before); K0.cheer(); await talk(); }
      if (!ok()) return; if (c.at >= c.L.length - 1) { c.on = false; frame(); return; } c.at++; await wait(q.k === 'try' ? 200 : 350);
    }
  }
  /* From the student's words to a lesson on the kit. */
  async function construct(text, id) {
    if (X.busy() || (App.bench && App.bench.test && X.page() === 'bench')) return tell('A test is running, so I cannot build it for you now.', id, 'en'); const en = cur === 'en'; let spec = U.match(text), prog = null;
    if (!spec) prog = U.program(text);
    if (!spec && !prog) {
      if (!brain()) return tell(`I need my AI brain to plan that one. Without it I can build ${U.KNOWN.slice(0, 6).map(q => q[0]).join(', ')}, counters such as mod 6, any gate, any function of up to 4 letters, and every lab program.`, id, 'en');
      await tell(en ? 'Good one! Let me plan it and test it first.' : B.lang(cur).yes, id); body.classList.add('think'); stop = new AbortController(); const T0 = setTimeout(() => stop && stop.abort(), 60000); let r; try { r = await B.design({ key: me.key, text, signal: stop.signal }); } finally { clearTimeout(T0); body.classList.remove('think'); } if (id !== run) return; stop = null;
      if (r.no !== undefined) return tell(r.no || 'That cannot be made with the ICs of the lab manual.', id, 'en'); if (!r.spec) return tell('I planned it three times, but the circuit did not pass my test, so I will not show you a wrong one. Try to say it with the inputs, and when the output must be 1.', id, 'en'); spec = r.spec;
    }
    let ex; try { ex = prog ? root.KT.work(prog) : U.make(spec); } catch (e) { if (!(e instanceof U.Problem)) throw e; return tell(`I cannot put that on the kit. ${e.message}`, id, 'en'); }
    const begin2 = async id => { if (X.dlg.open) X.dlg.close(); show(false); prog ? X.program(prog) : X.madeKit(spec); await settle(); if (id !== run) return; if (!openCourse(ex, cur)) return; const c = course; if (cur !== 'en' && brain()) { $('[data-cl]', c.box).textContent = '…'; try { c.said = await B.narrate({ key: me.key, lang: cur, lines: c.L.map(q => q.say) }); } catch (_) { /* English then */ } } if (id === run && lesson() === c) await play(id); };
    if (!prog && X.freeUsed()) { asked = async () => { const id = ++run; busy = true; state(); await begin2(id); if (id !== run) return; busy = false; state(); frame(); goHome(); }; await tell(`I can build the ${ex.name}. Your free kit has something on it. Shall I clear it?`, id, 'en'); return 'stop'; }
    await begin2(id);
  }
  const GO = [['play', /^ (go on|continue|resume|carry on|proceed|go ahead|start)( please| kiki)? $/], ['next', /^ (next|next step|skip|skip this|go next)( please| kiki)? $/], ['back', /^ (back|go back|previous|previous step|one step back)( please| kiki)? $/], ['again', /^ (again|repeat|repeat that|say (it|that) again|once more|repeat (this|the) step)( please| kiki)? $/], ['pause', /^ (pause|wait|stop|hold on|one minute)( please| kiki)? $/]];
  /* Opens the page of a thing and points at it. */
  async function showThing(q, say, id) {
    const at = q.at || '', kitty = /^kit:/.test(at) || q.sel === '.kitbox'; if (X.dlg.open) X.dlg.close(); if (kitty) { if (q.on === 'fix') { if (!/^fixkit/.test(X.page())) { X.fault('any'); await settle(); await wait(400); } } else if (!App.bench || !App.bench.view || !pick('.kitbox canvas') || X.page() !== 'bench') { X.freeKit(); await settle(); await wait(400); } if (App.bench) App.bench.focus(null); await wait(200); } else if (q.page !== 'any' && !pick(at)) { X.go(q.page); await settle(); }
    if (q.pane && !pick(at)) { const b = pick(q.pane === 'circuit' ? '[data-act=pane][data-v=circuit],[data-act=tab][data-v=circuit]' : `[data-act=pane][data-v=${q.pane}]`); if (b) { b.click(); await wait(200); } } if (id !== run) return;
    const area = () => { if (!/^kit:/.test(at)) { const e = pick(q.sel || at); return e && rect(e); } const l = at.slice(4).split(' ').map(p => p === 'u0' ? 'slot0' : p), P0 = [...l, ...(q.end ? [q.end] : [])].map(p => kitAt(p)).filter(Boolean).map(r => [r.x + r.w / 2, r.y + r.h / 2]), a = kitAt('l0'), b = kitAt('l10'); if (!P0.length || !a || !b) return null; const u = Math.hypot(b.x - a.x, b.y - a.y) / 10.9, g = (q.pad || .5) * u, v = (q.tall === undefined ? q.pad || .5 : q.tall) * u, xs = P0.map(p => p[0]), ys = P0.map(p => p[1]), dy = (q.down || 0) * u - (q.up || 0) * u; return { x: Math.min(...xs) - g, y: Math.min(...ys) - v + dy, w: Math.max(...xs) - Math.min(...xs) + 2 * g, h: Math.max(...ys) - Math.min(...ys) + 2 * v }; };
    const ok = area(); if (ok) await pointTo(area, id); if (say) await tell(say, id); else if (say === '') await wait(1400); return !!ok;
  }

  /* ---------- Doing things ---------- */
  const RISK = /\b(clear|delete|erase|remove|reset|hand in|start again|end test|take .* off)\b/i;
  const speakLang = () => me.lang; let asked = null;
  async function step(s, id, notes) {
    const v = s.value.trim(), quiz = X.busy(), say = async () => { if (s.say) await tell(s.say, id, null, s.mood); }, shut = () => { if (X.dlg.open) X.dlg.close(); };
    if (quiz && ['solve', 'explain'].includes(s.do)) { notes.push('Not done: a quiz or test is running.'); return tell('A quiz or test is open, so I can only help with the idea, not the answer.', id); }
    switch (s.do) {
      case 'go': { if (!Object.hasOwn(B.PAGES, v)) { notes.push(`No page ${v}.`); break; } shut(); if (v === 'settings') { const g = find('Settings'); if (g) { await pointTo(g.r, id); await wait(250); } $('#gear').click(); } else if (v === 'bench') X.freeKit(); else { const a = pick(`.tabs a[href="#${v}"]`); if (a && await pointTo(() => rect(a), id)) await wait(180); if (id !== run) return; X.go(v); } await settle(); notes.push(`Opened ${v}.`); await say(); break; }
      case 'method': X.method(/qm/i.test(v) ? 'qm' : 'kmap'); await wait(200); { const b = find(/qm/i.test(v) ? 'QM' : 'K-map'); if (b) await pointTo(b.r, id); } await say(); break;
      case 'theme': X.theme(['light', 'dark', 'auto'].includes(v) ? v : 'auto'); await say(); break;
      case 'topic': case 'deck': case 'lab': case 'fault': case 'realkit': { shut(); const r = s.do === 'topic' ? X.topic(v) : s.do === 'deck' ? X.deck(v) : s.do === 'lab' ? X.lab(v) : s.do === 'fault' ? X.fault(v) : X.guide(v); await settle(); if (!r) { notes.push(`${v} was not found.`); break; } if (r === 'locked') { const e = pick(`[data-deck="${v}"]`); if (e) await pointTo(() => rect(e), id); notes.push('This topic is still locked. The topics before it must be finished first.'); await tell('This topic is still locked. Finish the ones before it, or tap it to take the short entrance quiz.', id); break; } notes.push(`Opened ${s.do} ${v}.`); await say(); break; }
      case 'solve': {
        shut(); const g = k => (new RegExp(`(?:^|;)\\s*${k}\\s*=\\s*([^;]*)`, 'i').exec(v) || [])[1], ex = /^\s*expr\s*=\s*([\s\S]+)$/i.exec(v); let a; try { a = X.solve(ex ? { expr: ex[1].replace(/;.*$/, '').trim(), form: 'sop' } : { n: +g('n') || 0, ones: g('ones'), zeros: g('zeros'), x: g('x'), form: (g('form') || 'sop').trim().toLowerCase() }); } catch (e) { notes.push(`The solver said: ${e.message}`); await tell(e.message, id); break; }
        await settle(); notes.push(`RESULT from the solver: ${a.text}. Groups: ${a.groups.map(q => `${q.term} covers cells ${q.cells.join(',')}`).join('; ')}. ${a.gates} gates.`); if (await pointTo(() => { const e = pick(SPOT.answer); return e && rect(e); }, id)) { if (s.say) await say(); if (s.tell) await tell(`The shortest answer is ${a.text}. ${a.groups.length ? `It has ${a.groups.length} group${a.groups.length > 1 ? 's' : ''}. Ask me to explain it.` : ''}`.trim(), id); } break; }
      case 'explain': { const a = X.answer(); if (!a.groups.length) { await tell(`The answer is ${a.text}. Every cell is the same, so no groups are needed.`, id); break; } const terms = $$('.readout .term'); await pointTo(() => { const e = pick(SPOT.map); return e && rect(e); }, id); await tell(`The map has ${a.groups.length} group${a.groups.length > 1 ? 's' : ''}. Each one is as big as it can be.`, id);
        for (let i = 0; i < a.groups.length && i < 6; i++) { if (id !== run) return; const q = a.groups[i], e = terms[i]; if (e && e.isConnected) { if (e.getAttribute('aria-pressed') !== 'true') e.click(); await wait(120); } const now = $$('.readout .term')[i]; if (now) await pointTo(() => rect(now), id); await tell(`${q.term} is the group of cell${q.cells.length > 1 ? 's' : ''} ${q.cells.join(', ')}. ${q.cells.length > 1 ? 'Only the letters that stay the same are kept.' : 'It has no neighbour, so every letter stays.'}`, id); } break; }
      case 'check': await check(id); break;
      case 'build': return construct(v || s.say, id);
      case 'show': { const q = root.KAtlas.get(v) || (root.KAtlas.find(v)[0] || {}).q; if (!q) { notes.push(`${v} is not in KNOW.`); await say(); break; } await showThing(q, s.say, id); break; }
      case 'point': { await ready(s.at.toLowerCase()); const f = find(s.at); if (f) { if (f.e && f.e.scrollIntoView) f.e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (id !== run) return; await pointTo(f.r, id); if (f.kit && !s.say) await wait(300); } else notes.push(`${s.at} is not on the screen.`); if (s.say) await say(); else await wait(1500); break; }
      case 'press': case 'type': case 'choose': {
        const f = find(s.at); if (!f) { notes.push(`${s.at} is not on the screen.`); if (s.say) await say(); break; } await pointTo(f.r, id); if (s.say) await say(); else await wait(260); if (id !== run) return;
        if (f.cell !== undefined) { X.tapCell(f.cell); notes.push(`Tapped cell ${f.cell}.`); break; } if (f.kit) { const m = /^(?:s|sw)(\d)$/.exec(f.kit); if (m) App.bench.tap({ k: 'sw', i: +m[1] }); else if (f.kit === 'power') App.bench.tap({ k: 'power' }); else if (/^(push|clk)/.test(f.kit)) App.bench.tap({ k: 'clk' }); notes.push(`Used ${f.kit} on the kit.`); break; }
        const e = f.e, name = words(e); if (e.disabled) { notes.push(`"${name}" is off now.`); break; }
        if (s.do === 'type') { if (!/INPUT|TEXTAREA/.test(e.tagName)) break; e.focus({ preventScroll: true }); e.value = s.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); notes.push(`Typed in "${name}".`); break; }
        if (s.do === 'choose' || e.tagName === 'SELECT') { const o = [...(e.options || [])].find(q => norm(q.text) === norm(v) || q.value === v) || [...(e.options || [])].find(q => norm(q.text).startsWith(norm(v))); if (o) { e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); notes.push(`Chose ${o.text}.`); } break; }
        if (e.tagName === 'A' && !(e.getAttribute('href') || '').startsWith('#')) break;
        if (RISK.test(name)) { asked = () => { if (e.isConnected) e.click(); }; notes.push(`"${name}" needs a yes from the student.`); say2(`Shall I press "${name}"?`, { yes: true }); return 'stop'; }
        body.classList.add('tap'); setTimeout(() => body.classList.remove('tap'), 260); e.click(); await settle(); notes.push(`Pressed "${name}".`); break; }
    }
  }
  /* The lab, without the internet: the first wrong point of the circuit. */
  async function check(id) {
    const k = kitNow(); if (!k) return tell('Open a kit in the lab first, and I will check it.', id); if (X.busy()) return tell('This is a test, so I cannot check it for you. Follow the signal from the inputs to the outputs.', id);
    const at = p => pointTo(() => { const f = find('kit:' + p); return f && f.r(); }, id); if (!k.st.on && k.st.wires.length) { await at('power'); return tell('The kit is off. Switch it on first.', id); }
    if (k.f) { if (k.ended) return tell('This fault is already found. Press Another for a new one.', id); if (!k.bad) return tell('Press the hint button. It shows the area of the fault. Then probe the supply, the clock and each output there.', id); if (!k.bad.length) return tell('Everything is right with these switches. Try another row of the table until an output is wrong.', id);
      const out = k.bad.find(q => /^l\d/.test(q.p)), first = k.bad.find(q => /^u/.test(q.p)) || k.bad[0]; if (out) { await at(out.p); await tell(`${big1(called(k.ex, out.p))} is ${lv(out.got)}, but it should be ${lv(out.want)}. So the fault is on its path.`, id); if (id !== run) return; } if (first !== out) { await at(first.p); await tell(`Now probe ${called(k.ex, first.p)}. It is ${lv(first.got)}, and it should be ${lv(first.want)}. Look at the cord and the IC there.`, id); } return; }
    const ok = T.test(k.ex, k.st).ok, h = !ok && T.hint(k.ex, k.st); if (ok) return tell('Your circuit is right. Well done!', id); if (!h) return tell('The parts are in place, but one connection is wrong. Press Check to see which row fails.', id);
    if (h.wire) { k.k.hint({ wire: h.wire }); await at(h.wire[0]); await tell(`Join ${called(k.ex, h.wire[0])} to ${called(k.ex, h.wire[1])}. Follow the dotted line.`, id); } else { const b = pick('[data-b=hint]'); if (b) { b.click(); await pointTo(() => rect(b), id); } await tell('Something is missing. The dotted line on the kit shows the next step.', id); }
  }

  /* ---------- Her voice ---------- */
  const synth = root.speechSynthesis; let voices = [], talking = 0; const hearVoices = () => { voices = synth ? synth.getVoices() : []; }; if (synth) { hearVoices(); synth.addEventListener && synth.addEventListener('voiceschanged', hearVoices); }
  /* The voice of the device, when there is no key or no internet: the most natural one, a woman's or a man's as chosen. */
  const WOMEN = /female|heera|swara|neerja|aarohi|sapna|pallavi|shruti|sobhana|midhuna|dhwani|tanishaa|uzma|gul\b|veena|lekha|zira|aria|jenny|samantha|sonia|libby|google (hindi|uk english female|us english)/i, MEN = /\bmale|ravi|hemant|madhur|prabhat|gagan|valluvar|mohan|midhun\b|niranjan|manohar|bashkar|asad|salman|rishi|david|mark|guy|ryan|daniel/i;
  const voiceFor = l => { const tag = B.lang(l).tag.toLowerCase(), man = B.voice(me.who).man, of = voices.filter(v => v.lang.toLowerCase().slice(0, 2) === tag.slice(0, 2)), mark = v => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 8 : 0) + (/google|online/i.test(v.name) ? 3 : 0) + (v.lang.toLowerCase().replace('_', '-') === tag ? 4 : 0) + ((man ? MEN : WOMEN).test(v.name) ? 5 : (man ? WOMEN : MEN).test(v.name) ? -3 : 0); return of.sort((p, q) => mark(q) - mark(p))[0] || null; };
  const WAY = { happy: [1.08, 1.06], excited: [1.12, 1.14], curious: [1.08, 1.1], calm: [1.05, 1], caring: [1.05, 1.02], serious: [1.05, .95] };
  /* How long each part of the last reply took, shown in the settings. */
  let mark = null; const sec = ms => (ms / 1000).toFixed(1) + ' s'; const sounds = () => { if (!mark || mark.voice) return; mark.voice = Date.now(); const m = mark, from = m.think || m.text || m.at; me.last = `${m.text ? `hearing ${sec(m.text - m.at)}, ` : ''}${m.think ? `thinking ${sec(m.think - (m.text || m.at))}, ` : ''}voice ${sec(m.voice - from)}`; keep(); const e = card && $('[data-last]', card); if (e) e.textContent = me.last; };
  const device = () => !!B.voice(me.who).device;
  /* The live voice: one open line to Google. Each sentence is sent with its mood, and the sound plays as it comes in. */
  let ac = null, line = null, bad = 0, resting = 0, nth = 0; const playing = new Set();
  const wake = () => { const A = root.AudioContext || root.webkitAudioContext; if (!A) return null; if (!ac) ac = new A(); if (ac.state === 'suspended') ac.resume().catch(() => 0); return ac; };
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { if (me.key && me.voice) wake(); }, { capture: true, passive: true }));
  const hangUp = () => { if (line) { const l = line; line = null; clearTimeout(l.idle); l.fail(); try { l.ws.close(); } catch (_) { /* closed */ } } playing.forEach(q => { try { q.stop(); } catch (_) { /* over */ } }); playing.clear(); };
  function call() {
    if (line && line.who === me.who && line.turns < 10 && Date.now() - line.at < 480000) return line.ready.then(() => line); hangUp();
    const model = B.LIVE[nth % B.LIVE.length], ws = new WebSocket(`${B.LIVE_URL}?key=${encodeURIComponent(me.key)}`), l = line = { ws, who: me.who, model, turns: 0, at: Date.now(), on: null, fail: () => 0, idle: 0 };
    l.ready = new Promise((ok, no) => { const T0 = setTimeout(() => no(new Error('slow')), 6000); l.fail = () => { clearTimeout(T0); no(new Error('closed')); if (l.on) l.on(null); };
      ws.onopen = () => ws.send(JSON.stringify(B.setup(model, B.voice(me.who)))); ws.onerror = () => 0; ws.onclose = () => { if (line === l) line = null; l.fail(); };
      ws.binaryType = 'arraybuffer'; ws.onmessage = e => { let m; try { m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)); } catch (_) { return; } if (m.setupComplete) { clearTimeout(T0); ok(); } if (m.goAway) l.turns = 99; if (m.serverContent && l.on) l.on(m.serverContent); }; });
    l.ready.catch(() => { if (line === l) { line = null; nth++; } try { ws.close(); } catch (_) { /* closed */ } }); return l.ready.then(() => l);
  }
  /* Opens the line while the answer is still being made, so that her voice starts sooner. */
  const warm = () => { if (!(me.voice && !(device() && voiceFor(cur)) && me.key && navigator.onLine !== false && Date.now() > resting && root.WebSocket)) return; call().then(l => { if (!l.on && !l.turns) { clearTimeout(l.idle); l.idle = setTimeout(() => { if (line === l && !l.on) hangUp(); }, 90000); } }).catch(() => 0); };
  /* "I heard you": a tiny buzz on phones that can, a soft tick elsewhere. */
  const TICK = /android/i.test(navigator.userAgent) && !!navigator.vibrate;
  function buzz() { try { if (TICK) return navigator.vibrate(30); if (!me.voice || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(880, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1); } catch (_) { /* only a signal */ } }
  /* True when the whole line was heard. Otherwise the voice of the device takes over. */
  async function perform(t, mood, mine, lang) {
    const a = wake(); if (!a) return false; if (a.state !== 'running') await Promise.race([a.resume().catch(() => 0), wait(300)]); if (a.state !== 'running') return false;
    let l; try { l = await call(); } catch (_) { return false; } if (!mine()) return true; clearTimeout(l.idle); l.turns++;
    return new Promise(done => {
      const P = root.KikiPace, HZ = 24000, slow = (me.pace || {})[lang], pace = P.pacer(HZ, P.rateFor(slow, me.speed)); let ended = false;
      const play = x => { if (!x.length) return; sounds(); const buf = a.createBuffer(1, x.length, HZ); buf.getChannelData(0).set(x); const q = a.createBufferSource(); q.buffer = buf; q.connect(a.destination); next = Math.max(next, a.currentTime + (next ? .01 : .06)); q.start(next); next += buf.duration; playing.add(q); q.onended = () => playing.delete(q); };
      let next = 0, got = 0, left = Promise.resolve(), over = false; const end = ok => { if (over) return; over = true; clearTimeout(T0); clearInterval(watch); l.on = null; l.idle = setTimeout(() => { if (line === l) hangUp(); }, 90000); if (ok) { me.live = l.model; keep(); } done(ok); };
      let T0 = setTimeout(() => { end(false); if (line === l) hangUp(); }, 6000); const watch = setInterval(() => { if (!mine()) end(true); }, 80), finish = () => left.then(() => { if (!ended && !over) { ended = true; if (mine()) { play(pace.end()); me.pace = Object.assign({}, me.pace, { [lang]: +P.learn(slow, t, pace.seconds).toFixed(2) }); keep(); } } const w = () => { if (over) return; if (!mine() || a.currentTime >= next - .03) end(true); else setTimeout(w, 60); }; w(); });
      l.on = c => { if (over) return; if (!c) return got ? finish() : end(false);
        for (const p of (c.modelTurn && c.modelTurn.parts) || []) { const d = p.inlineData; if (!d || !/^audio/.test(d.mimeType || 'audio')) continue; clearTimeout(T0); T0 = setTimeout(finish, 6000); got++;
          const raw = atob(d.data), n = raw.length >> 1, ch = new Float32Array(n); for (let i = 0; i < n; i++) { const v = raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8; ch[i] = (v > 32767 ? v - 65536 : v) / 32768; } if (!ended) play(pace.push(ch)); }
        if (c.turnComplete || c.generationComplete) { clearTimeout(T0); got ? finish() : end(false); } };
      try { l.ws.send(JSON.stringify(B.line(t, mood))); } catch (_) { end(false); }
    });
  }
  /* A B' C is read letter by letter. */
  const aloud = (t, l) => { const en = B.lang(l).id === 'en', dash = en ? ' dash' : ' dash'; return t.replace(/Σm/g, 'sigma m').replace(/ΠM/g, 'pi M').replace(/\b(?:[A-F]['’]?){1,6}(?![A-Za-z])/g, q => q.length > 1 ? q.replace(/['’]/g, dash).replace(/([A-F])(?=[A-F])/g, '$1 ').replace(/dash(?=[A-F])/g, 'dash ') : q).replace(/\s\+\s/g, ' plus ').replace(/\)\s*\(/g, ') into (').replace(/K-map/g, 'K map').replace(/ = /g, ' equals '); };
  const parts = t => { const o = []; (t.match(/[^.!?।]+[.!?।]*/g) || [t]).forEach(s => { s = s.trim(); while (s.length > 170) { let c = s.lastIndexOf(' ', 170); if (c < 60) c = 170; o.push(s.slice(0, c)); s = s.slice(c).trim(); } if (s) o.push(s); }); return o; };
  let warned = '';
  async function speak(t, l, id, mood) {
    mood = mood || B.moodOf(t);
    const n = ++talking, v = me.voice && synth ? voiceFor(l) : null, read = () => { const until = performance.now() + clamp(t.length * 52, 1300, 6500); return new Promise(r => { const f = () => performance.now() > until || n !== talking || id !== run ? r() : setTimeout(f, 80); f(); }); };
    body.classList.add('talk'); earsShut(); try {
      if (me.voice && me.key && !(v && device()) && navigator.onLine !== false && Date.now() > resting) { if (await perform(aloud(t, l), mood, () => n === talking && id === run, B.lang(l).id)) { bad = 0; return; } if (n !== talking || id !== run) return; if (++bad >= 3) { bad = 0; resting = Date.now() + 120000; } }
      if (!v && me.voice && synth && voices.length && B.lang(l).id !== 'en' && warned !== l) { warned = l; X.toast(`This device has no ${B.lang(l).name} voice`); }
      if (!v) await read(); else for (const q of parts(aloud(t, l))) { if (n !== talking || id !== run) break; const ok = await new Promise(r => { const u = new SpeechSynthesisUtterance(q); u.voice = v; u.lang = v.lang; [u.rate, u.pitch] = WAY[mood] || WAY.happy; u.rate *= root.KikiPace.SPEED[me.speed] || 1; u.onstart = sounds; const T0 = setTimeout(() => r(true), 2500 + q.length * 130); u.onend = () => { clearTimeout(T0); r(true); }; u.onerror = e => { clearTimeout(T0); r(e.error === 'interrupted' || e.error === 'canceled'); }; synth.speak(u); }); if (!ok) { await read(); break; } }
    } finally { if (n === talking) { body.classList.remove('talk'); earsOpen(); } }
  }
  const quiet = () => { const on = playing.size || (line && line.on); talking++; if (on) hangUp(); if (synth) synth.cancel(); body.classList.remove('talk'); };

  /* ---------- Her ears ---------- */
  const BLOCKED = 'The microphone is blocked. Tap the icon beside the web address, allow the microphone, then turn on Hey Kiki again.';
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition; let rec = null, ear = 'off', shut = 0, turn = 0, fails = 0, denied = false;
  /* Two ways to hear: the browser's speech service (`rec`), and her own ears (`mic`, kikiears.js) where that service does not start. */
  const E = root.KikiEars, WEEK = 6048e5, CLIPS = 200; let mic = null, opening = false, age = 0, speaking = false, queue = [], writing = false, proved = false, silent = 0, nap = 0;
  const own = () => E.able() && (!SR || Date.now() - (me.ears || 0) < WEEK), can = () => !!SR || E.able(), /* On a phone her name is heard on the device, by kikiwake.js. */
    mobile = /android|iphone|ipad/i.test(navigator.userAgent), near = () => E.able() && !!root.KikiWake && root.KikiWake.ready && (mobile || own()), today = () => new Date().toDateString(), spent = () => me.clips && me.clips.d === today() && me.clips.n >= CLIPS;
  const wants = () => can() && !denied && !doc.hidden && !shut && (ear === 'turn' || (me.wake && !(own() && !near() && spent())));
  function micOff() { age++; queue = []; speaking = false; if (mic) { mic.close(); mic = null; } }
  function earsShut() { shut = 1; micOff(); if (rec) { const r = rec; rec = null; try { r.abort(); } catch (_) { /* already closed */ } } state(); }
  function earsOpen() { shut = 0; listen(); }
  /* What she hears, in the settings, so that anyone can see whether the microphone works. */
  let line2 = ''; const ears = t => { line2 = t; const e = card && $('[data-heard]', card); if (e) { e.textContent = t; e.hidden = !t || !me.wake; } };
  /* The words of one session as one line. Phones send every guess as a finished result that repeats the words before it, so a longer guess takes the place of the shorter one. */
  function joined(results, from, k) { let out = [], n = results.length; for (let i = from; i < n; i++) { const q = results[i], t = ((i === n - 1 && q[k]) || q[0]).transcript.trim(); if (!t) continue; const low = t.toLowerCase(), last = out.length ? out[out.length - 1].toLowerCase() : ''; if (last && (low.startsWith(last) || (last.startsWith(low.slice(0, Math.max(4, low.length - 4))) && low.length >= last.length - 4))) out[out.length - 1] = t; else out.push(t); } return out.join(' ').slice(-220); }
  function listen() {
    state(); if (rec || mic || !wants()) return; if (ear === 'turn' ? own() || (near() && me.key) : own() || near()) return listen2(); const r = rec = new SR(), t0 = Date.now(), phoneEars = /android|iphone|ipad/i.test(navigator.userAgent); r.lang = B.lang(me.lang).tag; r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
    let from = 0, len = 0, wait4 = 0, now = null, err = '';
    /* The sentence is over when no new words come for a moment. */
    const act = () => { clearTimeout(wait4); if (!now || rec !== r && rec) return; const q = now; now = null; from = len; if (q.turn) { if (ear === 'turn' && q.t) { buzz(); heard(q.t); } } else if (q.t) { buzz(); heard(q.t); } else called2(); };
    /* Some phones never answer the start at all: no sound, no error. The question for permission may still be open, so that one is waited for. */
    let up = false; const look = async n => { if (rec !== r || up) return; if (n < 20 && await allowed() === 'prompt') return setTimeout(look, 1000, n + 1); if (rec === r && !up) swap(); }; setTimeout(look, 2000, 0);
    r.onstart = () => { up = true; me.mic = true; ears('Listening. Say “Hey Kiki”.'); };
    r.onresult = e => {
      if (rec !== r) return; up = proved = true; len = e.results.length; if (len <= from) from = 0; const last = e.results[len - 1], all = [...Array(Math.max(1, last.length)).keys()].map(k => joined(e.results, from, k)).filter(Boolean); if (!all.length) return; fails = 0; ears(`Heard: “${all[0].slice(-60)}”`);
      if (ear === 'turn') { const w = B.woken(all[0]); now = { turn: true, t: w === null ? all[0] : w }; if (now.t) hearing(now.t); }
      else { const w = all.map(B.woken).find(x => x !== null); if (w === undefined) return; body.classList.add('perk'); now = { t: w }; if (w) hearing(w); }
      clearTimeout(wait4); wait4 = setTimeout(act, phoneEars || !last.isFinal ? (now.t ? 850 : 600) : now.t ? 250 : 400);
    };
    r.onerror = async e => { err = e.error; if (/service-not-allowed|language-not-supported/.test(err) || (err === 'not-allowed' && await allowed() === 'granted')) { if (E.able()) return swap(); } if (err === 'not-allowed' || err === 'service-not-allowed') { denied = true; me.wake = false; keep(); ear = 'off'; paint(); note(BLOCKED); } else if (err === 'audio-capture') { me.wake = false; ear = 'off'; keep(); paint(); note('No microphone was found. You can type to me.'); } };
    r.onend = () => { act(); if (rec === r) rec = null; body.classList.remove('perk'); const quick = Date.now() - t0 < 1500 && !len; fails = err === 'network' ? fails + 2 : quick ? fails + 1 : 0; if (fails > 3 && err !== 'no-speech' && navigator.onLine !== false && E.able() && rec === null && wants()) return swap(); if (fails > 5) ears(err === 'network' ? 'The browser’s speech service does not answer. Check the internet, or use Chrome.' : 'The microphone keeps closing. Close other apps that use it.'); if (wants()) setTimeout(listen, Math.min(8000, 250 + fails * 500)); else state(); };
    try { r.start(); } catch (_) { rec = null; ears('Tap anywhere to start listening.'); }
  }
  const allowed = async () => { try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch (_) { return ''; } };
  /* The speech service does not work here, so she uses her own ears from now on, and tries the service again after a week. */
  function swap() {
    const r = rec; rec = null; if (r) try { r.abort(); } catch (_) { /* never opened */ } if (!E.able()) return ears('This browser’s speech service does not start. Try Chrome.');
    me.ears = Date.now(); fails = 0; keep(); if (pane === 'set' && open) paint(); if (ear === 'turn') { const go = !!me.key; endTurn(); if (go) return startTurn(12000); } listen();
  }
  const NEEDKEY = 'This browser’s speech service does not start. Add your free AI key and I can listen without it.';
  async function listen2() {
    if (opening) return; if (!me.key && !(ear !== 'turn' && near())) { ears(NEEDKEY); if (ear === 'turn') { endTurn(); note(NEEDKEY); } return; }
    opening = true; let m = null; try { m = await E.open({ start: () => { speaking = true; if (ear === 'turn') { clearTimeout(turn); body.classList.add('perk'); } }, clip, name: near() ? nameHeard : null, wanted: () => ear !== 'turn' && !shut, lost: () => { micOff(); setTimeout(listen, 600); } }, () => ear === 'turn' ? 15 : 8); }
    catch (e) { opening = false; if (e.name === 'NotAllowedError') { denied = true; me.wake = false; ear = 'off'; keep(); paint(); note(BLOCKED); } else if (e.name === 'NotFoundError') { me.wake = false; ear = 'off'; keep(); paint(); note('No microphone was found. You can type to me.'); } else { ears('The microphone is busy. Close other apps that use it.'); if (++fails < 8) setTimeout(listen, 1000 * fails); } return; }
    opening = false; if (!wants() || mic) return m.close(); mic = m; fails = 0; me.mic = true; const tell2 = () => { if (mic === m) ears(m.ctx.state === 'running' ? 'Listening. Say “Hey Kiki”.' : 'Tap anywhere to start listening.'); }; m.ctx.onstatechange = tell2; tell2(); state();
  }
  const HEARD = 'I heard you! I cannot understand speech in this browser without the free AI key. Add it, or type to me.';
  /* Her name was heard on the device. The rest of the sentence, if there is one, is the order. */
  function nameHeard() { if (ear === 'turn' || shut || !me.wake) return false; ears('I heard “Hey Kiki”.'); if (!me.key && own()) { buzz(); note(HEARD); return false; } if (!me.key) micOff(); called2(); return true; }
  /* Noise does not give the turn more time than it had. */
  let till = 0, chatter = 0; const again = () => { if (ear !== 'turn') return; clearTimeout(turn); turn = setTimeout(turnOver, clamp(till - Date.now(), 300, 9000)); };
  /* One spoken clip. Clips wait in line, so "Hey Kiki" and the order after a short breath both count. */
  async function clip(x, named) {
    if (ear !== 'turn' && mic && mic.spot) { speaking = false; body.classList.remove('perk'); const b = mic.spot.best, need = root.KikiName.level; if (x && b < need && b > need - 2.2) ears('Almost. Say “Hey Kiki” once more, a little closer.'); else if (x) ears('Listening. Say “Hey Kiki”.'); return; }
    /* The sentence with her name in it: only what comes after the name counts. */
    if (named >= 0 && x && mic) { const rest = x.subarray(Math.max(0, named - Math.round(mic.rate * .2))); if (rest.length / mic.rate < .7 || E.voice(rest, mic.rate) < .2) { speaking = false; return again(); } x = x.slice(Math.max(0, named - Math.round(mic.rate * 1.5))); x.named = true; }
    speaking = false; body.classList.remove('perk'); const at = Date.now(); if (!x || !mic || E.voice(x, mic.rate) < .16) return again(); x.at = at; queue.push(x); if (queue.length > 3) queue.shift(); if (writing) return; writing = true;
    try { while (queue.length && mic) {
      const q = queue.shift(), was = age, asking = ear === 'turn'; if (!asking) { if (Date.now() < nap) continue; if (!me.clips || me.clips.d !== today()) me.clips = { d: today(), n: 0 }; me.clips.n++; keep(); if (spent()) ears('Hey Kiki has reached its limit for today. Use the microphone button.'); }
      clearTimeout(asking ? turn : 0); if (asking) { buzz(); bubbleText('…', true); warm(); } const data = E.b64(E.wav(q, mic.rate)), secs = q.length / mic.rate;
      /* The answer is started together with the writing, when the words are most likely for her. It is used only if they are. */
      const early = asking || (Date.now() - chatter > 60000 && secs > 1.5) ? begin(data) : null, drop = () => { if (early) early.stop.abort(); }; const a = await E.write({ key: me.key, data, lang: B.lang(me.lang).name }); if (was !== age) { drop(); continue; }
      if (a.t && !E.real(a.t, secs, (chat.filter(m => !m.me).pop() || {}).t)) a.t = ''; if (a.why || !a.t) drop(); if (a.why) { const t = WHY[a.why] || WHY.busy; ears(t); if (a.why === 'limit') nap = Date.now() + 60000; if (asking) { endTurn(); if (!me.wake) earsStop(); note(t); } continue; }
      if (!a.t) { again(); continue; } ears(`Heard: “${a.t.slice(-60)}”`); let w = B.woken(a.t); if (w === null && q.named) w = a.t.replace(/^\s*(hey|hi|hay|hai|hello|okay|ok|he|a)\b[,\s]+\S+[,.!?\s]*/i, ''); if (w !== null && !q.named && a.t.length - w.length > 24) w = null; mark = { at: q.at, text: Date.now() };
      if (ear === 'turn') { const t = w === null ? a.t : w; if (t) { queue = []; hearing(t); heard(t, early); } else { drop(); again(); } }
      else if (w) { queue = []; buzz(); heard(w, early); } else { drop(); if (w === '') called2(); else chatter = Date.now(); }
    } } finally { writing = false; if (!wants()) micOff(); }
  }
  /* Some phones open the microphone only after a tap. */
  addEventListener('pointerup', () => { if (mic) E.wake(); if (me.wake && !rec && !mic && card) setTimeout(listen, 60); }, { passive: true });
  const hearing = t => { const c = panel(); if (c) $('input', c.box).value = t; else bubbleText(t, true); if (box) box.value = t; };
  function heard(t, early) { endTurn(); if (box) box.value = ''; const w = String(t).trim(), quietly = casual; casual = false; if (w) { if (!early && !(mark && Date.now() - (mark.text || 0) < 300)) mark = { at: Date.now() }; ask(w, early, '', quietly); } }
  function begin(audio) { const stop = new AbortController(), S = site(), p = B.ask({ key: me.key, site: S, history: chat.filter(m => !m.yes).slice(-8), screen: screen(), ask: '', audio, signal: stop.signal }); p.catch(() => 0); return { p, stop }; }
  function endTurn() { clearTimeout(turn); ear = 'off'; body.classList.remove('perk'); state(); }
  function turnOver() { if (ear !== 'turn') return; const deaf = rec && !proved && ++silent > 1 && me.key; endTurn(); if (deaf) return swap(); if (!me.wake) earsStop(); if (!busy && !open) hush(); }
  function micTap() { if (busy) { halt(); state(); goHome(); } else if (ear === 'turn') { endTurn(); if (!me.wake) earsStop(); } else startTurn(12000); }
  function startTurn(ms, s) { if (!can()) return note('This browser cannot listen. Chrome and Edge can. You can type to me.'); denied = false; ear = 'turn'; casual = !!s; till = Date.now() + (ms || 9000); clearTimeout(turn); turn = setTimeout(turnOver, ms || 9000); fails = 0; listen(); state(); }
  const earsStop = () => { micOff(); if (rec) { const r = rec; rec = null; try { r.abort(); } catch (_) { /* closed */ } } state(); };
  /* Only her name was called: a tick and "Yes?", and she listens at once. */
  function called2() { halt(); buzz(); bubbleText(B.lang(me.lang).yes); warm(); startTurn(9000); }

  /* ---------- Talking ---------- */
  function add(t, mine, l, more) { chat.push(Object.assign({ me: !!mine, t, l: l || me.lang, at: Date.now() }, more)); file(); paintList(); }
  const say2 = (t, more) => { if (pane !== 'chat') { pane = 'chat'; paint(); } add(t, false, 'en', more); bubbleText(t); show(true); };
  const note = t => { add(t, false, 'en'); if (!open) { bubbleText(t); setTimeout(() => { if (!busy) hush(); }, 5000); } };
  /* She acts while she says her first line. `lead` is that line, and the next one waits for it. */
  let cur = me.lang, lead = null; async function tell(t, id, l, mood) { if (id !== run || !t) return; if (lead) { await lead; if (id !== run) return; } add(t, false, l || cur); bubbleText(t); await speak(t, l || cur, id, mood); }
  const site = () => { const l = X.list(), n = q => B.flat(q).trim(); const all = [...l.labs.map(([id, name]) => ({ kind: 'lab', id, name })), ...l.topics.map(([id, name]) => ({ kind: 'topic', id, name })), ...l.decks.map(([id, name]) => ({ kind: 'deck', id, name }))];
    return { page: X.page(), topics: l.topics.map(q => q.join(' ')).join('; '), decks: l.decks.map(q => q.join(' ')).join('; '), labs: l.labs.map(q => q.join(' ')).join('; '), find: t => { const plain = q => n(q).replace(/s\b/g, '').replace(/[-(),]/g, ' ').replace(/\s+/g, ' ').trim(), w = ' ' + plain(t) + ' '; const names = q => [q.name, q.name.split(/[,:]/)[0], ...(/\bIC (\d+)/.exec(q.name) || [])].map(plain).filter(x => x.length > 2); return all.map(q => [q, Math.max(0, ...names(q).filter(x => w.includes(' ' + x + ' ')).map(x => x.length))]).filter(q => q[1]).sort((a, b) => b[1] - a[1]).map(q => q[0]); } }; };
  const halt = () => { run++; asked = null; lead = null; if (stop) { stop.abort(); stop = null; } quiet(); busy = false; going++; body.classList.remove('think'); tidy(); };
  const WHY = { key: 'Google did not accept the key. Open my settings with the sliders icon and check it.', limit: "Today's free limit is used up, or too many questions came at once. Try again in a minute. I can still open pages, solve K-maps and check circuits.", offline: 'I need the internet for that question. I can still open pages, solve K-maps and check circuits.', busy: 'Google is busy right now. Try again in a moment.', unclear: 'I did not get a clear answer. Please ask in another way.' };
  /* `how` is set when the app speaks for the student (Check was pressed). `quietly`: she listened without being called, so other talk gets no answer. */
  async function ask(text, early, how, quietly) {
    if (early && !early.p) early = null; if (!early && !(mark && Date.now() - (mark.text || mark.at) < 300)) mark = { at: Date.now() }; const drop = () => { if (early) early.stop.abort(); };
    text = String(text).trim().slice(0, 500); if (!text) return; const C = live(), box2 = panel() && $('input', panel().box); if (box2) box2.value = '';
    if (lesson() && !how) { const t = B.flat(text), g = GO.find(q => q[1].test(t)); if (g) { drop(); if (g[0] === 'pause') { halt(); state(); course.on = false; frame(); return goHome(); } return turnPage(g[0]); } course.on = false; setTimeout(frame); }
    if (App.coach && !how) { const go = root.KCoach.intent(text, App.coach); if (go) { drop(); halt(); add(text, true); App.coach[go](); return; } } if (asked && /^(yes|yeah|ok|okay|sure|haan|ha|हाँ|ಹೌದು|ஆம்|అవును|do it)\b/i.test(text)) { const f = asked; drop(); halt(); add(text, true); f(); return; }
    const past = chat.filter(m => !m.yes).slice(-8); halt(); const id = ++run; busy = true; cur = B.written(text, me.lang) || me.lang; if (!how) add(text, true, cur); state(); warm(); const say3 = line3(); if (say3) { say3.classList.add('wait'); if (how) say3.textContent = '…'; }
    const first = how === 'wrong' && C.issues()[0], place = first && first.spots[0], walk = place ? pointTo(() => rects(place)[0] || null, id, field()) : null; let talked = '';
    try {
      const S = site(); let a = B.local(text, S, w => { const k = w.toLowerCase(); return ['answer', 'question', 'groups', 'circuit', 'code', 'map'].includes(k) || !!find(w); });
      /* While an answer is checked, only orders to go somewhere are done without the AI. */
      if (C && (how || (a && !a.steps.some(s => ['go', 'topic', 'deck', 'lab', 'fault', 'theme', ...(C.free ? ['solve', 'method'] : [])].includes(s.do))))) a = null;
      if (a) { drop(); cur = 'en'; lead = null; if (a.say) { const p = tell(a.say, id); lead = p; } for (const s of a.steps) { if (id !== run) return; if (s.do === 'solve') s.tell = true; if (await step(Object.assign({ at: '', value: '', say: '' }, s), id, []) === 'stop') break; } if (id === run && lead) await lead; }
      else if (!brain() && C) { if (quietly && !/\d|yes|no|why|how|hint|group|cell|row|remove|bigger|don'?t know/i.test(text)) { chat.pop(); paintList(); } else { talked = root.KCoach.reply(C, how ? '' : text); if (walk) await walk; await tell(talked, id, 'en'); } }
      else if (!brain()) { if (!B.about(text)) await tell(B.lang(cur).no, id); else { await tell('For that I need my AI brain. Let me show you how to get a free key. Without it I can open pages, point, solve K-maps, explain the answer, and check a lab circuit.', id, 'en'); if (id === run) { busy = false; state(); guide(); return; } } }
      else {
        let q = text, did = []; for (let n = 0; n < 3 && id === run; n++) {
          body.classList.add('think'); state(); stop = n === 0 && early ? early.stop : new AbortController(); const T0 = setTimeout(() => stop && stop.abort(), 25000), plain = () => B.ask({ key: me.key, site: S, history: past, screen: screen(), ask: q, signal: stop.signal }); const r = await (n === 0 && early ? early.p.catch(e => { if (e.kind === 'stopped') throw e; return plain(); }) : plain()).finally(() => { clearTimeout(T0); body.classList.remove('think'); }); if (id !== run) return; stop = null; if (mark && !mark.think) mark.think = Date.now(); if (r.model) { me.model = r.model; keep(); }
          if (r.lang) cur = B.lang(r.lang).id; if (r.other && quietly) { chat.splice(chat.findLastIndex(m => m.me), 1); file(); paintList(); break; } if (r.other) { await tell(B.lang(cur).no, id); break; } if (walk) { await walk; if (id !== run) return; } talked = r.say || talked; const notes = []; lead = null; if (r.say) { const p = tell(r.say, id, null, r.mood); if (r.steps.length) lead = p; else await p; } let halted = false;
          for (const s of r.steps) { if (id !== run) return; if (s.do === 'solve' && cur === 'en' && !r.more) s.tell = true; if (await step(s, id, notes) === 'stop') { halted = true; break; } } if (id !== run) return; if (lead) await lead; lead = null; if (id !== run) return;
          if (halted || !(r.more || (r.steps.some(s => s.do === 'solve') && cur !== 'en'))) { if (!r.say && !r.steps.length) await tell(WHY.unclear, id, 'en'); break; } did.push(...notes); q = `${text}\n(You have already done this: ${did.join(' ')} Go on from here, and do not repeat it.)`;
        }
      }
    } catch (e) { if (id === run && C) { body.classList.remove('think'); talked = root.KCoach.reply(C, how ? '' : text); await tell(talked, id, 'en'); if (!(e instanceof B.Trouble)) console.error(e); } else if (id === run) { body.classList.remove('think'); if (e.kind === 'key') pane = 'set'; await tell(WHY[e.kind === 'stopped' ? 'busy' : e.kind] || WHY.unclear, id, 'en'); if (!(e instanceof B.Trouble)) console.error(e); } }
    if (id !== run) return; busy = false; state(); if (say3) say3.classList.remove('wait'); frame();
    /* It is a talk: after her question she listens once, if the student has used the microphone before. */
    if (C && live() === C && talked && me.mic && me.voice && !doc.hidden) startTurn(9000, true);
    await wait(out ? 1100 : 200); if (id === run) await goHome();
  }

  /* ---------- The bubble and the card ---------- */
  function speechAt() { const s = size(), w = bubble.offsetWidth, h = bubble.offsetHeight, x = clamp(pos.x + s / 2 - w / 2, 8, innerWidth - w - 8), up = pos.y - h - 8, side = pos.x > innerWidth / 2 ? pos.x - w - 10 : pos.x + s + 10, R = ring.hidden ? null : ring.getBoundingClientRect(), hits = (a, b) => R && !(a + w < R.x || a > R.right || b + h < R.y || b > R.bottom), y1 = pos.y + tall() + 8; let a = x, b = up; if (b < 4 || hits(a, b)) { if (y1 + h < innerHeight - 4 && !hits(x, y1)) b = y1; else { a = clamp(side, 8, innerWidth - w - 8); b = clamp(pos.y, 4, innerHeight - h - 8); if (hits(a, b)) { a = x; b = R.y > innerHeight / 2 ? 8 : innerHeight - h - 8; } } } bubble.style.transform = `translate(${a}px,${b}px)`; }
  function bubbleText(t, mine) { const p = line3(); if (p) { if (!mine) { p.textContent = t; p.classList.remove('wait'); p.scrollTop = 0; panel().box.scrollIntoView({ block: 'nearest' }); } else if (t !== '…') $('input', panel().box).value = t; bubble.hidden = true; return; } if (open && !out) { bubble.hidden = true; return; } bubble.textContent = t; bubble.classList.toggle('mine', !!mine); bubble.hidden = false; speechAt(); }
  const hush = () => { bubble.hidden = true; };
  function show(v) { if (open === v) return; open = v; card.hidden = !v; body.setAttribute('aria-expanded', v); if (!busy && !out) setTimeout(goHome); if (v) { if (!out) hush(); paint(); if (!phone.matches && pane === 'chat') box.focus({ preventScroll: true }); } state(); }
  const title = m => 'Gemini ' + m.replace(/^gemini-|-preview$/g, '').split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace('Flash Lite', 'Flash-Lite');
  const time = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const TRY = { solve: ['Explain this answer', 'Where is the code?', 'Solve 1, 3, 5, 7'], lab: ['Open the full adder', 'Find the fault', 'What is a universal gate?'], bench: ['Check my circuit', 'What is a universal gate?'], fixkit: ['What is wrong here?', 'Open the lab'] };
  function paintList() { if (!list || pane !== 'chat') return; list.innerHTML = (chat.length ? '' : `<div class="kk-hi"><div class="kk-big">${SVG}</div><b>Hi, I am Kiki</b><p>Ask me anything about digital electronics or this website.</p></div>`) + chat.map((m, i) => `<div class="kk-msg ${m.me ? 'me' : ''}" dir="auto"><span>${esc(m.t)}</span><time>${time(m.at)}</time>${m.yes && i === chat.length - 1 && asked ? '<div class="kk-yes"><button type="button" data-k="yes">Yes</button><button type="button" data-k="no">No</button></div>' : ''}</div>`).join('') + (chat.length < 3 ? `<div class="kk-try">${SR && !me.wake ? `<button type="button" class="kk-hey" data-k="hey">${pic('mic')}Turn on “Hey Kiki”</button>` : ''}${(TRY[X.page()] || ['Open the lab', 'What is a K-map?', 'Solve 0, 2, 5, 7']).map(t => `<button type="button" data-try="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''); list.scrollTop = list.scrollHeight; }
  function paint() {
    const set = pane === 'set'; card.innerHTML = `<header>${set ? `<button type="button" class="kk-i" data-k="back" aria-label="Back to the chat">${pic('back')}</button>` : `<span class="kk-av">${SVG}</span>`}<div><b>${set ? 'Kiki’s settings' : 'Kiki'}</b><small data-st></small></div>${set ? '' : `<button type="button" class="kk-i" data-k="voice" aria-pressed="${me.voice}" aria-label="Kiki’s voice" title="Voice">${pic(me.voice ? 'on' : 'off')}</button><button type="button" class="kk-i" data-k="set" aria-label="Kiki’s settings" title="Settings">${pic('gear')}</button>`}<button type="button" class="kk-i" data-k="x" aria-label="Close the chat">${pic('x')}</button></header>
      ${set ? `<div class="kk-set"><label class="kk-row"><span><b>Listen for “Hey Kiki”</b><small>${!can() ? 'This browser cannot listen. Use Chrome or Edge.' : near() ? 'The microphone stays on while this website is open. “Hey Kiki” is heard on this device. Only what you say after it goes to Google.' : own() ? 'The microphone stays on while this website is open. Short clips of speech near you go to Google to look for “Hey Kiki”.' : 'The microphone stays on while this website is open. The browser may send the sound to its speech service.'}</small><em class="kk-heard" data-heard ${me.wake && line2 ? '' : 'hidden'}>${esc(line2)}</em></span><input type="checkbox" role="switch" data-k="wake" ${me.wake ? 'checked' : ''} ${can() ? '' : 'disabled'}></label>
        <label class="kk-row"><span><b>Language I speak</b><small>Kiki hears and answers in it. You can type in any language.</small></span><select data-k="lang">${B.LANGS.map(l => `<option value="${l.id}" ${l.id === me.lang ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>
        <label class="kk-row"><span><b>Talking speed</b></span><select data-k="speed">${[['normal', 'Normal'], ['fast', 'Fast'], ['max', 'Very fast']].map(q => `<option value="${q[0]}" ${q[0] === me.speed ? 'selected' : ''}>${q[1]}</option>`).join('')}</select></label>
        <div class="kk-voices" role="radiogroup" aria-label="Voice"><b>Voice</b><div>${B.VOICES.map(v => `<button type="button" role="radio" data-who="${v.id}" aria-checked="${v.id === me.who}"><span>${pic('on')}</span><b>${v.name}</b><small>${v.device ? 'Fastest, phone voice' : `${v.kind}, ${v.man ? 'male' : 'female'}`}</small></button>`).join('')}</div>${me.key ? '' : '<small>Add the key below for the natural voices. Without it, the voice of this device is used.</small>'}</div>
        ${B.RELAY ? '<p class="kk-fine">Questions are answered by Google Gemini. Do not write private things here.</p>' : `<form class="kk-key" data-key><b>AI brain: Google Gemini, free</b>${me.key ? `<div class="kk-has"><span>Your key is saved on this device</span><button type="button" data-k="unkey">Remove</button></div><dl class="kk-models"><dt>Answers</dt><dd data-model>${title(me.model || B.MODELS[0])}</dd><dt>Voice</dt><dd data-live>${title(me.live || B.LIVE[0])}</dd><dt>Last reply</dt><dd data-last>${esc(me.last || 'none yet')}</dd></dl>` : `<button type="button" class="kk-how" data-k="how">Show me how to get a key</button><div class="kk-in"><input type="password" name="kk" autocomplete="off" spellcheck="false" aria-label="Google Gemini key" placeholder="Paste the key"><button type="submit">Save</button></div>`}<p class="kk-fine">For ages 18 and over. The key stays in this browser and goes only to Google. On the free plan Google may read questions to improve its products, so do not write private things.</p></form>`}</div>`
        : `<div class="kk-list" role="log" aria-live="polite"></div><form class="kk-in" data-ask><input type="text" name="q" autocomplete="off" enterkeyhint="send" maxlength="500" aria-label="Message to Kiki" placeholder="Ask Kiki" dir="auto"><button type="button" data-k="mic" aria-label="Speak">${pic('mic')}</button><button type="submit" aria-label="Send">${pic('send')}</button></form>`}`;
    list = $('.kk-list', card); box = $('[name=q]', card); paintList(); state();
  }
  function state() { if (!card) return; const s = $('[data-st]', card), m = $('[data-k=mic]', card), hear = ear === 'turn'; body.classList.toggle('ears', me.wake && !denied || hear); body.classList.toggle('listen', hear); if (s) s.textContent = pane === 'set' ? (brain() ? 'AI is ready' : 'AI is not set up') : body.classList.contains('think') ? 'Thinking' : hear ? 'Listening' : busy ? 'Talking' : me.wake && can() ? 'Say “Hey Kiki”' : 'Your guide'; { const c = panel(), q = c && $('[data-mic]', c.box); if (q) { q.classList.toggle('on', hear); q.innerHTML = pic(busy ? 'stop' : 'mic'); q.setAttribute('aria-label', busy ? 'Stop' : 'Speak'); } } if (m) { m.classList.toggle('on', hear || busy); m.innerHTML = pic(busy ? 'stop' : 'mic'); m.setAttribute('aria-label', busy ? 'Stop' : 'Speak'); } }

  /* The key guide: on the first visit, and whenever an answer needs the key. */
  const guide = () => { show(false); root.KikiKey.guide({ dlg: X.dlg, me, keep, face: SVG, point: f => { if (!busy && !phone.matches) pointTo(f); }, closed: () => { if (!busy) goHome(); }, awake: () => { pane = 'chat'; paint(); halt(); const id = ++run; busy = true; cur = 'en'; tell('Thank you! My AI brain is awake. Ask me anything about digital electronics.', id, 'en', 'excited').then(() => { if (id !== run) return; busy = false; state(); goHome(); }); } }); };

  /* ---------- Putting her on the page ---------- */
  function start() {
    App = root.KApp; X = App.do; layer = doc.createElement('div'); layer.id = 'kiki'; layer.innerHTML = `${DEFS}<div class="kk-ring" hidden></div><section class="kk-card" role="dialog" aria-label="Chat with Kiki" hidden></section><button type="button" class="kk-kiki" aria-label="Kiki, your guide. Open the chat" aria-expanded="false">${SVG}</button><div class="kk-bub" hidden dir="auto"></div>`; ring = $('.kk-ring', layer); card = $('.kk-card', layer); body = $('.kk-kiki', layer); bubble = $('.kk-bub', layer); doc.body.append(layer); paint();
    ['click', 'keydown', 'change', 'input', 'pointerdown'].forEach(t => layer.addEventListener(t, e => e.stopPropagation()));
    let d = null; body.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, a: pos.x, b: pos.y, on: false }; body.setPointerCapture(e.pointerId); });
    body.addEventListener('pointermove', e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.on && Math.hypot(x, y) > 8) { d.on = true; going++; body.classList.add('held'); } if (d.on) put(clamp(d.a + x, 0, innerWidth - size()), clamp(d.b + y, 0, innerHeight - tall())); });
    const drop = () => { if (d && d.on) { if (!phone.matches) { me.at = [pos.x / innerWidth, pos.y / innerHeight]; keep(); } body.classList.remove('held'); setTimeout(() => { d = null; }); if (!busy) goHome(); } else d = null; }; body.addEventListener('pointerup', () => { const was = d && d.on; drop(); body.dataset.drag = was ? '1' : ''; }); body.addEventListener('pointercancel', drop);
    body.addEventListener('click', () => { if (body.dataset.drag) { body.dataset.drag = ''; return; } const was = busy; if (busy) { halt(); goHome(); }
      /* Phone: one tap to talk, and one more tap to type. */
      if (mobile && !open && !was && ear !== 'turn' && !denied && can() && !(own() && !me.key)) { buzz(); startTurn(10000); bubbleText('Listening… Tap me again to type.'); return; } if (ear === 'turn' && !open) { endTurn(); if (!me.wake) earsStop(); hush(); } pane = 'chat'; show(!open); });
    card.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-ask]')) { const t = box.value; box.value = ''; ask(t); } else { const v = $('[name=kk]', card).value.trim(); if (v.length < 20 || /\s/.test(v)) return X.toast('That does not look like a key'); me.key = v; me.met = true; keep(); pane = 'chat'; paint(); add('My AI brain is ready. Ask me anything about digital electronics.', false, 'en'); } });
    card.addEventListener('keydown', e => { if (e.key === 'Escape') { show(false); body.focus(); } });
    card.addEventListener('change', e => { const k = e.target.dataset.k; if (k === 'speed') { me.speed = e.target.value; keep(); halt(); const id = ++run; speak(`Hi, I'm Kiki! This is how fast I talk now.`, 'en', id, 'happy'); } if (k === 'lang') { me.lang = cur = e.target.value; keep(); earsStop(); listen(); } if (k === 'wake') { me.wake = e.target.checked; me.ears = 0; earsStop(); denied = false; fails = 0; keep(); ears(me.wake ? 'Starting…' : ''); if (me.wake) { listen(); X.toast('Say “Hey Kiki”, then your question'); } else { ear = 'off'; earsStop(); } state(); } });
    card.addEventListener('click', e => { const t = e.target.closest('[data-try]'); if (t) return ask(t.dataset.try); const w = e.target.closest('[data-who]'); if (w) { me.who = w.dataset.who; me.voice = true; keep(); $$('[data-who]', card).forEach(q => q.setAttribute('aria-checked', q === w)); halt(); hangUp(); resting = 0; const id = ++run, en = me.lang === 'en'; goHome(); speak(en ? `Hi, I'm Kiki! See these four ones, sitting together? They make one big group. Isn't that neat?` : B.lang(me.lang).yes, me.lang, id, 'excited').then(() => { const m = $('[data-live]', card); if (m && me.live) m.textContent = title(me.live); }); return; } const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k;
      if (k === 'x') show(false); if (k === 'set' || k === 'back') { pane = k === 'set' ? 'set' : 'chat'; paint(); } if (k === 'hey') { me.wake = true; me.ears = 0; denied = false; fails = 0; keep(); listen(); X.toast('Say “Hey Kiki”, then your question'); paintList(); state(); } if (k === 'voice') { me.voice = !me.voice; keep(); if (!me.voice && synth) synth.cancel(); paint(); } if (k === 'how') guide(); if (k === 'unkey') { me.key = me.model = me.live = ''; hangUp(); keep(); paint(); }
      if (k === 'mic') micTap(); if (k === 'yes' && asked) { const f = asked; asked = null; f(); paintList(); goHome(); } if (k === 'no') { asked = null; paintList(); goHome(); } });
    /* A dialog covers the whole page, so she steps into it. */
    const move = () => { const to = X.dlg.open ? X.dlg : doc.body; if (layer.parentNode !== to) { const f = doc.activeElement === box; to.append(layer); if (f && box) box.focus({ preventScroll: true }); } if (list) list.scrollTop = list.scrollHeight; }; new MutationObserver(move).observe(X.dlg, { attributes: true, attributeFilter: ['open'], childList: true });
    doc.addEventListener('fullscreenchange', () => (doc.fullscreenElement && !X.dlg.open ? doc.fullscreenElement : X.dlg.open ? X.dlg : doc.body).append(layer));
    let t1; const back = ms => { clearTimeout(t1); t1 = setTimeout(() => { if (!busy && !(d && d.on)) goHome(); }, ms); }; addEventListener('hashchange', () => { if (!busy) back(900); if (chat.length < 3) paintList(); }); addEventListener('resize', () => back(200)); doc.addEventListener('click', () => { if (!busy) back(500); }); doc.addEventListener('visibilitychange', () => { if (doc.hidden) earsStop(); else listen(); });
    const enter = () => { const h = home(); put(h.x, h.y); body.classList.toggle('home', !!slot()); layer.classList.add('in'); listen(); setTimeout(() => { if (!me.met && !me.key && !B.RELAY && !X.dlg.open) guide(); else goHome(); }, me.met ? 1600 : 700); }; const sp = $('#splash'); if (sp) { const o = new MutationObserver(() => { if (!$('#splash')) { o.disconnect(); enter(); } }); o.observe(doc.body, { childList: true }); } else setTimeout(enter, 300);
  }
  root.Kiki = { art: SVG, showThing: k => { halt(); return showThing(root.KAtlas.get(k), null, ++run); }, get lesson() { return lesson(); }, quiet: () => { halt(); hush(); }, turnPage, start, ask, coach, get state() { return { busy, open, out, pos, chat, ear, run, used }; }, find, screen, pointTo, home: goHome, heard, listen, me };
})(self);
