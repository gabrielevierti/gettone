// Il Radar: più volte al giorno raccoglie dal web i giochi fatti con l'AI, li controlla e li divide per modello.
// Le fonti stanno in fonti.mjs, i limiti in sito.config.json alla voce "radar".
//   node script/radar.mjs               giro normale: novità, più una ricerca completa ogni settimana
//   node script/radar.mjs --completo    rifà la ricerca completa
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, leggi, slugga, RADICE } from './dati.mjs';
import * as F from './fonti.mjs';
import { esplora } from './visita.mjs';

export const NOMI_FONTI = { jam: 'Vibe Jam', itch: 'itch.io', github: 'GitHub', hf: 'Hugging Face', hn: 'Hacker News' };
export const insieme = async (l, n, f) => { const out = [], coda = [...l.entries()]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = coda.shift()); ) out[x[0]] = await f(x[1]); })); return out; };
const eta = (d, oggi) => (d ? (Date.parse(oggi) - Date.parse(d)) / 864e5 : Infinity), noto = (g) => g?.modello && g.modello.famiglia !== 'ignoto';
const FIDUCIA = { jam: 3, hf: 1, itch: 1, hn: 2, github: 4 }; // se un gioco arriva da più parti, chi ne sa di più

/* Unisce i doppioni: stesso indirizzo, oppure stesso titolo e stesso autore. */
export function unisci(candidati, prima) {
  const per = new Map(), nomi = new Map(), eraUrl = new Map(prima.map((g) => [F.chiaveUrl(g.url), g]));
  for (const g of [...candidati].sort((a, b) => FIDUCIA[b.da] - FIDUCIA[a.da] || (b.pregio || 0) - (a.pregio || 0))) {
    const k = F.chiaveUrl(g.url), n = `${slugga(g.titolo)}|${slugga(g.autore)}`, x = per.get(k) || (g.autore !== 'anonimo' && nomi.get(n));
    if (!x) { const v = { ...g }; per.set(k, v); nomi.set(n, v); continue; }
    for (const c of ['strumento', 'codice', 'github', 'stelle', 'punti', 'giocatori', 'data', 'jam', 'suo', 'stelle']) x[c] ??= g[c];
    if (!noto(x) && noto(g)) x.modello = g.modello; x.pregio = Math.max(x.pregio || 0, g.pregio || 0); x.foto = [...new Set([...(x.foto || []), ...(g.foto || [])])].slice(0, 4); if (!x.comandi?.length) x.comandi = g.comandi; if (g.da === 'itch' && x.da !== 'itch') x.altrove = g.url;
  }
  const slug = new Set(); // l'indirizzo della scheda non cambia mai: ci sono attaccati voti e librerie
  return [...per.values()].map((g) => { const era = eraUrl.get(F.chiaveUrl(g.url)); if (era) g.slug = era.slug; return g; }).filter((g) => g.slug && !slug.has(g.slug) && slug.add(g.slug));
}

