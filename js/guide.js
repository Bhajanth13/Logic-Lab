/* Guided practice: the student builds a lab circuit on the kit and is told one move at a time, aloud.
   The next move is worked out from the kit as it is now, so Undo, a reload and another order all work. */
(function (root) {
  'use strict';
  const T = root.KT || require('./labwork.js'), maker = () => root.KMaker || require('./maker.js');

  const SAY = {
    wrongChip: 'That IC does not belong there. Tap it, and change it.',
    near: 'Nearly. One end is right. Tap the red wire, remove it, and check the other end.',
    wrong: 'That wire does not belong there. Tap the red wire, remove it, and follow the dotted line.',
    off: 'Switch the kit off while you wire. It keeps the IC safe.',
    power: 'All the wires are in. Now switch the kit on. The power switch is at the bottom left.',
    odd: 'The lights are not what we expect, because a switch or a pulse came out of order. Press, start the test again.',
    look: 'The switches are already set. Look at the lights, and then press Next.',
    done: 'Well done. Your circuit works. Now try to build it on your own, in Practise.'
  };
  const listed = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* The next move while building. 'test' when the circuit is complete and on. */
  function next(ex, st) {
    const odd = st.chips.findIndex((c, i) => c && c !== ex.chips[i]); if (odd >= 0) return { k: 'wrongChip', slot: odd, chip: st.chips[odd], want: ex.chips[odd] };
    const slot = ex.chips.findIndex((c, i) => st.chips[i] !== c); if (slot >= 0) return { k: 'chip', slot, chip: ex.chips[slot] };
    const book = T.solution(ex).wires, want = T.nets(book), have = T.nets(st.wires), n = book.findIndex(([a, b]) => have(a) !== have(b)), bad = st.wires.findIndex(([a, b]) => want(a) !== want(b));
    if (bad >= 0) return { k: 'wrongWire', i: bad, wire: st.wires[bad], near: n >= 0 && st.wires[bad].some(p => book[n].some(q => T.base(p) === T.base(q))) };
    if (n >= 0) return st.on ? { k: 'off' } : { k: 'wire', wire: book[n], n };
    return st.on ? { k: 'test' } : { k: 'power' };
  }
  /* Does that move on a kit. Used by "Show me" and by the tests. */
  function apply(st, a) {
    if (a.k === 'chip') st.chips[a.slot] = a.chip;
    if (a.k === 'wrongChip') { st.chips[a.slot] = null; st.wires = st.wires.filter(w => !w.some(p => p.startsWith(`u${a.slot + 1}.`))); }
    if (a.k === 'wire') st.wires = [...st.wires, a.wire.slice()];
    if (a.k === 'wrongWire') st.wires = st.wires.filter((w, i) => i !== a.i);
    if (a.k === 'off') st.on = false;
    if (a.k === 'power') st.on = true;
    return st;
  }

  /* What to show and say for a move, and what to light up on the kit. */
  function step(ex, a) {
    const name = (id, long) => maker().pointName(ex, id, long);
    if (a.k === 'chip') { const more = ex.chips.indexOf(a.chip) < a.slot, does = T.CHIPS[a.chip].does.split('. ')[0].replace(/\.$/, ''); return { title: 'Place the IC', say: `Put ${more ? 'another' : 'the'} ${a.chip} in socket ${a.slot + 1}. ${more ? '' : does + '. '}Tap the empty socket and choose ${a.chip}. The notch goes to the top.`, hint: { chip: a.chip, slot: a.slot }, focus: ['#' + a.slot] }; }
    if (a.k === 'wrongChip') return { title: 'Check the IC', say: SAY.wrongChip, show: `Socket ${a.slot + 1} has the ${a.chip}, but it ${a.want ? `needs the ${a.want}` : 'should be empty'}. Tap the IC, then ${a.want ? 'Change' : 'Take out'}.`, hint: { drop: a.slot } };
    if (a.k === 'wrongWire') return { title: 'Check the wire', say: a.near ? SAY.near : SAY.wrong, show: `${maker().wireName(ex, a.wire).replace(/^./, c => c.toUpperCase())} is not part of this circuit. Tap the red wire, then Remove wire.`, hint: { cut: a.i } };
    if (a.k === 'off') return { title: 'Safety first', say: SAY.off, hint: { power: true } };
    if (a.k === 'power') return { title: 'Switch on', say: SAY.power, hint: { power: true } };
    const supply = 2 * ex.chips.length, more = { hint: { wire: a.wire }, focus: a.wire, detail: maker().wireName(ex, a.wire) };
    if (a.n < supply) return Object.assign({ title: 'Power', say: a.n % 2 ? `Now ground. Join ground to ${name(a.wire[1])}.` : `${a.n ? '' : 'Every IC needs power first. The +5 V points are above each socket, and ground is below. '}Join +5 V to ${name(a.wire[1])}.` }, more);
    let at = supply, part; for (part of ex.parts) { const length = T.pairs(ex, part[2]).length; if (a.n < at + length) break; at += length; }
    /* The first wire of a part also says what the part is for. */
    const join = `Join ${name(a.wire[0])} to ${name(a.wire[1], true)}.`, title = `${part[0].replace(/[.:]$/, '')}.`;
    return Object.assign({ title: 'Wiring', say: a.n !== at ? join : join.startsWith(title.slice(0, -1)) ? `${join} ${part[1]}` : `${title} ${part[1]} ${join}` }, more);
  }

  /* ---------- Trying it out ---------- */
  const rows = ex => T.play(ex, T.solution(ex), ex.show).slice(0, 10);
  const outputs = (ex, res) => ex.out.map((q, i) => q[2] ? res.seg['abcdefg'.indexOf(q[2][1])] : res.led[i]);
  const intro = ex => `${ex.aim} We will build it together, one step at a time.`;
  /* `before` is the row before this one. With many switches only the screen lists them. */
  function ask(ex, r, before) {
    const same = before && before.join() === r.in.join(), what = same ? 'Keep the switches as they are' : `Set ${listed(ex.in.map((q, i) => `${q[1]} to ${r.in[i]}`))}`, said = same || ex.in.length <= 3 ? what : 'Set the switches to match the screen', then = r.clk ? 'Then press S1 once.' : 'Guess the result first.';
    return { say: `${said}. ${then}`, show: `${what}. ${then}` };
  }
  const result = (ex, r) => maker().rowText(ex, { line: 'clk', out: r.out });

  /* ---------- The recordings ---------- */
  /* The words as they are read aloud. */
  const spoken = t => t.replace(/\+5 V/g, 'plus five volts').replace(/\b74(\d{2,3})\b/g, (_, n) => `seventy four ${n === '00' ? 'hundred' : n.length === 3 ? `${n[0]} ${n.slice(1)}` : n[0] === '0' ? `oh ${n[1]}` : n}`)
    .replace(/⊕|\bXOR\b/g, ' ex-or ').replace(/\bXNOR\b/g, 'ex-nor').replace(/\b(NAND|NOR|AND|NOT|OR)\b/g, q => q.toLowerCase()).replace(/([A-Z0-9)])'(?=[A-Z])/g, '$1 bar ').replace(/([A-Z0-9)])'(?![a-z])/g, '$1 bar').replace(/[()]/g, ' ')
    .replace(/ = /g, ' equals ').replace(/ < /g, ' is less than ').replace(/ > /g, ' is greater than ').replace(/\+/g, ' or ').replace(/</g, ' less than ').replace(/>/g, ' greater than ').replace(/=/g, ' equals ').replace(/\b[CB][iIoO]\b/g, q => `${q[0]} ${q[1].toUpperCase()}`).replace(/\bLED\b/g, 'L E D').replace(/\bICs\b/g, 'I Cs').replace(/\bIC\b/g, 'I C').replace(/\bS1\b/g, 'S one').replace(/\bLOAD\b/g, 'load').replace(/\bMODE\b/g, 'mode').replace(/\s+/g, ' ').trim();
  /* The file of a sentence is named after its words, so a changed sentence never plays an old recording. */
  const clip = t => { let h = 0x811c9dc5; for (const c of spoken(t)) h = Math.imul(h ^ c.codePointAt(0), 0x01000193); return `voice/lab/${(h >>> 0).toString(16).padStart(8, '0')}.mp3`; };
  /* Every sentence that can be spoken for one circuit. */
  function script(ex) {
    const st = T.blank(), out = [intro(ex), ...Object.values(SAY)]; let a;
    while ((a = next(ex, st)).k !== 'test') { out.push(step(ex, a).say); apply(st, a); }
    rows(ex).forEach((r, i, all) => out.push(ask(ex, r, i ? all[i - 1].in : null).say, result(ex, r)));
    return out;
  }

  /* ---------- The voice ---------- */
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  let sound = null, turn = 0, end = () => 0;
  const player = () => sound || (sound = new Audio());
  function quiet() { turn++; end(); if (sound && !sound.src.startsWith('data:')) sound.pause(); if (root.speechSynthesis) root.speechSynthesis.cancel(); }
  /* Phones play sound only if the first play comes from a tap, so this is called from the Guided button. */
  function unlock() { const a = player(); a.src = SILENT; a.play().catch(() => 0); }
  async function speak(lines) {
    quiet(); const id = turn;
    for (const t of lines) {
      if (id !== turn) return;
      await new Promise(done => {
        end = done;
        /* No recording, or it cannot be played: the voice of the device. */
        const other = () => { const s = root.speechSynthesis; if (!s || id !== turn) return done(); const u = new SpeechSynthesisUtterance(spoken(t)); u.onend = u.onerror = done; s.speak(u); };
        fetch(clip(t)).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { if (id !== turn) return done(); const a = player(); if (a.src.startsWith('blob:')) URL.revokeObjectURL(a.src); a.src = URL.createObjectURL(b); a.onended = done; return a.play(); }).catch(other);
      });
    }
  }

  /* ---------- The panel beside the kit ---------- */
  function panel(o) {
    const { host, ex, kit, ic, esc } = o, list = rows(ex), book = T.solution(ex).wires; let row = 0, done = false, odd = false, carry = null, last = '', dead = false, muted = o.muted;
    host.innerHTML = `<div class="say guide"><div class="kk-step"><b data-t></b><span data-no></span><button type="button" data-u="again" aria-label="Say it again" title="Say it again">${ic('reset')}</button><button type="button" data-u="voice"></button></div><p data-p aria-live="polite"></p><p class="kk-wire" data-w hidden></p><div class="row" data-r></div></div>`;
    const q = s => host.querySelector(s), matches = r => kit.st.sw.slice(0, ex.in.length).join() === r.in.join();
    const face = () => { const b = q('[data-u=voice]'); b.innerHTML = ic(muted ? 'mute' : 'sound'); b.title = muted ? 'Turn the voice on' : 'Turn the voice off'; b.setAttribute('aria-label', b.title); };
    function now() {
      const a = next(ex, kit.st);
      if (a.k !== 'test') { row = 0; done = odd = false; return Object.assign({ a, help: true }, step(ex, a)); }
      if (odd) return { a, title: 'Try again', say: SAY.odd, show: 'The lights are not what we expect, because a switch or a pulse came out of order.', buttons: [['restart', 'Start the test again']] };
      if (done) return { a, title: 'Finished', say: SAY.done, buttons: [['alone', 'Build it alone'], ['restart', 'Test again']] };
      const r = list[row], ready = !r.clk && matches(r), w = ask(ex, r, row ? list[row - 1].in : null);
      return { a, title: `Test ${row + 1} of ${list.length}`, say: ready ? SAY.look : w.say, show: ready ? SAY.look : w.show, help: !ready, buttons: ready ? [['ok', 'Next']] : [], hint: r.clk ? { clk: true } : null };
    }
    function render() {
      const s = now(), st = kit.st, have = T.nets(st.wires), total = ex.chips.length + book.length + 1 + list.length;
      const made = ex.chips.filter((c, i) => st.chips[i] === c).length + book.filter(([a, b]) => have(a) === have(b)).length + (st.on ? 1 : 0) + (s.a.k === 'test' ? row : 0);
      kit.hint(s.hint || null); kit.focus(o.phone.matches && s.focus || null);
      q('[data-no]').textContent = `${done ? total : Math.min(made + 1, total)} / ${total}`;
      const key = [s.title, s.say, s.show, s.a.i, row, (s.buttons || []).join()].join('|'); if (key === last) return; last = key;
      q('[data-t]').textContent = s.title; q('[data-p]').innerHTML = `${carry ? `<b>${esc(carry)}</b> ` : ''}${esc(s.show || s.say)}`; q('[data-p]').scrollTop = 0;
      q('[data-w]').hidden = !s.detail; q('[data-w]').textContent = s.detail || '';
      q('[data-r]').innerHTML = (s.buttons || []).map(([u, label], i) => `<button type="button" class="btn ${i ? '' : 'main'}" data-u="${u}">${label}</button>`).join('') + (s.help ? `<button type="button" class="btn" data-u="show">${ic('bulb')}Show me</button>` : '');
      if (!muted) speak([carry, s.say].filter(Boolean)); carry = null;
    }
    function pass() {
      const r = list[row]; if (outputs(ex, kit.res).join() !== r.out.join()) { odd = true; return; }
      carry = result(ex, r); if (++row >= list.length) { done = true; o.finished(); kit.cheer(); }
    }
    /* Every change on the kit comes here. */
    function moved(kind) {
      if (dead || kind === 'ck' || kind === 'probe' || kind === 'knob') return;
      if ((kind === 'sw' || kind === 'clk') && !done && !odd && next(ex, kit.st).k === 'test') {
        const r = list[row];
        /* An early pulse spoils a circuit with memory. */
        if (kind === 'clk' && !matches(r)) odd = !!ex.steps; else if (matches(r) && (!r.clk || kind === 'clk')) pass();
      }
      render();
    }
    /* The same circuit, switched off and on, with the switches as they start. */
    function restart() {
      const st = JSON.parse(JSON.stringify(kit.st)); delete st.mem; delete st.out; st.sw = st.sw.map(() => 0); (ex.start || '').split(' ').filter(Boolean).forEach(t => { const [k, v] = t.split('='); st.sw[ex.in.findIndex(x => x[0] === k)] = +v; });
      row = 0; done = odd = false; carry = null; last = ''; kit.build(st);
    }
    function show() {
      const a = next(ex, kit.st);
      if (a.k !== 'test') { const st = apply(JSON.parse(JSON.stringify(kit.st)), a); delete st.mem; delete st.out; return kit.build(st); }
      const r = list[row]; r.in.forEach((v, i) => { if (kit.st.sw[i] !== v) kit.sw(i); }); if (r.clk) kit.clock();
    }
    host.onclick = e => {
      const b = e.target.closest('[data-u]'); if (!b) return; const u = b.dataset.u;
      if (u === 'again') speak([now().say]);
      if (u === 'voice') { muted = !muted; o.setMuted(muted); face(); if (muted) quiet(); else speak([now().say]); }
      if (u === 'show') show(); if (u === 'ok') kit.note(); if (u === 'restart') restart(); if (u === 'alone') o.alone();
    };
    if (root.Kiki && root.Kiki.quiet) root.Kiki.quiet();
    face(); if (!kit.st.wires.length && !kit.st.chips.some(Boolean)) carry = intro(ex); render();
    return { moved, stop() { dead = true; quiet(); } };
  }

  const api = { next, apply, step, rows, outputs, ask, result, intro, spoken, clip, script, panel, unlock, SAY }; root.KGuide = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
