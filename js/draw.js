/* Flat drawings: the SVG map, the gate circuit and the exported picture. */
(function (root) {
  'use strict';
  const K = root.KM;
  const COLORS = 8, C = 60, PAD = 46;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Layout, with the settings applied. badCols plants the "wrong label order" mistake. */
  function layoutFor(o) {
    const L = K.layout(o.n, o.layout);
    if (o.badCols && L.cols.length === 4) {
      const sw = a => [a[0], a[1], a[3], a[2]];
      L.cols = sw(L.cols); L.maps.forEach(m => { m.cells = m.cells.map(sw); });
    }
    return L;
  }

  /* The straight pieces of a group on one map: rows/cols as runs, `open` marks edges it wraps over. */
  function runs(set, size) {
    const on = K.range(size).map(i => set.has(i));
    if (on.every(Boolean)) return [{ a: 0, b: size - 1 }];
    const out = [];
    for (let i = 0; i < size; i++) if (on[i] && !(i && on[i - 1])) { let j = i; while (j + 1 < size && on[j + 1]) j++; out.push({ a: i, b: j }); }
    if (size > 2 && on[0] && on[size - 1]) { out[0].lo = true; out[out.length - 1].hi = true; }
    return out;
  }
  /* Pieces of a group on map m, or null when the group is not there. Loose cells come back one by one. */
  function pieces(cells, map, n) {
    const rs = new Set(), cs = new Set(), here = []; const inG = new Set(cells);
    map.cells.forEach((row, r) => row.forEach((c, k) => { if (inG.has(c)) { rs.add(r); cs.add(k); here.push([r, k]); } }));
    if (!here.length) return null;
    if (here.length === rs.size * cs.size && K.cellsToCube(cells, n)) {
      const out = []; const R = runs(rs, map.cells.length), Q = runs(cs, map.cells[0].length);
      R.forEach(r => Q.forEach(q => out.push({ r, q }))); return out;
    }
    return here.map(([r, k]) => ({ r: { a: r, b: r }, q: { a: k, b: k } }));
  }

  function mapTitle(m, names) { return m.fixed.map(([v, b]) => `${names[v]} = ${b}`).join(', '); }
  const word = v => v === 2 ? 'X' : v === null || v === undefined ? 'empty' : v;

  /* o: {n, names, table, groups:[{cells,color}], sel:[], lit:{at,own,other}, hl, layout, tap, bad} */
  function flatMap(o) {
    const L = layoutFor(o), names = o.names || K.LETTERS;
    const R = L.rows.length, Q = L.cols.length, W = PAD + Q * C + 12, H = PAD + R * C + 12;
    const sel = new Set(o.sel || []), lit = o.lit || {}, bad = new Set(o.bad || []);
    const own = new Set(lit.own || []), other = new Set(lit.other || []);
    return `<div class="maps maps${L.maps.length}">` + L.maps.map((m, mi) => {
      let s = '';
      m.cells.forEach((row, r) => row.forEach((c, k) => {
        const v = o.table ? o.table[c] : null, x = PAD + k * C, y = PAD + r * C;
        const cls = ['cell', v === 1 ? 'one' : v === 2 ? 'dc' : 'zero', sel.has(c) && 'sel', lit.at === c && 'at', own.has(c) && 'own', other.has(c) && 'other', bad.has(c) && 'bad'].filter(Boolean).join(' ');
        s += `<g class="${cls}" ${o.tap ? `role="button" tabindex="${mi === 0 && r === 0 && k === 0 ? 0 : -1}" data-cell="${c}" data-pos="${mi},${r},${k}" aria-label="Cell ${c}, ${word(v)}${sel.has(c) ? ', selected' : ''}"` : ''}>
          <rect x="${x}" y="${y}" width="${C}" height="${C}"/>${v === null || v === undefined ? '' : `<text class="v" x="${x + C / 2}" y="${y + 31}">${v === 2 ? 'X' : v}</text>`}<text class="i" x="${x + C / 2}" y="${y + 50}">${c}</text></g>`;
      }));
      let g = '';
      (o.groups || []).forEach((gr, i) => {
        const ps = pieces(gr.cells, m, o.n); if (!ps) return;
        const ins = 4 + (i % 4) * 3, col = `g${(gr.color === undefined ? i : gr.color) % COLORS}`;
        g += `<g class="grp ${col}${o.hl === i ? ' on' : o.hl >= 0 && o.hl !== null && o.hl !== undefined ? ' off' : ''}" data-g="${i}">` + ps.map(({ r, q }) => {
          const x0 = PAD + q.a * C + (q.lo ? -30 : ins), x1 = PAD + (q.b + 1) * C + (q.hi ? 30 : -ins);
          const y0 = PAD + r.a * C + (r.lo ? -30 : ins), y1 = PAD + (r.b + 1) * C + (r.hi ? 30 : -ins);
          return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="13"/>`;
        }).join('') + '</g>';
      });
      if (o.hint) { const ps = pieces(o.hint, m, o.n); if (ps) g += `<g class="hintline g${(o.groups || []).length % COLORS}">` + ps.map(({ r, q }) => { const x0 = PAD + q.a * C + (q.lo ? -30 : 5), x1 = PAD + (q.b + 1) * C + (q.hi ? 30 : -5), y0 = PAD + r.a * C + (r.lo ? -30 : 5), y1 = PAD + (r.b + 1) * C + (r.hi ? 30 : -5); return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="13"/>`; }).join('') + '</g>'; }
      const lab = (v, x, y, a) => `<text class="ax" x="${x}" y="${y}" text-anchor="${a}">${v}</text>`;
      const clip = `cp${flatMap.id = (flatMap.id || 0) + 1}`;
      return `<figure>${L.maps.length > 1 ? `<figcaption>${mapTitle(m, names)}</figcaption>` : ''}<svg class="kmap" viewBox="0 0 ${W} ${H}" ${o.tap ? 'role="group"' : 'role="img"'} aria-label="K-map${m.fixed.length ? ' for ' + mapTitle(m, names) : ''}">
        <defs><clipPath id="${clip}"><rect x="${PAD - 6}" y="${PAD - 6}" width="${Q * C + 12}" height="${R * C + 12}"/></clipPath></defs>
        <path class="diag" d="M14 14L${PAD} ${PAD}"/><text class="hv" x="${PAD - 4}" y="16" text-anchor="middle">${L.colV.map(v => names[v]).join('')}</text><text class="hv" x="14" y="${PAD - 6}" text-anchor="middle">${L.rowV.map(v => names[v]).join('')}</text>
        ${L.cols.map((c, k) => lab(c.label, PAD + k * C + C / 2, PAD - 12, 'middle')).join('')}${L.rows.map((c, r) => lab(c.label, PAD - 12, PAD + r * C + C / 2 + 5, 'end')).join('')}
        ${s}<rect class="frame" x="${PAD}" y="${PAD}" width="${Q * C}" height="${R * C}"/><g clip-path="url(#${clip})" class="groups">${g}</g></svg></figure>`;
    }).join('') + '</div>';
  }

  /* ---------- Circuit ----------
     Input rails on the left, one gate per term, one final gate. */
  function circuit(groups, n, names, form, out, constant) {
    const pos = form === 'pos';
    if (constant !== null && constant !== undefined) return { w: 260, h: 90, svg: `<text class="cv" x="30" y="51">${constant}</text><path class="w" d="M50 45H200"/><text class="cl" x="210" y="50">${esc(out)}</text>` };
    if (!groups.length) return null;
    const T = groups.map(g => K.term(g, n, names, form));
    const used = K.range(n).filter(v => T.some(t => t.some(x => x.v === v)));
    const neg = new Set(T.flat().filter(x => x.neg).map(x => x.v));
    const railX = {}, invX = {}; let x = 24;
    used.forEach(v => { railX[v] = x; if (neg.has(v)) { invX[v] = x + 34; x += 62; } else x += 30; });
    const top = neg.size ? 86 : 44, gx = x + 26, gw = 46;
    const tight = T.length > 6;                   // many gates: draw them closer, so the circuit fits a screen
    let y = top + 14; const gate = T.map(t => { const h = tight ? Math.max(24, t.length * 9 + 5) : Math.max(34, t.length * 13 + 8); const g = { y, h, c: y + h / 2 }; y += h + (tight ? 7 : 16); return g; });
    const H = y + 4, many = T.length > 1, mid = many ? (gate[0].c + gate[gate.length - 1].c) / 2 : gate[0].c;
    const bh = many ? Math.max(48, T.length * 11 + 10) : 0, bw = 56, chan = many ? Math.ceil(T.length / 2) * 7 + 18 : 0;
    const bx = gx + gw + chan, end = many ? bx + bw : gx + gw, W = end + 74;
    const and = (x, y, w, h) => `M${x} ${y}h${w - Math.min(h / 2, w * .62)}a${Math.min(h / 2, w * .62)} ${h / 2} 0 0 1 0 ${h}h${-(w - Math.min(h / 2, w * .62))}z`;
    const or = (x, y, w, h) => `M${x} ${y}q${w * .62} 0 ${w} ${h / 2}q${-w * .38} ${h / 2} ${-w} ${h / 2}q${w * .28} ${-h / 2} 0 ${-h}z`;
    const bulge = (yy, y, h, w) => { const t = (yy - y) / h; return 2 * t * (1 - t) * w * .28; };
    const A = pos ? or : and, B = pos ? and : or;
    let s = '';
    used.forEach(v => {
      const X = railX[v]; s += `<text class="cl" x="${X}" y="18" text-anchor="middle">${names[v]}</text><path class="w" d="M${X} 26V${lastY(v, false)}"/>`;
      if (neg.has(v)) { const Z = invX[v]; s += `<circle class="dot" cx="${X}" cy="42" r="3"/><path class="w" d="M${X} 42H${Z}V48"/><path class="gate" d="M${Z - 9} 48h18l-9 15z"/><circle class="gate" cx="${Z}" cy="66.5" r="3.5"/><path class="w" d="M${Z} 70V${lastY(v, true)}"/>`; }
    });
    function inY(i, j) { const g = gate[i], k = T[i].length; return k === 1 ? g.c : g.y + g.h * (j + 1) / (k + 1); }
    function lastY(v, ng) { let m = ng ? 74 : 42; T.forEach((t, i) => t.forEach((q, j) => { if (q.v === v && q.neg === ng) m = Math.max(m, inY(i, j)); })); return m; }
    T.forEach((t, i) => {
      const g = gate[i], col = `g${(groups[i].color === undefined ? i : groups[i].color) % COLORS}`; let p = '';
      t.forEach((q, j) => { const X = q.neg ? invX[q.v] : railX[q.v], Y = inY(i, j); s += `<circle class="dot" cx="${X}" cy="${Y}" r="3"/>`; p += `<path class="w" d="M${X} ${Y}H${t.length === 1 ? gx + gw : gx + (pos ? bulge(Y, g.y, g.h, gw) : 0)}"/>`; });
      if (t.length > 1) p += `<path class="gate" d="${A(gx, g.y, gw, g.h)}"/>`;
      if (many) {
        const half = T.length / 2, k = i < half ? half - i : i - half + 1, cx = gx + gw + 6 + (k * 7);
        const oy = mid - bh / 2 + bh * (i + 1) / (T.length + 1);
        p += `<path class="w" d="M${gx + gw} ${g.c}H${cx}V${oy}H${bx + (pos ? 0 : bulge(oy, mid - bh / 2, bh, bw))}"/>`;
      }
      s += `<g class="ct ${col}" data-g="${i}">${p}</g>`;
    });
    if (many) s += `<path class="gate" d="${B(bx, mid - bh / 2, bw, bh)}"/>`;
    s += `<path class="w" d="M${end} ${mid}h30"/><text class="cl" x="${end + 38}" y="${mid + 5}">${esc(out)}</text>`;
    return { w: W, h: Math.max(H, mid + bh / 2 + 10), svg: s };
  }
  const circuitSVG = c => c ? `<svg class="circuit" viewBox="0 0 ${c.w} ${c.h}" style="width:${Math.round(c.w * 1.25)}px" role="img" aria-label="Logic circuit">${c.svg}</svg>` : '';

  /* ---------- Export picture: map, answer and circuit in light colours ---------- */
  const PRINT = { ink: '#13203c', mute: '#5b667d', line: '#c5cddb', g: ['#1f62c8', '#c2480f', '#12805c', '#7440b8', '#0f7f93', '#a16a00', '#a32626', '#475f8c'] };
  function exportSVG(o, answer, cir) {
    const holder = document.createElement('div'); holder.innerHTML = flatMap(Object.assign({}, o, { tap: false, hl: null, lit: null, sel: [] }));
    const figs = [...holder.querySelectorAll('figure')], cols = figs.length > 1 ? 2 : 1;
    const vb = figs[0].querySelector('svg').getAttribute('viewBox').split(' ').map(Number), fw = vb[2], fh = vb[3] + (figs.length > 1 ? 24 : 0);
    const rows = Math.ceil(figs.length / cols), mw = fw * cols, mh = fh * rows;
    const per = Math.max(40, Math.floor((mw + (cir ? cir.w : 0)) / 11)); const lines = []; let cur = '';
    answer.split(/(?<=\)|\s)/).forEach(w => { if ((cur + w).length > per) { lines.push(cur); cur = ''; } cur += w; }); lines.push(cur);
    const W = Math.max(mw + (cir ? cir.w + 40 : 0), 420) + 48, ah = 30 * lines.length, H = 24 + ah + 20 + Math.max(mh, cir ? cir.h : 0) + 24;
    const css = `text{font-family:'IBM Plex Mono',Consolas,Menlo,monospace;fill:${PRINT.ink}}.cell rect{fill:#fff;stroke:${PRINT.line}}.v{font-size:21px;font-weight:600;text-anchor:middle}.zero .v{fill:#8d97a9;font-weight:400}.i{font-size:11px;text-anchor:middle;fill:${PRINT.mute}}.ax{font-size:14px;fill:${PRINT.mute}}.hv,.cl,.cap{font-size:14px;font-weight:600}.cv{font-size:20px}.frame{fill:none;stroke:${PRINT.ink};stroke-width:2.5}.diag{stroke:${PRINT.ink}}.w{fill:none;stroke:${PRINT.ink};stroke-width:1.5}.gate{fill:#fff;stroke:${PRINT.ink};stroke-width:2}.dot{fill:${PRINT.ink}}`
      + PRINT.g.map((c, i) => `.grp.g${i} rect{fill:${c};fill-opacity:.12;stroke:${c};stroke-width:3}.ct.g${i} .w,.ct.g${i} .gate{stroke:${c}}`).join('');
    const ay = 24 + ah + 20;
    return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><style>${css}</style><rect width="${W}" height="${H}" fill="#fff"/>${lines.map((l, i) => `<text x="24" y="${46 + i * 30}" style="font-size:20px;font-weight:600">${esc(l)}</text>`).join('')}`
      + figs.map((f, i) => { const s = f.querySelector('svg'), x = 24 + (i % cols) * fw, y = ay + Math.floor(i / cols) * fh, t = f.querySelector('figcaption'); return (t ? `<text class="cap" x="${x + fw / 2}" y="${y + 16}" text-anchor="middle">${esc(t.textContent)}</text>` : '') + `<g transform="translate(${x} ${y + (t ? 22 : 0)})">${s.innerHTML}</g>`; }).join('')
      + (cir ? `<g transform="translate(${mw + 64} ${ay})">${cir.svg}</g>` : '') + '</svg>' };
  }
  function toPNG(pic) {
    return new Promise((ok, no) => {
      const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = pic.w * 2; c.height = pic.h * 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png'); };
      img.onerror = () => no(new Error('no picture')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pic.svg);
    });
  }

  root.KD = { esc, layoutFor, runs, pieces, mapTitle, flatMap, circuit, circuitSVG, exportSVG, toPNG, COLORS };
})(self);