export async function giro({ fonti, esplora: apri, repo, paginaItch, c, prima = { giochi: [] }, memoria = {}, oggi = new Date().toISOString().slice(0, 10), dice = () => {} }) {
  const { radar } = c, vecchi = new Map(prima.giochi.map((g) => [g.slug, g])), visti = (memoria.visti ||= {}), esito = {};
  /* 1. si chiede a tutte le fonti insieme */
  const candidati = (await Promise.all(Object.entries(fonti).map(async ([id, f]) => {
    try { let l = await f(); const max = radar.limiti?.[id] ?? 1000; l = l.sort((a, b) => (b.suo || 0) - (a.suo || 0) || (b.pregio || 0) - (a.pregio || 0)).slice(0, max); esito[id] = { trovati: l.length }; dice(`  ${NOMI_FONTI[id]}: ${l.length}`); return l; } catch (e) { esito[id] = { trovati: 0, errore: e.message }; dice(`  ${NOMI_FONTI[id]}: non risponde (${e.message}). Tengo quelli di prima.`); return []; }
  }))).flat();
  if (!candidati.length && Object.values(esito).every((e) => e.errore)) throw new Error('Nessuna fonte ha risposto: tengo l’elenco di prima.');

  /* 2. doppioni, esclusi, e un tetto per autore: chi ne ha pubblicati cento non riempie il negozio */
  const blocca = new Set(radar.blocca.flatMap((b) => [slugga(b), F.chiaveUrl(b)])), libero = (g) => !blocca.has(g.slug) && !blocca.has(F.chiaveUrl(g.url)) && !(g.codice && blocca.has(slugga(g.codice.replace(/^https:\/\/[^/]+\/(spaces\/)?/, '')))), perAutore = new Map(); for (const g of prima.giochi) { const k = slugga(g.autore) || 'anonimo'; perAutore.set(k, (perAutore.get(k) || 0) + 1); }
  const nuovi = unisci(candidati, prima.giochi).filter(libero).filter((g) => { if (vecchi.has(g.slug)) return true; const k = slugga(g.autore) || 'anonimo', n = (perAutore.get(k) || 0) + 1; perAutore.set(k, n); return k === 'anonimo' || n <= (radar.perAutore || 12); });

  /* 3. si aprono i giochi nuovi e, a turno, quelli controllati da più tempo. Su itch.io no: se è nel suo elenco, c'è. */
  const scelti = new Map(nuovi.map((g) => [g.slug, g])), daAprire = [], vita = new Map(), attesa = (v) => (v && !v[1] ? 0 : 3); // chi non rispondeva si riprova il giorno dopo
  for (const g of nuovi) { if (g.da === 'itch') { vita.set(g.slug, { ok: true, incorpora: false }); continue; } const v = visti[F.chiaveUrl(g.url)], d = eta(v?.[0], oggi); if (v && !v[1] && d < 30 && !vecchi.has(g.slug)) { scelti.delete(g.slug); continue; } if (!vecchi.has(g.slug) || d > attesa(v)) daAprire.push([d, g]); }
  for (const g of prima.giochi) if (!scelti.has(g.slug) && libero(g)) { const v = visti[F.chiaveUrl(g.url)], d = eta(v?.[0], oggi); if (d > (g.da === 'itch' ? 20 : attesa(v))) daAprire.push([d, g]); }
  daAprire.sort((a, b) => b[0] - a[0]); const turno = daAprire.slice(0, radar.aperture || 4000); let fatti = 0;
  dice(`  ${nuovi.length} candidati, ${turno.length} pagine da aprire…`);
  await insieme(turno, 32, async ([, g]) => { const v = await apri(g.url); vita.set(g.slug, v); visti[F.chiaveUrl(g.url)] = [oggi, v.ok ? 1 : 0]; if (++fatti % 500 === 0) dice(`  aperte ${fatti} pagine`); });

  /* 4. il modello mancante si cerca nella repo, per chi sta su nome.github.io… */
  const ignoti = [...scelti.values()].filter((g) => g.da !== 'github' && !noto(g) && !noto(vecchi.get(g.slug)) && vita.get(g.slug)?.ok && eta(vecchi.get(g.slug)?.esaminato, oggi) > 30), conRepo = ignoti.map((g) => [g, F.repoDi(g.url)]).filter(([, r]) => r);
  if (repo && conRepo.length) { const lette = await repo([...new Set(conRepo.map(([, r]) => r))]); for (const [g, n] of conRepo) { const r = lette.get(n); g.esaminato = oggi; if (!r) continue; const x = F.indagaRepo(r, c); if (noto(x)) g.modello = x.modello; g.strumento ??= x.strumento; g.foto = [...new Set([...(g.foto || []), ...x.foto])].slice(0, 4); g.codice ??= r.html_url; g.github ??= r.owner.login; g.stelle ??= r.stargazers_count; } dice(`  lette ${lette.size} repo di giochi trovati altrove`); }
  /* …e nella pagina, per chi sta su itch.io: poche per volta, con calma. */
  if (paginaItch) { const l = [...scelti.values()].filter((g) => g.da === 'itch' && eta(vecchi.get(g.slug)?.esaminato, oggi) > 60).sort((a, b) => (b.pregio || 0) - (a.pregio || 0)).slice(0, radar.pagineItch ?? 400); await insieme(l, 2, async (g) => { const p = await paginaItch(g.url).catch(() => null); if (!p) return; g.esaminato = oggi; const m = F.modelloDaPagina(p.testo); if (m && !noto(g)) g.modello = m.modello; g.strumento ??= m?.strumento; if (p.foto?.length) g.foto = [...p.foto, ...(g.foto || [])].slice(0, 4); }); dice(`  lette ${l.length} pagine di itch.io`); }

  /* 5. si mette insieme vecchio e nuovo */
  const finali = []; let entrati = 0, usciti = 0;
  for (const g of [...scelti.values(), ...prima.giochi.filter((g) => !scelti.has(g.slug) && libero(g))]) {
    const era = vecchi.get(g.slug), v = vita.get(g.slug);
    if (v && !v.ok) { const giu = (era?.giu || 0) + 1; if (era && giu < 5) finali.push({ ...era, giu }); else if (era) usciti++; continue; } // qualche giro di pazienza, poi esce
    if (!v && !era) continue; const { suo, _r, giu, ...x } = g, n = { ...x, trovato: era?.trovato || oggi };
    if (v) { if (g.da !== 'itch') n.incorpora = v.incorpora; if (!noto(n) && noto(v)) n.modello = v.modello; n.strumento ??= v.strumento; if (v.immagine) n.foto = [...new Set([...(n.foto || []), v.immagine])].slice(0, 4); if (n.da === 'jam' && /^In gara alla/.test(n.breve) && v.descrizione?.length > 20 && !/lovable|generated project|vite \+/i.test(v.descrizione)) n.breve = F.corta(v.descrizione); }
    if (!v && era?.giu) n.giu = era.giu;
    if (era) { // quello che è stato scritto a mano vince su quello dedotto, e i numeri che ballano non riempiono la storia della repo
      for (const k of ['titolo', 'breve', 'categoria', 'evidenza', 'descrizione', 'istruzioni', 'durata', 'colore']) if (era[k] !== undefined) n[k] = era[k];
      for (const k of ['etichette', 'comandi', 'foto']) if (era[k]?.length) n[k] = era[k]; for (const k of ['giocatori', 'strumento', 'codice', 'github', 'jam', 'esaminato', 'incorpora', 'da']) n[k] ??= era[k]; if (!noto(n) && noto(era)) n.modello = era.modello;
      n.da = era.da || n.da; if (era.stelle != null && Math.abs((n.stelle ?? era.stelle) - era.stelle) <= Math.max(2, era.stelle * 0.1)) n.stelle = era.stelle; if (era.pregio != null && Math.abs((n.pregio ?? era.pregio) - era.pregio) < 1) n.pregio = era.pregio; if (era.punti != null) n.punti = Math.max(era.punti, n.punti || 0); if (eta(era.data, n.data || oggi) < 30) n.data = era.data;
    } else entrati++;
    n.modello ||= { famiglia: 'ignoto', versione: null, prova: null }; if (!n.foto?.length) delete n.foto; finali.push(JSON.parse(JSON.stringify(n)));
  }
  /* 6. il tetto complessivo: prima quelli scelti a mano, poi quelli che valgono di più */
  const valore = (g) => (g.evidenza ? 99 : 0) + (g.pregio || 0) + (noto(g) ? 1.5 : 0) + (g.foto ? 0.5 : 0) + (vecchi.has(g.slug) ? 0.7 : 0); const giochi = finali.sort((a, b) => valore(b) - valore(a)).slice(0, radar.massimo).sort((a, b) => a.slug.localeCompare(b.slug));
  for (const [k, v] of Object.entries(visti)) if (eta(v[0], oggi) > 90) delete visti[k];
  return { giochi, memoria, esito, entrati, usciti };
}

