/* The Courses tab: modules, their lessons and their tests. The words and pictures are in lessons.js, loaded when the tab is opened. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && !!module.exports;
  const K = node ? require('./core.js') : root.KM;
  if (node && !root.KM) root.KM = K;
  const L = node ? require('./learn.js') : root.KL, PASS = 80;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Words ---------- */
  const HUE = { Blue: 0, Orange: 1, Green: 2, Purple: 3, Pink: 6 }, COLOR = [0, 1, 2, 3, 6, 4, 5, 7];
  const dot = i => `<i class="cdot" style="background:var(--g${i})"></i>`;
  const fmt = s => esc(s).replace(/\*\*(Blue|Orange|Green|Purple|Pink):\*\*/g, (_, c) => `${dot(HUE[c])}<b>${c}:</b>`).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');

  /* ---------- Pictures and maps ---------- */
  const tableOf = m => K.range(1 << m.vars).map(c => m.ones.includes(c) ? 1 : (m.xs || []).includes(c) ? 2 : 0);
  function mapHtml(m, tap) {
    const table = m.vals === 0 ? null : tableOf(m).map(v => v === 0 && m.zeros === 0 ? null : v);
    const groups = (m.groups || []).map((cells, i) => ({ cells, color: COLOR[m.colors ? m.colors[i] : i % COLOR.length] }));
    return `<figure>${m.title ? `<figcaption>${fmt(m.title)}</figcaption>` : ''}${root.KD.flatMap({ n: m.vars, table, groups, sel: m.hl && Object.keys(m.hl).map(Number), tap })}</figure>`;
  }
  function visual(b) {
    if (b.maps) return `<div class="cmaps">${b.maps.map(m => mapHtml(m)).join('')}</div>`;
    if (b.map) return mapHtml(b.map);
    const p = root.KLessons.pictures[b.pic];
    return `<div class="cpic"><svg viewBox="0 0 ${p.w} ${p.h}" style="max-width:${p.w}px" role="img" aria-label="${esc(b.alt || '')}">${p.s}</svg></div>`;
  }

  /* ---------- The parts of a lesson ---------- */
  const grid = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  function truth(b, cell) {
    const n = b.inputs.length, outs = Object.keys(b.outputs);
    return grid([...b.inputs.map(esc), ...outs.map(fmt)], K.range(1 << n).map(r => `<tr${(b.highlight || []).includes(r) ? ' class="hl"' : ''}>${K.bin(r, n).split('').map(v => `<td>${v}</td>`).join('')}${outs.map(k => `<td><b>${cell ? cell(b.outputs[k][r], r) : esc(b.outputs[k][r])}</b></td>`).join('')}</tr>`));
  }
  const note = (title, body, care) => `<div class="cnote${care ? ' care' : ''}"><b>${title}</b>${body}</div>`;
  const items = (tag, list) => `<${tag}>${list.map(x => `<li>${x}</li>`).join('')}</${tag}>`;
  const QM = ['Cells', 'Pairs', 'Fours', 'Eights', 'Sixteens', 'Thirty-twos'];
  /* One part of a lesson as HTML. Questions are collected in qs and mounted afterwards. */
  function block(b, qs) {
    const ask = q => `<div data-cq="${qs.push(q) - 1}"></div>`, all = list => list.map(x => block(x, qs)).join('');
    switch (b.type) {
      case 'text': return `<p>${fmt(b.text)}</p>`;
      case 'heading': return `<h3>${fmt(b.text)}</h3>`;
      case 'list': return items('ul', b.items.map(fmt));
      case 'steps': return items('ol', b.items.map(fmt));
      case 'table': return grid(b.head.map(fmt), b.rows.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`));
      case 'truthTable': return truth(b);
      case 'code': return `<pre class="scroll">${esc(b.text)}</pre>`;
      case 'answer': return `<p><b>Answer:</b> <code>${esc(b.text)}</code></p>`;
      case 'newWord': return note(`New word: ${esc(b.word)}`, `<p>${fmt(b.meaning)}</p>`);
      case 'remember': return note('Remember', b.items.map(x => `<p>${fmt(x)}</p>`).join(''));
      case 'commonMistake': return note('Watch out', `<p><b>${fmt(b.mistake)}</b> ${fmt(b.why)}</p><p>${fmt(b.fix)}</p>`, true);
      case 'tryFirst': return b.blocks ? note('Think first', all(b.blocks)) : note('Think first', `<p>${fmt(b.question)}</p><details><summary>Show the answer</summary><p>${fmt(b.reveal)}</p></details>`);
      case 'picture': return `<figure>${visual(b)}${b.caption ? `<figcaption>${fmt(b.caption)}</figcaption>` : ''}</figure>`;
      case 'pictureWithText': return visual(b) + b.text.map(x => `<p>${fmt(x)}</p>`).join('');
      case 'pictureWithSteps': return visual(b) + items('ol', b.steps.map((x, i) => /^\*\*(Blue|Orange|Green|Purple|Pink):/.test(x) ? fmt(x) : dot(COLOR[i % COLOR.length]) + fmt(x)));
      case 'group': return all(b.items);
      case 'solvedExample': return `<section class="cx"><h3>Worked example${b.title ? `: ${fmt(b.title)}` : ''}</h3>${all(b.blocks)}</section>`;
      case 'halfSolved': return `<h3>Finish this one</h3>${ask(b.question)}`;
      case 'question': return ask(b.question);
      case 'qmTables': return `<div class="cqm scroll">${b.columns.map((c, k) => `<div><h4>${QM[k]}</h4>${c.map((r, i) => `<p${i && r.row.split('1').length !== c[i - 1].row.split('1').length ? ' class="cut"' : ''}><code>${r.cells.join(', ')}</code> <code>${esc(r.row)}</code> ${r.joined ? '✓' : `<b>${esc(r.name || '')}</b>`}</p>`).join('')}</div>`).join('')}</div>${b.caption ? `<p class="small">${fmt(b.caption)}</p>` : ''}`;
      case 'qmChart': { const alone = c => b.rows.filter(r => r.covers.includes(c)).length === 1; return grid(['', 'Row', 'Gives', ...b.columns], b.rows.map(r => `<tr${r.essential ? ' class="hl"' : ''}><td><b>${esc(r.name)}${r.essential ? ' ★' : ''}</b></td><td><code>${esc(r.row)}</code></td><td><code>${esc(r.gives)}</code></td>${b.columns.map(c => `<td>${!r.covers.includes(c) ? '' : alone(c) ? '<b class="lit">×</b>' : '×'}</td>`).join('')}</tr>`)); }
      default: return '';
    }
  }

  /* ---------- Marking ---------- */
  const norm = s => String(s).toLowerCase().replace(/[`\s]/g, '').replace(/[’‘′]/g, "'");
  const sum = s => norm(s).split('+').sort().join('+');   // A + B and B + A are the same answer
  const nums = s => [...new Set((String(s).match(/\d+/g) || []).map(Number))].sort((a, b) => a - b).join();
  const column = q => Object.values(q.table.outputs)[0];
  /* given: the option number for a choice, a list for blanks, table cells and maps, and the typed text for the rest. */
  function check(q, given) {
    switch (q.type) {
      case 'choice': return { ok: !!q.options[given].correct, note: q.options[given].whyWrong };
      case 'number': { const t = String(given).trim().replace('−', '-'); return { ok: /^-?\d+(\.\d+)?$/.test(t) && +t === q.answer }; }
      case 'shortText': return { ok: [...(q.accept || []), q.answer].some(a => norm(a) === norm(given)) };
      case 'fillBlanks': return { ok: q.answer.every((a, i) => sum(a) === sum(given[i] || '')) };
      case 'fillTable': { let i = 0; return { ok: column(q).map(v => v === '' ? String(given[i++] || '').trim() : v).join('') === q.answer }; }
      case 'fillMap': return { ok: nums(given.join()) === nums(q.answer.join()) };
      case 'cellList': return { ok: nums(given) === nums(q.answer.join()) };
      case 'expression': return L.markText({ like: true, n: q.vars, answer: q.answer }, String(given));
      default: { const table = tableOf(q); return L.markText({ like: true, short: true, n: q.vars, form: q.form, table, res: K.solveTable(table, q.vars, q.form) }, String(given)); }
    }
  }
  const answerOf = q => q.type === 'choice' ? q.options.find(o => o.correct).text : q.type === 'fillMap' ? `1s in cells ${q.answer.join(', ')}` : Array.isArray(q.answer) ? q.answer.join(', ') : String(q.answer).replace(/`/g, '');

  /* ---------- One question ----------
     In a lesson there are hints and as many tries as wanted. In a test there is one try. */
  const mate = mood => root.KClass ? root.KClass.mate(mood) : '';

  function mountQ(host, q, o) {
    const box = (label, extra) => `<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${label}" ${extra || ''}>`;
    const ones = new Set();
    let blank = 0, hint = 0, over = false;
    const why = () => fmt(q.explanation || '') + (q.steps ? items('ol', q.steps.map(fmt)) : '');
    const prompt = q.type === 'fillBlanks' ? fmt(q.prompt).replace(/\[\[(\d*)\]\]/g, (_, w) => box(`Blank ${++blank}`, `class="blank" style="width:${Math.max(5, (+w || 3) + 3)}ch"`)) : fmt(q.prompt);
    const map = () => mapHtml({ vars: q.vars, ones: [...ones], xs: [] }, true);
    const field = q.type === 'choice' ? `<div class="opts">${q.options.map((x, i) => `<button type="button" data-o="${i}">${fmt(x.text)}</button>`).join('')}</div>`
      : q.type === 'fillTable' ? truth(q.table, v => v === '' ? box('Output', 'class="blank" inputmode="numeric" maxlength="1" style="width:5ch"') : esc(v))
      : q.type === 'fillMap' ? `<div data-map>${map()}</div><p class="small mute">Tap a cell to put a 1 in it. Tap again to take it out.</p>`
      : q.type === 'fillBlanks' ? ''
      : (q.type === 'kmap' ? mapHtml({ vars: q.vars, ones: q.ones, xs: q.xs }) : '') + box('Your answer', q.type === 'number' ? (q.answer < 0 ? '' : 'inputmode="decimal"') : q.type === 'kmap' || q.type === 'qm' || q.type === 'expression' ? 'placeholder="for example A\'B + C"' : '');
    host.innerHTML = `<div class="cq"><div class="ask">${prompt}</div>${q.picture ? visual(q.picture) : ''}${field}
      <div class="row">${q.type === 'choice' ? '' : '<button type="button" class="btn main" data-check>Check</button>'}${o.test ? '' : '<button type="button" class="btn" data-hint>Hint</button><button type="button" class="btn bare" data-show>Show answer</button>'}</div><div class="cfb" role="status"></div></div>`;
    const el = host.firstElementChild, fb = el.querySelector('.cfb'), say = (cls, html) => { fb.className = `cfb ${cls}`; fb.innerHTML = html && mate(cls === 'good' ? 'jump' : cls === 'no' ? 'think' : '') + html; };
    if (!(q.hints || []).length && !o.test) el.querySelector('[data-hint]').remove();
    const given = () => q.type === 'fillMap' ? [...ones] : q.type === 'fillBlanks' || q.type === 'fillTable' ? [...el.querySelectorAll('input')].map(i => i.value) : el.querySelector('input').value;
    function mark(value, button) {
      if (over) return;
      const r = check(q, value);
      if (button) button.classList.add(r.ok ? 'right' : 'miss');
      if (r.retry) return say('no', esc(r.note));
      over = r.ok || !!o.test;
      el.classList.toggle('right', r.ok);
      say(r.ok ? 'good' : 'no', r.ok ? `<b>Right.</b> ${why()}` : o.test ? `<b>Not right.</b> The answer is <code>${esc(answerOf(q))}</code>. ${why()}` : `<b>Not yet.</b> ${r.note ? fmt(r.note) : 'Look again, or take a hint.'}`);
      if (over && o.done) o.done(r.ok);
      if (o.marked) o.marked(r.ok);
    }
    el.onclick = e => {
      const c = e.target.closest('[data-cell]');
      if (c && q.type === 'fillMap' && !over) { const n = +c.dataset.cell; ones.has(n) ? ones.delete(n) : ones.add(n); el.querySelector('[data-map]').innerHTML = map(); return; }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.o !== undefined) mark(+b.dataset.o, b);
      else if (b.dataset.check !== undefined) mark(given());
      else if (b.dataset.hint !== undefined) say('', `<b>Hint ${hint + 1}.</b> ${fmt(q.hints[hint])}`), hint = (hint + 1) % q.hints.length;
      else if (b.dataset.show !== undefined) say('', `The answer is <code>${esc(answerOf(q))}</code>. ${why()}`);
    };
    el.onkeydown = e => {
      const c = e.target.closest('[data-cell]');
      if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.dispatchEvent(new MouseEvent('click', { bubbles: true })); } else if (e.key === 'Enter' && e.target.matches('input')) mark(given());
    };
  }

  /* ---------- The pages ---------- */
  let loading = null;
  const load = () => root.KLessons ? Promise.resolve() : loading || (loading = new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = 'js/lessons.js'; s.onload = () => ok(); s.onerror = () => { loading = null; s.remove(); fail(); }; document.head.append(s);
  }));
  const tile = (href, sign, name, line, done) => `<li${done ? ' class="done"' : ''}><button type="button" class="tile" data-go="${href}">${sign}<b>${esc(name)}</b><span class="small">${line}</span>${done ? '<em aria-label="done">✓</em>' : ''}</button></li>`;
  const head = (back, name, title) => `<div><a class="small" href="#${back}">${name}</a><h1>${esc(title)}</h1></div>`;

  /* Modules that also have a full class on video. */
  const VIDEOS = { 7: 'The full class on video: 4-variable K-maps (10 minutes)' };
  const video = n => VIDEOS[n] ? `<figure class="cvideo"><video controls playsinline preload="none" poster="video/module-${n}.jpg" src="video/module-${n}.mp4"></video><figcaption>${VIDEOS[n]}</figcaption></figure>` : '';

  /* part: '' for the modules, '5' for a module, '5-2' for its second lesson, '5-test' for its test.
     o: {saved, save, go, mark} */
  function view(el, part, o) {
    el.innerHTML = '<div class="wrap course"><p class="mute">Opening the lessons…</p></div>';
    load().then(() => { if (el.isConnected) page(el, part, o); }, () => { if (el.isConnected) el.innerHTML = '<div class="wrap course"><p class="err">The lessons could not be opened. Check your internet and try again.</p></div>'; });
  }
  function page(el, part, o) {
    const chapters = root.KLessons.chapters, [n, sub] = part.split('-'), c = chapters[n - 1], saved = o.saved;
    const readIn = ch => ch.lessons.filter(l => saved.read[l.id]).length;
    el.onclick = e => { const b = e.target.closest('[data-go]'); if (b) o.go(b.dataset.go); };
    if (!c) {
      el.innerHTML = `<div class="wrap lhome courses"><div class="lhead">${mate('wave')}<h1>Courses</h1><p class="mute">${chapters.length} modules, ${chapters.reduce((t, x) => t + x.lessons.length, 0)} lessons</p></div><ol class="path tiles">${chapters.map((x, i) => tile(`courses-${i + 1}`, o.mark(String(i + 1)), x.title, readIn(x) ? `${readIn(x)} of ${x.lessons.length} lessons` : `${x.lessons.length} lessons`, saved.best[i + 1] >= PASS)).join('')}</ol></div>`;
      return;
    }
    if (sub === 'test') return test(el, c, o);
    const l = sub && c.lessons[sub - 1];
    if (!l) {
      el.innerHTML = `<div class="wrap lhome courses">${head('courses', 'Courses', `${c.id}. ${c.title}`)}<div class="hello">${mate('wave')}<p>${fmt(c.intro)}</p></div>${video(n)}${note('After this module you can', items('ul', c.goals.map(fmt)))}<div data-play></div><ol class="path tiles">${c.lessons.map((x, i) => tile(`courses-${n}-${i + 1}`, o.mark(x.id), x.title, '', saved.read[x.id])).join('')}</ol><div class="row"><button type="button" class="btn main" data-go="courses-${n}-test">Module test</button><span class="mute">${saved.best[n] === undefined ? `${c.test.length} questions, ${PASS}% to pass` : `Your best: ${saved.best[n]}%`}</span></div></div>`;
      if (root.KPlay) root.KPlay.mount(el.querySelector('[data-play]'), +n);
      return;
    }
    const qs = [], body = l.blocks.map(b => block(b, qs)).join(''), last = +sub === c.lessons.length;
    el.innerHTML = `<div class="wrap course">${head(`courses-${n}`, `${c.id}. ${esc(c.title)}`, l.title)}<p class="mute">${fmt(l.goal)}</p>${root.KClass ? '<div data-class></div>' : ''}${body}<div data-play></div><div class="row"><button type="button" class="btn main" data-end>${last ? 'Finish, and take the module test' : 'Finish, and go to the next lesson'}</button></div></div>`;
    el.querySelectorAll('[data-cq]').forEach(h => mountQ(h, qs[+h.dataset.cq], {}));
    if (root.KClass) root.KClass.mount(el.querySelector('[data-class]'), c, l);
    if (root.KPlay) root.KPlay.mount(el.querySelector('[data-play]'), +n);
    el.querySelector('[data-end]').onclick = () => { saved.read[l.id] = 1; o.save(); o.go(`courses-${n}-${last ? 'test' : +sub + 1}`); };
  }
  function test(el, c, o) {
    let at = 0, right = 0;
    el.innerHTML = `<div class="wrap course">${head(`courses-${c.id}`, `${c.id}. ${esc(c.title)}`, 'Module test')}<p class="mute" data-n></p><div data-t></div><div class="row" data-next></div></div>`;
    const count = el.querySelector('[data-n]'), host = el.querySelector('[data-t]'), next = el.querySelector('[data-next]');
    const ask = () => {
      next.innerHTML = '';
      if (at === c.test.length) {
        const score = Math.round(right * 100 / c.test.length);
        o.saved.best[c.id] = Math.max(score, o.saved.best[c.id] || 0); o.save();
        count.textContent = ''; host.innerHTML = note(score >= PASS ? 'Passed' : 'Not yet', `${mate(score >= PASS ? 'jump' : 'think')}<p>${right} of ${c.test.length} right, which is ${score}%. ${PASS}% passes.</p>`, score < PASS);
        next.innerHTML = `<button type="button" class="btn main" data-go="courses">All modules</button><button type="button" class="btn" data-again>Take it again</button>`;
        next.querySelector('[data-again]').onclick = () => { at = right = 0; ask(); };
        return;
      }
      count.textContent = `Question ${at + 1} of ${c.test.length}`;
      mountQ(host, c.test[at], { test: true, done: ok => { right += ok; at++; next.innerHTML = '<button type="button" class="btn main">Next</button>'; next.firstChild.onclick = ask; } });
    };
    ask();
  }

  const api = { PASS, view, block, check, answerOf, fmt, visual, mountQ }; root.KCourses = api; if (node) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
