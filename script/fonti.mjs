// Da dove arrivano i giochi. Ogni fonte è una funzione che restituisce candidati nella stessa forma:
// se una non risponde, le altre vanno avanti lo stesso.
//
//   jam      Vibe Jam, la gara annuale di giochi scritti quasi per intero dall'AI  (API pubblica)
//   itch     itch.io, giochi web gratuiti con «codice fatto con l'AI» dichiarato   (feed RSS)
//   github   repo pubbliche di giochi con un sito e una traccia del modello        (API GraphQL)
//   hf       Hugging Face, Space statici fatti con DeepSite e simili               (API pubblica)
//   hn       Hacker News, gli «Show HN» di giochi che parlano di AI                (API di Algolia)
import { slugga } from './dati.mjs';
import { FAMIGLIE, iaDetta, modelloDi, strumentoDi } from './modello.mjs';

/* ------------------------------------------------ regole comuni */
const REGOLE = [
  ['in-due', /\b(two-?player|2-?player|local-?multiplayer|hot-?seat|couch-?co-?op)\b/],
  ['musica', /\b(rhythm|music(al)?|beat|piano|synth|drum)s?\b/],
  ['corse', /\b(rac(e|er|ing)|driv(e|ing)|drift(ing)?|karts?|cars?|formula-?1|f1)\b/],
  ['rompicapo', /\b(puzzles?|sudoku|wordle|word-?game|match-?3|sokoban|2048|minesweeper|crossword|logic|tetris|maze|quiz|trivia|memory|educational|language-learning)\b/],
  ['strategia', /\b(strategy|tower-?defen[cs]e|td|turn-?based|4x|rts|chess|deck-?build(er|ing)|card-?game|roguelike|roguelite|rogue-?lite|tactics|auto-?battler|dice)\b/],
  ['simulazione', /\b(simulat(or|ion)|tycoon|management|city-?build(er|ing)|idle|incremental|clicker|sandbox|farm(ing)?|flight)\b/],
  ['avventura', /\b(adventure|rpg|role ?playing|text-?adventure|interactive-?fiction|visual-?novel|story|narrative|exploration|open-?world|dungeon|escape-?room|horror|point and click)\b/],
  ['azione', /\b(arcade|shoot(er|'?em-?up)|platform(er)?|runner|flappy|snake|breakout|pong|asteroids|space-?invaders|shmup|action|boss|bullet-?hell|surviv(al|ors?)|fighting|sports?|fps|retro|run-?and-?gun|stealth)\b/],
];
const primaRegola = (t) => REGOLE.find(([, e]) => e.test(t))?.[0];
export function categoriaDi(r) {
  const forte = (r.topics || []).join(' ').toLowerCase(), debole = `${r.name.replace(/[-_]/g, ' ')} ${r.description || ''}`.toLowerCase();
  return primaRegola(forte) || primaRegola(debole) || 'esperimenti';
}
const VIETATE = /\b(nsfw|porn\w*|hentai|xxx|sex(y|ual)?|erotic\w*|lewd|nud(e|ity)|fetish|onlyfans|adults? only|strip-?poker|casino|gambl\w*|betting|slots?|crypto|web3|nft|airdrop|memecoin|solana|play-?to-?earn|cheats?|hacks?|unblocked)\b|\b18\+/i;
// Personaggi e marchi di altri: i rifacimenti spariscono spesso, e le loro immagini non sono nostre da mostrare.
const DI_ALTRI = /\b(fan-?(made )?game|pok[eé]mon|(super )?mario|zelda|sonic|nintendo|minecraft|gta|roblox|fortnite|harry potter|star wars|star trek|marvel|disney|batman|spider-?man|naruto|dragon ?ball|one piece|among us|pac-?man|squid game|hello kitty|sponge ?bob|simpsons|shrek)\b/i;
const NON_GIOCHI = /\b(engine|framework|template|boilerplate|starter|library|sdk|toolkit|awesome|mcp|plugin|skills?|tutorial|course|benchmark|wrapper|cli|leaderboard|editor|portfolio|asset(s)?-?(pack|generator)|(sprite|level|game)[ -]?(generator|maker|creator|builder|studio))\b/i;
const NON_SITI = /(^|\.)(github\.com|gitlab\.com|npmjs\.com|pypi\.org|hub\.docker\.com|youtube\.com|youtu\.be|devpost\.com|apps\.apple\.com|testflight\.apple\.com|play\.google\.com|steampowered\.com|discord\.(gg|com)|x\.com|twitter\.com|medium\.com|readthedocs\.io|crates\.io|huggingface\.co|linkedin\.com|patreon\.com|ko-fi\.com|replit\.com|lovable\.dev|reddit\.com|t\.me|notion\.site|google\.com|gumroad\.com)$/i;
const NOMI_VUOTI = /^(tests?|untitled.*|new (game|project)|my (game|app|project)|index|games?|app|demo|home|deepsite project|vite.*|react app|project ?\d*|none|n\/?a)$/i;
export const GIOCO = /\b(games?|gameplay|jeu|juego|gioco|jogo|spiel|puzzles?|arcade|platformer|shooter|roguelike|roguelite|rpg|clicker|racing|racer|tetris|snake|pong|sudoku|chess|2048|minesweeper|tower ?defen[cs]e|breakout|solitaire|simulator|dungeon|flappy|asteroids|space ?invaders|visual ?novel)\b|游戏|ゲーム|게임/i;

export const pulito = (s) => String(s ?? '').replace(/<(script|style)\b[\s\S]*?(<\/\1>|$)/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => { try { return String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : +n); } catch { return ' '; } }).replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[n]).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
export const corta = (s, n = 140) => { s = pulito(s); return s.length > n ? s.slice(0, n - 3).replace(/\s\S*$/, '') + '…' : s; };
const grande = (s) => s && s[0].toUpperCase() + s.slice(1);
const giorno = (d) => { const t = new Date(d); return Number.isNaN(+t) ? undefined : t.toISOString().slice(0, 10); };
export const sito = (h) => { try { const u = new URL(/^https?:/i.test(h) ? h : `https://${h}`); u.protocol = 'https:'; u.hash = u.hash.startsWith('#/') ? u.hash : ''; for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|fbclid)/i.test(k)) u.searchParams.delete(k); return u.hostname.includes('.') && !u.username && !u.port && !/^[\d.]+$|\.(local|internal)$/.test(u.hostname) && !NON_SITI.test(u.hostname) ? u : null; } catch { return null; } };
/* Lo stesso gioco segnalato in due posti ha lo stesso indirizzo, a meno di fronzoli. */
export const chiaveUrl = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/(index\.html?)?([?#].*)?$/i, '$2').toLowerCase();
const accettabile = (titolo, testo) => /[\p{L}\d]/u.test(titolo) && titolo.length > 1 && !NOMI_VUOTI.test(titolo) && !VIETATE.test(testo) && !DI_ALTRI.test(testo);
const log2 = (n) => +Math.log2(1 + Math.max(0, n || 0)).toFixed(1);

/* ------------------------------------------------ rete: riprova con calma, e rispetta chi dice di aspettare */
const dormi = (ms) => new Promise((s) => setTimeout(s, process.env.SVELTO ? 0 : ms)); // SVELTO serve solo alle prove
export const creaPrendi = ({ agente = 'Gettone', base = (u) => u, fetch: f = globalThis.fetch } = {}) => async (url, { ms = 25000, tentativi = 3, ...altro } = {}) => {
  for (let i = 1; ; i++) {
    let r, errore; try { r = await f(base(url), { signal: AbortSignal.timeout(ms), ...altro, headers: { 'user-agent': agente, ...altro.headers } }); if (r.ok) return r; errore = new Error(`${new URL(url).host} risponde ${r.status}`); errore.stato = r.status; } catch (e) { errore = e.name === 'TimeoutError' ? new Error(`${new URL(url).host} è troppo lento`) : e; }
    if (i >= tentativi || (r && r.status < 500 && r.status !== 429)) throw errore;
    await dormi(Math.min(60, Number(r?.headers.get('retry-after')) || 2 ** i) * 1000 * (altro.fretta ?? 1));
  }
};

/* ------------------------------------------------ Vibe Jam */
export function adattaJam(x) {
  const titolo = corta(x.game_name, 60), breve = corta(x.pitch), u = x.game_url && sito(x.game_url), genere = pulito(x.genre), motore = pulito(x.engine), testo = `${titolo} ${breve} ${genere}`; if (!u || x.is_up === false || !accettabile(titolo, testo)) return null;
  const autore = String(x.x_username || '').replace(/[^\w]/g, '').slice(0, 30), cat = primaRegola(genere.toLowerCase()) || categoriaDi({ name: titolo, description: breve }), strumento = strumentoDi({ url: u.href, testo: motore });
  return { slug: slugga(`jam ${titolo} ${autore}`), titolo, categoria: cat, breve: breve || `In gara alla Vibe Jam ${x.year}.`, autore: autore || 'anonimo', url: u.href, modello: modelloDi({ descrizione: breve, strumento: `${motore} ${strumento || ''}`, url: u.href }), strumento, etichette: genere.split(/\s*[,/]\s*/).map((s) => s.toLowerCase()).filter((s) => s.length > 2 && s.length < 24).slice(0, 4), comandi: /^y/i.test(x.mobile_ready) ? ['tocco'] : [], giocatori: /^y/i.test(x.multiplayer) ? '2+' : undefined, data: giorno(x.submitted_at), da: 'jam', jam: +x.year || undefined, pregio: 2 };
}
export async function jam({ prendi, pausa = 1100 }) {
  const visti = new Map();
  for (let da = 0, giri = 0; giri < 90; giri++) {
    const d = await (await prendi(`https://vibejam.com/api?up=1&limit=500&offset=${da}`)).json(), l = Object.values(d).find((v) => Array.isArray(v) && v[0]?.game_url) || [];
    const prima = visti.size; for (const x of l) visti.set(`${x.year} ${x.game_url}`, x); da += l.length; if (!l.length || visti.size === prima) break; await dormi(pausa);
  }
  return [...visti.values()].map(adattaJam).filter(Boolean);
}

/* ------------------------------------------------ itch.io */
const GENERI_ITCH = { action: 'azione', platformer: 'azione', shooter: 'azione', fighting: 'azione', survival: 'azione', sports: 'azione', adventure: 'avventura', 'interactive fiction': 'avventura', 'visual novel': 'avventura', 'role playing': 'avventura', racing: 'corse', puzzle: 'rompicapo', educational: 'rompicapo', 'card game': 'strategia', strategy: 'strategia', simulation: 'simulazione', rhythm: 'musica' };
export function adattaItch(voce, pagina = 1) {
  const campo = (n) => { const m = voce.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)); return m ? m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim() : ''; };
  const lungo = pulito(campo('title')), titolo = corta(campo('plainTitle') || lungo.replace(/\s*\[[^\]]*\]/g, ''), 60), breve = corta(campo('description')), u = sito(pulito(campo('link')));
  if (!u || !/\.itch\.io$/.test(u.hostname) || !/<html>\s*yes/i.test(voce) || !/^\D*0(\.00)?\b/.test(campo('price') || '0') || !accettabile(titolo, `${titolo} ${breve}`)) return null;
  const autore = u.hostname.replace('.itch.io', ''), segni = [...lungo.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].toLowerCase()), genere = segni.find((s) => GENERI_ITCH[s]), immagine = pulito(campo('imageurl'));
  return { slug: slugga(`itch ${autore} ${u.pathname}`), titolo, categoria: GENERI_ITCH[genere] || categoriaDi({ name: titolo, description: breve }), breve: breve || `Un gioco di ${autore} su itch.io.`, autore, url: u.href, modello: modelloDi({ titolo, descrizione: breve }), etichette: genere ? [genere] : [], comandi: [], data: giorno(campo('updateDate') || campo('pubDate')), da: 'itch', incorpora: false, foto: /^https:\/\/img\.itch\.zone\//.test(immagine) ? [immagine] : [], pregio: Math.max(0.5, 4 - (pagina - 1) * 0.7) };
}
export async function itch({ prendi, pagine = 6, pausa = 1200 }) {
  const generi = ['', ...Object.keys(GENERI_ITCH).map((g) => `genre-${{ 'role playing': 'rpg' }[g] || g.replace(/ /g, '-')}/`)], visti = new Map(); let riuscite = 0, ultimo;
  for (const g of generi) for (let p = 1; p <= pagine; p++) {
    let testo; try { testo = await (await prendi(`https://itch.io/games/ai-code/${g}platform-web.xml?page=${p}`)).text(); riuscite++; } catch (e) { ultimo = e; break; }
    const voci = testo.split(/<item>/).slice(1); for (const v of voci) { const x = adattaItch(v, p); if (x && !visti.has(x.slug)) visti.set(x.slug, x); }
    await dormi(pausa); if (voci.length < 20) break;
  }
  if (!riuscite) throw ultimo; return [...visti.values()];
}
/* La pagina di un gioco su itch.io: a volte l'autore ci scrive il modello, e ci sono le schermate grandi. */
export function leggiPaginaItch(html) {
  const pezzo = html.match(/class="formatted_description[^"]*"[^>]*>([\s\S]*?)(?:<div class="(?:more_information|game_info|footer|game_comments)|<table|$)/i)?.[1] || '';
  return { testo: pulito(pezzo).slice(0, 6000), foto: [...html.matchAll(/<a[^>]+href="(https:\/\/img\.itch\.zone\/[^"]+)"[^>]*data-image_lightbox/gi), ...html.matchAll(/data-image_lightbox[^>]*href="(https:\/\/img\.itch\.zone\/[^"]+)"/gi)].map((m) => pulito(m[1])).slice(0, 4) };
}

