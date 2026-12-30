// Procura le immagini dei giochi.
//   node script/copertine.mjs            fotografa i giochi della casa senza copertina
//   node script/copertine.mjs marea      rifà quella di un gioco della casa
//   node script/copertine.mjs --web      immagini dei giochi trovati sul web, in .cache/immagini (lo usa il workflow)
//   --conta                              dice quante ne mancano e basta
// Per i giochi del web usa prima le immagini che l'autore ha messo nel README, poi fotografa il gioco.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { leggiCatalogo, RADICE } from './dati.mjs';
import { servi } from './servi.mjs';

const argomenti = process.argv.slice(2), web = argomenti.includes('--web'), scelti = argomenti.filter((a) => !a.startsWith('--')), LIMITE = 70;
const { giochi } = leggiCatalogo(), cache = join(RADICE, '.cache/immagini'); mkdirSync(cache, { recursive: true });
const eta = (p) => (existsSync(p) ? (Date.now() - statSync(p).mtimeMs) / 864e5 : Infinity);
const haCasa = (g) => ['jpg', 'png', 'webp'].some((e) => existsSync(join(RADICE, 'giochi', g.slug, `copertina.${e}`)));
const lista = giochi.filter((g) => {
  if (scelti.length) return scelti.includes(g.slug);
  if (g.fonte === 'casa') return !haCasa(g) && (!web || eta(join(cache, `${g.slug}-0.jpg`)) > 30);
  return web && !existsSync(join(RADICE, 'dati/immagini', `${g.slug}-0.jpg`)) && eta(join(cache, `${g.slug}-0.jpg`)) > 45 && eta(join(cache, `${g.slug}.no`)) > 7;
}).slice(0, LIMITE);
if (argomenti.includes('--conta')) { console.log(`quante=${lista.length}`); process.exit(0); }
if (!lista.length) { console.log('Immagini: niente da fare.'); process.exit(0); }

const { chromium } = await import('playwright').catch(() => createRequire(process.env.PLAYWRIGHT_DA || import.meta.url)('playwright'));
const server = await servi(RADICE, 0), porta = server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const VUOTA = 13000; // sotto questo peso una foto 1280×720 è quasi sempre uno schermo vuoto
const foto = (p) => p.screenshot({ type: 'jpeg', quality: 80, timeout: 20000 });

async function casa(g) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  try { await p.goto(`http://127.0.0.1:${porta}/giochi/${g.slug}/index.html?anteprima`); await p.waitForTimeout(g.copertinaMs ?? 4000); writeFileSync(web ? join(cache, `${g.slug}-0.jpg`) : join(RADICE, 'giochi', g.slug, 'copertina.jpg'), await foto(p)); return 1; } finally { await p.close(); }
}
async function delWeb(g) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' }), prese = [];
  try {
    if (g.foto?.length) { const p = await ctx.newPage(); for (const u of g.foto) { try { await p.setContent(`<body style="margin:0;background:#0e141b"><img src="${u.replace(/"/g, '%22')}" style="width:1280px;height:720px;object-fit:cover;display:block">`, { timeout: 15000 }); const [w, h] = await p.evaluate(async () => { const i = document.images[0]; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }); if (w < 480 || w / h < 1 || w / h > 2.4) continue; const b = await foto(p); if (b.length > VUOTA) prese.push(b); } catch {} } await p.close(); }
    if (!prese.length) {
      const p = await ctx.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {})); const r = await p.goto(g.url, { waitUntil: 'load', timeout: 30000 }); if (r && !r.ok()) throw new Error(`risponde ${r.status()}`); await p.waitForTimeout(9000);
      const a = await foto(p); await p.mouse.click(640, 400).catch(() => {}); await p.keyboard.press('Enter').catch(() => {}); await p.waitForTimeout(7000); const b = p.url().split('#')[0] === g.url.split('#')[0] || new URL(p.url()).host === new URL(g.url).host ? await foto(p).catch(() => null) : null;
      for (const x of [a, b]) if (x && x.length > VUOTA) prese.push(x); if (prese.length === 2 && prese[1].length > prese[0].length * 1.6) prese.reverse(); // se la partita è più ricca della schermata iniziale, va davanti
    }
  } finally { await ctx.close(); }
  prese.slice(0, 4).forEach((b, i) => writeFileSync(join(cache, `${g.slug}-${i}.jpg`), b)); return prese.length;
}
const coda = [...lista]; let ok = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let g; (g = coda.shift()); ) { let n = 0; try { n = await (g.fonte === 'casa' ? casa(g) : delWeb(g)); } catch (e) { console.warn('✗', g.slug, String(e.message).split('\n')[0]); } if (n) { ok++; console.log('✓', g.slug, n); } else if (g.fonte !== 'casa') writeFileSync(join(cache, `${g.slug}.no`), ''); }
}));
console.log(`Immagini: ${ok} su ${lista.length}.`); await browser.close(); server.close();
