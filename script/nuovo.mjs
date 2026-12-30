// Prepara la cartella di un gioco nuovo:  npm run nuovo -- "Il mio gioco" azione "Claude Opus 5.6"
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { config, RADICE, slugga } from './dati.mjs';
const [titolo, categoria = 'esperimenti', modello = 'Claude Opus 5.6'] = process.argv.slice(2), c = config();
if (!titolo) { console.log('Così: npm run nuovo -- "Il mio gioco" azione "Claude Opus 5.6"'); process.exit(1); }
if (!c.categorie.some((k) => k.id === categoria)) { console.log(`Generi: ${c.categorie.map((k) => k.id).join(', ')}`); process.exit(1); }
const s = slugga(titolo), d = join(RADICE, 'giochi', s); if (existsSync(d)) { console.log(`giochi/${s} esiste già.`); process.exit(1); } mkdirSync(d);
writeFileSync(join(d, 'gioco.json'), JSON.stringify({ titolo, categoria, breve: 'Una frase che fa venire voglia di provarlo.', descrizione: ['Cosa si fa e perché è divertente.'], istruzioni: [['Tocca', 'Salti']], etichette: ['un tasto'], durata: 3, giocatori: '1', comandi: ['tocco', 'tastiera'], autore: c.repo.split('/')[0], modello, data: new Date().toISOString().slice(0, 10), prompt: '' }, null, 2) + '\n');
writeFileSync(join(d, 'index.html'), `<!doctype html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${titolo.replace(/[&<]/g, '')}</title>
<body>
<script src="../_kit/kit.js"></script>
<script>
const K = Kit({ titolo: ${JSON.stringify(titolo)}, testo: 'Tocca per saltare.', colori: { fondo: '#151d27', testo: '#e6edf4', tasto: '#ffc94a', tastoTesto: '#2b1d05' } });
let y, v, ostacoli, punti;
const salta = () => { if (y === 0) { v = 9; K.nota(440, 0.15, 'triangle', 0.15, 0, 880); } };
K.su.giu = salta; K.su.tasto = salta;

K.gioco({
  inizia() { y = 0; v = 0; ostacoli = [1.2]; punti = 0; },
  passo(dt) {
    if (K.bot && ostacoli[0] < 0.4 && ostacoli[0] > 0.3) salta();          // l'anteprima gioca da sola
    y = Math.max(0, y + v * dt * 0.1); v = y > 0 || v > 0 ? v - 26 * dt : 0;
    ostacoli = ostacoli.map((x) => x - dt * (0.45 + punti * 0.01)); if (ostacoli[0] < -0.1) { ostacoli.shift(); punti++; } if (ostacoli.at(-1) < 0.5) ostacoli.push(1.1 + Math.random() * 0.4);
    K.hud(String(punti)); if (Math.abs(ostacoli[0] - 0.2) < 0.03 && y < 0.07) K.fine(punti, { frase: 'Ahia', unita: 'salti' });
  },
  disegna(c) {
    const { W, H } = K, terra = H * 0.75; c.fillStyle = '#151d27'; c.fillRect(0, 0, W, H); c.fillStyle = '#293747'; c.fillRect(0, terra, W, H);
    c.fillStyle = '#ffe19a'; c.beginPath(); c.arc(W * 0.2, terra - 18 - y * H, 18, 0, 7); c.fill(); c.fillStyle = '#ff9b7a'; for (const x of ostacoli) c.fillRect(x * W - 10, terra - H * 0.06, 20, H * 0.06);
  },
});
</script>
`);
console.log(`Pronto: giochi/${s}/index.html e gioco.json\nProvalo con: npm run dev  →  http://localhost:4321/giochi/${s}/\nLa copertina la fotografa il sito da solo quando pubblichi.`);
