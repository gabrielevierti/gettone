/* Kit di Gettone: il minimo comune per fare un gioco in un solo file.
 *
 *   const K = Kit({ titolo: 'Marea', testo: 'Tieni premuto per tuffarti', colori: {...} });
 *   K.gioco({ inizia() {}, passo(dt) {}, disegna(c) {} });
 *
 * Quando K.bot è vero il gioco deve giocare da solo: succede dietro la schermata
 * del titolo e nell'anteprima dal vivo dello store (?anteprima).
 */
(() => {
  const qui = new URL('.', document.currentScript.src).href;
  const anteprima = new URLSearchParams(location.search).has('anteprima');
  const css = `
@font-face{font-family:Bagel;src:url(${qui}bagel.woff2) format('woff2')}
@font-face{font-family:Onest;font-weight:100 900;src:url(${qui}onest.woff2) format('woff2')}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;background:var(--fondo);color:var(--testo);font:500 16px/1.45 Onest,system-ui,sans-serif;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
canvas.k{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
.k-hud{position:fixed;inset:max(12px,env(safe-area-inset-top)) 14px auto;display:flex;gap:12px;align-items:flex-start;pointer-events:none;font:400 clamp(20px,4.6vmin,32px)/1.1 Bagel,sans-serif}
.k-hud>:nth-child(2){margin-left:auto;text-align:right}.k-hud small{display:block;font:600 13px/1.3 Onest,sans-serif;opacity:.8}
.k-hud button{pointer-events:auto}
.k-ico{width:44px;height:44px;margin:-8px -8px 0 0;border:0;background:none;color:inherit;padding:10px;cursor:pointer;border-radius:50%}
.k-ico svg{display:block;width:24px;height:24px}
.k-sotto{position:fixed;inset:auto 14px max(12px,env(safe-area-inset-bottom));display:flex;gap:8px;justify-content:center;pointer-events:none}
.k-b{pointer-events:auto;min-height:44px;padding:9px 20px 11px;border:0;border-radius:22px;background:var(--tasto);color:var(--tastoTesto);font:400 20px/1.2 Bagel,sans-serif;cursor:pointer;touch-action:manipulation}
.k-b:active{transform:scale(.96)}.k-b.k-q{font:600 15px/1.2 Onest,sans-serif;background:color-mix(in srgb,var(--fondo) 72%,transparent);color:var(--testo);padding:9px 16px}
:focus-visible{outline:3px solid var(--testo);outline-offset:3px}
.k-velo{position:fixed;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;gap:14px;padding:20px;overflow:auto;
  background:radial-gradient(ellipse at center,color-mix(in srgb,var(--fondo) 86%,transparent) 12%,color-mix(in srgb,var(--fondo) 22%,transparent) 78%)}
.k-velo h1,.k-velo h2{font:400 clamp(40px,13vmin,104px)/.95 Bagel,sans-serif;text-wrap:balance}
.k-velo h2{font-size:clamp(30px,8vmin,60px)}
.k-velo p{max-width:34em;font-size:clamp(15px,2.6vmin,19px);text-wrap:balance}
.k-velo .k-num{font:400 clamp(56px,18vmin,140px)/.9 Bagel,sans-serif}
.k-velo .k-b{font-size:24px;padding:11px 30px 14px;border-radius:30px;margin-top:4px}
.k-scelte{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.k-scelte button{width:200px;min-height:92px;border:0;border-radius:20px;padding:14px;text-align:left;background:var(--tasto);color:var(--tastoTesto);font:500 14px/1.35 Onest,sans-serif;cursor:pointer}
.k-scelte b{display:block;font:400 21px/1.15 Bagel,sans-serif;margin-bottom:4px}
[hidden]{display:none!important}`;
  const SU = '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const GIU = '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="m17 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const ricorda = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  window.Kit = (o) => {
    const id = o.id || location.pathname.split('/').filter(Boolean).filter((s) => !s.endsWith('.html')).pop() || 'gioco';
    const col = { fondo: '#10333a', testo: '#fff', tasto: '#fff', tastoTesto: '#10333a', ...o.colori };
    for (const k in col) document.documentElement.style.setProperty('--' + k, col[k]);
    document.head.append(el('style', '', css));
    document.title = o.titolo;

    const tela = el('canvas', 'k'), c = tela.getContext('2d');
    const hud = el('div', 'k-hud', '<div></div><div></div>'), sotto = el('div', 'k-sotto'), velo = el('div', 'k-velo');
    document.body.append(tela, hud, sotto, velo);
    const dice = (tipo, extra) => { if (parent !== window) parent.postMessage({ gettone: 1, id, tipo, ...extra }, '*'); };

    const K = {
      id, c, anteprima, bot: true, stato: 'titolo', W: 0, H: 0, t: 0, muto: ricorda('gettone:muto') || false,
      punta: { x: 0, y: 0, giu: false }, tasti: new Set(), su: {},
      ricorda: (k, v) => ricorda(`gettone:${id}:${k}`, v),
      get record() { return K.ricorda('record') || 0; },
    };
    let G = {}, ultimo = 0;

    const misura = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      K.W = innerWidth; K.H = innerHeight; tela.width = K.W * d; tela.height = K.H * d; c.setTransform(d, 0, 0, d, 0, 0); K.dpr = d;
      G.misura?.();
    };
    addEventListener('resize', misura);

    /* ---- comandi ---- */
    const ev = (nome, e) => {
      const p = { x: e.clientX, y: e.clientY };
      Object.assign(K.punta, p);
      if (nome === 'giu') { K.punta.giu = true; try { tela.setPointerCapture(e.pointerId); } catch {} }
      if (nome === 'su') K.punta.giu = false;
      if (K.stato === 'gioco') K.su[nome]?.(p.x, p.y, e.pointerId);
    };
    tela.addEventListener('pointerdown', (e) => { e.preventDefault(); ev('giu', e); });
    tela.addEventListener('pointermove', (e) => ev('muovi', e));
    for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, (e) => ev('su', e));
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => {
      if (/^(Arrow|\s$)/.test(e.key)) { if (!e.target.closest?.('button') || e.key !== ' ') e.preventDefault(); }
      if (e.repeat || K.stato !== 'gioco') return;
      K.tasti.add(e.key.toLowerCase()); K.su.tasto?.(e.key.toLowerCase());
    });
    addEventListener('keyup', (e) => { K.tasti.delete(e.key.toLowerCase()); if (K.stato === 'gioco') K.su.tastoSu?.(e.key.toLowerCase()); });
    addEventListener('blur', () => { K.tasti.clear(); K.punta.giu = false; });

    /* ---- suono ---- */
    let ac, vol;
    const audio = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); vol = ac.createGain(); vol.connect(ac.destination); K.ac = ac; } vol.gain.value = K.muto ? 0 : 1; if (ac.state === 'suspended') ac.resume(); };
    K.nota = (f, dur = 0.15, tipo = 'sine', v = 0.15, quando = 0, fino = 0) => {
      if (!ac || K.bot || K.muto) return;
      const t = ac.currentTime + Math.max(0, quando), os = ac.createOscillator(), g = ac.createGain();
      os.type = tipo; os.frequency.setValueAtTime(f, t); if (fino) os.frequency.exponentialRampToValueAtTime(fino, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      os.connect(g).connect(vol); os.start(t); os.stop(t + dur + 0.02);
    };
    let rumoreBuf;
    K.soffio = (dur = 0.2, freq = 1200, v = 0.15, quando = 0) => {
      if (!ac || K.bot || K.muto) return;
      if (!rumoreBuf) { rumoreBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rumoreBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ac.currentTime + quando, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = rumoreBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(vol); s.start(t); s.stop(t + dur);
    };

    /* ---- schermate ---- */
    K.hud = (a = '', b = '') => { if (K.bot) return; if (hud.children[0].innerHTML !== a) hud.children[0].innerHTML = a; if (hud.children[1].innerHTML !== b) hud.children[1].innerHTML = b; };
    K.bottone = (testo, fn) => { const b = el('button', 'k-b k-q'); b.textContent = testo; b.onclick = () => { fn(); b.blur(); }; sotto.append(b); return b; };
    const mutoB = el('button', 'k-ico'); mutoB.type = 'button';
    const segna = () => { mutoB.innerHTML = `<svg viewBox="0 0 24 24">${K.muto ? GIU : SU}</svg>`; mutoB.setAttribute('aria-label', K.muto ? 'Attiva il suono' : 'Togli il suono'); };
    mutoB.onclick = () => { K.muto = !K.muto; ricorda('gettone:muto', K.muto); segna(); if (vol) vol.gain.value = K.muto ? 0 : 1; mutoB.blur(); };
    segna(); hud.append(mutoB);

    const schermo = (html, tasto, fn) => {
      velo.innerHTML = html; velo.hidden = false;
      if (tasto) { const b = el('button', 'k-b'); b.textContent = tasto; b.onclick = fn; velo.append(b); if (document.hasFocus()) b.focus({ preventScroll: true }); }
    };
    K.via = () => {
      audio(); velo.hidden = true; sotto.hidden = false; hud.hidden = false; K.bot = false; K.stato = 'gioco'; K.t = 0; K.tasti.clear(); K.punta.giu = false;
      G.inizia?.(); dice('inizio'); tela.focus?.();
    };
    K.fine = (punti, { frase = '', unita = '', meno = false, tasto = 'Ancora una' } = {}) => {
      if (K.bot) { G.inizia?.(); return; }
      if (K.stato === 'fine') return;
      K.stato = 'fine';
      const prima = K.ricorda('record'), meglio = prima == null || (meno ? punti < prima : punti > prima);
      if (meglio) K.ricorda('record', punti);
      dice('punteggio', { valore: punti, record: meglio ? punti : prima, unita });
      setTimeout(() => schermo(`<h2>${frase}</h2><div class="k-num">${punti.toLocaleString('it-IT')}${unita ? `<span style="font-size:.4em"> ${unita}</span>` : ''}</div><p>${meglio && prima != null ? 'È il tuo nuovo record.' : prima != null ? `Il tuo record è ${prima.toLocaleString('it-IT')}${unita ? ' ' + unita : ''}.` : 'Primo punteggio salvato.'}</p>`, tasto, K.via), 450);
    };
    K.scelta = (titolo, voci, poi) => {
      K.stato = 'scelta'; schermo(`<h2>${titolo}</h2><div class="k-scelte"></div>`);
      voci.forEach((v, i) => { const b = el('button', '', `<b>${v.nome}</b>${v.testo}`); b.onclick = () => { velo.hidden = true; K.stato = 'gioco'; poi(v, i); }; velo.querySelector('.k-scelte').append(b); if (!i) b.focus({ preventScroll: true }); });
    };

    /* ---- giro ---- */
    const giro = (ora) => {
      requestAnimationFrame(giro);
      const dt = Math.min((ora - ultimo) / 1000, 1 / 24); ultimo = ora;
      if (K.stato === 'gioco' || K.bot) { K.t += dt; G.passo?.(dt); }
      G.disegna?.(c, dt);
    };
    K.gioco = (g) => {
      G = g; misura(); G.inizia?.();
      if (anteprima) { velo.hidden = hud.hidden = sotto.hidden = true; }
      else { sotto.hidden = true; hud.children[0].innerHTML = hud.children[1].innerHTML = ''; schermo(`<h1>${o.titolo}</h1><p>${o.testo}</p>`, o.tasto || 'Gioca', K.via); }
      dice('pronto'); requestAnimationFrame((t) => { ultimo = t; giro(t); });
      return K;
    };
    return K;
  };

  /* ---- attrezzi ---- */
  Object.assign(Kit, {
    tra: (a, b, k) => a + (b - a) * k,
    limita: (v, a, b) => Math.max(a, Math.min(b, v)),
    caso: (seme) => () => { seme |= 0; seme = (seme + 0x6d2b79f5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    mischia: (a, b, k) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, k)))).join(',')})`; },
  });
})();
