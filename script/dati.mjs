// Legge giochi, recensioni e Radar e li mette insieme in un solo catalogo.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { daTesto } from './modello.mjs';

export const RADICE = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
export const leggi = (p, altrimenti) => { const f = join(RADICE, p); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : altrimenti; };
export const config = () => { const c = leggi('sito.config.json'); if (process.env.GITHUB_REPOSITORY) c.repo = process.env.GITHUB_REPOSITORY; return c; };
export const slugga = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

/* Media bayesiana: un gioco con due voti da 5 non scavalca uno con cento voti da 4,6. */
export const PESO = 5;
export function voti(recensioni, mediaSito = 3.6) {
  const n = recensioni.length, somma = recensioni.reduce((a, r) => a + r.voto, 0);
  return { n, media: n ? somma / n : null, peso: (somma + mediaSito * PESO) / (n + PESO), barre: [1, 2, 3, 4, 5].map((v) => recensioni.filter((r) => r.voto === v).length) };
}

export function leggiCatalogo() {
  const c = config(), conVoti = new Set(existsSync(join(RADICE, 'dati/recensioni')) ? readdirSync(join(RADICE, 'dati/recensioni')) : []), categorie = new Map(c.categorie.map((k) => [k.id, k])), modelli = new Map(c.modelli.map((m) => [m.id, m])), giochi = [];
  const est = join(RADICE, 'dati/esterni');
  if (existsSync(est)) for (const f of readdirSync(est).filter((f) => f.endsWith('.json'))) giochi.push({ slug: f.slice(0, -5), fonte: 'esterno', ...leggi(`dati/esterni/${f}`) });
  const radar = leggi('dati/radar.json', { giochi: [] }), bloccati = new Set(c.radar.blocca.map((b) => slugga(b)));
  const presi = new Set(giochi.flatMap((g) => [g.slug, g.url]));
  for (const g of radar.giochi) if (!bloccati.has(g.slug) && !presi.has(g.slug) && !presi.has(g.url)) giochi.push({ fonte: 'web', ...g });
  if (c.giochiDellaCasa !== false) for (const slug of readdirSync(join(RADICE, 'giochi')).filter((d) => !d.startsWith('_') && statSync(join(RADICE, 'giochi', d)).isDirectory() && existsSync(join(RADICE, 'giochi', d, 'gioco.json')))) giochi.push({ slug, fonte: 'casa', ...leggi(`giochi/${slug}/gioco.json`) });

  for (const g of giochi) {
    if (typeof g.modello === 'string' || !g.modello) g.modello = daTesto(g.modello);
    if (!modelli.has(g.modello.famiglia)) g.modello = { ...g.modello, famiglia: 'ignoto' };
    g.mod = modelli.get(g.modello.famiglia); if (!categorie.has(g.categoria)) g.categoria = 'esperimenti';
    g.cat = categorie.get(g.categoria); g.colore ||= g.mod.colore; g.data ||= g.trovato;
    g.recensioni = (conVoti.has(`${g.slug}.json`) ? leggi(`dati/recensioni/${g.slug}.json`, []) : []).sort((a, b) => b.data.localeCompare(a.data));
  }
  const tutte = giochi.flatMap((g) => g.recensioni), media = tutte.length >= 10 ? tutte.reduce((a, r) => a + r.voto, 0) / tutte.length : 3.6;
  for (const g of giochi) g.voti = voti(g.recensioni, media);
  giochi.sort((a, b) => (b.data || '').localeCompare(a.data || '') || a.titolo.localeCompare(b.titolo));
  return { config: c, giochi, radarAggiornato: radar.aggiornato };
}
