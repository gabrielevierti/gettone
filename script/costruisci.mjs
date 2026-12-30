// Costruisce il sito in dist/. Nessuna dipendenza: `node script/costruisci.mjs`
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
for (const g of dati.giochi) {
  g.immagini = [];
  const f = g.fonte === 'casa' && ['copertina.jpg', 'copertina.png', 'copertina.webp'].find((n) => existsSync(join(RADICE, 'giochi', g.slug, n)));
  if (f) { g.immagini.push(`giochi/${g.slug}/${f}`); continue; }
  // prima le immagini tenute nella repo, poi quelle raccolte dal workflow
  for (const da of ['dati/immagini', '.cache/immagini']) { for (let i = 0; i < 4; i++) { const p = join(RADICE, da, `${g.slug}-${i}.jpg`); if (!existsSync(p)) break; cpSync(p, join(DIST, 'immagini', `${g.slug}-${i}.jpg`)); g.immagini.push(`immagini/${g.slug}-${i}.jpg`); } if (g.immagini.length) break; }
}
const css = readFileSync(join(RADICE, 'sito/stile.css')), js = readFileSync(join(RADICE, 'sito/app.js'));
scrivi('risorse/stile.css', css); scrivi('risorse/app.js', js);
const P = crea({ ...dati, anteprima, versione: createHash('sha1').update(css).update(js).digest('hex').slice(0, 8) });

scrivi('index.html', P.casa()); scrivi('404.html', P.persa());
for (const n of ['negozio', 'modelli', 'classifica', 'libreria', 'pubblica']) scrivi(`${n}/index.html`, P[n]());
for (const g of dati.giochi) scrivi(`gioco/${g.slug}/index.html`, P.gioco(g));
for (const m of P.vivi) scrivi(`modello/${m.id}/index.html`, P.modello(m));
scrivi('catalogo.json', P.json()); scrivi('feed.xml', P.feed()); scrivi('sitemap.xml', P.mappa());
scrivi('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${P.sito}sitemap.xml\n`);
scrivi('app.webmanifest', JSON.stringify({ name: dati.config.nome, short_name: dati.config.nome, description: dati.config.descrizione, start_url: './', display: 'standalone', background_color: '#0e141b', theme_color: '#0e141b', lang: 'it', icons: [{ src: 'risorse/icona-512.png', sizes: '512x512', type: 'image/png' }, { src: 'risorse/icona.svg', sizes: 'any', type: 'image/svg+xml' }] }));
scrivi('.nojekyll', ''); if (dati.config.dominio) scrivi('CNAME', dati.config.dominio);
console.log(`Gettone: ${dati.giochi.length} giochi, ${P.vivi.length} modelli, ${dati.giochi.reduce((a, g) => a + g.voti.n, 0)} voti → dist/`);