/* ------------------------------------------------ Hugging Face */
export function adattaHF(s) {
  const [padrone, nome] = String(s.id || '').split('/'), carta = s.cardData || {}, segni = s.tags || []; if (!nome || (s.sdk || carta.sdk) !== 'static' || s.private || s.disabled || segni.includes('not-for-all-audiences')) return null;
  const titolo = grande(corta(String(carta.title || nome).replace(/[-_]+/g, ' ').replace(/\bdeepsite\b/gi, '').trim(), 60)) || '', breve = corta(carta.short_description), testo = `${nome.replace(/[-_]/g, ' ')} ${titolo} ${breve}`, fabbrica = segni.find((t) => /^(deepsite|anycoder)/.test(t));
  if (!GIOCO.test(testo) || NON_GIOCHI.test(testo) || !accettabile(titolo, testo) || !(fabbrica || iaDetta(testo))) return null;
  const casa = `${padrone}-${nome}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return { slug: slugga(`hf ${padrone} ${nome}`), titolo, categoria: categoriaDi({ name: titolo, description: `${nome} ${breve}` }), breve: breve || 'Uno Space di Hugging Face fatto con l’AI.', autore: padrone, url: `https://${casa}.static.hf.space/index.html`, codice: `https://huggingface.co/spaces/${s.id}`, modello: modelloDi({ titolo, descrizione: breve }), strumento: strumentoDi({ testo: `${fabbrica || ''} ${testo}` }), etichette: [], comandi: [], data: giorno(s.lastModified || s.createdAt), da: 'hf', pregio: log2(s.likes) };
}
export async function hf({ prendi, pausa = 400 }) {
  const parole = ['game', 'arcade', 'platformer', 'shooter', 'puzzle', 'racing', 'tetris', 'snake', 'pong', 'chess', 'rpg', 'simulator', 'tower-defense', 'flappy', '2048', 'clicker'], visti = new Map(); let riuscite = 0, ultimo;
  const giri = [...['deepsite-v4', 'deepsite-v3', 'deepsite-v2', 'deepsite', 'anycoder'].map((t) => `filter=${t}`), ...parole.map((p) => `filter=static&search=${p}`), 'filter=region:us&search=game'];
  for (const g of giri) { let u = `https://huggingface.co/api/spaces?${g}&sort=likes&direction=-1&limit=500&full=true`;
    for (let p = 0; u && p < 6; p++) { try { const r = await prendi(u); riuscite++; for (const s of await r.json()) visti.set(s.id, s); u = r.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1]; } catch (e) { ultimo = e; break; } await dormi(pausa); } }
  if (!riuscite) throw ultimo; return [...visti.values()].map(adattaHF).filter(Boolean);
}

