// Controlla che ogni gioco abbia una scheda completa. Gira a ogni pull request e prima di pubblicare.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { config, RADICE } from './dati.mjs';
import { daTesto } from './modello.mjs';

const cat = new Set(config().categorie.map((c) => c.id)), guai = [], avvisi = [], peso = (d) => readdirSync(d, { withFileTypes: true }).reduce((a, f) => a + (f.isDirectory() ? peso(join(d, f.name)) : statSync(join(d, f.name)).size), 0);
const cartelle = readdirSync(join(RADICE, 'giochi'), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name);
for (const s of cartelle) {
  const d = join(RADICE, 'giochi', s), male = (t) => guai.push(`${s}: ${t}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) male('il nome della cartella dev’essere minuscolo, con i trattini');
  if (!existsSync(join(d, 'gioco.json'))) { male('manca gioco.json'); continue; }
  if (!existsSync(join(d, 'index.html'))) male('manca index.html');
  let g; try { g = JSON.parse(readFileSync(join(d, 'gioco.json'), 'utf8')); } catch (e) { male(`gioco.json non si legge (${e.message})`); continue; }
  for (const k of ['titolo', 'categoria', 'breve', 'autore', 'data']) if (!g[k] || typeof g[k] !== 'string') male(`in gioco.json manca «${k}»`);
  if (g.categoria && !cat.has(g.categoria)) male(`il genere «${g.categoria}» non esiste: ${[...cat].join(', ')}`);
  if (g.breve?.length > 120) male('«breve» è troppo lunga, massimo 120 caratteri');
  if (g.data && !/^\d{4}-\d{2}-\d{2}$/.test(g.data)) male('«data» va scritta come 2026-12-29');
  if (!g.modello || daTesto(g.modello).famiglia === 'ignoto') male('in «modello» scrivi con quale modello è stato fatto, per esempio "Claude Opus 5.6"');
  if (g.colore && !/^#[0-9a-f]{6}$/i.test(g.colore)) male('«colore» va scritto come #ff9b7a');
  if (g.durata && !(g.durata > 0)) male('«durata» è in minuti, un numero');
  if (peso(d) > 20e6) male('la cartella supera i 20 MB');
  if (existsSync(join(d, 'index.html')) && /<script[^>]+src=["']https?:/i.test(readFileSync(join(d, 'index.html'), 'utf8'))) avvisi.push(`${s}: carica script da altri siti. Funziona, ma si rompe se quelli spariscono.`);
}
for (const a of avvisi) console.log('Attenzione,', a); for (const g of guai) console.error('✗', g);
console.log(guai.length ? `${guai.length} cose da sistemare.` : `${cartelle.length} giochi, tutto a posto.`); process.exit(guai.length ? 1 : 0);
