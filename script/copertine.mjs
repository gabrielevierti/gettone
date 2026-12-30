// Procura le immagini dei giochi.
//   node script/copertine.mjs                    fotografa i giochi della casa senza copertina
//   node script/copertine.mjs marea              rifà quella di un gioco della casa
//   node script/copertine.mjs --web --autori     scarica le immagini scelte dagli autori (svelto, senza browser)
//   node script/copertine.mjs --web --foto       apre i giochi rimasti senza e li fotografa (lento)
//   --minuti 40    si ferma dopo un po': quello che resta si fa al giro dopo
//   --conta        dice quante foto mancano e basta
// Ogni gioco del web ha <slug>-0.webp, fino a -3, e una miniatura <slug>-m.webp per le griglie, in .cache/immagini.
import { appendFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { leggi, leggiCatalogo, RADICE } from './dati.mjs';
import { servi } from './servi.mjs';

const arg = process.argv.slice(2), ha = (x) => arg.includes(x), minuti = Number(arg[arg.indexOf('--minuti') + 1]) || 40, scelti = arg.filter((a, i) => !a.startsWith('--') && arg[i - 1] !== '--minuti'), fine = Date.now() + (ha('--minuti') ? minuti : 600) * 60000;
const da = async (n) => import(n).catch(() => createRequire(process.env.MODULI_DA || import.meta.url)(n));
const { giochi } = leggiCatalogo(), cache = join(RADICE, '.cache/immagini'), oggi = new Date().toISOString().slice(0, 10); mkdirSync(cache, { recursive: true });
const esce = (k, v) => { console.log(`${k}=${v}`); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const apriBrowser = async () => (await da('playwright')).chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });

/* ------------------------------------------------ giochi della casa */
if (!ha('--web')) {
  const haCasa = (g) => ['jpg', 'png', 'webp'].some((e) => existsSync(join(RADICE, 'giochi', g.slug, `copertina.${e}`))), lista = giochi.filter((g) => g.fonte === 'casa' && (scelti.length ? scelti.includes(g.slug) : !haCasa(g)));
  if (!lista.length) { console.log('Immagini: niente da fare.'); process.exit(0); }
  const server = await servi(RADICE, 0), b = await apriBrowser();
  for (const g of lista) { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(`http://127.0.0.1:${server.address().port}/giochi/${g.slug}/index.html?anteprima`); await p.waitForTimeout(g.copertinaMs ?? 4000); writeFileSync(join(RADICE, 'giochi', g.slug, 'copertina.jpg'), await p.screenshot({ type: 'jpeg', quality: 80 })); await p.close(); console.log('✓', g.slug); }
  await b.close(); server.close(); process.exit(0);
}

/* ------------------------------------------------ giochi del web */
const pronte = new Set([...readdirSync(cache), ...(existsSync(join(RADICE, 'dati/immagini')) ? readdirSync(join(RADICE, 'dati/immagini')) : [])].filter((f) => /-0\.(webp|jpg)$/.test(f)).map((f) => f.replace(/-0\.\w+$/, '')));
const stato = leggi('.cache/immagini/stato.json', {}), giorni = (d) => (d ? (Date.parse(oggi) - Date.parse(d)) / 864e5 : Infinity), salva = () => writeFileSync(join(cache, 'stato.json'), JSON.stringify(stato));
const senza = giochi.filter((g) => g.fonte !== 'casa' && !pronte.has(g.slug)).sort((a, b) => (b.pregio || 0) + (b.evidenza ? 99 : 0) - (a.pregio || 0) - (a.evidenza ? 99 : 0));
const daScaricare = senza.filter((g) => g.foto?.length && giorni(stato[g.slug]?.autori) > 30), daFotografare = senza.filter((g) => g.da !== 'itch' && (!g.foto?.length || stato[g.slug]?.autori) && giorni(stato[g.slug]?.foto) > (stato[g.slug]?.caduto < 4 ? 3 : 21));
if (ha('--conta')) { esce('scaricare', daScaricare.length); esce('quante', daFotografare.length); process.exit(0); }