/* ------------------------------------------------ Hacker News */
export function adattaHN(h) {
  const t = pulito(h.title).replace(/^Show HN:\s*/i, ''), corpo = pulito(h.story_text), u = h.url && sito(h.url);
  if (!u || !/\b(games?|puzzle|arcade|platformer|shooter|roguelike|rpg|clicker|racing)\b/i.test(t) || !accettabile(t, t) || NON_GIOCHI.test(t) || /\b(for|to) (making|building|creating|share|sharing)\b/i.test(t)) return null;
  const m = modelloDi({ descrizione: t, readme: corpo }); if (m.famiglia === 'ignoto' && !iaDetta(`${t}. ${corpo}`)) return null;
  const [nome, ...resto] = t.split(/\s+[–—:-]\s+|\s*\(|,\s+/); if (nome.length > 40 || /^(i|my|we|a|an|the)\s.*\b(made|built|game)\b/i.test(nome) || /^(vibe|making|playing)\b/i.test(nome) || NOMI_VUOTI.test(nome)) return null;
  return { slug: `hn-${slugga(nome)}`, titolo: nome, categoria: categoriaDi({ name: nome, description: t }), breve: grande(corta(resto.join(' ').replace(/\)$/, '') || t)), autore: h.author, url: u.href, modello: m.prova === 'readme' ? { ...m, prova: 'annuncio' } : m, etichette: [], comandi: [], punti: h.points || 0, data: h.created_at?.slice(0, 10), da: 'hn', pregio: log2(h.points) };
}
export async function hn({ prendi, completo = true, pausa = 500 }) {
  const ora = Math.floor(Date.now() / 1000), mese = 30 * 86400, finestre = completo ? Array.from({ length: 24 }, (_, i) => [ora - (i + 1) * mese, ora - i * mese]) : [[ora - mese, ora]], visti = new Map();
  for (const [a, b] of finestre) { for (const h of (await (await prendi(`https://hn.algolia.com/api/v1/search_by_date?query=game&tags=show_hn&hitsPerPage=1000&numericFilters=created_at_i>${a},created_at_i<=${b}`)).json()).hits || []) visti.set(h.objectID ?? h.url, h); await dormi(pausa); }
  return [...visti.values()].map(adattaHN).filter(Boolean);
}

