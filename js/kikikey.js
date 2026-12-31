/* The first visit: three pictures that show how to make a free Google key, and one button that takes it back. */
(function (root) {
  'use strict';
  const STUDIO = 'https://aistudio.google.com/apikey', TERMS = 'https://ai.google.dev/gemini-api/terms';
  /* Simple drawings, not screenshots. The button to press is the only thing in colour. */
  const hand = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0v13l3.2-3 2.3 5.2 2.9-1.3-2.3-5h4.400z" fill="#1b1e24" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></g>`, press = (x, y, w, t, h = 22) => `<rect class="kg-glow" x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="${h / 2 + 4}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#1f62c8"/><text x="${x + w / 2}" y="${y + h / 2 + 4.2}" text-anchor="middle" fill="#fff" font-weight="600" font-size="12">${t}</text>`;
  const bar = (x, y, w, c = '#d5dce8', h = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`, text = (x, y, t, s = 12, c = '#13203c') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="600" fill="${c}">${t}</text>`;
  const page = inner => `<svg viewBox="0 0 200 124" aria-hidden="true"><rect x=".75" y=".75" width="198.5" height="122.5" rx="10" fill="#fff" stroke="#c4cddd" stroke-width="1.5"/><path d="M1 18h198" stroke="#dfe5ee"/><circle cx="11" cy="9.5" r="2.5" fill="#c4cddd"/><circle cx="19" cy="9.5" r="2.5" fill="#c4cddd"/><circle cx="27" cy="9.5" r="2.5" fill="#c4cddd"/><rect x="42" y="5" width="116" height="9" rx="4.5" fill="#eef2f8"/>${inner}</svg>`;
  const side = `<path d="M38 18v105" stroke="#dfe5ee"/>${bar(9, 30, 20)}${bar(9, 42, 16)}${bar(9, 54, 20)}${bar(9, 108, 20, '#8d9ab6')}`;
  const PICS = [
    page(`${side}${text(44, 44, 'API Keys', 10.5)}${press(102, 29, 89, 'Create API key')}${[70, 87, 104].map(y => bar(48, y, 60) + bar(118, y, 26) + bar(154, y, 34)).join('')}${hand(172, 46)}`),
    page(`${side}<rect x="1.5" y="18.5" width="197" height="104" fill="#0b1020" opacity=".28"/><rect x="24" y="26" width="152" height="88" rx="10" fill="#fff"/>${text(35, 43, 'Create a new key', 11.5)}<rect x="35" y="50" width="130" height="13" rx="4" fill="none" stroke="#c4cddd"/>${bar(41, 54, 48, '#8d9ab6', 5)}<rect x="35" y="68" width="130" height="13" rx="4" fill="none" stroke="#c4cddd"/>${bar(41, 72, 66, '#8d9ab6', 5)}${press(93, 87, 72, 'Create key', 20)}${hand(150, 101)}`),
    page(`${side}<rect x="1.5" y="18.5" width="197" height="104" fill="#0b1020" opacity=".28"/><rect x="24" y="30" width="152" height="80" rx="10" fill="#fff"/>${text(35, 48, 'Your key', 11.5)}<rect x="35" y="55" width="130" height="16" rx="5" fill="#eef2f8"/>${text(42, 67, 'AQ.Ab8 ••••••••••', 10, '#5b667d')}${press(97, 80, 68, 'Copy key', 21)}${hand(149, 95)}`)
  ];
  const STEPS = [
    ['Open', 'Sign in with Google, then press <b>Create API key</b> at the top right.'],
    ['Create', 'Press <b>Create key</b>. No project in the list? Press <b>Create project</b> first.'],
    ['Copy', 'Press <b>Copy key</b>, come back here and press <b>Paste my key</b>.']
  ];
  /* A key is one long word. Google has two forms of it. */
  const looks = t => { const m = /(?:AIza|AQ\.)[\w.-]{25,250}/.exec(String(t || '')); return m ? m[0] : null; };
  /* Asks Google for the list of models. It costs nothing, and only a working key gets an answer. */
  async function works(key, get) {
    let r; try { r = await (get || fetch)('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key } }); } catch (_) { return 'offline'; }
    return r.ok || r.status === 429 || r.status >= 500 ? 'yes' : 'no';
  }

  /* o: { dlg, me, keep, face, awake(), point(find) } */
  function guide(o) {
    const { dlg, me, keep } = o; let away = me.guide === 'away', done = false, checking = false; const $ = s => dlg.querySelector(s);
    if (dlg.open) dlg.close();
    dlg.className = 'wide kg'; dlg.innerHTML = `<div class="kg-card"><header><span class="kg-face">${o.face}</span><div><h2 id="dlgt">Give Kiki her free AI key</h2><p>3 quick steps, about a minute.</p></div></header>
      <ol class="kg-steps">${STEPS.map(([h, t], i) => `<li><div class="kg-pic">${PICS[i]}<i>${i + 1}</i></div><div><b>${h}</b><p>${t}</p></div></li>`).join('')}</ol>
      <div class="kg-say" role="status" aria-live="polite"></div><input class="kg-box" type="password" autocomplete="off" spellcheck="false" aria-label="Your Google key" placeholder="Paste your key here" hidden>
      <div class="kg-go"><a class="btn" data-g="open" href="${STUDIO}" target="_blank" rel="noopener">Open AI Studio</a><button class="btn" type="button" data-g="paste">Paste my key</button></div>
      <p class="kg-fine">Free, for ages 18+. The key stays in this browser. Google may read your questions. <a href="${TERMS}" target="_blank" rel="noopener">Google’s terms</a> <button type="button" data-g="skip">Skip for now</button></p></div>`;
    const say = (t, bad) => { const s = $('.kg-say'); s.textContent = t; s.classList.toggle('bad', !!bad); }, box = $('.kg-box');
    const turn = () => { $('[data-g=open]').classList.toggle('main', !away); $('[data-g=paste]').classList.toggle('main', away); $('[data-g=open]').textContent = away ? 'Open it again' : 'Open AI Studio'; };
    const show = () => o.point(() => { const b = $(away ? '[data-g=paste]' : '[data-g=open]'); if (!b || !dlg.open) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    async function take(t) {
      if (checking || done) return; const key = looks(t); if (!key) { box.hidden = false; box.value = ''; say(t ? 'That is not a key. Press Copy key in Google AI Studio, then try again.' : 'Paste the key in the box below.', !!t); box.focus(); return; }
      checking = true; say('Checking your key…'); const ok = await works(key); checking = false; if (!dlg.open) return; if (ok === 'no') { box.hidden = false; box.value = ''; return say('Google did not accept this key. Copy it once more, or make a new one.', true); }
      done = true; me.key = key; me.met = true; me.guide = ''; keep(); const c = $('.kg-card'); c.classList.add('yes'); c.innerHTML = `<span class="kg-face">${o.face}</span><h2 id="dlgt">Kiki is awake!</h2><p>${ok === 'offline' ? 'The key is saved. She will use it when you are online.' : 'Ask her anything about digital electronics.'}</p>`; setTimeout(() => { if (dlg.open) dlg.close(); o.awake(); }, 1700);
    }
    dlg.onclick = async e => {
      const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g;
      if (g === 'open') { away = true; me.guide = 'away'; keep(); setTimeout(turn, 400); }
      if (g === 'skip') dlg.close();
      if (g === 'paste') { if (!box.hidden && box.value) return take(box.value); let t = ''; try { t = await navigator.clipboard.readText(); } catch (_) { /* the browser did not allow it: the box is there */ } take(t); }
    };
    box.oninput = () => { if (looks(box.value)) take(box.value); };
    const paste = e => { if (!dlg.open || e.target === box) return; const t = e.clipboardData && e.clipboardData.getData('text'); if (t) { e.preventDefault(); take(t); } }, back = () => { if (!document.hidden && away && !done) { turn(); say('Copied it? Press Paste my key.'); show(); } };
    document.addEventListener('paste', paste); document.addEventListener('visibilitychange', back);
    dlg.onchange = null; dlg.onclose = () => { dlg.onclose = null; document.removeEventListener('paste', paste); document.removeEventListener('visibilitychange', back); if (!done) { me.met = true; me.guide = ''; keep(); } if (o.closed) o.closed(); };
    turn(); dlg.showModal(); if (away) say('Copied it? Press Paste my key.'); setTimeout(show, 700);
  }
  const api = { guide, looks, works, STEPS, STUDIO, TERMS }; root.KikiKey = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
