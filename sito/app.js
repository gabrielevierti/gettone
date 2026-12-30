/* Gettone: navigazione da console (tastiera e controller), palco, negozio, lancio dei giochi.
   Senza JavaScript si naviga e si legge lo stesso. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { su, repo } = document.body.dataset, prova = 'anteprima' in document.body.dataset;
  const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const VOTI = ['', 'Soldi buttati', 'Così così', 'Vale il gettone', 'Un altro giro', 'Svuota le tasche'], GETTONE = $('.marchio .gettone').outerHTML;
  const moneta = (c, s) => `<svg class="moneta" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${esc(c)}"/><circle cx="24" cy="24" r="16.5" fill="#fff" fill-opacity=".2"/><text x="24" y="30.5" text-anchor="middle" font-weight="800" font-size="17" fill="#0b1016">${esc(s)}</text></svg>`;
  const via = (p) => (p === './' ? su || './' : su + p);
  const cifra = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' }), liscio = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /* ---------- l'indice: una riga per gioco, già in ordine di rilevanza. Si scarica solo quando serve ---------- */
  let promessa; const pag = prova ? 'index.html' : '';
  const apriIndice = (d) => d.g.map(([slug, titolo, breve, autore, m, versione, k, f, s, foto, colore, voto, voti, data, bit, nota, segni]) => {
    const [famiglia, nome, sigla, coloreModello] = d.m[m], strumento = d.s[s]?.[1] || '', fonte = d.f[f];
    return { slug, titolo, breve, autore, famiglia, versione: versione || '', sigla, coloreModello, modello: famiglia === 'misti' ? versione || nome : famiglia === 'ignoto' ? (strumento ? `Con ${strumento}` : 'Non detto') : nome + (versione ? ' ' + versione : ''), cat: d.k[k][0], genere: d.k[k][1], fonte, idStrumento: d.s[s]?.[0], strumento, immagine: foto === 1 ? `immagini/${slug}-0.webp` : foto ? foto[0] : '', mini: foto === 1 ? `immagini/${slug}-m.webp` : foto ? foto[1] : '', colore: colore || coloreModello, voto, voti, data: data || '', tel: !!(bit & 1), qui: !!(bit & 2), nota: nota ? `${cifra(nota)} ${nota === 1 ? 'stella' : 'stelle'}` : bit > 3 ? `Vibe Jam ${2024 + (bit >> 2)}` : fonte === 'itch' ? 'itch.io' : '', anno: bit > 3 ? String(2024 + (bit >> 2)) : '', segni: segni || '', pagina: `gioco/${slug}/${pag}` };
  });
  const catalogo = () => (promessa ||= fetch(document.body.dataset.indice).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(apriIndice).catch((e) => { promessa = null; throw e; }));
  const testoDi = (g) => (g.testo ||= liscio([g.titolo, g.breve, g.autore, g.modello, g.genere, g.strumento, g.segni].join(' '))), trova = (l, frase) => { const p = liscio(frase).trim().split(/\s+/).filter(Boolean); return p.length ? l.filter((g) => p.every((x) => testoDi(g).includes(x))) : l; };
  const copertina = (g) => `<span class="cop${g.mini ? '' : ' vuota'}" style="--c:${esc(g.colore)}"${g.fonte === 'casa' ? ` data-vivo="${esc(su)}giochi/${esc(g.slug)}/${pag}?anteprima"` : ''}>${g.mini ? `<img src="${esc(su + g.mini)}" alt="" width="416" height="234" loading="lazy" decoding="async">` : `${moneta(g.coloreModello, g.sigla)}<b>${esc(g.titolo)}</b>`}</span>`;
  const carta = (g) => `<a class="capsula" href="${esc(via(g.pagina))}" data-slug="${esc(g.slug)}">${copertina(g)}<span class="sotto"><b>${esc(g.titolo)}</b><span class="targhetta">${moneta(g.coloreModello, g.sigla)}${esc(g.modello)}</span><span class="extra"><span class="gen">${esc(g.genere)}</span>${g.voti ? `<span class="voto">${GETTONE}${String(g.voto.toFixed(1)).replace('.', ',')}<span class="q">(${g.voti})</span></span>` : g.nota ? `<span class="q">${esc(g.nota)}</span>` : ''}</span></span></a>`;

  /* Migliaia di schede non stanno tutte in pagina: se ne aggiunge un blocco quando si arriva in fondo. */
  function rotolo(griglia) {
    const fondo = griglia.parentElement.querySelector('.altri'), PASSO = 48; let lista = [], fatte = griglia.children.length;
    const altre = () => { if (fatte < lista.length) { griglia.insertAdjacentHTML('beforeend', lista.slice(fatte, fatte + PASSO).map(carta).join('')); fatte = Math.min(lista.length, fatte + PASSO); } fondo.hidden = fatte >= lista.length; };
    new IntersectionObserver((v) => { if (v[0].isIntersecting) { altre(); if (!fondo.hidden) requestAnimationFrame(() => fondo.getBoundingClientRect().top < innerHeight + 900 && altre()); } }, { rootMargin: '900px' }).observe(fondo);
    return { mostra(l, tieni = false) { lista = l; if (!tieni) { griglia.replaceChildren(); fatte = 0; altre(); } else fondo.hidden = fatte >= l.length; } };
  }

  /* ---------- libreria: resta in questo browser ---------- */
  const CHIAVE = 'gettone:libreria';
  const leggi = () => { try { return { salvati: [], giocati: {}, inviate: {}, ...JSON.parse(localStorage.getItem(CHIAVE)) }; } catch { return { salvati: [], giocati: {}, inviate: {} }; } };
  const cambia = (fn) => { const l = leggi(); fn(l); try { localStorage.setItem(CHIAVE, JSON.stringify(l)); } catch {} return l; };
  const tempo = (s) => (s < 60 ? 'meno di un minuto' : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1).replace('.', ',')} ore`);
  const salva = (s) => { const l = cambia((l) => (l.salvati = l.salvati.includes(s) ? l.salvati.filter((x) => x !== s) : [s, ...l.salvati])); mostraSalvati(); return l.salvati.includes(s); };
  const mostraSalvati = () => $$('[data-salva]').forEach((b) => { const si = leggi().salvati.includes(b.dataset.salva); b.setAttribute('aria-pressed', si); $('span', b).textContent = si ? 'Salvato' : 'Salva'; });

  /* ---------- suoni dell'interfaccia (spenti finché non li accendi dal menu) ---------- */
  const leva = $('#suoni'); let ac; try { leva.checked = localStorage.getItem('gettone:suoni') === '1'; } catch {}
  leva.addEventListener('change', () => { try { localStorage.setItem('gettone:suoni', leva.checked ? '1' : '0'); } catch {} suona(660); });
  const suona = (f, d = 0.05) => { if (!leva.checked) return; try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch {} };

  // il browser annulla da solo le dissolvenze fra pagine quando si va di fretta: non è un errore
  for (const n of ['pageswap', 'pagereveal']) addEventListener(n, (e) => { e.viewTransition?.ready?.catch(() => {}); e.viewTransition?.finished?.catch(() => {}); });

  /* ---------- orologio ---------- */
  const ora = $('.ora'), batti = () => (ora.textContent = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })); batti(); setInterval(batti, 15000);

  /* ---------- palco: la tessera scelta si allarga e diventa lo sfondo ---------- */
  const nastro = $('.nastro');
  if (nastro) {
    const sfondo = $('.palco .sfondo'), testo = $('.piedistallo'); let attiva = $('.tessera.attiva');
    const scegli = (t, scorri = true) => {
      if (!t || t === attiva) return; attiva?.classList.remove('attiva'); t.classList.add('attiva'); attiva = t; const g = JSON.parse(t.dataset.g);
      const v = new Image(); v.alt = ''; v.src = su + g.i; v.style.opacity = 0; sfondo.append(v); (v.decode ? v.decode().catch(() => {}) : Promise.resolve()).then(() => { v.style.opacity = 1; const vecchie = $$('img', sfondo).filter((x) => x !== v); setTimeout(() => vecchie.forEach((x) => x.remove()), 650); });
      $('h2', testo).textContent = g.t; $('p', testo).textContent = g.b; $('.gioca', testo).href = g.h; $('.targhetta', testo).innerHTML = moneta(g.x, g.z) + esc(g.m); $('.riga-meta .q', testo).textContent = g.k; document.body.style.setProperty('--c', g.c); suona(420);
      if (scorri) setTimeout(() => nastro.scrollTo({ left: t.offsetLeft - parseFloat(getComputedStyle(nastro).scrollPaddingInlineStart || 16), behavior: fermo ? 'auto' : 'smooth' }), 40);
    };
    const ascolta = (t) => { t.addEventListener('focus', () => scegli(t)); if (mouse) { let k; t.addEventListener('pointerenter', () => (k = setTimeout(() => scegli(t, false), 140))); t.addEventListener('pointerleave', () => clearTimeout(k)); } t.addEventListener('click', (e) => { if (!mouse && t !== attiva) { e.preventDefault(); scegli(t); } }); };
    $$('.tessera').forEach(ascolta);
    if (!mouse) { let k; nastro.addEventListener('scroll', () => { clearTimeout(k); k = setTimeout(() => { const c = nastro.scrollLeft + nastro.clientWidth / 2; scegli($$('.tessera').map((t) => [Math.abs(t.offsetLeft + t.offsetWidth / 2 - c), t]).sort((a, b) => a[0] - b[0])[0]?.[1], false); }, 90); }, { passive: true }); }
    // chi ha già giocato ritrova davanti l'ultima partita, come accendendo una console
    const ultimi = Object.entries(leggi().giocati).filter(([, g]) => g.volte).sort((a, b) => b[1].ultimo - a[1].ultimo).slice(0, 3).map(([s]) => s);
    if (ultimi.length) catalogo().then((l) => { for (const s of ultimi.reverse()) { const g = l.find((x) => x.slug === s && x.immagine); if (!g) continue; let t = $(`.tessera[data-slug="${CSS.escape(s)}"]`); if (!t) { t = document.createElement('a'); t.className = 'tessera'; t.href = via(g.pagina); t.dataset.slug = s; t.setAttribute('aria-label', g.titolo); t.dataset.g = JSON.stringify({ t: g.titolo, b: g.breve, h: via(g.pagina), i: g.immagine, c: g.colore, m: g.modello, k: g.genere, x: g.coloreModello, z: g.sigla }); t.innerHTML = `<img src="${esc(su + g.immagine)}" alt="">`; ascolta(t); } if (!$('em', t)) t.insertAdjacentHTML('beforeend', `<em>${esc(tempo(leggi().giocati[s].secondi))}</em>`); nastro.prepend(t); } scegli($('.tessera')); }).catch(() => {});
  }

  /* ---------- i giochi della casa girano dentro la copertina ---------- */
  if (mouse && !fermo) { let sopra, t, f; document.addEventListener('pointerover', (e) => { const s = e.target.closest?.('.capsula')?.querySelector('.cop[data-vivo]') || null; if (s === sopra) return; clearTimeout(t); f?.remove(); f = null; sopra = s; if (s) t = setTimeout(() => { const q = (f = document.createElement('iframe')); q.src = s.dataset.vivo; q.tabIndex = -1; q.setAttribute('aria-hidden', 'true'); q.addEventListener('load', () => setTimeout(() => q.classList.add('su'), 250)); s.append(q); }, 350); }); }

  /* ---------- negozio ---------- */
  const giostra = $('.giostra');
  if (giostra) {
    $$('[data-scorri]').forEach((b) => b.addEventListener('click', () => { const w = giostra.clientWidth + 16, i = Math.round(giostra.scrollLeft / w) + +b.dataset.scorri, n = giostra.children.length; giostra.scrollTo({ left: ((i + n) % n) * w, behavior: fermo ? 'auto' : 'smooth' }); }));
    $$('.cartello').forEach((g) => { const f = $('.foto', g), prima = f.src; $$('.provini img', g).forEach((i) => i.addEventListener('pointerenter', () => (f.src = i.src))); g.addEventListener('pointerleave', () => (f.src = prima)); });
  }
  const filtri = $('#filtri'); let mucchio = catalogo; // da dove pesca il gettone: nel negozio, fra i giochi filtrati
  if (filtri) {
    const griglia = $('.scaffale .griglia'), q = $('#q'), ordine = $('#ordine'), conto = $('.conto'), niente = $('.niente'), u = new URLSearchParams(location.search), r = rotolo(griglia); let anno = u.get('anno') || '', ultimi = [], intatta = true;
    if (innerWidth <= 1080) $('details', filtri).open = false;
    q.value = u.get('q') || ''; if (u.get('ordine')) ordine.value = u.get('ordine'); $$('input', filtri).forEach((i) => (i.checked = (u.get(i.name) || '').split(',').includes(i.value)));
    const applica = async (scrivi = true) => {
      const s = {}; $$('input:checked', filtri).forEach((i) => (s[i.name] ||= []).push(i.value)); if (!s.fonte?.includes('jam')) anno = '';
      if (scrivi) { const p = new URLSearchParams(); if (q.value) p.set('q', q.value); for (const k in s) p.set(k, s[k].join(',')); if (anno) p.set('anno', anno); if (ordine.value !== 'peso') p.set('ordine', ordine.value); try { history.replaceState(null, '', location.pathname + (p.size ? '?' + p : '')); } catch {} }
      let l; try { l = await catalogo(); } catch { conto.textContent = 'Il catalogo non si è caricato. Ricarica la pagina.'; return; }
      const libero = !Object.keys(s).length && !q.value.trim();
      l = trova(l, q.value).filter((g) => (!s.mod || s.mod.includes(g.famiglia)) && (!s.cat || s.cat.includes(g.cat)) && (!s.fonte || s.fonte.includes(g.fonte) || (g.anno && s.fonte.includes('jam'))) && (!s.strumento || s.strumento.includes(g.idStrumento)) && (!anno || !g.anno || g.anno === anno) && (!s.comodo || s.comodo.every((c) => g[c])));
      const per = { nuovi: (a, b) => b.data.localeCompare(a.data), voto: (a, b) => b.voto - a.voto || b.voti - a.voti, nome: (a, b) => a.titolo.localeCompare(b.titolo, 'it') }[ordine.value]; if (per) l = [...l].sort(per);
      ultimi = l; const tieni = intatta && libero && !per; intatta = tieni; r.mostra(l, tieni); conto.textContent = l.length === 1 ? '1 gioco' : `${cifra(l.length)} giochi`; niente.hidden = l.length > 0; griglia.hidden = !l.length;
    };
    mucchio = async () => { await applica(false); return ultimi; };
    let k; filtri.addEventListener('change', () => applica()); filtri.addEventListener('reset', () => setTimeout(() => { q.value = ''; applica(); })); filtri.addEventListener('submit', (e) => e.preventDefault()); q.addEventListener('input', () => { clearTimeout(k); k = setTimeout(applica, 120); }); ordine.addEventListener('change', () => applica());
    const vista = (v) => { griglia.classList.toggle('elenco', v === 'elenco'); $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.vista === v)); try { localStorage.setItem('gettone:vista', v); } catch {} };
    $$('[data-vista]').forEach((b) => b.addEventListener('click', () => vista(b.dataset.vista))); try { vista(localStorage.getItem('gettone:vista') || 'griglia'); } catch {}
    applica(false); if (u.size) $('.scaffale').scrollIntoView();
  }
  /* le pagine dei modelli usano lo stesso rotolo, con le versioni (o gli strumenti) come linguette */
  const ripiano = $('[data-scaffale]');
  if (ripiano) {
    const r = rotolo($('.griglia', ripiano)), l = catalogo().then((l) => l.filter((g) => g.famiglia === ripiano.dataset.scaffale)), linguette = $('[data-linguette]', ripiano); l.then((x) => r.mostra(x, true)).catch(() => {});
    linguette?.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', linguette).forEach((x) => x.setAttribute('aria-pressed', x === b)); const x = await l.catch(() => null); if (x) r.mostra(b.value ? x.filter((g) => g[linguette.dataset.linguette] === b.value) : x); });
  }
  /* un gettone a caso: più facile che esca un gioco con la copertina, ma può uscire tutto */
  $$('[data-pesca]').forEach((b) => b.addEventListener('click', async () => {
    if (b.disabled) return; b.disabled = true; try { const l = (await mucchio()).filter((g) => g.slug !== b.dataset.uscito), belli = l.filter((g) => g.mini), da = belli.length && Math.random() < 0.85 ? belli : l; if (!da.length) return; const g = da[Math.floor(Math.random() * da.length)], m = b.closest('.pesca')?.querySelector('.macchina'); if (m && !fermo) { m.classList.add('va'); suona(980, 0.12); await new Promise((s) => setTimeout(s, 900)); } location.href = via(g.pagina); } catch { avvisa('Il catalogo non si è caricato. Riprova.'); } finally { b.disabled = false; }
  }));
  addEventListener('pageshow', () => $$('.macchina.va').forEach((m) => m.classList.remove('va')));

  /* ---------- ricerca e menu ---------- */
  const ricerca = $('.ricerca'), campo = $('#cerca'), esiti = $('.esiti'), menu = $('dialog.menu');
  const cerca = async () => {
    const l = trova(await catalogo(), campo.value), inizia = liscio(campo.value.trim()), r = (inizia ? [...l].sort((a, b) => liscio(b.titolo).startsWith(inizia) - liscio(a.titolo).startsWith(inizia)) : l).slice(0, 8);
    esiti.innerHTML = r.length ? r.map((g) => `<a class="esito-riga" href="${esc(via(g.pagina))}">${copertina(g)}<span><b>${esc(g.titolo)}</b><br><small>${esc(g.modello)}, ${esc(g.genere.toLowerCase())}</small></span></a>`).join('') + (l.length > r.length ? `<a class="esito-riga tutti" href="${esc(via(`negozio/${pag}?q=${encodeURIComponent(campo.value.trim())}`))}">Vedi tutti e ${cifra(l.length)} nel negozio</a>` : '') : `<p>Niente con «${esc(campo.value)}». Prova con un modello, per esempio «gemini», o un genere.</p>`;
  };
  const apriRicerca = () => { if (ricerca.open) return; ricerca.showModal(); campo.select(); cerca().catch(() => (esiti.innerHTML = '<p>Il catalogo non si è caricato. Ricarica la pagina e riprova.</p>')); }, apriMenu = () => { if (menu.open) return menu.close(); menu.showModal(); $('a', menu).focus(); suona(330); };
  $$('[data-cerca]').forEach((b) => b.addEventListener('click', apriRicerca)); $$('[data-menu]').forEach((b) => b.addEventListener('click', apriMenu)); campo.addEventListener('input', () => cerca().catch(() => {}));
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const a = $('.esito-riga', esiti); if (a) location.href = a.href; } });
  for (const d of [ricerca, menu]) d.addEventListener('click', (e) => e.target === d && d.close());

  /* ---------- lancio: si inserisce il gettone e parte il gioco ---------- */
  const scheda = $('[data-gioco]'); let lancio = null, chiudi = () => {};
  if (scheda) {
    const slug = scheda.dataset.gioco, tasto = $('[data-gioca]'), mio = $('.dato.mio'); let attivo = false;
    const segna = (fn) => { cambia((l) => fn((l.giocati[slug] ||= { volte: 0, secondi: 0 }))); racconta(); }, conta = () => segna((g) => { g.volte++; g.ultimo = Date.now(); });
    const racconta = () => { const g = leggi().giocati[slug]; if (!g?.volte) return; mio.hidden = false; $('b', mio).textContent = tempo(g.secondi) + (g.record != null ? `, record ${Number(g.record).toLocaleString('it-IT')}${g.unita ? ' ' + g.unita : ''}` : ''); }; racconta();
    const apri = () => {
      if (lancio) return; const { src, fonte, sito } = tasto.dataset; lancio = document.createElement('div'); lancio.className = 'lancio'; lancio.setAttribute('role', 'dialog'); lancio.setAttribute('aria-label', scheda.dataset.titolo);
      lancio.innerHTML = `<div class="cima"><button type="button" class="tasto">Esci</button><b>${esc(scheda.dataset.titolo)}</b>${sito ? `<a href="${esc(sito)}" target="_blank" rel="noopener">Apri sul suo sito</a>` : ''}</div><div class="quadro"><div class="fessura"><div class="macchina">${GETTONE}</div><span>${esc(scheda.dataset.titolo)}</span></div></div>`;
      document.body.append(lancio); suona(980, 0.12); const f = document.createElement('iframe'); f.title = scheda.dataset.titolo; f.allow = 'fullscreen; autoplay; gamepad; accelerometer; gyroscope'; if (fonte !== 'casa') f.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms allow-modals'; f.src = src;
      const inizio = Date.now(); f.addEventListener('load', () => setTimeout(() => { f.classList.add('su'); $('.fessura', lancio || document)?.classList.add('via'); f.focus(); if (fonte !== 'casa' && !attivo) { attivo = true; conta(); } }, fermo ? 0 : Math.max(0, 1050 - (Date.now() - inizio)))); $('.quadro', lancio).append(f); $('button', lancio).addEventListener('click', () => (history.state?.gioco ? history.back() : chiudi())); try { history.pushState({ gioco: 1 }, ''); } catch {}
    };
    chiudi = () => { lancio?.remove(); lancio = null; attivo = false; tasto?.focus({ preventScroll: true }); };
    tasto?.addEventListener('click', apri); addEventListener('popstate', () => lancio && chiudi()); $('[data-uscita]')?.addEventListener('click', conta);
    addEventListener('message', (e) => { const f = lancio && $('iframe', lancio); if (!f || e.source !== f.contentWindow || e.data?.gettone !== 1) return; const m = e.data; if (m.tipo === 'inizio') { attivo = true; conta(); } if (m.tipo === 'punteggio' && Number.isFinite(m.record)) segna((g) => { g.record = m.record; g.unita = String(m.unita || '').slice(0, 20); }); });
    setInterval(() => attivo && lancio && !document.hidden && segna((g) => (g.secondi += 5)), 5000);
    const grande = $('.galleria .foto'); $$('.galleria button').forEach((b) => b.addEventListener('click', () => { grande.src = $('img', b).src; $$('.galleria button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  }

  /* ---------- salva, condividi, copia ---------- */
  mostraSalvati(); $$('[data-salva]').forEach((b) => b.addEventListener('click', () => salva(b.dataset.salva)));
  const breve = (b, t) => { const e = $('span', b) || b, p = e.textContent; e.textContent = t; setTimeout(() => (e.textContent = p), 1800); };
  $$('[data-condividi]').forEach((b) => b.addEventListener('click', async () => { const d = { title: document.title, url: location.href.split('#')[0] }; if (navigator.share && !mouse) { try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(d.url); breve(b, 'Link copiato'); } catch { breve(b, 'Copia l’indirizzo in alto'); } }));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', async () => { const e = $(b.dataset.copia); try { await navigator.clipboard.writeText(e.textContent); breve(b, 'Copiato'); } catch { getSelection().selectAllChildren(e); breve(b, 'Selezionato, ora copialo'); } }));

  /* ---------- recensioni e pubblicazione: moduli di GitHub già compilati ---------- */
  const issue = (modulo, titolo, campi) => `https://github.com/${repo}/issues/new?` + new URLSearchParams({ template: modulo, title: titolo, ...campi }), inProva = 'Questa è l’anteprima del sito: l’invio parte quando Gettone è pubblicato su GitHub.';
  const scrivi = $('[data-recensione]');
  if (scrivi) {
    const { recensione: slug, titolo } = scrivi.dataset, invia = $('[data-invia]', scrivi), detto = $('output', scrivi), avviso = $('.avviso', scrivi), testo = $('textarea', scrivi), dai = () => +$('input:checked', scrivi)?.value || 0, mandata = (q) => { avviso.textContent = q; avviso.hidden = false; };
    const aggiorna = () => { const v = dai(); detto.textContent = VOTI[v]; if (!v) return; invia.removeAttribute('aria-disabled'); if (!prova) invia.href = issue('recensione.yml', `[Recensione] ${titolo}`, { gioco: slug, voto: String(v), testo: testo.value.trim() }); };
    scrivi.addEventListener('input', aggiorna); scrivi.addEventListener('submit', (e) => { e.preventDefault(); invia.click(); }); aggiorna();
    invia.addEventListener('click', (e) => { if (!dai()) { e.preventDefault(); mandata('Scegli prima quanti gettoni.'); $('#voto-3').focus(); return; } if (prova) { e.preventDefault(); mandata(inProva); return; } cambia((l) => (l.inviate[slug] = { voto: dai(), quando: Date.now() })); mandata('Conferma nella scheda di GitHub che si è aperta. Fra un paio di minuti ricarica questa pagina: la recensione sarà qui.'); });
    const i = leggi().inviate[slug]; if (i && !prova && Date.now() - i.quando < 36e5) mandata(`Hai aperto GitHub per dare ${i.voto} gettoni. Se hai confermato, il voto arriva a momenti.`);
  }
  const pubblica = $('#pubblica');
  if (pubblica) pubblica.addEventListener('submit', (e) => {
    e.preventDefault(); const avviso = $('.avviso', pubblica), d = Object.fromEntries([...new FormData(pubblica)].map(([k, v]) => [k, v.trim()]));
    if (!/^https:\/\//i.test(d.url)) { avviso.textContent = 'L’indirizzo deve cominciare con https://'; avviso.hidden = false; $('#p-url').focus(); return; } if (prova) { avviso.textContent = inProva; avviso.hidden = false; return; }
    const u = issue('gioco.yml', `[Gioco] ${d.titolo}`, d); avviso.innerHTML = `Se GitHub non si è aperto, <a href="${esc(u)}" target="_blank" rel="noopener">aprilo da qui</a>. Il modulo è già compilato.`; avviso.hidden = false; window.open(u, '_blank', 'noopener');
  });

  /* ---------- la mia libreria ---------- */
  const mia = $('#libreria');
  if (mia) { const l = leggi(), giocati = Object.entries(l.giocati).filter(([, g]) => g.volte).sort((a, b) => b[1].ultimo - a[1].ultimo); if (giocati.length || l.salvati.length) catalogo().then((giochi) => {
    const per = new Map(giochi.map((g) => [g.slug, g])), carta = (g, nota) => `<a class="capsula" href="${esc(via(g.pagina))}" data-slug="${esc(g.slug)}"><span class="cop${g.immagine ? '' : ' vuota'}" style="--c:${esc(g.colore)}">${g.immagine ? `<img src="${esc(su + g.immagine)}" alt="">` : `<b>${esc(g.titolo)}</b>`}</span><span class="sotto"><b>${esc(g.titolo)}</b><span class="extra">${nota}</span></span></a>`;
    const blocco = (t, x) => (x.length ? `<div><div class="capo"><h2>${t}</h2></div><div class="griglia">${x.join('')}</div></div>` : ''), a = giocati.filter(([s]) => per.has(s)).map(([s, g]) => carta(per.get(s), `<span>${tempo(g.secondi)}</span>${g.record != null ? `<span>Record: ${Number(g.record).toLocaleString('it-IT')} ${esc(g.unita)}</span>` : ''}`)), b = l.salvati.filter((s) => per.has(s)).map((s) => carta(per.get(s), esc(per.get(s).modello)));
    if (a.length || b.length) { mia.className = 'quaderno'; mia.innerHTML = blocco('Giocati di recente', a) + blocco('Salvati', b); }
  }).catch(() => {}); }

  /* ---------- navigazione da console ----------
     Le frecce e la croce del controller spostano il fuoco all'elemento più vicino in quella direzione. */
  const FUOCO = 'a[href],button:not([disabled]),input,select,textarea,summary';
  const strato = () => $('dialog[open]') || (lancio ? null : document.body);
  const muovi = (dx, dy) => {
    const r = strato(); if (!r) return; const ora = document.activeElement, dentro = ora && ora !== document.body && r.contains(ora);
    const visibili = $$(FUOCO, r).filter((e) => e.tabIndex >= 0 && e !== ora && e.checkVisibility?.({ visibilityProperty: true }) !== false && e.offsetWidth && !(r === document.body && e.closest('dialog,.aiuti,.salta')));
    if (!dentro) { (visibili.find((e) => e.closest('main') && e.getBoundingClientRect().top >= 0) || visibili[0])?.focus(); return; }
    const a = ora.getBoundingClientRect(), fissoOra = !!ora.closest('.barra'); let m = null, best = 1e9;
    for (const e of visibili) {
      const b = e.getBoundingClientRect(), avanti = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom, centro = dx ? (b.left + b.right - a.left - a.right) * dx : (b.top + b.bottom - a.top - a.bottom) * dy; if (centro <= 4 || avanti < -Math.min(dx ? b.width : b.height, dx ? a.width : a.height) * 0.5) continue;
      const lato = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), sfasa = dx ? Math.abs(b.top + b.bottom - a.top - a.bottom) / 2 : Math.abs(b.left - a.left); if (dx && lato > 0) continue; // a destra e a sinistra si resta sulla riga
      const p = Math.max(0, avanti) + lato * 2.5 + sfasa * 0.35 + (!fissoOra && e.closest('.barra') ? 4000 : 0); if (p < best) { best = p; m = e; }
    }
    if (m) { m.focus({ preventScroll: true }); m.scrollIntoView({ block: m.closest('.barra') ? 'nearest' : 'center', inline: 'nearest', behavior: fermo ? 'auto' : 'smooth' }); suona(420); }
  };
  const schede = (d) => { const l = $$('.voci a'), i = l.findIndex((a) => a.hasAttribute('aria-current')); location.href = l[(Math.max(0, i) + d + l.length) % l.length].href; };
  const indietro = () => { const d = $('dialog[open]'); if (d) return d.close(); if (lancio) return history.state?.gioco ? history.back() : chiudi(); if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back(); else if (!document.body.classList.contains('casa')) location.href = $('.marchio').href; };
  const salvaQui = () => { const s = document.activeElement?.closest('[data-slug]')?.dataset.slug || scheda?.dataset.gioco || $('.tessera.attiva')?.dataset.slug; if (s) avvisa(salva(s) ? 'Salvato in libreria' : 'Tolto dalla libreria'); };
  let nota; const avvisa = (t) => { nota?.remove(); nota = document.createElement('div'); nota.className = 'avviso'; nota.setAttribute('role', 'status'); nota.style.cssText = 'position:fixed;z-index:210;right:20px;bottom:64px'; nota.textContent = t; document.body.append(nota); setTimeout(() => nota?.remove(), 1800); };
  $$('[data-spalla]').forEach((k) => k.addEventListener('click', () => schede(+k.dataset.spalla)));

  const aiuti = $('.aiuti'); let modo = ''; const TASTI = { tastiera: [['↵', 'Apri'], ['Esc', 'Indietro'], ['S', 'Salva'], ['/', 'Cerca']], pad: [['A', 'Apri'], ['B', 'Indietro'], ['X', 'Salva'], ['Y', 'Cerca']] };
  const usa = (m) => { if (m === modo) return; modo = m; document.body.classList.toggle('pad', m === 'pad'); aiuti.lastElementChild.innerHTML = TASTI[m].map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''); $('[data-tasto=menu]', aiuti).textContent = m === 'pad' ? '≡' : 'M'; const s = $$('.spalla'); s[0].textContent = m === 'pad' ? 'L1' : 'Q'; s[1].textContent = m === 'pad' ? 'R1' : 'E'; }; usa('tastiera');
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || lancio) return; const t = document.activeElement, scrive = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/checkbox|radio/.test(t.type), f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (f) { if (scrive && (dentroTesto(t, f) || t.tagName === 'SELECT')) return; if (t?.type === 'radio' && f[0]) return; e.preventDefault(); usa('tastiera'); return muovi(...f); }
    if (scrive) return; const k = e.key.toLowerCase();
    if (k === '/') { e.preventDefault(); apriRicerca(); } else if (k === 'm') apriMenu(); else if (k === 's') salvaQui(); else if (k === 'q') schede(-1); else if (k === 'e') schede(1); else if (k === 'escape' && !$('dialog[open]')) indietro();
  });
  const dentroTesto = (t, [dx, dy]) => (t.tagName === 'TEXTAREA' ? true : dx ? true : false);

  /* controller: croce o leva sinistra, A, B, X, Y, L1/R1, Menu */
  let giro = 0; const prima = {}; const TENUTO = { su: [0, -1], giu: [0, 1], sx: [-1, 0], dx: [1, 0] };
  const leggiPad = () => {
    giro = requestAnimationFrame(leggiPad); const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p || document.hidden) return; const b = (i) => !!p.buttons[i]?.pressed, [x = 0, y = 0] = p.axes, ora = performance.now();
    if (lancio) { const e = b(8) && b(9); if (e && !prima.esci) indietro(); prima.esci = e; return; } // dentro un gioco il controller è del gioco: Select + Start per uscire
    const st = { su: b(12) || y < -0.6, giu: b(13) || y > 0.6, sx: b(14) || x < -0.6, dx: b(15) || x > 0.6, a: b(0), b: b(1), x: b(2), y: b(3), l: b(4), r: b(5), m: b(9) };
    for (const k in st) { const era = prima[k]; if (st[k]) { if (!era || (TENUTO[k] && ora > era)) { usa('pad'); prima[k] = era ? ora + 110 : ora + 380; if (TENUTO[k]) muovi(...TENUTO[k]); else ({ a: () => { const t = document.activeElement; t && t !== document.body ? t.click() : muovi(0, 1); }, b: indietro, x: salvaQui, y: apriRicerca, l: () => schede(-1), r: () => schede(1), m: apriMenu })[k](); } } else prima[k] = 0; }
  };
  addEventListener('gamepadconnected', () => { usa('pad'); if (!giro) leggiPad(); }); if ([...(navigator.getGamepads?.() || [])].some(Boolean)) leggiPad();
})();