/* ------------------------------------------------ GitHub */
export const CAMPI_REPO = `fragment R on Repository{nameWithOwner name url description homepageUrl stargazerCount isFork isArchived isPrivate isDisabled pushedAt createdAt usesCustomOpenGraphImage openGraphImageUrl owner{login} repositoryTopics(first:20){nodes{topic{name}}} defaultBranchRef{name target{...on Commit{history(first:12){nodes{message}}}}} a:object(expression:"HEAD:README.md"){...on Blob{text}} b:object(expression:"HEAD:readme.md"){...on Blob{text}} radice:object(expression:"HEAD:"){...on Tree{entries{name}}}}`;
export const DOMANDA = `query($q:String!,$n:Int!,$dopo:String){search(query:$q,type:REPOSITORY,first:$n,after:$dopo){repositoryCount pageInfo{hasNextPage endCursor}nodes{...R}}}${CAMPI_REPO}`;
export const domandaRepo = (nomi) => `query{${nomi.map((n, i) => { const [o, r] = n.split('/'); return `r${i}:repository(owner:${JSON.stringify(o)},name:${JSON.stringify(r)}){...R}`; }).join(' ')}}${CAMPI_REPO}`;

/* GraphQL risponde in un modo, il resto del codice ragiona come le API classiche: qui si traduce. */
export const comeRepo = (n) => ({ name: n.name, full_name: n.nameWithOwner, html_url: n.url, description: n.description, homepage: n.homepageUrl, stargazers_count: n.stargazerCount, fork: n.isFork, archived: n.isArchived, private: n.isPrivate, disabled: n.isDisabled, pushed_at: n.pushedAt, created_at: n.createdAt, owner: n.owner, default_branch: n.defaultBranchRef?.name, topics: (n.repositoryTopics?.nodes || []).map((t) => t.topic.name), readme: n.a?.text || n.b?.text || '', commit: (n.defaultBranchRef?.target?.history?.nodes || []).map((c) => c.message), file: (n.radice?.entries || []).map((f) => f.name), cartolina: n.usesCustomOpenGraphImage ? n.openGraphImageUrl : null });

