/* Animated classes for the Courses lessons. A teacher talks through a lesson on a board, points at what is being
   said and waits while the student answers. The script is made from the lesson itself, so the two cannot disagree.
   The voice is recorded: one small file for each line in voice/class/, made by tools/class-voice.py. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && !!module.exports;
  const K = node ? require('./core.js') : root.KM;

  /* ---------- From written to spoken ---------- */
  const digits = s => s.split('').map(c => c === '-' ? 'dash' : c).join(' ');
  /* A rule or number written in special letters, such as A'B + C. `a` is how the letter A is said. */
  function rule(s, a) {
    s = s.trim();
    if (/^[01-]{2,}$/.test(s)) return digits(s);
    if (/^[01]+( [01]+)+$/.test(s)) return s.split(' ').map(digits).join(', ');
    const lists = s.replace(/Σ ?m?\(([\d, \[\]]*)\)/g, ' sigma m of $1 ').replace(/Π ?M?\(([\d, \[\]]*)\)/g, ' pi M of $1 ').replace(/\+ *d\(([\d, ]*)\)/g, ', and d of $1').replace(/Σ/g, ' sigma ').replace(/Π/g, ' pi ')
      .replace(/\[\[\d*\]\]/g, ' blank ').replace(/([A-Z])\+(?= *=)/g, '$1 next');
    const logic = /[A-Z]/.test(lists), T = lists.match(/sigma|pi M of|pi(?![a-z])|and d of|next|blank|of|[a-z]{2,}|[CB][io](?![a-z])'?|[A-Za-z]\d?'?|\d+|\)'?|\S/g) || [];
    const prime = {}, open = [];
    T.forEach((t, i) => { if (t === '(') open.push(i); else if (t[0] === ')') { const j = open.pop(); if (t === ")'" && j !== undefined) prime[j] = true; } });
    const name = t => { const n = t.replace("'", ''), said = n === 'A' ? a : n.split('').join(' '); return (t.endsWith("'") ? 'not ' : '') + said; };
    let out = [], joins = false;
    T.forEach((t, i) => {
      const letter = /^([CB][io]|[A-Za-z]\d?)'?$/.test(t);
      if (letter || t === '(') { if (joins && !(/\d/.test(t) && /\d/.test(T[i - 1]))) out.push('and'); out.push(letter ? name(t) : prime[i] ? 'not, open bracket,' : 'open bracket,'); joins = letter; return; }
      joins = t[0] === ')';
      out.push(t[0] === ')' ? ', close bracket' : t === '+' ? (logic ? ', or' : 'plus') : t === '=' ? 'equals' : t === '⊕' ? 'ex-or' : t === '·' || t === '&' ? 'and' : t === '|' ? 'or'
        : t === '~' || t === '¬' ? 'not' : t === '>' ? 'is bigger than' : t === '<' ? 'is smaller than' : t === "'" ? 'bar' : t === '-' || t === '−' ? 'minus' : t === '✓' ? 'tick' : /^0[01]+$/.test(t) ? digits(t) : t);
    });
    return out.join(' ').replace(/ +,/g, ',').replace(/,+/g, ',').replace(/;$/, '');
  }
  /* Ordinary words, which may still hold a rule or a binary number. */
  function plain(s, a) {
    return s.replace(/[’‘′]/g, "'").replace(/Σ ?m\(([\d, ]+)\)/g, 'sigma m of $1').replace(/Π ?M\(([\d, ]+)\)/g, 'pi M of $1').replace(/Σ/g, 'sigma').replace(/Π/g, 'pi')
      .replace(/\[\[\d*\]\]/g, 'blank').replace(/\bK-(map)/gi, 'K $1')
      .replace(/(?<![\w'])((?:[A-F]'?)+\)?) \+ (?=\(?[A-F](?![a-z]))/g, '$1, or ')   // between letters, + means OR
      /* Terms such as AB'C or S'I0. Short words in capitals are left alone. */
      .replace(/(^|[^\w'])((?:[A-Z]\d?'?){2,})(?![\w'])/g, (m, p, t) => /['\d]/.test(t) || (/^[A-F]+$/.test(t) && !/^(BCD|ADD|BAD|DEC)$/.test(t)) ? p + rule(t, a) : m)
      .replace(/(^|[^\w'])([A-Z])'(?![a-z])/g, (m, p, t) => p + 'not ' + (t === 'A' ? a : t))
      .replace(/(^|[^\w'])A(?=$|[,.;:?!)]| (?:is|equals|and|or|changes|stays|drops|not|ex-or|⊕|>|<|=|\+)(?![\w']))/g, '$1' + a)
      .replace(/\b(not|No|no|letter|input|and|or|both|only|for|by|where) A\b(?! [a-z]{3,})/g, '$1 ' + a)
      .replace(/(^|[^\d.,])(0[01]+)(?![\d]|[.,]\d)/g, (m, p, t) => p + digits(t))
      .replace(/⊕/g, ' ex-or ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/→/g, ' gives ').replace(/ [−-] (?=\d)/g, ' minus ').replace(/−/g, 'minus ')
      .replace(/ \+ /g, ' plus ').replace(/ = /g, ' equals ').replace(/ · /g, ' and ').replace(/ > /g, ' is bigger than ').replace(/ < /g, ' is smaller than ').replace(/(^|\s)&(?=[\s,.]|$)/g, '$1ampersand').replace(/(^|\s)\|(?=[\s,.]|$)/g, '$1the bar').replace(/(^|\s)~(?=[\s,.]|$)/g, '$1the tilde').replace(/[★•✓]/g, ' ')
      .replace(/\bXNOR\b/g, 'ex-nor').replace(/\bXOR\b/g, 'ex-or').replace(/\bNAND\b/g, 'nand').replace(/\bNOR\b/g, 'nor')
      .replace(/\b(SOP|POS|QM|BCD|HDL|VHDL|SR|JK|LSB|MSB)\b/g, w => w.split('').join(' ')).replace(/\b1s\b/g, 'ones').replace(/\b0s\b/g, 'zeros').replace(/\bXs\b/g, 'exes');
  }
  const spoken = (line, a = 'A') => String(line).replace(/\*\*/g, '').split('`').map((s, i) => i % 2 ? ` ${rule(s, a)} ` : plain(s, a)).join('').replace(/\s+/g, ' ').replace(/ ([.,!?:;])/g, '$1').trim();

  /* ---------- The script ---------- */
  const COLOR = [0, 1, 2, 3, 6, 4, 5, 7], HUES = ['blue', 'orange', 'green', 'purple', 'cyan', 'yellow', 'pink', 'grey'];
  const sentences = s => String(s).split(/(?<=[.!?])\s+(?=[A-Z0-9`*])/).map(x => x.trim()).filter(Boolean);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const full = s => /[.!?:]["'`)*]*$/.test(s) ? s : s + '.';
  const SAY = { right: "That's right. Well done!", wrong: 'Not quite. Try again, or take a hint.' };

  /* What is in a map, and what each of its groups reads. Worked out from the cells, not copied from the text. */
  function mapLines(m) {
    if (m.vals === 0) return { facts: [], groups: [] };
    const ones = m.ones || [], xs = m.xs || [], groups = m.groups || [];
    const pos = groups.length > 0 && groups.every(g => g.every(c => !ones.includes(c)));
    const facts = [];
    if (pos) facts.push(`The zeros are in ${cells(K.range(1 << m.vars).filter(c => !ones.includes(c) && !xs.includes(c)))}.`);
    else if (ones.length) facts.push(ones.length === 1 << m.vars ? 'Every cell of this map holds a 1.' : `The ones are in ${cells(ones)}.`);
    if (xs.length) facts.push(xs.length > 1 ? `The don't care cells, marked X, are ${cells(xs)}.` : `There is a don't care, marked X, in ${cells(xs)}.`);
    const read = groups.map((g, i) => {
      const cube = K.cellsToCube(g, m.vars), own = COLOR[m.colors ? m.colors[i] : i % COLOR.length], hue = HUES[own === undefined ? i % HUES.length : own];   // the same fall-back as the drawing
      if (!cube) return `The ${hue} loop holds ${cells(g)}.`;
      const term = K.termText(cube, m.vars, K.LETTERS, pos ? 'pos' : 'sop'), size = g.length === 1 ? `The ${hue} group is ${cells(g)} alone.` : `The ${hue} group of ${g.length} covers ${cells(g)}.`;
      return `${size} ${term.length === 1 && /[01]/.test(term) ? `It fills the map, so the answer is ${term}.` : `It gives \`${term}\`.`}`;
    });
    return { facts, groups: read };
  }
  const cells = g => `${g.length === 1 ? 'cell' : 'cells'} ${list([...g].sort((a, b) => a - b).map(String))}`;

  /* The truth table in words: the rows where each output is 1. */
  function truthLines(b) {
    const ins = b.inputs, n = ins.length;
    return Object.entries(b.outputs).slice(0, 4).map(([name, col]) => {
      const at = v => col.map((x, i) => String(x) === v ? i : -1).filter(i => i >= 0), on = at('1'), dc = col.map((x, i) => /^x$/i.test(String(x)) ? i : -1).filter(i => i >= 0);
      if (!on.length) return String(col.join('')).replace(/0/g, '') ? '' : `\`${name}\` is 0 in every row.`;
      if (on.length === col.length) return `\`${name}\` is 1 in every row.`;
      const where = n < 3 ? `when ${list(ins.map(x => `\`${x}\``))} ${n > 1 ? 'are' : 'is'} ${on.map(r => `\`${K.bin(r, n)}\``).join(', or ')}` : `in ${on.length > 1 ? 'rows' : 'row'} ${list(on.map(String))}`;
      return `\`${name}\` is 1 ${where}.${dc.length ? ` In ${dc.length > 1 ? 'rows' : 'row'} ${list(dc.map(String))} it does not matter.` : ''}`;
    }).filter(Boolean);
  }

  /* A lesson as a list of scenes. Each scene is one board, with the lines spoken over it.
     A line's k is the part of the board that it brings in. */
  function script(c, l) {
    const scenes = [], lines = t => sentences(t).map(x => ({ t: full(x) }));
    const add = s => { if (s.lines.length) scenes.push(s); return s; };
    const each = (texts, from = 0) => texts.flatMap((t, i) => sentences(t).map(x => ({ t: full(x), k: from + i })));
    function visualScene(b, head, before) {
      const maps = b.maps || (b.map ? [b.map] : []), out = { kind: 'talk', head, visual: b, lines: before || [], maps: maps.map(() => []) };
      if (maps.length > 6) out.lines.push({ t: `There are ${maps.length} maps on the board.` }, { t: 'Read each map yourself, and then check the answer written above it.' });
      else maps.forEach((m, j) => {
        const said = mapLines(m);
        if (maps.length === 1) said.facts.forEach(t => out.lines.push({ t }));
        said.groups.forEach(t => { const k = out.lines.length; sentences(t).forEach(x => out.lines.push({ t: x, k })); out.maps[j].push(k); });
      });
      if (!out.lines.length) out.lines = lines(b.alt ? `In this picture: ${b.alt}` : 'Look at this picture.');
      return out;
    }
    function walk(b, head) {
      const talk = (ls, more) => add(Object.assign({ kind: 'talk', head, lines: ls }, more));
      switch (b.type) {
        case 'text': case 'answer': {
          const all = sentences(b.type === 'answer' ? `The answer is \`${b.text}\`.` : b.text);
          return talk(all.map((x, i) => ({ t: full(x), k: i })), { sentences: all });
        }
        case 'heading': return talk(lines(b.text), { big: b.text });
        case 'list': case 'steps': return talk(each(b.items), { items: b.items, ordered: b.type === 'steps' });
        case 'remember': return talk([{ t: "Let's remember." }, ...each(b.items)], { remember: b.items });
        case 'newWord': return talk([{ t: `A new word: ${full(b.word)}` }, ...lines(b.meaning)], { block: b });
        case 'commonMistake': return talk([{ t: 'Watch out for a common mistake.' }, ...lines(b.mistake), ...lines(b.why), ...lines(b.fix)], { block: b, mood: 'think' });
        case 'picture': return add(visualScene(b, head, b.caption ? lines(b.caption) : []));
        case 'pictureWithText': {
          if (b.map || b.maps) { const s = { kind: 'talk', head, visual: b, items: b.text, lines: each(b.text), maps: (b.maps || [b.map]).map(() => []) }; return add(s); }
          return talk(each(b.text), { visual: b, items: b.text });
        }
        case 'pictureWithSteps': {
          const s = { kind: 'talk', head, visual: b, items: b.steps, ordered: true, lines: [], maps: [[]] };
          b.steps.forEach((t, i) => { const k = i; if (b.map) s.maps[0].push(k); sentences(t.replace(/^\*\*(\w+):\*\*\s*(.)/, (m, hue, x) => `**${hue}:** ${x.toUpperCase()}`)).forEach(x => s.lines.push({ t: full(x), k })); });
          return add(s);
        }
        case 'table': {
          const heads = [...new Set(b.head)], short = b.head.length <= 3 && b.rows.length <= 8;
          return talk([{ t: `Look at this table. It shows ${list(heads)}.` }, ...(short ? b.rows.map((r, i) => ({ t: full(r.map((x, j) => `${b.head[j]}: ${x || 'empty'}`).join(', ')), k: i })) : [])], { block: b, rows: short });
        }
        case 'truthTable': return talk([{ t: `Here is the truth table for ${list(Object.keys(b.outputs).map(x => `\`${x}\``))}.` }, ...truthLines(b).map(t => ({ t }))], { block: b });
        case 'code': return talk([{ t: 'Look at how this is written out on the board.' }], { block: b });
        case 'qmTables': return talk([{ t: 'These are the tables of the Quine McCluskey method.' }, { t: 'Each column joins rows from the column before that differ in exactly one place.' }, { t: 'A tick means the row was used. A name marks a row that was not used, which is a prime implicant.' }], { block: b });
        case 'qmChart': return talk([{ t: 'This is the prime implicant chart.' }, { t: 'Each row is a prime implicant, and each cross shows a one that it covers.' }, { t: 'A column with only one cross shows a row that you must have. It is marked with a star.' }], { block: b });
        case 'group': return b.items.forEach(x => walk(x, head));
        case 'solvedExample': {
          const title = b.title ? `Worked example: ${b.title}` : 'Worked example';
          add({ kind: 'talk', head: title, big: title, lines: [{ t: full(title.replace('Worked example:', "Let's work through an example:")) }] });
          return b.blocks.forEach(x => walk(x, title));
        }
        case 'tryFirst': {
          if (b.blocks) return b.blocks.forEach(x => walk(x, 'Think first'));
          add({ kind: 'think', head: 'Think first', big: b.question, wait: 'Show me', mood: 'think', lines: [{ t: 'Think first.' }, ...lines(b.question)] });
          return add({ kind: 'talk', head: 'Think first', big: b.question, reveal: sentences(b.reveal), lines: sentences(b.reveal).map((x, i) => ({ t: full(x), k: i })) });
        }
        case 'halfSolved': case 'question': {
          const q = b.question;
          return add({ kind: 'ask', head: b.type === 'halfSolved' ? 'Finish this one' : 'Your turn', q, wait: 'Continue', mood: 'think', lines: [{ t: 'Your turn.' }, ...lines(q.prompt.replace(/\[\[\d*\]\]/g, 'blank'))] });
        }
      }
    }
    add({ kind: 'title', head: '', lines: [{ t: 'Welcome to LogicLab.' }, { t: `Module ${c.id}, lesson ${l.id.split('.')[1]}.` }, { t: full(l.title) }, ...lines(l.goal)] });
    l.blocks.forEach(b => walk(b, l.title));
    const last = c.lessons[c.lessons.length - 1] === l;
    add({ kind: 'end', head: '', lines: [{ t: 'That is the end of this class. Well done!' }, { t: last ? 'Now try the questions on this page, and then take the module test.' : 'Now try the questions on this page, and then go on to the next lesson.' }] });
    return scenes;
  }

  /* The name of the recording of a line. */
  const clip = t => { let h = 0x811c9dc5; for (const ch of t) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193); return `voice/class/${(h >>> 0).toString(16).padStart(8, '0')}.mp3`; };

  /* ---------- Kiki ---------- */
  /* Kiki herself, wherever she helps. mood: talk, think, jump or wave. */
  const mate = mood => root.Kiki ? `<span class="mate ${mood || ''}" aria-hidden="true">${root.Kiki.art}</span>` : '';
  /* As the teacher she holds a pointer in the hand nearer the board. */
  const ARM = '<path d="M24 62q-13 4-15 17"/><circle cx="9" cy="80" r="4.6"/>';
  const HOLDING = '<path d="M24 62q-19 5-23 27"/><path class="kk-stick" d="M1 89l-28 32"/><circle class="kk-tip" cx="-27" cy="121" r="3.5"/><circle cx="1" cy="89" r="4.6"/>';
  const teacherArt = () => root.Kiki ? root.Kiki.art.replace(ARM, HOLDING) : '';

  /* In the guided Lab she sits beside the steps, talks when they change, and says them again when tapped. */
  if (root.MutationObserver && root.document) {
    let said = '', hushed = 0;
    new root.MutationObserver(() => {
      const head = root.document.querySelector('.say.guide .kk-step'); if (!head) { said = ''; return; }
      let kiki = head.querySelector('.mate');
      if (!kiki) {
        head.insertAdjacentHTML('afterbegin', mate('')); kiki = head.querySelector('.mate'); if (!kiki) return; said = '';
        kiki.onclick = () => { const again = head.querySelector('[data-u=again]'); said = ''; if (again) again.click(); head.parentNode.setAttribute('data-heard', Date.now()); };
      }
      const text = head.parentNode.querySelector('[data-p]'), title = head.querySelector('[data-t]'), now = text ? text.textContent : '';
      if (now === said) return;
      said = now; kiki.className = `mate talk${title && title.textContent === 'Finished' ? ' jump' : ''}`;
      clearTimeout(hushed); hushed = setTimeout(() => kiki.classList.remove('talk'), Math.min(12000, now.length * 60));
    }).observe(root.document.documentElement, { childList: true, subtree: true, characterData: true, attributeFilter: ['data-heard'] });
  }

  /* ---------- The player ---------- */
  const api = { spoken, script, clip, mapLines, SAY };
  let quiet = null;   // stops the class that is playing, if one is
  function mount(host, c, l) {
    const C = root.KCourses, fmt = C.fmt, scenes = script(c, l);
    host.innerHTML = `<section class="cls" aria-label="Animated class: ${l.title.replace(/"/g, '&quot;')}">
      <div class="cls-screen"><div class="cls-top"><span class="cls-brand"><img src="icons/icon.svg" alt="">LogicLab</span><span>Module ${c.id} · ${fmt(c.title)}</span></div>
        <div class="cls-board" tabindex="0"></div><div class="cls-teacher" role="button" tabindex="0" aria-label="Kiki, your teacher. Press to hear that again">${teacherArt()}</div><p class="cls-cap"></p><svg class="cls-ray" aria-hidden="true"><line/></svg></div>
      <progress class="cls-bar" max="${scenes.length}" value="0" aria-label="How far through the class"></progress>
      <div class="cls-keys"><button type="button" class="btn" data-k-back aria-label="Back one board">◀</button><button type="button" class="btn main" data-k-play>▶ Watch the class</button><button type="button" class="btn" data-k-next aria-label="Next board">▶▶</button><button type="button" class="btn" data-k-speed aria-label="Speed">1×</button><button type="button" class="btn" data-k-full>Full screen</button></div></section>`;
    const $ = s => host.querySelector(s), box = $('.cls'), board = $('.cls-board'), cap = $('.cls-cap'), teacher = $('.cls-teacher'), ray = $('.cls-ray line'), play = $('[data-k-play]');
    const audio = root.Audio ? new root.Audio() : null;
    let s = 0, i = 0, playing = false, waiting = false, over = false, turn = 0, timer = 0, rate = 1;
    const scene = () => scenes[s];
    const caption = t => { cap.innerHTML = `<span>${fmt(t)}</span>`; };
    const face = (...mood) => { teacher.className = `cls-teacher point left ${mood.filter(Boolean).join(' ').replace('happy', 'jump')}`; };
    const stroll = () => { teacher.classList.add('walk'); setTimeout(() => teacher.classList.remove('walk'), 900); };

    function hush() { turn++; clearTimeout(timer); if (audio) { audio.onended = audio.onerror = null; audio.pause(); } if (root.speechSynthesis) root.speechSynthesis.cancel(); teacher.classList.remove('talk'); }
    function stop() { hush(); playing = false; label(); }
    const label = () => { box.classList.toggle('live', playing); play.textContent = waiting ? `${scene().wait} ▶` : playing ? '❚❚ Pause' : over ? '↻ Watch again' : s || i ? '▶ Play' : '▶ Watch the class'; };

    /* Says one line, then calls done. The device's voice helps out if the recording cannot be played. */
    function say(text, done) {
      hush(); const id = turn, mine = () => id === turn && host.isConnected;
      caption(text); teacher.classList.add('talk');
      const end = () => { if (!mine()) return; teacher.classList.remove('talk'); timer = setTimeout(() => mine() && done && done(), 350 / rate); };
      const device = () => {
        if (!mine()) return;
        const synth = root.speechSynthesis, wait = () => { timer = setTimeout(end, (900 + text.length * 60) / rate); };
        if (!synth || !root.SpeechSynthesisUtterance) return wait();
        const u = new root.SpeechSynthesisUtterance(spoken(text)); u.rate = rate; u.onend = end; u.onerror = () => { if (mine()) wait(); }; synth.speak(u);
      };
      if (!audio) return device();
      audio.src = clip(text); audio.playbackRate = rate; audio.onended = end; audio.onerror = () => { audio.onerror = null; device(); };
      const p = audio.play(); if (p) p.catch(e => { if (mine() && e.name === 'NotAllowedError') stop(); });
    }

    function draw() {
      const sc = scene(), qs = [];
      const parts = (tag, items) => `<${tag} class="cls-list">${items.map((x, k) => `<li data-k="${k}">${fmt(x)}</li>`).join('')}</${tag}>`;
      let body = '';
      if (sc.kind === 'title') body = `<div class="cls-title"><span>LogicLab</span><h2>${fmt(l.title)}</h2><p>Module ${c.id} · Lesson ${l.id.split('.')[1]}</p><div class="cls-tiles" aria-hidden="true">${'1001011001101001'.split('').map((v, n) => `<i${v === '1' ? ' class="on"' : ''} style="--n:${n}">${v}</i>`).join('')}</div></div>`;
      else if (sc.kind === 'end') body = `<div class="cls-title"><span>LogicLab</span><h2>Class complete</h2><p>${fmt(l.title)}</p></div>`;
      else if (sc.kind === 'ask') body = '<div data-q></div>';
      else {
        if (sc.big) body += `<p class="cls-big">${fmt(sc.big)}</p>`;
        if (sc.visual) body += `<div class="cls-vis">${C.visual(sc.visual)}</div>`;
        if (sc.sentences) body += `<p class="cls-words">${sc.sentences.map((x, k) => `<span data-k="${k}">${fmt(x)} </span>`).join('')}</p>`;
        if (sc.reveal) body += `<p class="cls-words">${sc.reveal.map((x, k) => `<span data-k="${k}">${fmt(x)} </span>`).join('')}</p>`;
        if (sc.items) body += parts(sc.ordered ? 'ol' : 'ul', sc.items);
        if (sc.remember) body += `<div class="cnote"><b>Remember</b>${sc.remember.map((x, k) => `<p data-k="${k}">${fmt(x)}</p>`).join('')}</div>`;
        if (sc.block) body += C.block(sc.block, qs);
      }
      board.innerHTML = `${sc.head ? `<h3 class="cls-head">${fmt(sc.head)}</h3>` : ''}<div class="cls-body${sc.visual && (sc.items || sc.sentences) ? ' two' : ''}">${body}</div>`;
      board.scrollTop = 0;
      board.querySelectorAll('.cls-vis .cell.one').forEach((e, n) => e.style.setProperty('--n', n));
      if (sc.rows) board.querySelectorAll('tbody tr').forEach((tr, k) => { tr.dataset.k = k; });
      if (sc.maps) {
        const roots = board.querySelectorAll('.cmaps > figure');
        sc.maps.forEach((ks, j) => (roots.length ? roots[j] : board).querySelectorAll('.grp').forEach(g => { const k = ks[+g.dataset.g]; g.dataset.k = k === undefined ? 0 : k; }));
      }
      if (sc.kind === 'ask') C.mountQ(board.querySelector('[data-q]'), sc.q, { marked: ok => { playing = false; waiting = true; label(); face(ok ? 'happy' : 'think'); say(ok ? SAY.right : SAY.wrong); } });
      $('.cls-bar').value = s + 1;
    }

    /* Points the stick at the part that is being talked about. */
    function point() {
      const svg = teacher.querySelector('svg'), at = board.querySelector('.now') || board.querySelector('.cls-vis, .cls-body > *');
      const ctm = svg && svg.getScreenCTM && svg.getScreenCTM(); if (!at || !ctm) return;
      const screen = $('.cls-screen').getBoundingClientRect(), r = at.getBoundingClientRect(), tx = r.left + r.width * .8, ty = r.top + r.height / 2;
      /* Her arm turns at the shoulder (24, 62); the tip of the stick rests at (-27, 121). */
      const px = ctm.e + 24 * ctm.a, py = ctm.f + 62 * ctm.d, from = Math.atan2(59, -51);
      let d = Math.atan2(ty - py, tx - px) - from; d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.max(-.4, Math.min(2, d));
      teacher.style.setProperty('--arm', `${d}rad`);
      const len = Math.hypot(51, 59) * ctm.a, x = px + len * Math.cos(from + d), y = py + len * Math.sin(from + d);
      ray.setAttribute('x1', x - screen.left); ray.setAttribute('y1', y - screen.top); ray.setAttribute('x2', tx - screen.left); ray.setAttribute('y2', ty - screen.top);
      ray.style.opacity = getComputedStyle(teacher).display === 'none' || ty > screen.bottom ? 0 : .7;
    }

    /* Shows the board as it is at line i: what has been said is there, what is being said is lit. */
    function show() {
      const line = scene().lines[i], said = scene().lines.slice(0, i + 1).filter(x => x.k !== undefined).map(x => x.k), reach = said.length ? Math.max(...said) : -1;
      board.querySelectorAll('[data-k]').forEach(e => { e.classList.toggle('ahead', +e.dataset.k > reach); e.classList.toggle('now', +e.dataset.k === line.k); });
      const now = board.querySelector('.now:not(.grp)');
      if (now) { const a = now.getBoundingClientRect(), b = board.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) board.scrollTop += a.top - b.top - b.height / 3; }
      face(scene().mood, scene().kind === 'end' && 'happy', (scene().kind === 'end' || (scene().kind === 'title' && !i)) && 'wave');
      setTimeout(point, 60);
    }

    function run() {
      waiting = false; playing = true; label(); show();
      say(scene().lines[i].t, () => {
        if (i < scene().lines.length - 1) { i++; run(); }
        else if (scene().wait) { playing = false; waiting = true; label(); }
        else if (s < scenes.length - 1) go(s + 1, true);
        else { playing = false; over = true; label(); }
      });
    }
    function go(n, on) {
      hush(); s = Math.max(0, Math.min(scenes.length - 1, n)); i = 0; waiting = over = false; playing = on; draw();
      if (on) run(); else { show(); caption(scene().lines[0].t); label(); }
      stroll();
    }

    host.querySelector('.cls-keys').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-k-back')) go(s - (i ? 0 : 1), playing || waiting);
      else if (b.hasAttribute('data-k-next')) go(s + 1, playing || waiting);
      else if (b.hasAttribute('data-k-speed')) { rate = rate === 1 ? 1.25 : rate === 1.25 ? .8 : 1; b.textContent = `${rate}×`; if (audio) audio.playbackRate = rate; }
      else if (b.hasAttribute('data-k-full')) { const d = root.document; if (d.fullscreenElement) d.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen().catch(() => {}); }
      else if (waiting) go(s + 1, true);
      else if (playing) stop();
      else { if (quiet && quiet !== stop) quiet(); quiet = stop; const fresh = !s && !i; if (over) go(0, true); else run(); if (fresh) stroll(); }
    };
    /* Tap Kiki and she says it again. */
    const again = () => {
      if (waiting) { face('happy'); setTimeout(() => face(scene().mood), 1200); } else if (playing) { hush(); run(); } else { hush(); face('happy'); say(scene().lines[i].t, () => face(scene().mood)); }
    };
    teacher.onclick = again;
    teacher.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); again(); } };
    root.addEventListener('hashchange', stop, { once: true });
    draw(); show(); caption('Press play to start the class.');
  }

  api.mount = mount; api.mate = mate; root.KClass = api; if (node) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
