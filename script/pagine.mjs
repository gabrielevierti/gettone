// I modelli delle pagine. Ogni funzione riceve i dati e restituisce HTML.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const VOTI = ['', 'Soldi buttati', 'Così così', 'Vale il gettone', 'Un altro giro', 'Svuota le tasche'];
export const minuti = (d) => (!d ? '' : d >= 60 ? 'Più di un’ora' : d === 1 ? '1 minuto' : `${d} minuti`);
const giorno = (d) => new Date(d + (d.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
const num = (n) => n.toFixed(1).replace('.', ','), cifra = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' }), n1 = (n, a, b) => `${cifra(n)} ${n === 1 ? a : b}`;
const COMANDI = { tocco: 'Tocco', tastiera: 'Tastiera', mouse: 'Mouse', gamepad: 'Controller' };
const PROVE = { descrizione: 'Lo scrive l’autore nella descrizione', readme: 'Lo scrive l’autore nel README', argomenti: 'Dagli argomenti scelti dall’autore', 'firma nei commit': 'Dalla firma del modello nei commit', 'file nella repo': 'Dai file lasciati nella repo', autore: 'Lo dice chi l’ha pubblicato', pagina: 'Lo scrive l’autore nella pagina del gioco', annuncio: 'Lo scrive l’autore su Hacker News', strumento: 'Dallo strumento usato, che ha solo quel modello', indirizzo: 'Dal sito che lo ospita' };
const PROFILI = { hn: (a) => `https://news.ycombinator.com/user?id=${a}`, jam: (a) => `https://x.com/${a}`, itch: (a) => `https://${a}.itch.io/`, hf: (a) => `https://huggingface.co/${a}` };
export const FONTI = { jam: ['Vibe Jam', 'La gara dei giochi scritti quasi per intero dall’AI'], itch: ['itch.io', 'L’autore dichiara codice fatto con l’AI'], github: ['GitHub', ''], hf: ['Hugging Face', ''], hn: ['Hacker News', ''], esterno: ['Proposti dagli autori', ''], casa: ['Fatti per Gettone', ''] };
const fonteDi = (g) => (g.fonte === 'casa' || g.fonte === 'esterno' ? g.fonte : g.da || 'github');
/* Un numero fra 0 e 1 che cambia ogni giorno: a parità di merito non si vedono sempre gli stessi. */
const oggi = new Date().toISOString().slice(0, 10), dado = (s) => { let h = 2166136261; for (const c of s + oggi) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const PRIMI = 48; // schede scritte nella pagina: le altre arrivano dall'indice mentre si scorre

/* ---------------- disegni ---------------- */
export const gettone = (cls = '') => `<svg class="gettone ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#ffc94a"/><circle cx="24" cy="24" r="21" fill="none" stroke="#8a5a0a" stroke-opacity=".45" stroke-width="2" stroke-dasharray="2.2 2.2"/><circle cx="24" cy="24" r="16.500" fill="#ffd976"/><rect x="21" y="10" width="6" height="28" rx="3" fill="#7a4e08"/></svg>`;
export const moneta = (m, cls = '') => `<svg class="moneta ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${m.colore}"/><circle cx="24" cy="24" r="21" fill="none" stroke="#0b1016" stroke-opacity=".4" stroke-width="2" stroke-dasharray="2.200 2.200"/><circle cx="24" cy="24" r="16.500" fill="#fff" fill-opacity=".2" stroke="#0b1016" stroke-opacity=".22"/><text x="24" y="30.500" text-anchor="middle" font-family="Onest,system-ui,sans-serif" font-weight="800" font-size="17" fill="#0b1016">${m.sigla}</text></svg>`;
const I = {
  home: '<path d="M3 11.500 12 4l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', negozio: '<path d="M4 4h16l1.500 6a3 3 0 0 1-2 2.800V20a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-7.200a3 3 0 0 1-2-2.800zm4 10v4h8v-4z" fill-rule="evenodd"/>', modelli: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-1.500 4.500h3v9h-3z" fill-rule="evenodd"/>', libreria: '<path d="M4 4h4v16H4zm6 0h4v16h-4zm6.200.6 3.800-1 3.900 15.300-3.900 1z" transform="translate(-1.500)"/>', classifica: '<path d="M9.500 4h5v16h-5zM3 10h5v10H3zm13 3h5v7h-5z"/>', pubblica: '<path d="M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z"/>',
  cerca: '<path d="M10.500 3a7.500 7.500 0 0 1 6 12l4.300 4.300-1.900 1.900-4.300-4.300a7.500 7.500 0 1 1-4.100-13.900zm0 2.700a4.800 4.800 0 1 0 0 9.600 4.800 4.800 0 0 0 0-9.600z" fill-rule="evenodd"/>', menu: '<path d="M3 5.500h18v2.600H3zm0 5.200h18v2.600H3zm0 5.200h18v2.600H3z"/>', gioca: '<path d="M6 3.500v17l15-8.500z"/>', salva: '<path d="M6 3h12v18l-6-4.500L6 21z"/>', manda: '<path d="M13 3h8v8l-3-3-7 7-2-2 7-7zM4 6h6v2.500H6.500v9h9V14H18v6H4z"/>', stella: '<path d="m12 2.500 2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/>', griglia: '<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/>', elenco: '<path d="M3 4h5v4H3zm7 .7h11v2.600H10zM3 10h5v4H3zm7 .7h11v2.600H10zM3 16h5v4H3zm7 .7h11v2.600H10z"/>', freccia: '<path d="m8.500 4 8 8-8 8-2-2 6-6-6-6z"/>',
};
export const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const VOCI = [['home', 'Home', ''], ['negozio', 'Negozio', 'negozio/'], ['modelli', 'Modelli', 'modelli/'], ['libreria', 'Libreria', 'libreria/'], ['classifica', 'Classifica', 'classifica/']];

export function crea({ config: c, anteprima, versione, impronta = versione, giochi, radarAggiornato }) {
  const [padrone, nomeRepo] = c.repo.split('/');
  const sito = c.dominio ? `https://${c.dominio}/` : nomeRepo.toLowerCase() === `${padrone.toLowerCase()}.github.io` ? `https://${nomeRepo.toLowerCase()}/` : `https://${padrone.toLowerCase()}.github.io/${nomeRepo}/`;
  const gh = `https://github.com/${c.repo}`;
  // Collegamenti sempre relativi: il sito funziona in qualunque sottocartella.
  const via = (su, p) => su + p + (anteprima && (p === '' || p.endsWith('/')) ? 'index.html' : '') || './';
  const v = anteprima ? '' : `?v=${versione}`;
  const per = (id) => giochi.filter((g) => g.modello.famiglia === id);
  const vivi = c.modelli.map((m) => ({ ...m, l: per(m.id) })).filter((m) => m.l.length).sort((a, b) => (a.id === 'ignoto') - (b.id === 'ignoto') || b.l.length - a.l.length);
  const generi = c.categorie.map((k) => ({ ...k, n: giochi.filter((g) => g.categoria === k.id).length })).filter((k) => k.n);
  const daWeb = giochi.filter((g) => g.fonte !== 'casa');
  // «importanza» = voti di qui, poi quanto è seguito dove l'abbiamo trovato, poi un po' di sorte che cambia ogni giorno
  for (const g of giochi) g.peso = (g.voti.n ? g.voti.peso * 3 : 0) + (g.pregio ?? Math.log2(1 + (g.stelle ?? g.punti ?? 0))) + (g.immagini?.length ? 2 : 0) + (g.modello.famiglia === 'ignoto' ? 0 : 1) + (g.fonte === 'casa' ? 1 : 0) + dado(g.slug) * 1.6;
  const peso = (g) => g.peso, perPeso = [...giochi].sort((a, b) => b.peso - a.peso), fonti = Object.entries(FONTI).map(([id, [nome]]) => ({ id, nome, n: giochi.filter((g) => fonteDi(g) === id || (id === 'jam' && g.jam)).length })).filter((f) => f.n);
  const strumenti = [...giochi.reduce((m, g) => (g.strumento ? m.set(g.strumento, (m.get(g.strumento) || 0) + 1) : m), new Map())].map(([nome, n]) => ({ id: nome.toLowerCase().replace(/[^a-z0-9]+/g, '-'), nome, n })).sort((a, b) => b.n - a.n);

  const nomeModello = (g) => (g.modello.famiglia === 'misti' ? g.modello.versione || g.mod.nome : g.modello.famiglia === 'ignoto' ? (g.strumento ? `Con ${g.strumento}` : 'Non detto') : `${g.mod.nome}${g.modello.versione ? ' ' + g.modello.versione : ''}`);
  const targhetta = (g) => `<span class="targhetta">${moneta(g.mod)}${esc(nomeModello(g))}</span>`;
  const voto = (g) => (g.voti.n ? `<span class="voto">${gettone()}${num(g.voti.media)}<span class="q">(${g.voti.n})</span></span>` : '');
  const src = (g, su) => (g.fonte === 'casa' ? via(su, `giochi/${g.slug}/`) : g.url);
  const cop = (g, su, { vivo = true, subito = false } = {}) => `<span class="cop${g.immagini.length ? '' : ' vuota'}" style="--c:${g.colore}"${vivo && g.fonte === 'casa' ? ` data-vivo="${src(g, su)}?anteprima"` : ''}>${g.immagini.length ? `<img src="${su}${g.mini || g.immagini[0]}" alt="" width="416" height="234"${subito ? '' : ' loading="lazy"'} decoding="async">` : `${moneta(g.mod)}<b>${esc(g.titolo)}</b>`}</span>`;
  const nota = (g) => voto(g) || (g.stelle ? `<span class="q">${n1(g.stelle, 'stella', 'stelle')}</span>` : g.jam ? `<span class="q">Vibe Jam ${g.jam}</span>` : g.da === 'itch' ? '<span class="q">itch.io</span>' : '');
  const capsula = (g, su) => `<a class="capsula" href="${via(su, `gioco/${g.slug}/`)}" data-slug="${g.slug}">${cop(g, su)}<span class="sotto"><b>${esc(g.titolo)}</b>${targhetta(g)}<span class="extra"><span class="gen">${g.cat.nome}</span>${nota(g)}</span></span></a>`;
  const griglia = (l, su, cls = '') => `<div class="griglia ${cls}">${l.map((g) => capsula(g, su)).join('')}</div>`;
  const fila = (titolo, l, su, link = '') => (l.length ? `<section class="fila-giochi"><div class="largo capo"><h2>${titolo}</h2>${link}</div><div class="striscia">${l.map((g) => capsula(g, su)).join('')}</div></section>` : '');
  const vuoto = (titolo, testo, azione = '') => `<div class="vuoto">${gettone()}<h2>${titolo}</h2><p>${testo}</p>${azione}</div>`;
  const metaDi = (g) => [g.cat.nome, g.giocatori === '1-2' ? 'Uno o due' : /\+/.test(g.giocatori || '') ? 'In compagnia' : '', minuti(g.durata)].filter(Boolean).join(', ');
  const scena = (g, su) => JSON.stringify({ t: g.titolo, b: g.breve, h: via(su, `gioco/${g.slug}/`), i: g.immagini[0] || '', c: g.colore, m: nomeModello(g), f: g.modello.famiglia, k: metaDi(g), z: g.mod.sigla, x: g.mod.colore });

  function pagina({ su = '', titolo, descrizione = c.descrizione, voce = '', corpo, immagine, classe = '', tinta = '', url = '', testa = '' }) {
    return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titolo ? `${titolo} | ${c.nome}` : `${c.nome}, i giochi fatti con l’AI divisi per modello`)}</title>${anteprima && !su ? `\n<meta name="claude:search" content="Gettone, uno store in stile console di giochi per browser fatti con l’AI, divisi per modello (Claude, GPT, Gemini, Grok, DeepSeek). Home a capsule, negozio con filtri, pagine per modello, libreria, classifica e recensioni. Scuro, si naviga anche con il controller. In italiano.">` : ''}
<meta name="description" content="${esc(descrizione)}">
<meta name="theme-color" content="#0e141b">
<meta property="og:site_name" content="${c.nome}"><meta property="og:title" content="${esc(titolo || c.nome)}"><meta property="og:description" content="${esc(descrizione)}"><meta property="og:type" content="website"><meta property="og:url" content="${sito}${url}"><meta property="og:image" content="${sito}${immagine || 'risorse/condividi.jpg'}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${sito}${url}"><link rel="icon" href="${su}risorse/icona.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${su}risorse/icona-180.png"><link rel="manifest" href="${su}app.webmanifest"><link rel="alternate" type="application/rss+xml" title="Nuovi giochi su ${c.nome}" href="${su}feed.xml">
<link rel="preload" href="${su}risorse/font/onest.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${su}risorse/stile.css${v}">
${testa}</head>
<body class="${classe}" data-su="${su}" data-repo="${esc(c.repo)}" data-indice="${su}indice.json${anteprima ? '' : `?v=${impronta}`}"${anteprima ? ' data-anteprima' : ''}${tinta ? ` style="--c:${tinta}"` : ''}>
<a class="salta" href="#contenuto">Vai al contenuto</a>
<header class="barra">
  <button class="tondo" type="button" data-menu aria-label="Apri il menu">${ico('menu')}</button>
  <a class="marchio" href="${via(su, '')}" aria-label="${c.nome}, pagina iniziale">${gettone()}<span>gettone</span></a>
  <nav class="voci" aria-label="Sezioni"><kbd class="spalla" data-spalla="-1">Q</kbd>${VOCI.map(([id, n, p]) => `<a href="${via(su, p)}"${voce === id ? ' aria-current="page"' : ''}>${ico(id)}<span>${n}</span></a>`).join('')}<kbd class="spalla" data-spalla="1">E</kbd></nav>
  <button class="cerca" type="button" data-cerca aria-label="Cerca un gioco">${ico('cerca')}<span>Cerca</span></button><time class="ora" aria-hidden="true"></time>
</header>
<main id="contenuto">${corpo}</main>
<footer class="piede"><div class="largo"><p>${c.descrizione}</p><nav aria-label="Il progetto"><a href="${via(su, 'pubblica/')}">Pubblica un gioco</a><a href="${gh}">Codice su GitHub</a><a href="${su}feed.xml">RSS</a><a href="${su}catalogo.json">JSON</a></nav><p class="q">Un progetto libero di Gabriele Vierti, licenza MIT. Ogni gioco e ogni immagine appartengono a chi li ha fatti. Gettone non è legato ad Anthropic, OpenAI, Google, xAI, DeepSeek, Valve o altri nomi citati.</p></div></footer>
<div class="aiuti" aria-hidden="true"><button type="button" tabindex="-1" data-menu><kbd data-tasto="menu">M</kbd>Menu</button><span></span></div>
<dialog class="menu" aria-label="Menu"><nav>${[...VOCI, ['pubblica', 'Pubblica un gioco', 'pubblica/']].map(([id, n, p]) => `<a href="${via(su, p)}"${voce === id ? ' aria-current="page"' : ''}>${ico(id)}${n}</a>`).join('')}</nav><h2>Per modello</h2><nav>${vivi.map((m) => `<a href="${via(su, `modello/${m.id}/`)}">${moneta(m)}${m.nome}<small>${cifra(m.l.length)}</small></a>`).join('')}</nav><label class="leva"><input type="checkbox" id="suoni">Suoni dell’interfaccia</label></dialog>
<dialog class="ricerca" aria-label="Cerca un gioco"><form method="dialog"><label>${ico('cerca')}<input type="search" id="cerca" placeholder="Titolo, modello, genere…" autocomplete="off" aria-label="Cerca un gioco"></label><button>Chiudi</button></form><div class="esiti"></div></dialog>
<script src="${su}risorse/app.js${v}" defer></script>
</body>
</html>`;
  }

  /* ------------------------------------------------ home */
  function casa() {
    const evid = giochi.filter((g) => g.evidenza && g.immagini.length).sort((a, b) => a.evidenza - b.evidenza).slice(0, 8), resto = perPeso.filter((g) => !g.evidenza && g.immagini.length);
    const vetrina = [...evid, ...resto].slice(0, 12), primo = vetrina[0], novita = [...daWeb].sort((a, b) => (b.trovato || '').localeCompare(a.trovato || '') || (b.immagini.length > 0) - (a.immagini.length > 0) || peso(b) - peso(a)).slice(0, 14);
    const jam = [...new Set(giochi.map((g) => g.jam).filter(Boolean))].sort((a, b) => b - a).slice(0, 2), scelta = (f) => perPeso.filter(f).slice(0, 14), tutti = (p, n) => `<a href="${via('', 'negozio/')}?${p}">Vedi tutti e ${cifra(n)}</a>`, quanti = (f) => giochi.filter(f).length;
    const recenti = giochi.flatMap((g) => g.recensioni.filter((r) => r.testo).map((r) => ({ ...r, g }))).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 3);
    return pagina({ voce: 'home', classe: 'casa', tinta: primo?.colore, corpo: `
<section class="palco" aria-label="In evidenza"><div class="sfondo">${primo ? `<img src="${primo.immagini[0]}" alt="">` : ''}</div>
  <h1 class="sr">${c.nome}: i giochi fatti con l’AI, divisi per modello</h1>
  <div class="nastro">${vetrina.map((g, i) => `<a class="tessera${i ? '' : ' attiva'}" href="${via('', `gioco/${g.slug}/`)}" data-slug="${g.slug}" data-g='${esc(scena(g, ''))}' aria-label="${esc(g.titolo)}"><img src="${g.immagini[0]}" alt="" width="640" height="360"${i > 4 ? ' loading="lazy"' : ''}></a>`).join('')}</div>
  ${primo ? `<div class="largo piedistallo" aria-live="polite"><h2>${esc(primo.titolo)}</h2><p>${esc(primo.breve)}</p><div class="riga-meta"><a class="tasto gioca" href="${via('', `gioco/${primo.slug}/`)}">${ico('gioca')}Gioca</a><span class="targhetta">${moneta(primo.mod)}${esc(nomeModello(primo))}</span><span class="q">${metaDi(primo)}</span></div></div>` : ''}
</section>
<section><div class="largo capo"><h2>Scegli il modello</h2><a href="${via('', 'modelli/')}">Confrontali</a></div><div class="striscia monete">${vivi.map((m) => `<a class="mazzo" href="${via('', `modello/${m.id}/`)}" style="--c:${m.colore}"><span class="ventaglio">${[...m.l].sort((a, b) => peso(b) - peso(a)).filter((g) => g.immagini.length).slice(0, 3).map((g) => `<img src="${g.mini || g.immagini[0]}" alt="" loading="lazy">`).join('') || '<i></i>'}</span><span class="nome">${moneta(m)}<span><b>${m.nome}</b><small>${n1(m.l.length, 'gioco', 'giochi')}</small></span></span></a>`).join('')}</div></section>
<section class="largo pesca"><div class="macchina" aria-hidden="true">${gettone()}</div><div><h2>${n1(giochi.length, 'gioco', 'giochi')}, un gettone solo</h2><p>Non sai da dove cominciare? Infila il gettone e guarda cosa esce.</p></div><button type="button" class="tasto grande" data-pesca>Pesca un gioco</button></section>
${fila('Appena trovati sul web', novita, '', `<a href="${via('', 'negozio/')}">Tutto il negozio</a>`)}
${vivi.filter((m) => m.l.length > 1 && m.id !== 'ignoto').slice(0, 4).map((m) => fila(`Fatti con ${m.id === 'misti' ? 'più modelli' : m.nome}`, [...m.l].sort((a, b) => peso(b) - peso(a)).slice(0, 14), '', `<a href="${via('', `modello/${m.id}/`)}">Vedi ${m.l.length === 1 ? 'il gioco' : `tutti e ${cifra(m.l.length)}`}</a>`)).join('')}
${jam.map((a) => fila(`Dalla Vibe Jam ${a}`, scelta((g) => g.jam === a), '', tutti(`fonte=jam&anno=${a}`, quanti((g) => g.jam === a)))).join('')}
${fila('Da itch.io, con il codice scritto insieme all’AI', scelta((g) => g.da === 'itch' && g.fonte === 'web'), '', tutti('fonte=itch', quanti((g) => g.da === 'itch' && g.fonte === 'web')))}
${recenti.length ? `<section class="largo"><div class="capo"><h2>Appena recensiti</h2></div><div class="voci-lettori">${recenti.map((r) => `<div>${recensione(r)}<a href="${via('', `gioco/${r.g.slug}/`)}">${esc(r.g.titolo)}</a></div>`).join('')}</div></section>` : ''}
<section class="largo invito"><div>${gettone()}<div><h2>Ne hai fatto uno tuo?</h2><p>Basta un link. Il sito controlla che si apra, prende le immagini e lo mette sotto il suo modello.</p></div></div><a class="tasto" href="${via('', 'pubblica/')}">Pubblica un gioco</a></section>` });
  }
  const recensione = (r) => `<article class="recensione"><header><img src="https://github.com/${encodeURIComponent(r.autore)}.png?size=80" alt="" width="40" height="40" loading="lazy" onerror="this.remove()"><div><b>${esc(r.autore)}</b><span class="stelle" aria-label="${r.voto} su 5">${gettone().repeat(r.voto)}</span></div><time datetime="${r.data}">${giorno(r.data)}</time></header><p class="esito">${VOTI[r.voto]}</p>${r.testo ? r.testo.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : ''}</article>`;

  /* ------------------------------------------------ negozio */
  function negozio() {
    const su = '../', grandi = perPeso.filter((g) => g.immagini.length).sort((a, b) => (a.evidenza ?? 99) - (b.evidenza ?? 99)).slice(0, 6);
    const gruppo = (nome, titolo, voci) => `<fieldset><legend>${titolo}</legend>${voci.map(([x, n, q, m]) => `<label><input type="checkbox" name="${nome}" value="${x}" id="f-${nome}-${x}">${m || ''}<span>${n}</span>${q != null ? `<small>${cifra(q)}</small>` : ''}</label>`).join('')}</fieldset>`;
    return pagina({ su, titolo: 'Negozio', descrizione: `${n1(giochi.length, 'gioco fatto', 'giochi fatti')} con l’AI, da filtrare per modello, genere e provenienza. Tutti gratis nel browser.`, voce: 'negozio', url: 'negozio/', classe: 'negozio',
      corpo: `<section class="largo vetrina" aria-label="In evidenza e consigliati"><div class="capo"><h1>In evidenza e consigliati</h1><div class="frecce"><button type="button" class="tondo" data-scorri="-1" aria-label="Precedente">${ico('freccia', 'gira')}</button><button type="button" class="tondo" data-scorri="1" aria-label="Successivo">${ico('freccia')}</button></div></div>
  <div class="giostra">${grandi.map((g) => `<a class="cartello" href="${via(su, `gioco/${g.slug}/`)}" style="--c:${g.colore}"><img class="foto" src="${su}${g.immagini[0]}" alt="" width="1280" height="720"><span class="lato"><b>${esc(g.titolo)}</b>${g.immagini.length > 1 ? `<span class="provini">${g.immagini.slice(0, 4).map((i) => `<img src="${su}${i}" alt="" loading="lazy">`).join('')}</span>` : `<span class="breve">${esc(g.descrizione?.[0] || g.breve)}</span>`}<span class="fondo">${targhetta(g)}<span class="etichette">${(g.etichette || []).slice(0, 3).map((e) => `<span>${esc(e)}</span>`).join('')}</span><span class="prezzo">Gratis</span></span></span></a>`).join('')}</div></section>
<section class="largo scaffale"><form class="filtri" id="filtri"><details open><summary>Filtri</summary>${gruppo('mod', 'Modello', vivi.map((m) => [m.id, m.nome, m.l.length, moneta(m)]))}${gruppo('cat', 'Genere', generi.map((k) => [k.id, k.nome, k.n]))}${gruppo('comodo', 'Comodità', [['qui', 'Si apre qui dentro', giochi.filter((g) => g.fonte === 'casa' || g.incorpora).length], ['tel', 'Adatto al telefono', giochi.filter((g) => (g.comandi || []).includes('tocco')).length]].filter((x) => x[2]))}${fonti.length > 1 ? gruppo('fonte', 'Da dove arriva', fonti.map((f) => [f.id, f.nome, f.n])) : ''}${strumenti.length ? gruppo('strumento', 'Fatto con lo strumento', strumenti.slice(0, 12).map((s) => [s.id, s.nome, s.n])) : ''}<button type="reset" class="tasto velato">Togli i filtri</button></details></form>
<div><div class="strumenti"><label class="casella">${ico('cerca')}<input type="search" id="q" placeholder="Cerca nel negozio" aria-label="Cerca nel negozio"></label><label class="ordine">Ordina per <select id="ordine"><option value="peso">Rilevanza</option><option value="nuovi">Più recenti</option><option value="voto">Voto</option><option value="nome">Nome</option></select></label><span class="vista" role="group" aria-label="Vista"><button type="button" aria-pressed="true" data-vista="griglia" aria-label="Griglia">${ico('griglia')}</button><button type="button" aria-pressed="false" data-vista="elenco" aria-label="Elenco">${ico('elenco')}</button></span><button type="button" class="tasto tenue" data-pesca>${gettone()}Pesca</button><p class="conto q" role="status">${n1(giochi.length, 'gioco', 'giochi')}</p></div>
${griglia(perPeso.slice(0, PRIMI), su)}<div class="altri" hidden>Ne arrivano altri…</div><noscript><p class="q">Qui ci sono i primi ${PRIMI}. Per vedere gli altri serve JavaScript, oppure il <a href="${su}catalogo.json">catalogo completo</a>.</p></noscript><div class="niente" hidden>${vuoto('Nessun gioco così', 'Togli un filtro, oppure fallo tu: i vuoti servono a quello.', `<a class="tasto" href="${via(su, 'pubblica/')}">Pubblica un gioco</a>`)}</div></div></section>` });
  }

  /* ------------------------------------------------ modelli */
  const versioni = (m) => { const k = new Map(); for (const g of m.l) if (g.modello.versione) k.set(g.modello.versione, (k.get(g.modello.versione) || 0) + 1); return [...k].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0], 'it', { numeric: true })); };
  function modelli() {
    const su = '../', max = Math.max(...vivi.map((m) => m.l.length));
    return pagina({ su, titolo: 'Modelli', descrizione: 'Quali modelli hanno fatto i giochi di Gettone, e quanti.', voce: 'modelli', url: 'modelli/', corpo: `<div class="largo"><div class="capo alto"><h1>Chi ha fatto cosa</h1><p>${n1(giochi.length, 'gioco', 'giochi')}, contati per modello. Vale solo quello che gli autori hanno scritto: nella pagina del gioco, nel README, nei commit o negli argomenti della repo. Chi non lo dice resta in fondo.</p></div>
<ol class="sondaggio">${vivi.map((m) => `<li><a href="${via(su, `modello/${m.id}/`)}" style="--c:${m.colore};--l:${((m.l.length / max) * 100).toFixed(1)}%">${moneta(m)}<span class="chi"><b>${m.nome}</b><small>${m.di}</small></span><span class="misura"><i></i><span>${cifra(m.l.length)}</span></span><span class="etichette">${versioni(m).slice(0, 4).map(([x, n]) => `<span>${esc(x)}<small>${n}</small></span>`).join('') || (m.id === 'ignoto' ? '' : '<span class="q">versione non detta</span>')}</span></a></li>`).join('')}</ol>
<p class="q nota-fine">Il modello è sbagliato? <a href="${gh}/issues/new?title=${encodeURIComponent('Correggere il modello di ')}">Segnalalo</a> e lo cambiamo.</p></div>` });
  }
  function modello(m) {
    const su = '../../', vv = versioni(m), l = [...m.l].sort((a, b) => peso(b) - peso(a)), copertina = l.find((g) => g.immagini.length), voci = m.id === 'ignoto' ? strumenti.map((s) => [s.nome, l.filter((g) => g.strumento === s.nome).length]).filter((x) => x[1]).slice(0, 12) : vv.slice(0, 14), linguette = voci.length > 1 ? voci.map(([x, n]) => `<button type="button" aria-pressed="false" value="${esc(x)}">${esc(x)}<small>${cifra(n)}</small></button>`).join('') : '';
    return pagina({ su, titolo: m.id === 'ignoto' ? m.nome : `Giochi fatti con ${m.nome}`, descrizione: `${n1(l.length, 'gioco', 'giochi')} per browser fatti con ${m.nome}.`, voce: 'modelli', tinta: m.colore, url: `modello/${m.id}/`, immagine: copertina?.immagini[0], classe: 'modello',
      corpo: `<header class="insegna"><div class="sfondo">${copertina ? `<img src="${su}${copertina.immagini[0]}" alt="">` : ''}</div><div class="largo">${moneta(m)}<div><h1>${m.nome}</h1><p>${m.id === 'ignoto' ? 'L’autore dice di aver usato un’AI, ma non quale. Quando lo scrive, il gioco passa sotto il suo modello da solo.' : m.id === 'misti' ? 'Ci hanno lavorato in più d’uno.' : `Di ${m.di}.`} ${n1(l.length, 'gioco', 'giochi')}.</p></div></div></header>
<div class="largo" data-scaffale="${m.id}"><div class="strumenti">${linguette ? `<div class="linguette" role="group" aria-label="${m.id === 'ignoto' ? 'Strumento' : 'Versione'}" data-linguette="${m.id === 'ignoto' ? 'strumento' : 'versione'}"><button type="button" aria-pressed="true" value="">Tutti</button>${linguette}</div>` : ''}<a class="tasto tenue" href="${via(su, 'negozio/')}?mod=${m.id}">${ico('cerca')}Filtra nel negozio</a></div>${griglia(l.slice(0, PRIMI), su)}<div class="altri" hidden>Ne arrivano altri…</div></div>
<section class="largo"><div class="capo"><h2>Gli altri modelli</h2></div><div class="linguette libere">${vivi.filter((x) => x.id !== m.id).map((x) => `<a href="${via(su, `modello/${x.id}/`)}">${moneta(x)}${x.nome}<small>${cifra(x.l.length)}</small></a>`).join('')}</div></section>` });
  }

  /* ------------------------------------------------ scheda del gioco */
  const mazzi = new Map(), vicini = (k) => mazzi.get(k) || mazzi.set(k, perPeso.filter((g) => !k || g.categoria === k).slice(0, k ? 90 : 40)).get(k); // i simili si scelgono fra i migliori del genere, non fra migliaia
  function gioco(g) {
    const su = '../../', simili = [...vicini(g.categoria), ...vicini('')].filter((x, i, l) => x !== g && l.indexOf(x) === i).map((x) => ({ x, p: (x.categoria === g.categoria ? 4 : 0) + (x.modello.famiglia === g.modello.famiglia ? 2 : 0) + (x.etichette || []).filter((e) => (g.etichette || []).includes(e)).length * 2 + peso(x) / 6 + dado(g.slug + x.slug) * 2 })).sort((a, b) => b.p - a.p).slice(0, 10).map((s) => s.x);
    const dentro = g.fonte === 'casa' || (g.incorpora && !anteprima), codice = g.fonte === 'casa' ? `${gh}/tree/main/giochi/${g.slug}` : g.codice, riga = (k, x) => (x ? `<div><dt>${k}</dt><dd>${x}</dd></div>` : ''), max = Math.max(1, ...g.voti.barre);
    const giocaTasto = dentro ? `<button type="button" class="tasto gioca grande" data-gioca data-src="${esc(src(g, su))}" data-fonte="${g.fonte}"${g.fonte === 'casa' ? '' : ` data-sito="${esc(g.url)}"`}>${ico('gioca')}Gioca</button>` : `<a class="tasto gioca grande" href="${esc(g.url)}" target="_blank" rel="noopener" data-uscita>${ico('gioca')}Gioca</a>`;
    const persona = g.github || (g.fonte === 'casa' ? g.autore : ''), autore = persona ? `<a href="https://github.com/${encodeURIComponent(persona)}">${esc(g.autore)}</a>` : PROFILI[g.da] && g.autore !== 'anonimo' ? `<a href="${PROFILI[g.da](encodeURIComponent(g.autore))}" rel="nofollow">${esc(g.autore)}</a>` : esc(g.autore);
    return pagina({ su, titolo: g.titolo, descrizione: `${g.breve}${g.modello.famiglia === 'ignoto' ? '' : ` Fatto con ${nomeModello(g)}.`} Gratis nel browser.`, voce: 'negozio', classe: 'gioco', tinta: g.colore, immagine: g.immagini[0], url: `gioco/${g.slug}/`,
      testa: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: g.titolo, description: g.breve, genre: g.cat.nome, author: { '@type': 'Person', name: g.autore }, url: sito + `gioco/${g.slug}/`, ...(g.immagini[0] ? { image: sito + g.immagini[0] } : {}), gamePlatform: 'Browser', ...(g.voti.n ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: +g.voti.media.toFixed(2), ratingCount: g.voti.n, bestRating: 5 } } : {}) }).replace(/</g, '\\u003c')}</script>\n`,
      corpo: `<article data-gioco="${g.slug}" data-titolo="${esc(g.titolo)}">
<header class="testa${g.immagini.length ? '' : ' senza'}"><div class="sfondo">${g.immagini.length ? `<img src="${su}${g.immagini[0]}" alt="" fetchpriority="high">` : moneta(g.mod)}</div><div class="largo"><h1>${esc(g.titolo)}</h1><p>${esc(g.breve)}</p></div></header>
<div class="azioni"><div class="largo">${giocaTasto}
  <a class="dato" href="${via(su, `modello/${g.modello.famiglia}/`)}">${moneta(g.mod)}<span><small>Fatto con</small><b>${esc(nomeModello(g))}</b></span></a>
  <a class="dato" href="#recensioni"><span><small>Voto</small><b>${g.voti.n ? `${num(g.voti.media)} su 5` : 'Ancora nessuno'}</b></span></a>
  <span class="dato mio" hidden><span><small>Hai giocato</small><b></b></span></span>
  <span class="destra"><button type="button" class="tasto tenue" data-salva="${g.slug}" aria-pressed="false">${ico('salva')}<span>Salva</span></button><button type="button" class="tasto tenue" data-condividi>${ico('manda')}<span>Condividi</span></button></span></div></div>
<div class="largo colonne"><div class="testo">
  ${g.immagini.length > 1 ? `<section class="galleria"><img class="foto" src="${su}${g.immagini[0]}" alt="Schermata di ${esc(g.titolo)}" width="1280" height="720"><div role="group" aria-label="Schermate">${g.immagini.map((i, n) => `<button type="button" aria-pressed="${!n}" aria-label="Schermata ${n + 1}"><img src="${su}${i}" alt="" width="320" height="180"></button>`).join('')}</div></section>` : ''}
  <section>${(g.descrizione || []).map((p) => `<p>${esc(p)}</p>`).join('')}${g.fonte === 'casa' ? '' : `<p class="q">${dentro ? 'Il gioco si apre qui dentro, ma gira' : 'Il gioco si apre'} sul sito di chi l’ha fatto: ${esc(new URL(g.url).host.replace(/^www\./, ''))}.</p>`}</section>
  ${g.istruzioni?.length ? `<section><h2>Come si gioca</h2><dl class="mosse">${g.istruzioni.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>` : ''}
  ${g.prompt ? `<section class="ricetta"><h2>Il prompt</h2><p class="q">Descrive il gioco. Copialo, cambialo, dallo al tuo modello preferito e guarda cosa ne esce.</p><blockquote id="prompt">${esc(g.prompt)}</blockquote><button type="button" class="tasto" data-copia="#prompt">Copia il prompt</button></section>` : ''}
  <section id="recensioni"><h2>Recensioni</h2>
    <form class="scrivi" data-recensione="${g.slug}" data-titolo="${esc(g.titolo)}"><fieldset><legend>Quanti gettoni ci hai speso volentieri?</legend><div class="scegli">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="voto" value="${n}" id="voto-${n}"><span class="sr">${n}, ${VOTI[n]}</span>${gettone()}</label>`).join('')}<output></output></div></fieldset>
      <label for="testo">Raccontalo, se ti va</label><textarea id="testo" name="testo" rows="3" maxlength="1200" placeholder="Cosa funziona, cosa no"></textarea>
      <div class="fila"><a class="tasto" role="button" aria-disabled="true" data-invia target="_blank" rel="noopener">Pubblica il voto</a><p class="q">Si apre GitHub con tutto già scritto: confermi lì, e in un paio di minuti il voto è qui. Serve un account gratuito.</p></div><p class="avviso" role="status" hidden></p></form>
    ${g.recensioni.length ? `<div class="lista-recensioni">${g.recensioni.map(recensione).join('')}</div>` : '<p class="q">Ancora nessuna recensione.</p>'}</section>
</div><aside class="lato">
  ${g.voti.n ? `<div class="giudizio"><strong>${num(g.voti.media)}</strong><div><b>${VOTI[Math.round(g.voti.media)]}</b><span class="q">${n1(g.voti.n, 'voto', 'voti')}</span></div><ol>${[5, 4, 3, 2, 1].map((n) => `<li><span>${n}</span><i style="--l:${((g.voti.barre[n - 1] / max) * 100).toFixed(1)}%"></i><span>${g.voti.barre[n - 1]}</span></li>`).join('')}</ol></div>` : ''}
  <dl class="dati">${riga('Autore', autore)}${riga('Modello', `<a href="${via(su, `modello/${g.modello.famiglia}/`)}">${esc(nomeModello(g))}</a>${PROVE[g.modello.prova] ? `<small>${PROVE[g.modello.prova]}</small>` : ''}`)}${riga('Strumento', g.strumento ? `<a href="${via(su, 'negozio/')}?strumento=${g.strumento.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(g.strumento)}</a>` : '')}${riga('Genere', `<a href="${via(su, 'negozio/')}?cat=${g.categoria}">${g.cat.nome}</a>`)}${riga('Una partita', minuti(g.durata))}${riga('Giocatori', g.giocatori === '1-2' ? 'Uno o due' : /\+/.test(g.giocatori || '') ? 'Anche in compagnia' : g.giocatori === '1' ? 'Uno' : '')}${riga('Comandi', (g.comandi || []).map((x) => COMANDI[x] || esc(x)).join(', '))}${riga(g.fonte === 'casa' ? 'Pubblicato' : g.da === 'hn' ? 'Presentato' : g.da === 'jam' ? 'In gara dal' : 'Aggiornato', g.data && g.data !== g.trovato ? giorno(g.data) : '')}${riga('Arriva da', g.fonte === 'web' ? `<a href="${via(su, 'negozio/')}?fonte=${fonteDi(g)}">${FONTI[fonteDi(g)][0]}${g.jam ? ` ${g.jam}` : ''}</a>${FONTI[fonteDi(g)][1] ? `<small>${FONTI[fonteDi(g)][1]}</small>` : ''}` : '')}${riga('Trovato', g.trovato ? giorno(g.trovato) : '')}${riga('Stelle GitHub', g.stelle ? g.stelle.toLocaleString('it-IT') : '')}${riga('Codice', codice ? `<a href="${esc(codice)}">Su ${/huggingface/.test(codice) ? 'Hugging Face' : 'GitHub'}</a>` : '')}</dl>
  ${g.etichette?.length ? `<div class="etichette">${g.etichette.map((e) => `<a href="${via(su, 'negozio/')}?q=${encodeURIComponent(e)}">${esc(e)}</a>`).join('')}</div>` : ''}
  ${g.fonte === 'web' ? `<p class="q">È tuo e non lo vuoi qui, o c’è un errore? <a href="${gh}/issues/new?title=${encodeURIComponent('A proposito di ' + g.titolo)}">Scrivilo</a> e lo sistemiamo.</p>` : ''}
</aside></div></article>
${fila('Potrebbero piacerti', simili, su)}` });
  }

  /* ------------------------------------------------ classifica, libreria, pubblica */
  const classifica = () => {
    const su = '../', l = giochi.filter((g) => g.voti.n).sort((a, b) => b.voti.peso - a.voti.peso || b.voti.n - a.voti.n).slice(0, 50), stelle = daWeb.filter((g) => g.stelle).sort((a, b) => b.stelle - a.stelle).slice(0, 20);
    const lista = (l, f) => `<ol class="podio">${l.map((g, i) => `<li><a href="${via(su, `gioco/${g.slug}/`)}" data-slug="${g.slug}"><span class="posto">${i + 1}</span>${cop(g, su, { vivo: false })}<span class="chi"><b>${esc(g.titolo)}</b>${targhetta(g)}</span><span class="fine">${f(g)}</span></a></li>`).join('')}</ol>`;
    return pagina({ su, titolo: 'Classifica', descrizione: 'I giochi fatti con l’AI più votati e più seguiti.', voce: 'classifica', url: 'classifica/', corpo: `<div class="largo"><div class="capo alto"><h1>Classifica</h1><p>Conta la media, ma anche quante persone hanno votato: due voti da cinque non battono cento voti da quattro e mezzo.</p></div>
${l.length ? lista(l, voto) : vuoto('La classifica comincia dal primo voto', 'Nessuno ha ancora votato. Provane uno e lascia i tuoi gettoni: il primo posto è libero.', `<a class="tasto" href="${via(su, 'negozio/')}">Scegli un gioco</a>`)}
${stelle.length ? `<div class="capo"><h2>I più seguiti su GitHub</h2></div>${lista(stelle, (g) => `<span class="q">${n1(g.stelle, 'stella', 'stelle')}</span>`)}` : ''}</div>` });
  };
  const libreria = () => { const su = '../'; return pagina({ su, titolo: 'Libreria', descrizione: 'I giochi che hai salvato e quelli che hai provato.', voce: 'libreria', url: 'libreria/', corpo: `<div class="largo"><div class="capo alto"><h1>Libreria</h1><p>Resta in questo browser, su questo dispositivo. Nessun account.</p></div><div id="libreria">${vuoto('Ancora vuota', 'Gioca a qualcosa o premi Salva in una scheda: lo ritrovi qui, con il tempo giocato e il tuo record.', `<a class="tasto" href="${via(su, 'negozio/')}">Vai al negozio</a>`)}</div></div>` }); };
  const pubblica = () => {
    const su = '../', noti = [...new Set(giochi.filter((g) => !['misti', 'ignoto'].includes(g.modello.famiglia)).map(nomeModello))].sort();
    return pagina({ su, titolo: 'Pubblica', descrizione: 'Porta su Gettone un gioco che hai fatto con l’AI.', url: 'pubblica/', corpo: `<div class="largo"><div class="capo alto"><h1>Pubblica un gioco</h1><p>Deve aprirsi in un browser ed essere fatto, almeno in parte, con un modello AI. Tutto il resto è permesso, compresi i giochi strani.</p></div>
<div class="colonne"><form class="modulo" id="pubblica">
  <label for="p-titolo">Titolo</label><input id="p-titolo" name="titolo" required maxlength="60" autocomplete="off">
  <label for="p-url">Indirizzo del gioco</label><input id="p-url" name="url" type="url" required placeholder="https://…" autocomplete="off">
  <label for="p-modello">Con quale modello</label><input id="p-modello" name="modello" required list="noti" placeholder="Claude Opus 5.6, GPT 6 Astra…" autocomplete="off"><datalist id="noti">${noti.map((n) => `<option>${esc(n)}</option>`).join('')}</datalist>
  <fieldset><legend>Genere</legend><div class="pastiglie">${c.categorie.map((k, i) => `<label><input type="radio" name="categoria" value="${k.id}" id="p-cat-${k.id}"${i ? '' : ' checked'}><span>${k.nome}</span></label>`).join('')}</div></fieldset>
  <label for="p-breve">In una frase</label><input id="p-breve" name="breve" required maxlength="90" placeholder="Una barchetta di carta contro la notte che avanza">
  <label for="p-descrizione">Descrizione</label><textarea id="p-descrizione" name="descrizione" rows="4" maxlength="1200"></textarea>
  <label for="p-durata">Una partita, in minuti</label><input id="p-durata" name="durata" type="number" min="1" max="600" inputmode="numeric" value="5">
  <label for="p-prompt">Il prompt, se vuoi condividerlo</label><textarea id="p-prompt" name="prompt" rows="4" maxlength="3000"></textarea>
  <div class="fila"><button class="tasto grande">Continua su GitHub</button><p class="q">Si apre GitHub con il modulo già compilato. Serve un account gratuito.</p></div><p class="avviso" role="status" hidden></p>
</form><aside class="lato strade">
  <section><h2>Cosa succede dopo</h2><p>${c.moderazione === 'auto' ? 'Il sito controlla che il gioco si apra e lo mette sotto il suo modello, in un paio di minuti.' : 'Qualcuno prova il gioco e lo approva. Da lì è tutto automatico: immagini, modello, scheda e recensioni.'}</p></section>
  <section><h2>Farsi trovare da soli</h2><p>Se il gioco è su GitHub e ha un suo sito, il Radar lo trova da solo, di solito in giornata. Trova anche i giochi della Vibe Jam, quelli di itch.io che dichiarano codice AI e gli Space di Hugging Face. Su GitHub aggiungi agli argomenti della repo <code>game</code> e il nome del modello, oppure <code>${esc(c.radar.argomento)}</code>.</p></section>
  <section><h2>Dire bene il modello</h2><p>Scrivi nel README una frase come «Made with Claude Opus 5.6». È la prima cosa che il Radar cerca.</p></section>
</aside></div></div>` });
  };
  const persa = () => { const su = anteprima ? '' : new URL(sito).pathname; return pagina({ su, titolo: 'Pagina non trovata', corpo: `<div class="largo">${vuoto('Gettone restituito', 'Questo indirizzo non porta da nessuna parte. Può darsi che il gioco sia stato tolto.', `<a class="tasto" href="${via(su, '')}">Torna alla home</a>`)}</div>` }); };

  /* ------------------------------------------------ file per le macchine */
  const json = () => JSON.stringify({ aggiornato: new Date().toISOString(), radar: radarAggiornato, giochi: giochi.map((g) => ({ slug: g.slug, titolo: g.titolo, breve: g.breve, modello: nomeModello(g), famiglia: g.modello.famiglia, sigla: g.mod.sigla, coloreModello: g.mod.colore, colore: g.colore, genere: g.cat.nome, autore: g.autore, etichette: g.etichette || [], data: g.data, fonte: g.fonte, url: g.url, immagine: g.immagini[0] || '', pagina: via('', `gioco/${g.slug}/`), meta: metaDi(g), voto: g.voti.media && +g.voti.media.toFixed(2), voti: g.voti.n })) }, null, 1);
  /* L'indice per negozio, ricerca e libreria: una riga corta per gioco, già in ordine di rilevanza. */
  const indice = () => {
    const im = new Map(c.modelli.map((m, i) => [m.id, i])), ik = new Map(c.categorie.map((k, i) => [k.id, i])), jf = Object.keys(FONTI), is = new Map(strumenti.map((s, i) => [s.nome, i])), taglia = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s);
    const foto = (g) => (!g.immagini.length ? 0 : g.immagini[0] === `immagini/${g.slug}-0.webp` && g.mini === `immagini/${g.slug}-m.webp` ? 1 : [g.immagini[0], g.mini || g.immagini[0]]);
    return JSON.stringify({ m: c.modelli.map((m) => [m.id, m.nome, m.sigla, m.colore]), k: c.categorie.map((k) => [k.id, k.nome]), f: jf, s: strumenti.map((s) => [s.id, s.nome]), g: perPeso.map((g) => [g.slug, g.titolo, taglia(g.breve || '', 90), g.autore, im.get(g.modello.famiglia), g.modello.versione || 0, ik.get(g.categoria), jf.indexOf(fonteDi(g)), is.get(g.strumento) ?? -1, foto(g), g.colore === g.mod.colore ? 0 : g.colore, g.voti.n ? +g.voti.media.toFixed(2) : 0, g.voti.n, g.data || 0, ((g.comandi || []).includes('tocco') ? 1 : 0) + (g.fonte === 'casa' || g.incorpora ? 2 : 0) + (g.jam > 2024 ? (g.jam - 2024) * 4 : 0), g.stelle || 0, (g.etichette || []).join('|') || 0]) }).replace(/\],\[/g, '],\n[');
  };
  const feed = () => `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0"><channel><title>${c.nome}: nuovi giochi</title><link>${sito}</link><description>${esc(c.descrizione)}</description><language>it</language>${giochi.slice(0, 40).map((g) => `<item><title>${esc(g.titolo)} (${esc(nomeModello(g))})</title><link>${sito}gioco/${g.slug}/</link><guid>${sito}gioco/${g.slug}/</guid><category>${esc(g.mod.nome)}</category>${g.data ? `<pubDate>${new Date(g.data + 'T12:00:00Z').toUTCString()}</pubDate>` : ''}<description>${esc(g.breve)}</description></item>`).join('')}</channel></rss>`;
  const mappa = () => `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'negozio/', 'modelli/', 'classifica/', 'pubblica/', ...vivi.map((m) => `modello/${m.id}/`), ...giochi.map((g) => `gioco/${g.slug}/`)].map((p) => `<url><loc>${sito}${p}</loc></url>`).join('')}</urlset>`;
  return { casa, negozio, modelli, modello, gioco, classifica, libreria, pubblica, persa, json, indice, feed, mappa, vivi, sito };
}
