// Il Radar: due volte al giorno cerca sul web giochi per browser fatti con l'AI e li divide per modello.
// Fonti: la ricerca pubblica di GitHub e gli «Show HN» di Hacker News. Tiene solo quelli che si aprono.
// Le regole stanno in sito.config.json, alla voce "radar".
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, leggi, slugga, RADICE } from './dati.mjs';
import { FAMIGLIE, modelloDi } from './modello.mjs';
import { chiamata, visita } from './posta.mjs';

const REGOLE = [
  ['in-due', /\b(two-?player|2-?player|local-?multiplayer|hot-?seat|couch-?co-?op)\b/],
  ['musica', /\b(rhythm|music(al)?|beat|piano|synth|drum)s?\b/],
  ['corse', /\b(rac(e|er|ing)|driv(e|ing)|drift(ing)?|karts?|cars?|formula-?1|f1)\b/],
  ['rompicapo', /\b(puzzles?|sudoku|wordle|word-?game|match-?3|sokoban|2048|minesweeper|crossword|logic|tetris|maze|quiz|memory)\b/],
  ['strategia', /\b(strategy|tower-?defen[cs]e|turn-?based|4x|rts|chess|deck-?build(er|ing)|card-?game|roguelike|roguelite|rogue-?lite|tactics|auto-?battler|dice)\b/],
  ['simulazione', /\b(simulat(or|ion)|tycoon|management|city-?build(er|ing)|idle|incremental|clicker|sandbox|farm(ing)?|flight)\b/],
  ['avventura', /\b(adventure|rpg|text-?adventure|interactive-?fiction|visual-?novel|story|narrative|exploration|open-?world|dungeon|escape-?room|horror)\b/],
  ['azione', /\b(arcade|shoot(er|'?em-?up)|platformer|runner|flappy|snake|breakout|pong|asteroids|space-?invaders|shmup|action|boss|bullet-?hell|survivors?|fps|retro|run-?and-?gun)\b/],
];
export function categoriaDi(r) {
  const forte = (r.topics || []).join(' ').toLowerCase(), debole = `${r.name.replace(/[-_]/g, ' ')} ${r.description || ''}`.toLowerCase();
  return (REGOLE.find(([, e]) => e.test(forte)) || REGOLE.find(([, e]) => e.test(debole)) || ['esperimenti'])[0];
}
const VIETATE = /\b(nsfw|porn\w*|hentai|xxx|sex(y|ual)?|casino|gambl\w*|betting|slots?|crypto|web3|nft|airdrop|cheats?|hacks?|unblocked)\b/i;
// Personaggi e marchi di altri: i rifacimenti spariscono spesso, e le loro immagini non sono nostre da mostrare.
const DI_ALTRI = /\b(fan-?game|pok[eé]mon|mario|zelda|sonic|nintendo|minecraft|gta|harry potter|star wars|marvel|disney|squid game)\b/i;
const NON_GIOCHI = /\b(engine|framework|template|boilerplate|starter|library|sdk|toolkit|awesome|mcp|plugin|skills?|tutorial|course|benchmark|wrapper|cli|leaderboard|editor|portfolio|asset(s)?-?(pack|generator)|(sprite|level|game)[ -]?generator)\b/i;
const NON_SITI = /(^|\.)(github\.com|gitlab\.com|npmjs\.com|pypi\.org|hub\.docker\.com|youtube\.com|youtu\.be|devpost\.com|apps\.apple\.com|play\.google\.com|steampowered\.com|discord\.(gg|com)|x\.com|twitter\.com|medium\.com|readthedocs\.io|crates\.io|huggingface\.co|linkedin\.com|patreon\.com|ko-fi\.com)$/i;
const sito = (h) => { try { const u = new URL(/^https?:/i.test(h) ? h : `https://${h}`); return u.protocol === 'https:' && !NON_SITI.test(u.hostname) ? u : null; } catch { return null; } };
const corta = (s, n = 140) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 3).replace(/\s\S*$/, '') + '…' : s; };
const grande = (s) => s[0].toUpperCase() + s.slice(1);

/* Una repo di GitHub diventa un candidato, oppure niente. */
export function adatta(r, { radar }) {
  const suo = (r.topics || []).includes(radar.argomento), testo = `${r.name} ${r.description || ''} ${(r.topics || []).join(' ')}`.replace(/_/g, ' '), u = r.homepage && sito(r.homepage);
  if (!u || r.private || r.archived || r.fork || r.disabled || !r.description) return null;
  if (VIETATE.test(testo) || DI_ALTRI.test(testo) || radar.blocca.some((b) => b.toLowerCase() === r.full_name.toLowerCase())) return null;
  if (!suo && (r.stargazers_count < radar.stelleMinime || NON_GIOCHI.test(`${r.name.replace(/[-_]/g, ' ')} ${r.description} ${(r.topics || []).filter((t) => /skill|benchmark|framework|engine$/.test(t)).join(' ')}`))) return null;
  const nome = r.name.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  return { slug: slugga(r.full_name), titolo: grande(nome).slice(0, 48), categoria: categoriaDi(r), breve: corta(r.description), autore: r.owner.login, github: r.owner.login, url: u.href, codice: r.html_url, stelle: r.stargazers_count, etichette: (r.topics || []).filter((t) => !radar.argomentiAI.includes(t) && !radar.argomentiGioco.includes(t) && t !== radar.argomento && !Object.values(FAMIGLIE).some((f) => f.e.test(t)) && !/javascript|typescript|html|css|vite|react|webgl|webgpu|canvas|threejs/.test(t)).slice(0, 4).map((t) => t.replace(/-/g, ' ')), comandi: ['mouse', 'tastiera'], data: (r.pushed_at || '').slice(0, 10) || undefined, da: 'github', suo, _r: r };
}
/* Uno «Show HN» diventa un candidato se il titolo parla di un gioco e di un'AI. */
export function adattaHN(h) {
  const t = (h.title || '').replace(/^Show HN:\s*/i, ''), u = h.url && sito(h.url);
  if (!u || !/\b(games?|puzzle|arcade|platformer|shooter|roguelike|rpg|clicker|racing)\b/i.test(t) || VIETATE.test(t) || DI_ALTRI.test(t) || NON_GIOCHI.test(t) || /\b(for|to) (making|building|creating|share|sharing)\b/i.test(t)) return null;
  const m = modelloDi({ descrizione: t }); if (m.famiglia === 'ignoto') return null;
  const [nome, ...resto] = t.split(/\s+[–—:-]\s+|\s*\(|,\s+/); if (nome.length > 40 || /^(i|my|we|a|an|the)\s.*\b(made|built|game)\b/i.test(nome) || /^(vibe|making|playing)\b/i.test(nome)) return null;
  const breve = corta(resto.join(' ').replace(/\)$/, '') || t); return { slug: `hn-${slugga(nome)}`, titolo: nome, categoria: categoriaDi({ name: nome, description: t }), breve: grande(breve), autore: h.author, url: u.href, modello: m, etichette: [], comandi: ['mouse', 'tastiera'], punti: h.points || 0, data: h.created_at?.slice(0, 10), da: 'hn' };
}
/* Le foto che l'autore ha messo nel README: quasi sempre le più belle. */
export function fotoDa(readme, r) {
  const base = `https://raw.githubusercontent.com/${r.full_name}/${r.default_branch || 'main'}/`, l = [];
  for (const m of String(readme).matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+src=["']([^"']+)/gi)) { let s = (m[1] || m[2]).replace(/^\.?\//, ''); if (!/^https?:/.test(s)) s = base + s; s = s.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\//, 'https://raw.githubusercontent.com/$1/'); if (/^https:\/\/(raw\.githubusercontent\.com|user-images\.githubusercontent\.com|github\.com\/user-attachments)\//.test(s) && !/\.svg|badge|logo|icon|sponsor|button|qr|wechat|avatar|star-?history/i.test(s)) l.push(s); }
  return [...new Set(l)].slice(0, 4);
}
/* README, ultimi commit e file nella cartella principale: è qui che si scopre il modello. */
async function indaga(g, api) {
  const p = `/repos/${g._r.full_name}`, prova = (f) => f.catch(() => null);
  const [rd, cm, fl] = await Promise.all([prova(api('GET', `${p}/readme`)), prova(api('GET', `${p}/commits?per_page=30`)), prova(api('GET', `${p}/contents/`))]);
  const readme = rd?.content ? Buffer.from(rd.content, 'base64').toString('utf8') : '';
  return { modello: modelloDi({ titolo: g.titolo, descrizione: g._r.description, argomenti: g._r.topics, readme, commit: (cm || []).map((c) => c.commit?.message), file: (Array.isArray(fl) ? fl : []).map((f) => f.name) }), foto: fotoDa(readme, g._r) };
}
const insieme = async (l, n, f) => { const out = [], coda = [...l.entries()]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = coda.shift()); ) out[x[0]] = await f(x[1]); })); return out; };