const sharp = (await da('sharp')).default ?? (await da('sharp')); sharp.cache(false);
/* Una foto quasi tutta di un colore è uno schermo vuoto, non un gioco. */
const piena = async (b) => { const s = await sharp(b).resize(160, 90, { fit: 'cover' }).stats(); return s.entropy > 0.9 && Math.max(...s.channels.slice(0, 3).map((c) => c.stdev)) > 6 ? s.entropy : 0; };
async function tieni(slug, foto) {
  let n = 0; for (const b of foto.slice(0, 4)) { await sharp(b).rotate().resize({ width: 960, height: 540, fit: 'cover', position: 'attention', withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(cache, `${slug}-${n}.webp`)); if (!n) await sharp(b).rotate().resize({ width: 416, height: 234, fit: 'cover', position: 'attention', withoutEnlargement: true }).webp({ quality: 66 }).toFile(join(cache, `${slug}-m.webp`)); n++; }
  return n;
}
async function scarica(u, itch) {
  const r = await fetch((process.env.SPECCHIO || '') + u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; Gettone)' } }); if (!r.ok || +r.headers.get('content-length') > 12e6) { r.body?.cancel().catch(() => {}); return null; }
  const b = Buffer.from(await r.arrayBuffer()), m = await sharp(b).metadata(), l = m.width / (m.pageHeight || m.height); if (m.format === 'svg' || m.width < (itch ? 200 : 400) || l < (itch ? 0.7 : 1.05) || l > 2.7) return null; const ferma = await sharp(b, { pages: 1 }).toFormat('png').toBuffer(); return (await piena(ferma)) ? ferma : null;
}
const corri = async (lista, n, f) => { const coda = [...lista]; let ok = 0, fatti = 0; await Promise.all(Array.from({ length: n }, async () => { for (let g; Date.now() < fine && (g = coda.shift()); ) { try { const n = await f(g); if (n) ok++; } catch (e) { if (ha('--parla')) console.warn('✗', g.slug, String(e.message).split('\n')[0]); } if (++fatti % 100 === 0) { console.log(`  ${fatti} su ${lista.length}, ${ok} riuscite`); salva(); } } })); return { ok, restano: coda.length }; };

if (ha('--autori')) {
  const r = await corri(daScaricare, 16, async (g) => { const prese = []; for (const u of g.foto) { const b = await scarica(u, g.da === 'itch').catch(() => null); if (b) prese.push(b); } (stato[g.slug] ||= {}).autori = oggi; return prese.length && tieni(g.slug, prese); });
  salva(); console.log(`Immagini degli autori: ${r.ok} su ${daScaricare.length}.`); esce('scaricate', r.ok);
}
if (ha('--foto')) {
  let b = await apriBrowser(), usi = 0, rinnovo; const pagina = async () => { if (!b.isConnected() || (usi++ && usi % 120 === 0)) await (rinnovo ||= (async () => { const v = b; b = await apriBrowser(); setTimeout(() => v.close().catch(() => {}), 60000); rinnovo = null; })()); return b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'it-IT', acceptDownloads: false }); };
  const fotografa = async (g) => {
    const st = (stato[g.slug] ||= {}); st.foto = oggi; st.caduto = (st.caduto || 0) + 1; const ctx = await pagina(), scatta = (p) => p.screenshot({ type: 'jpeg', quality: 88, timeout: 15000 }), dove = (process.env.SPECCHIO || '') + g.url;
    try {
      const p = await ctx.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {})); ctx.on('page', (x) => x !== p && x.close().catch(() => {}));
      const r = await p.goto(dove, { waitUntil: 'domcontentloaded', timeout: 25000 }); if (r && !r.ok()) throw new Error(`risponde ${r.status()}`); const q = +process.env.SVELTO || 1;
      await p.waitForLoadState('load', { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(6000 / q); const a = await scatta(p); await p.mouse.click(640, 400).catch(() => {}); await p.keyboard.press('Enter').catch(() => {}); await p.waitForTimeout(5000 / q);
      const c = new URL(p.url()).host === new URL(dove).host ? await scatta(p).catch(() => null) : null, l = []; for (const x of [a, c]) if (x) { const e = await piena(x); if (e) l.push([e, x]); }
      delete st.caduto; // la pagina si è aperta: se la foto è vuota non serve riprovare presto
      if (l.length === 2 && l[1][0] > l[0][0] + 0.4) l.reverse(); return l.length && (await tieni(g.slug, l.map(([, x]) => x))); // se la partita è più ricca della schermata iniziale, va davanti
    } finally { await Promise.race([ctx.close(), new Promise((s) => setTimeout(s, 5000))]).catch(() => {}); }
  };
  const r = await corri(daFotografare, +process.env.INSIEME || 4, (g) => Promise.race([fotografa(g), new Promise((_, no) => setTimeout(() => no(new Error('troppo lento')), 70000))]));
  salva(); await b.close().catch(() => {}); console.log(`Foto: ${r.ok} su ${daFotografare.length}, ne restano ${r.restano}.`); esce('fatte', r.ok); esce('restano', r.restano);
}
process.exit(0);