/* Dove si gioca: il sito della repo, un «Play it here» nel README, oppure la sua pagina su GitHub Pages. */
const OSPITI = /(\.github\.io|\.vercel\.app|\.netlify\.app|\.pages\.dev|\.workers\.dev|\.web\.app|\.firebaseapp\.com|\.surge\.sh|\.onrender\.com|\.fly\.dev|\.railway\.app|\.itch\.io|\.lovable\.app|\.bolt\.host|\.replit\.app|\.hf\.space)$/i;
export function doveSiGioca(r) {
  const u = r.homepage && sito(r.homepage); if (u) return u;
  const link = [...String(r.readme || '').matchAll(/\[([^\]]{0,80})\]\((https?:\/\/[^)\s]+)\)|(https:\/\/[^\s)<>"'\]`]+)/g)].map((m) => ({ detto: m[1] || '', u: sito((m[2] || m[3]).replace(/[.,;:]+$/, '')) })).filter((l) => l.u && !/\.(png|jpe?g|gif|svg|webp|mp4)$/i.test(l.u.pathname) && OSPITI.test(l.u.hostname));
  const m = link.find((l) => /\b(play|demo|live|gioca|jugar|jouer|online|try)\b|▶|🎮/i.test(l.detto)) || link[0]; if (m) return m.u;
  return (r.file || []).some((f) => /^index\.html?$/i.test(f)) && r.owner?.login ? new URL(`https://${r.owner.login.toLowerCase()}.github.io/${r.name}/`) : null;
}
export function adatta(r, { radar }) {
  const suo = (r.topics || []).includes(radar.argomento), descrizione = r.description || pulito(String(r.readme || '').replace(/```[\s\S]*?```/g, ' ').split(/\n\s*\n/).map((p) => p.trim()).find((p) => /^[\p{L}*_"“]/u.test(p) && p.length > 25) || '').replace(/[*_`]/g, '');
  const testo = `${r.name} ${descrizione} ${(r.topics || []).join(' ')}`.replace(/_/g, ' '), u = doveSiGioca(r); if (!u || r.private || r.archived || r.fork || r.disabled || !descrizione) return null;
  if (VIETATE.test(testo) || DI_ALTRI.test(testo) || radar.blocca.some((b) => b.toLowerCase() === r.full_name.toLowerCase())) return null;
  if (!suo && (r.stargazers_count < radar.stelleMinime || !GIOCO.test(testo.replace(/-/g, ' ')) || NON_GIOCHI.test(`${r.name.replace(/[-_]/g, ' ')} ${descrizione} ${(r.topics || []).filter((t) => /skill|benchmark|framework|engine$/.test(t)).join(' ')}`))) return null;
  const nome = grande(r.name.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim()).slice(0, 48); if (NOMI_VUOTI.test(nome) && !suo) return null;
  return { slug: slugga(r.full_name), titolo: nome, categoria: categoriaDi({ ...r, description: descrizione }), breve: corta(descrizione), autore: r.owner.login, github: r.owner.login, url: u.href, codice: r.html_url, stelle: r.stargazers_count, etichette: (r.topics || []).filter((t) => !radar.argomentiAI.includes(t) && !radar.argomentiGioco.includes(t) && t !== radar.argomento && !Object.values(FAMIGLIE).some((f) => f.e.test(t)) && !/javascript|typescript|html|css|vite|react|webgl|webgpu|canvas|threejs/.test(t)).slice(0, 4).map((t) => t.replace(/-/g, ' ')), comandi: [], data: giorno(r.pushed_at), da: 'github', pregio: log2(r.stargazers_count), ...(suo ? { suo } : {}), _r: r };
}
/* Chi l'ha fatto e con cosa, dalla repo. Null se non c'è traccia di AI. */
export function indagaRepo(r, { radar }) {
  const modello = modelloDi({ titolo: r.name, descrizione: r.description || '', argomenti: r.topics, readme: r.readme, commit: r.commit, file: r.file }), testo = `${r.description || ''} ${(r.topics || []).join(' ').replace(/-/g, ' ')}. ${String(r.readme || '').slice(0, 8000)}`;
  const ia = modello.famiglia !== 'ignoto' || (r.topics || []).some((t) => radar.argomentiAI.includes(t) || t === radar.argomento) || iaDetta(testo);
  return { ia, modello, strumento: strumentoDi({ testo: `${(r.topics || []).join(' ')} ${r.description || ''}`, readme: r.readme }), foto: [...fotoDa(r.readme, r), ...(r.cartolina ? [r.cartolina] : [])].slice(0, 4) };
}
/* Le foto che l'autore ha messo nel README: quasi sempre le più belle. */
export function fotoDa(readme, r) {
  const base = `https://raw.githubusercontent.com/${r.full_name}/${r.default_branch || 'main'}/`, l = [];
  for (const m of String(readme).matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+src=["']([^"']+)/gi)) { let s = (m[1] || m[2]).replace(/^\.?\//, ''); if (!/^https?:/.test(s)) s = base + s; s = s.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\//, 'https://raw.githubusercontent.com/$1/'); if (/^https:\/\/(raw\.githubusercontent\.com|user-images\.githubusercontent\.com|github\.com\/user-attachments)\//.test(s) && !/\.svg|badge|logo|icon|sponsor|button|qr|wechat|avatar|star-?history/i.test(s)) l.push(s); }
  return [...new Set(l)].slice(0, 4);
}
export const creaGraphql = ({ token, prendi, url = process.env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql' }) => async (query, variables) => {
  const d = await (await prendi(url, { method: 'POST', ms: 60000, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })).json();
  if (d.errors?.some((e) => e.type === 'RATE_LIMITED')) { const e = new Error('GitHub: finite le richieste di quest’ora'); e.basta = true; throw e; } if (!d.data) throw new Error(`GitHub: ${d.errors?.[0]?.message || 'risposta vuota'}`); return d.data;
};
/* GitHub mostra al massimo mille risultati per ricerca: quando sono di più si divide il periodo a metà, e ancora a metà.
   Se finiscono il tempo o le richieste dell'ora, `segna` ricorda a che punto era: il giro dopo riprende da lì. */
export async function github({ graphql, radar, completo = true, daDomanda = 0, segna = () => {}, minuti = 25, pausa = 700, oggi = new Date() }) {
  const fine = Date.now() + minuti * 60000, trovate = new Map(), g10 = (d) => d.toISOString().slice(0, 10), modelli = ['claude', 'claude-code', 'claude-ai', 'claude-opus', 'codex', 'openai-codex', 'chatgpt', 'gpt-5', 'gpt-6', 'gemini', 'gemini-cli', 'grok', 'deepseek', 'qwen', 'kimi', 'glm', 'mistral', 'cursor', 'cursor-ai', 'lovable', 'bolt-new'];
  const testi = ['"made with claude" game', '"built with claude" game', '"claude code" browser game', '"vibe coded" game', '"vibe-coded" browser game', '"vibe coding" game', '"made with chatgpt" game', '"built with codex" game', '"gpt-5" browser game', '"gpt-6" browser game', '"made with gemini" game', '"built with gemini" game', '"google ai studio" game', '"made with grok" game', '"deepseek" browser game', '"qwen" browser game', '"kimi" browser game', '"generated by AI" browser game', '"made with cursor" game'].map((t) => `${t} in:name,description,readme`);
  const domande = [`topic:${radar.argomento}`, ...[...modelli, ...radar.argomentiAI].flatMap((a) => radar.argomentiGioco.map((g) => `topic:${a} topic:${g}`)), ...testi]; let riuscite = 0, fallite = 0, ultimo, basta = false;
  const cercaIn = async (q, da, a) => {
    const intera = `${q} fork:false archived:false ${completo ? 'created' : 'pushed'}:${g10(da)}..${g10(a)}`; let dopo = null, n = 25;
    for (let p = 0; p < 40 && !basta && Date.now() < fine; p++) {
      let s; try { s = (await graphql(DOMANDA, { q: intera, n, dopo })).search; riuscite++; } catch (e) { ultimo = e; if (e.basta || (!riuscite && ++fallite >= 3)) { basta = true; return; } if (n > 7) { n = Math.floor(n / 3); p--; continue; } return; } // pagina troppo pesante: se ne chiede una più corta
      if (!dopo && s.repositoryCount > 1000 && a - da > 3 * 864e5) { const mezzo = new Date((+da + +a) / 2); await cercaIn(q, da, mezzo); return cercaIn(q, new Date(+mezzo + 864e5), a); }
      for (const r of s.nodes) if (r?.nameWithOwner) trovate.set(r.nameWithOwner, r); if (!s.pageInfo.hasNextPage) return; dopo = s.pageInfo.endCursor; await dormi(pausa);
    }
  };
  let i = daDomanda < domande.length ? daDomanda : 0; for (; i < domande.length; i++) { const q = domande[i]; await cercaIn(q, completo ? new Date(radar.daQuando || '2024-09-01') : new Date(+oggi - 8 * 864e5), oggi); if (basta || Date.now() > fine) break; await dormi(pausa); }
  segna(i < domande.length ? i : null);
  if (!riuscite) throw ultimo || new Error('GitHub non ha risposto');
  return [...trovate.values()].map((n) => { const r = comeRepo(n), g = adatta(r, { radar }); if (!g) return null; const x = indagaRepo(r, { radar }); return x.ia ? { ...g, modello: x.modello, strumento: x.strumento, foto: x.foto } : null; }).filter(Boolean);
}
/* Un gioco trovato altrove ma ospitato su nome.github.io: la sua repo dice quasi sempre con quale modello è fatto. */
export const repoDi = (url) => { const u = new URL(url), m = u.hostname.match(/^([a-z\d-]+)\.github\.io$/i), p = u.pathname.split('/').filter(Boolean)[0]; return m && p && /^[\w.-]+$/.test(p) && !/\.html?$/.test(p) ? `${m[1]}/${p}` : null; };
export async function leggiRepo(nomi, { graphql, pausa = 500 }) {
  const out = new Map(); for (let i = 0; i < nomi.length; i += 20) { const l = nomi.slice(i, i + 20); try { const d = await graphql(domandaRepo(l)); l.forEach((n, j) => d[`r${j}`] && out.set(n, comeRepo(d[`r${j}`]))); } catch (e) { console.warn('  repo:', e.message); if (e.basta) break; } await dormi(pausa); } return out;
}
/* Il testo che l'autore ha scritto nella pagina di itch.io, letto come se fosse un README. */
export function modelloDaPagina(testo) { if (!testo) return null; const m = modelloDi({ readme: testo }); return { modello: m.famiglia === 'ignoto' ? undefined : { ...m, prova: 'pagina' }, strumento: strumentoDi({ readme: testo }) }; }
