// Legge le issue della repo e le trasforma in dati: recensioni e giochi esterni.
// Gira nel workflow «Posta». Il testo delle issue è scritto da sconosciuti: qui dentro è sempre
// e solo testo, non finisce mai in una shell e viene ripulito prima di essere salvato.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggi, leggiCatalogo, config, slugga, RADICE } from './dati.mjs';
import { daTesto } from './modello.mjs';

/* ---- lettura del modulo ---- */
const CAMPI = { gioco: 'gioco', voto: 'voto', recensione: 'testo', titolo: 'titolo', 'indirizzo del gioco': 'url', genere: 'categoria', 'in una frase': 'breve', 'con quale modello': 'modello', 'durata di una partita': 'durata', descrizione: 'descrizione', prompt: 'prompt' };
export function leggiModulo(corpo) {
  const r = {}; let k = null;
  for (const riga of String(corpo || '').replace(/\r/g, '').split('\n')) {
    const m = riga.match(/^###\s+(.+?)\s*$/), nome = m && CAMPI[m[1].toLowerCase()];
    // Vale la prima volta che un titolo compare: chi scrive «### Voto» dentro il testo non cambia il voto.
    if (nome && !(nome in r)) { k = nome; r[k] = ''; } else if (k) r[k] += riga + '\n';
  }
  for (const n in r) r[n] = pulisci(r[n]); return r;
}
export const pulisci = (s, max = 4000) => String(s).replace(/<!--[\s\S]*?-->/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().replace(/^_No response_$/i, '').replace(/\n{3,}/g, '\n\n').slice(0, max).trim();
export const tipoDi = (issue) => { const m = leggiModulo(issue.body); return 'voto' in m && 'gioco' in m ? 'recensione' : 'url' in m && 'titolo' in m ? 'gioco' : null; };

/* ---- recensioni ---- */
export function recensioneDa(issue, giochi) {
  const m = leggiModulo(issue.body), g = giochi.find((x) => x.slug === m.gioco), voto = Number((m.voto || '').match(/^[1-5]$/)?.[0]), autore = issue.user.login;
  if (!g) return { errore: `Non trovo il gioco «${m.gioco}». Apri la recensione dal pulsante nella sua pagina.` };
  if (!voto) return { errore: 'Il voto dev’essere un numero da 1 a 5.' };
  if ((g.github || g.autore || '').toLowerCase() === autore.toLowerCase()) return { errore: 'Questo gioco è tuo: il voto lo lasciamo dare agli altri.' };
  return { slug: g.slug, titolo: g.titolo, recensione: { autore, voto, testo: pulisci(m.testo || '', 1200), data: (issue.updated_at || issue.created_at || new Date().toISOString()).slice(0, 10), issue: issue.number } };
}
/* Una recensione a testa per gioco: se torni, la nuova prende il posto della vecchia. */
export const aggiungi = (lista, r) => [r, ...lista.filter((x) => x.autore.toLowerCase() !== r.autore.toLowerCase() && x.issue !== r.issue)];

/* ---- giochi proposti ---- */
export function giocoDa(issue, { giochi, categorie }) {
  const m = leggiModulo(issue.body), e = []; let url;
  try { url = new URL(m.url); if (url.protocol !== 'https:' || !url.hostname.includes('.') || /^(\d+\.){3}\d+$|\.local$|^localhost/.test(url.hostname) || url.username) url = null; } catch { url = null; }
  const cat = categorie.find((c) => [c.id, c.nome.toLowerCase()].includes((m.categoria || '').toLowerCase())), durata = parseInt(m.durata, 10);
  if (!m.titolo || m.titolo.length > 60) e.push('Il titolo serve, e deve stare in 60 caratteri.');
  if (!url) e.push('L’indirizzo dev’essere un link pubblico che comincia con https://');
  if (!cat) e.push(`Il genere dev’essere uno di questi: ${categorie.map((c) => c.nome).join(', ')}.`);
  if (!m.breve || m.breve.length > 120) e.push('Serve una frase che lo descriva, sotto i 120 caratteri.');
  const doppio = url && giochi.find((g) => g.url === url.href && g.issue !== issue.number); if (doppio) e.push(`Quell’indirizzo è già nel catalogo, come «${doppio.titolo}».`);
  if (e.length) return { errori: e };
  let slug = slugga(m.titolo) || `gioco-${issue.number}`; if (giochi.some((g) => g.slug === slug && g.issue !== issue.number)) slug += `-${issue.number}`;
  return { slug, gioco: { titolo: m.titolo, categoria: cat.id, breve: m.breve, descrizione: (m.descrizione || '').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean), autore: issue.user.login, github: issue.user.login, modello: daTesto(m.modello), durata: durata > 0 && durata <= 600 ? durata : undefined, url: url.href, prompt: m.prompt || undefined, data: new Date().toISOString().slice(0, 10), issue: issue.number } };
}

/* ---- il giro ---- */
export async function smista({ api, evento = {}, c = config() }) {
  const base = `/repos/${c.repo}`, padrone = c.repo.split('/')[0].toLowerCase(); let cambiato = false;
  const scrivi = (p, d) => { const f = join(RADICE, p), s = JSON.stringify(d, null, 2) + '\n'; if (existsSync(f) && readFileSync(f, 'utf8') === s) return; mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, s); cambiato = true; };
  const togli = (n) => {
    for (const d of ['dati/recensioni', 'dati/esterni']) for (const f of existsSync(join(RADICE, d)) ? readdirSync(join(RADICE, d)).filter((x) => x.endsWith('.json')) : []) {
      const p = `${d}/${f}`, x = leggi(p);
      if (Array.isArray(x)) { const y = x.filter((r) => r.issue !== n); if (y.length !== x.length) scrivi(p, y); } else if (x.issue === n) { rmSync(join(RADICE, p)); cambiato = true; }
    }
  };
  if (evento.action === 'deleted' && evento.issue) { togli(evento.issue.number); }
  // Si guardano tutte le issue aperte, non solo quella dell'evento: se due arrivano insieme non se ne perde nessuna.
  const code = []; for (let p = 1; p <= 10; p++) { const l = await api('GET', `${base}/issues?state=open&per_page=100&page=${p}`); code.push(...l.filter((i) => !i.pull_request)); if (l.length < 100) break; }
  if (evento.issue && evento.action !== 'deleted' && !code.some((i) => i.number === evento.issue.number)) code.push(evento.issue);
  code.sort((a, b) => a.number - b.number);
  const parenti = c.dominio ? `https://${c.dominio}/` : `https://${padrone}.github.io/${c.repo.split('/')[1]}/`;

  for (const i of code) {
    const tipo = tipoDi(i), et = i.labels.map((l) => l.name ?? l), qui = evento.issue?.number === i.number, dice = (body) => api('POST', `${base}/issues/${i.number}/comments`, { body }), segna = (labels) => api('POST', `${base}/issues/${i.number}/labels`, { labels }), stacca = (l) => et.includes(l) && api('DELETE', `${base}/issues/${i.number}/labels/${encodeURIComponent(l)}`), chiudi = (state_reason) => i.state !== 'closed' && api('PATCH', `${base}/issues/${i.number}`, { state: 'closed', state_reason });
    if (!tipo) continue;
    if (et.includes('rimossa')) { togli(i.number); await chiudi('not_planned'); continue; }
    if (i.state === 'closed' && !(qui && evento.action === 'edited') && !(qui && et.includes('approvato'))) continue;
    try {
      const { giochi } = leggiCatalogo();
      if (tipo === 'recensione') {
        const r = recensioneDa(i, giochi);
        if (r.errore) { await dice(r.errore); await chiudi('not_planned'); continue; }
        const f = `dati/recensioni/${r.slug}.json`; scrivi(f, aggiungi(leggi(f, []), r.recensione));
        await segna(['recensione']); await dice(`Fatto, ${r.recensione.voto} su 5 a **${r.titolo}**. Fra un paio di minuti è qui: ${parenti}gioco/${r.slug}/\n\nHai cambiato idea? Modifica il testo qui sopra e la recensione si aggiorna.`); await chiudi('completed');
      } else {
        const approvato = et.includes('approvato') || c.moderazione === 'auto' || i.user.login.toLowerCase() === padrone, modificata = qui && evento.action === 'edited';
        if (!approvato && !modificata && (et.includes('in-attesa') || et.includes('da-correggere'))) continue;
        const r = giocoDa(i, { giochi, categorie: c.categorie });
        if (r.errori) { await segna(['da-correggere']); await stacca('approvato'); await dice(`Manca poco:\n\n${r.errori.map((e) => `- ${e}`).join('\n')}\n\nModifica il testo qui sopra e lo ricontrollo da solo.`); continue; }
        await stacca('da-correggere');
        if (!approvato) { await segna(['gioco', 'in-attesa']); if (!et.includes('in-attesa')) await dice('Ricevuto. Appena qualcuno l’ha provato e approvato, va online da solo.'); continue; }
        const v = await visita(r.gioco.url); if (!v.ok) { await segna(['da-correggere']); await stacca('approvato'); await dice(`L’indirizzo non risponde (${v.motivo}). Quando il gioco è online modifica il testo qui sopra e riprovo.`); continue; }
        r.gioco.incorpora = v.incorpora; scrivi(`dati/esterni/${r.slug}.json`, r.gioco);
        await stacca('in-attesa'); await segna(['gioco', 'pubblicato']); await dice(`**${r.gioco.titolo}** è su Gettone. Fra un paio di minuti la scheda è qui: ${parenti}gioco/${r.slug}/`); await chiudi('completed');
      }
    } catch (e) { console.error(`Issue ${i.number}:`, e.message); process.exitCode = 1; }
  }
  return cambiato;
}