/* Un gioco per riga: così GitHub mostra bene cosa è cambiato, e la repo non si gonfia. */
export const scrivibile = (d) => { const { giochi, ...t } = d; return `${JSON.stringify(t).slice(0, -1)},"giochi":[\n${giochi.map((g) => JSON.stringify(g)).join(',\n')}\n]}\n`; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const c = config(), prima = leggi('dati/radar.json', { giochi: [] }), memoria = leggi('.cache/radar.json', {}), token = process.env.GITHUB_TOKEN, dice = (t) => console.log(t); let cambiato = false;
  if (c.radar.attivo) {
    const oggi = new Date().toISOString().slice(0, 10), completo = process.argv.includes('--completo') || !memoria.completo || eta(memoria.completo, oggi) >= 7, prendi = F.creaPrendi({ agente: `Gettone (+https://github.com/${c.repo})` }), graphql = token && F.creaGraphql({ token, prendi }), voglio = (id) => c.radar.fonti?.[id] !== false; let finito = true;
    if (!token) dice('  Senza GITHUB_TOKEN salto GitHub.'); dice(completo ? 'Ricerca completa: ci vuole un po’.' : 'Cerco le novità.');
    const fonti = Object.fromEntries(Object.entries({ jam: () => F.jam({ prendi }), itch: () => F.itch({ prendi, pagine: completo ? c.radar.pagineElenco || 6 : 2 }), hf: () => F.hf({ prendi }), hn: () => F.hn({ prendi, completo }), ...(graphql ? { github: () => F.github({ graphql, radar: c.radar, completo, daDomanda: completo ? memoria.githubDa || 0 : 0, segna: (n) => { finito = n === null; memoria.githubDa = n || 0; } }) } : {}) }).filter(([id]) => voglio(id)));
    const r = await giro({ fonti, esplora: (u) => esplora(u), repo: graphql && ((l) => F.leggiRepo(l, { graphql })), paginaItch: async (u) => { const t = await (await prendi(u, { tentativi: 1, ms: 15000 })).text(); await new Promise((s) => setTimeout(s, 700)); return F.leggiPaginaItch(t); }, c, prima, memoria, oggi, dice });
    if (completo && finito && !r.esito.github?.errore) memoria.completo = oggi; else if (completo) dice('  La ricerca completa su GitHub non è finita: riprende al prossimo giro.'); mkdirSync(join(RADICE, '.cache'), { recursive: true }); writeFileSync(join(RADICE, '.cache/radar.json'), JSON.stringify(memoria));
    const firma = (l) => l.map((g) => JSON.stringify(g)).sort().join('\n'); cambiato = firma(r.giochi) !== firma(prima.giochi); if (cambiato) writeFileSync(join(RADICE, 'dati/radar.json'), scrivibile({ aggiornato: new Date().toISOString(), giochi: r.giochi }));
    const conta = (f) => { const m = new Map(); for (const g of r.giochi) m.set(f(g), (m.get(f(g)) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }, nomi = Object.fromEntries(c.modelli.map((m) => [m.id, m.nome]));
    const righe = [`**${r.giochi.length} giochi** nel catalogo: ${r.entrati} nuovi, ${r.usciti} usciti.`, '', '| Fonte | Trovati in questo giro | Nel catalogo |', '|---|---|---|', ...Object.entries(NOMI_FONTI).map(([id, n]) => `| ${n} | ${r.esito[id] ? (r.esito[id].errore ? `non risponde: ${r.esito[id].errore}` : r.esito[id].trovati) : 'spenta'} | ${r.giochi.filter((g) => g.da === id).length} |`), '', '| Modello | Giochi |', '|---|---|', ...conta((g) => g.modello.famiglia).map(([k, n]) => `| ${nomi[k] || k} | ${n} |`)];
    dice(righe.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Radar\n\n${righe.join('\n')}\n`);
  }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `cambiato=${cambiato ? 'si' : 'no'}\n`);
}
