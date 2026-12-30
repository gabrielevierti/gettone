// Costruisce il sito in dist/. Nessuna dipendenza: `node script/costruisci.mjs`
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { leggiCatalogo, RADICE } from './dati.mjs';
import { crea } from './pagine.mjs';

const anteprima = process.argv.includes('--anteprima'), DIST = join(RADICE, 'dist');
const scrivi = (p, s) => { const f = join(DIST, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };
rmSync(DIST, { recursive: true, force: true }); mkdirSync(DIST);

const dati = leggiCatalogo();
cpSync(join(RADICE, 'sito/risorse'), join(DIST, 'risorse'), { recursive: true });
if (dati.config.giochiDellaCasa !== false) cpSync(join(RADICE, 'giochi'), join(DIST, 'giochi'), { recursive: true });
mkdirSync(join(DIST, 'immagini'), { recursive: true });
// prima le immagini tenute nella repo, poi quelle raccolte dai workflow
const dispense = ['dati/immagini', '.cache/immagini'].filter((d) => existsSync(join(RADICE, d))).map((d) => [d, new Set(readdirSync(join(RADICE, d)))]);
const porta = (da, f) => { copyFileSync(join(RADICE, da, f), join(DIST, 'immagini', f)); return `immagini/${f}`; };
for (const g of dati.giochi) {
  g.immagini = []; const casa = g.fonte === 'casa' && ['copertina.jpg', 'copertina.png', 'copertina.webp'].find((n) => existsSync(join(RADICE, 'giochi', g.slug, n)));
  for (const [da, ci] of dispense) { if (ci.has(`${g.slug}-m.webp`)) g.mini ||= porta(da, `${g.slug}-m.webp`); if (casa) continue; for (let i = 0; i < 4; i++) { const f = [`${g.slug}-${i}.webp`, `${g.slug}-${i}.jpg`].find((x) => ci.has(x)); if (!f) break; g.immagini.push(porta(da, f)); } if (g.immagini.length) break; }
  if (casa) g.immagini = [`giochi/${g.slug}/${casa}`]; if (!g.immagini.length) delete g.mini;
}
const css = readFileSync(join(RADICE, 'sito/stile.css')), js = readFileSync(join(RADICE, 'sito/app.js'));
scrivi('risorse/stile.css', css); scrivi('risorse/app.js', js);
const segno = (...x) => x.reduce((h, y) => h.update(y), createHash('sha1')).digest('hex').slice(0, 8);
const P = crea({ ...dati, anteprima, versione: segno(css, js), impronta: segno(JSON.stringify(dati.giochi), new Date().toISOString().slice(0, 10)) });

scrivi('index.html', P.casa()); scrivi('404.html', P.persa());
for (const n of ['negozio', 'modelli', 'classifica', 'libreria', 'pubblica']) scrivi(`${n}/index.html`, P[n]());
for (const g of dati.giochi) scrivi(`gioco/${g.slug}/index.html`, P.gioco(g));
for (const m of P.vivi) scrivi(`modello/${m.id}/index.html`, P.modello(m));
scrivi('indice.json', P.indice()); scrivi('catalogo.json', P.json()); scrivi('feed.xml', P.feed()); scrivi('sitemap.xml', P.mappa());
scrivi('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${P.sito}sitemap.xml\n`);
scrivi('app.webmanifest', JSON.stringify({ name: dati.config.nome, short_name: dati.config.nome, description: dati.config.descrizione, start_url: './', display: 'standalone', background_color: '#0e141b', theme_color: '#0e141b', lang: 'it', icons: [{ src: 'risorse/icona-512.png', sizes: '512x512', type: 'image/png' }, { src: 'risorse/icona.svg', sizes: 'any', type: 'image/svg+xml' }] }));
scrivi('.nojekyll', ''); if (dati.config.dominio) scrivi('CNAME', dati.config.dominio);
console.log(`Gettone: ${dati.giochi.length} giochi (${dati.giochi.filter((g) => g.immagini.length).length} con immagine), ${P.vivi.length} modelli, ${dati.giochi.reduce((a, g) => a + g.voti.n, 0)} voti → dist/`);