/* Il gioco si apre? E si lascia mostrare dentro la scheda? */
export async function visita(url) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Gettone (+https://github.com)' } });
    if (!r.ok) return { ok: false, motivo: `errore ${r.status}` }; if (!/html/.test(r.headers.get('content-type') || '')) return { ok: false, motivo: 'non è una pagina web' };
    const csp = r.headers.get('content-security-policy') || ''; return { ok: true, incorpora: !r.headers.get('x-frame-options') && !/frame-ancestors(?!\s+\*)/.test(csp) };
  } catch (e) { return { ok: false, motivo: e.name === 'TimeoutError' ? 'troppo lento' : 'irraggiungibile' }; }
}
export const chiamata = (token, radice = process.env.GITHUB_API_URL || 'https://api.github.com') => async (metodo, p, corpo) => {
  const r = await fetch(radice + p, { method: metodo, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'gettone' }, body: corpo && JSON.stringify(corpo) });
  if (!r.ok) throw new Error(`${metodo} ${p.split('?')[0]}: ${r.status}`); return r.status === 204 ? null : r.json();
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const evento = process.env.GITHUB_EVENT_PATH && process.env.GITHUB_EVENT_NAME === 'issues' ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) : {};
  const cambiato = await smista({ api: chiamata(process.env.GITHUB_TOKEN), evento });
  console.log(cambiato ? 'Posta: ci sono novità.' : 'Posta: niente di nuovo.'); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `cambiato=${cambiato ? 'si' : 'no'}\n`);
}