export async function cerca({ api, hn, c = config(), prima = leggi('dati/radar.json', { giochi: [] }), guarda = visita, pausa = 2200, oggi = new Date().toISOString().slice(0, 10) }) {
  const { radar } = c, viste = new Map(), diModello = ['claude', 'claude-code', 'claude-opus', 'codex', 'chatgpt', 'gpt-5', 'gpt-6', 'gemini', 'gemini-cli', 'grok', 'deepseek', 'qwen', 'kimi', 'glm', 'mistral'];
  const domande = [`topic:${radar.argomento}`, ...[...diModello, ...radar.argomentiAI].flatMap((a) => radar.argomentiGioco.map((g) => `topic:${a} topic:${g}`)), ...['made with claude', 'claude opus', 'gpt-5', 'gpt-6', 'gemini 3', 'grok', 'deepseek', 'qwen', 'kimi', 'glm'].map((m) => `browser game "${m}" in:description`)]; let riuscite = 0;
  for (const q of domande) {
    try { const { items } = await api('GET', `/search/repositories?sort=stars&per_page=50&q=${encodeURIComponent(q)}`); riuscite++; for (const r of items) viste.set(r.full_name, r); } catch (e) { console.warn(q, e.message); }
    await new Promise((s) => setTimeout(s, pausa));
  }
  if (!riuscite) throw new Error('GitHub non ha risposto a nessuna ricerca: tengo l’elenco di prima.');
  const nuovi = [...viste.values()].map((r) => adatta(r, c)).filter(Boolean);
  if (radar.hackerNews && hn) for (const q of ['game claude', 'game gpt', 'game gemini', 'game codex', 'game grok', 'game deepseek', 'browser game vibe coded']) try { nuovi.push(...(await hn(q)).map(adattaHN).filter(Boolean)); } catch (e) { console.warn('Hacker News', q, e.message); }

  // Chi c'era già resta: la ricerca di GitHub mostra solo i primi, un gioco non deve sparire perché è sceso in classifica.
  const vecchi = new Map(prima.giochi.map((g) => [g.slug, g])), tutti = new Map(), urli = new Set(), pulito = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').toLowerCase();
  for (const g of [...nuovi.sort((a, b) => (b.suo || 0) - (a.suo || 0) || (b.stelle ?? b.punti ?? 0) - (a.stelle ?? a.punti ?? 0)), ...prima.giochi]) { if (tutti.has(g.slug) || urli.has(pulito(g.url))) continue; urli.add(pulito(g.url)); tutti.set(g.slug, g); }
  let indagini = 280; // il token di Actions ha mille chiamate l'ora: tre per gioco, e quelli già capiti non si riesaminano
  const buoni = await insieme([...tutti.values()].slice(0, radar.massimo * 2), 8, async (g) => {
    const v = await guarda(g.url), era = vecchi.get(g.slug); if (!v.ok) { const giu = (era?.giu || 0) + 1; return era && giu < 4 ? { ...era, giu } : null; } // due giorni di pazienza
    let x = {}; const noto = era?.esaminato && (era.modello?.famiglia !== 'ignoto' || Date.parse(oggi) - Date.parse(era.esaminato) < 14 * 864e5);
    if (g._r && noto) x = { modello: era.modello, foto: era.foto, esaminato: era.esaminato }; else if (g._r) { if (indagini-- <= 0) return era || null; x = { ...(await indaga(g, api)), esaminato: oggi }; }
    const { suo, _r, giu, ...resto } = g, n = { ...resto, ...x, incorpora: v.incorpora, trovato: era?.trovato || oggi };
    if (era) { delete n.giu; if (era.evidenza) n.evidenza = era.evidenza; // quello che è stato scritto a mano vince su quello dedotto
      if (era.curato !== false && era.descrizione) n.descrizione = era.descrizione; if (_r) { n.titolo = era.titolo; n.breve = era.breve; n.categoria = era.categoria; n.etichette = era.etichette?.length ? era.etichette : n.etichette; n.comandi = era.comandi || n.comandi; n.giocatori = era.giocatori; }
      if (n.modello?.famiglia === 'ignoto' && era.modello?.famiglia !== 'ignoto') n.modello = era.modello; }
    if (_r && !suo && !era && n.modello.famiglia === 'ignoto' && !(_r.topics || []).some((t) => radar.argomentiAI.includes(t))) return null; // nessuna traccia di AI
    return JSON.parse(JSON.stringify(n));
  });
  return buoni.filter(Boolean).slice(0, radar.massimo);
}
export const chiediHN = async (q) => { const da = Math.floor(Date.now() / 1000) - 365 * 86400, r = await fetch(`https://hn.algolia.com/api/v1/search?tags=show_hn&hitsPerPage=60&numericFilters=${encodeURIComponent(`created_at_i>${da}`)}&query=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); return (await r.json()).hits; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const c = config(), prima = leggi('dati/radar.json', { giochi: [] }); let cambiato = false;
  if (c.radar.attivo) {
    const giochi = await cerca({ api: chiamata(process.env.GITHUB_TOKEN), hn: chiediHN, c, prima }), firma = (l) => JSON.stringify(l.map(({ stelle, punti, data, giu, esaminato, ...g }) => g).sort((a, b) => a.slug.localeCompare(b.slug)));
    cambiato = firma(giochi) !== firma(prima.giochi) || Date.now() - Date.parse(prima.aggiornato || 0) > 7 * 864e5; if (cambiato) writeFileSync(join(RADICE, 'dati/radar.json'), JSON.stringify({ aggiornato: new Date().toISOString(), giochi }, null, 1) + '\n');
    console.log(`Radar: ${giochi.length} giochi${cambiato ? ', elenco aggiornato' : ', niente di nuovo'}.`); for (const m of c.modelli) { const n = giochi.filter((g) => g.modello?.famiglia === m.id).length; if (n) console.log(`  ${m.nome}: ${n}`); }
  }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `cambiato=${cambiato ? 'si' : 'no'}\n`);
}
