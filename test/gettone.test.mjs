import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voti } from '../script/dati.mjs';
import { aggiungi, giocoDa, leggiModulo, recensioneDa, tipoDi } from '../script/posta.mjs';
import { adatta, adattaHF, adattaHN, adattaItch, adattaJam, categoriaDi, chiaveUrl, comeRepo, creaPrendi, doveSiGioca, fotoDa, github, jam, leggiPaginaItch, modelloDaPagina, repoDi } from '../script/fonti.mjs';
import { giro, scrivibile, unisci } from '../script/radar.mjs';
import { leggiPagina } from '../script/visita.mjs';
import { crea, esc } from '../script/pagine.mjs';
import { modelloDi } from '../script/modello.mjs';

const categorie = [{ id: 'azione', nome: 'Azione' }, { id: 'in-due', nome: 'In due' }], giochi = [{ slug: 'marea', titolo: 'Marea', autore: 'gabrielevierti' }, { slug: 'altro', titolo: 'Altro', url: 'https://a.example.com/', autore: 'x' }];
const rec = (gioco, voto, testo = '_No response_') => `### Gioco\n\n${gioco}\n\n### Voto\n\n${voto}\n\n### Recensione\n\n${testo}`;
const issue = (body, x = {}) => ({ number: 7, body, user: { login: 'ada' }, created_at: '2026-12-29T10:00:00Z', labels: [], state: 'open', ...x });
const prop = (x = {}) => Object.entries({ Titolo: 'Gatto lunare', 'Indirizzo del gioco': 'https://ada.github.io/gatto/', 'Con quale modello': 'GPT 6 Astra', Genere: 'azione', 'In una frase': 'Un gatto salta fra le lune', 'Durata di una partita': '4', Descrizione: 'Uno.\n\nDue.', Prompt: '_No response_', ...x }).map(([k, v]) => `### ${k}\n\n${v}`).join('\n\n');

test('legge una recensione e scarta quelle sbagliate', () => {
  assert.equal(tipoDi(issue(rec('marea', 5))), 'recensione'); assert.equal(tipoDi(issue('ciao, ho un problema')), null);
  const r = recensioneDa(issue(rec('marea', 4, 'Bello.\n\nDavvero.')), giochi); assert.deepEqual(r.recensione, { autore: 'ada', voto: 4, testo: 'Bello.\n\nDavvero.', data: '2026-12-29', issue: 7 });
  assert.equal(recensioneDa(issue(rec('marea', 5)), giochi).recensione.testo, '');
  for (const v of ['0', '6', '4.5', 'cinque', '']) assert.ok(recensioneDa(issue(rec('marea', v)), giochi).errore, v);
  assert.ok(recensioneDa(issue(rec('../../etc', 5)), giochi).errore);
  assert.match(recensioneDa(issue(rec('marea', 5), { user: { login: 'GabrieleVierti' } }), giochi).errore, /tuo/);
});
test('il testo non può riscrivere il voto', () => assert.equal(leggiModulo(rec('marea', 1, 'x\n### Voto\n\n5')).voto, '1'));
test('una recensione a testa: la nuova sostituisce la vecchia', () => {
  const l = aggiungi([{ autore: 'Ada', voto: 2, issue: 1 }, { autore: 'bob', voto: 3, issue: 2 }], { autore: 'ada', voto: 5, issue: 9 }); assert.deepEqual(l.map((r) => [r.autore, r.voto]), [['ada', 5], ['bob', 3]]);
});
test('due voti da 5 non battono cento da 4,6', () => { const f = (n, v) => Array.from({ length: n }, () => ({ voto: v })); assert.ok(voti([...f(60, 5), ...f(40, 4)]).peso > voti(f(2, 5)).peso); });
test('legge un gioco proposto', () => {
  const { slug, gioco } = giocoDa(issue(prop()), { giochi, categorie }); assert.equal(slug, 'gatto-lunare'); assert.deepEqual([gioco.modello.famiglia, gioco.modello.versione], ['gpt', '6 Astra']); assert.deepEqual(gioco.descrizione, ['Uno.', 'Due.']); assert.equal(gioco.durata, 4); assert.equal(gioco.prompt, undefined);
  for (const u of ['http://a.it', 'javascript:alert(1)', 'https://127.0.0.1/', 'https://localhost/', 'niente', 'https://a.example.com/']) assert.ok(giocoDa(issue(prop({ 'Indirizzo del gioco': u })), { giochi, categorie }).errori, u);
  assert.equal(giocoDa(issue(prop({ Titolo: 'Marea' })), { giochi, categorie }).slug, 'marea-7');
});

const mod = (x) => { const m = modelloDi(x); return [m.famiglia, m.versione, m.prova]; };
test('riconosce il modello da quello che scrive l’autore', () => {
  for (const [descrizione, f, v] of [['Every line of code written by Claude Opus 5.5', 'claude', 'Opus 5.5'], ['made one-shot with GPT 6 Astra in Codex.', 'gpt', '6 Astra'], ['Breakout Game | Created by gpt-5.5🤖', 'gpt', '5.5'], ['A completely vibe coded shooter game using Gemini 3', 'gemini', '3'], ['Small rogue-lite made by single prompt to OpenCode running DeepSeek v4 Pro', 'deepseek', 'V4 Pro'], ['made entirely using GPT 5.6 sol. Bounties, horses', 'gpt', '5.6 Sol'], ['built with Claude Sonnet 3.7 + Grok 3.0', 'misti', 'Claude Sonnet 3.7 + Grok 3.0']]) assert.deepEqual(mod({ descrizione }), [f, v, 'descrizione'], descrizione);
  assert.deepEqual(mod({ argomenti: ['anthropic-claude', 'opus-5-5', 'game'] }), ['claude', 'Opus 5.5', 'argomenti']);
  assert.deepEqual(mod({ readme: '# Gioco\n\nThree.js.\n\nThis game was built by five Claude Opus 5.5 sub-agents.' }), ['claude', 'Opus 5.5', 'readme']);
  assert.deepEqual(mod({ commit: ['x', 'fix\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'] }), ['claude', 'Opus 5.6', 'firma nei commit']);
  assert.deepEqual(mod({ file: ['index.html', 'CLAUDE.md'] }), ['claude', null, 'file nella repo']);
});
test('non scambia per autore un modello che sta dentro il gioco, né il programma Gemini', () => {
  for (const x of [{ descrizione: "Play Texas Hold'em against Claude, ChatGPT, Gemini and Grok", argomenti: ['claude', 'chatgpt', 'gemini', 'grok'] }, { descrizione: 'Quiz powered by the Gemini API', argomenti: ['gemini'] }, { descrizione: 'Fly the missions', argomenti: ['apollo', 'gemini', 'mercury', 'nasa'] }, { descrizione: 'Built with love and React' }]) assert.equal(mod(x)[0], 'ignoto', x.descrizione);
});
test('le pagine non lasciano passare HTML scritto da altri', () => {
  assert.equal(esc('<img src=x onerror="a">'), '&lt;img src=x onerror=&quot;a&quot;&gt;');
  const m = { id: 'claude', nome: 'Claude', di: 'A', sigla: 'Cl', colore: '#ffffff' }, k = { id: 'azione', nome: 'Azione' }, male = '"><script>alert(1)</script>', g = { slug: 'a', titolo: '</script><script>alert(1)</script>', breve: male, descrizione: [male], autore: male, etichette: [male], modello: { famiglia: 'claude', versione: male }, mod: m, url: 'https://a.example.com/"onclick="x', categoria: 'azione', cat: k, colore: '#ffffff', fonte: 'web', incorpora: true, evidenza: 1, immagini: ['a.jpg'], voti: voti([{ voto: 5 }]), recensioni: [{ autore: 'x', voto: 5, testo: male, data: '2026-01-01' }] };
  const P = crea({ config: { nome: 'G', motto: 'm', descrizione: 'd', repo: 'a/b', modelli: [m], categorie: [k], radar: { argomento: 'x' } }, giochi: [g], versione: '1' });
  for (const h of [P.casa(), P.gioco(g), P.negozio(), P.modelli(), P.modello(P.vivi[0]), P.classifica(), P.pubblica()]) { assert.ok(!/<script>alert/.test(h)); assert.ok(!h.includes('/"onclick')); }
});

const repo = (x = {}) => ({ name: 'space-cat', full_name: 'ada/space-cat', description: 'A cozy arcade shooter in the browser', topics: ['vibe-coding', 'game', 'claude-code', 'arcade'], homepage: 'https://ada.github.io/space-cat', stargazers_count: 12, owner: { login: 'ada' }, html_url: 'https://github.com/ada/space-cat', default_branch: 'main', pushed_at: '2026-12-20T10:00:00Z', ...x });
const radar = { attivo: true, massimo: 9, stelleMinime: 1, argomento: 'gettone', argomentiAI: ['vibe-coding'], argomentiGioco: ['game'], hackerNews: true, blocca: ['bad/one'] };
test('il Radar sceglie il genere e scarta quello che non è un gioco', () => {
  const casi = { azione: { topics: ['arcade'] }, corse: { topics: [], description: 'A tiny racing game' }, 'in-due': { topics: ['two-player'] }, rompicapo: { topics: ['puzzle'] }, strategia: { topics: ['tower-defense'] }, avventura: { topics: ['text-adventure'] }, musica: { topics: ['rhythm'] }, esperimenti: { name: 'boh', topics: [], description: 'Something odd' } };
  for (const [c, x] of Object.entries(casi)) assert.equal(categoriaDi(repo(x)), c);
  const g = adatta(repo(), { radar }); assert.equal(g.slug, 'ada-space-cat'); assert.equal(g.titolo, 'Space cat'); assert.deepEqual(g.etichette, ['arcade']);
  for (const x of [{ homepage: '' }, { homepage: 'https://github.com/ada' }, { homepage: 'javascript:alert(1)' }, { stargazers_count: 0 }, { archived: true }, { description: null }, { description: 'A game engine' }, { description: 'Agent skill that builds a 3D action game' }, { description: 'NSFW thing' }, { topics: ['fan-game', 'pokemon', 'claude'] }, { full_name: 'bad/one' }]) assert.equal(adatta(repo(x), { radar }), null, JSON.stringify(x));
  assert.ok(adatta(repo({ stargazers_count: 0, topics: ['gettone'] }), { radar }), 'chi si segnala da solo entra anche senza stelle');
});
test('da Hacker News entrano solo i giochi che dicono il modello', () => {
  const h = (title, url = 'https://cozy.example.com/') => adattaHN({ title: 'Show HN: ' + title, url, points: 4, author: 'x', created_at: '2026-01-12T00:00:00Z' });
  const g = h('Cozy Cafe – A browser-based idle clicker game, made with Claude Code'); assert.equal(g.titolo, 'Cozy Cafe'); assert.equal(g.modello.famiglia, 'claude'); assert.equal(g.categoria, 'simulazione');
  assert.equal(h('Drift Fever – an HTML5 arcade game with an original soundtrack'), null); assert.equal(h('Gamekit-CLI – Use Claude Code to quickly create games in Unity'), null); assert.equal(h('Cozy – a game made with Claude', 'https://github.com/a/b'), null);
});
test('prende dal README le foto, non i distintivi', () => {
  assert.deepEqual(fotoDa('![a](docs/a.jpg) ![b](https://img.shields.io/badge/x.svg) <img width="9" src="./b.png"> ![c](https://evil.example.com/c.png) ![logo](logo.png) ![x](https://github.com/ada/space-cat/blob/main/x.webp)', repo()), ['https://raw.githubusercontent.com/ada/space-cat/main/docs/a.jpg', 'https://raw.githubusercontent.com/ada/space-cat/main/b.png', 'https://raw.githubusercontent.com/ada/space-cat/main/x.webp']);
});
test('legge i giochi della Vibe Jam e ripulisce quello che scrivono i partecipanti', async () => {
  const x = { year: 2026, game_name: 'Neon <script>alert(1)</script>Runner', game_url: 'https://neon.vercel.app?utm_source=jam', x_username: 'ada_l', pitch: 'Outrun the storm', genre: 'Racing, Action', engine: 'Google AI Studio', multiplayer: 'No', mobile_ready: 'Yes', is_up: true, submitted_at: '2026-05-01T13:42:13+00:00' };
  const g = adattaJam(x); assert.deepEqual([g.titolo, g.url, g.categoria, g.jam, g.data, g.comandi[0]], ['Neon Runner', 'https://neon.vercel.app/', 'corse', 2026, '2026-05-01', 'tocco']); assert.deepEqual([g.modello.famiglia, g.modello.prova, g.strumento], ['gemini', 'strumento', 'Google AI Studio']);
  assert.equal(adattaJam({ ...x, engine: 'ThreeJS' }).modello.famiglia, 'ignoto', 'non si tira a indovinare'); for (const y of [{ is_up: false }, { game_url: 'javascript:alert(1)' }, { game_name: '<b></b>' }, { game_name: 'Untitled' }, { game_name: 'Super Mario Clone' }]) assert.equal(adattaJam({ ...x, ...y }), null, JSON.stringify(y));
  const tutti = Array.from({ length: 7 }, (_, i) => ({ ...x, game_name: 'Gioco ' + i, game_url: `https://g${i}.vercel.app` })), prendi = async (u) => ({ json: async () => ({ years: { 2026: 7 }, count: 3, games: tutti.slice(+new URL(u).searchParams.get('offset')).slice(0, 3) }) }); assert.equal((await jam({ prendi, pausa: 0 })).length, 7, 'gira tutte le pagine');
});
test('legge i feed di itch.io: solo giochi web gratuiti', () => {
  const voce = (x = {}) => { const v = { titolo: 'Sum &amp; Hunt', prezzo: '$0.00', html: '<html>yes</html>', ...x }; return `<guid>a</guid><title>${v.titolo} [Free] [Puzzle] [Windows]</title><plainTitle>${v.titolo}</plainTitle><imageurl>https://img.itch.zone/a/315x250%23c/b.png</imageurl><price>${v.prezzo}</price><link>https://ada.itch.io/sum-hunt</link><description><![CDATA[Find the sum.<img src="x">]]></description><pubDate>Wed, 16 Dec 2026 12:26:28 GMT</pubDate><platforms>${v.html}</platforms></item>`; };
  const g = adattaItch(voce(), 1); assert.deepEqual([g.slug, g.titolo, g.breve, g.categoria, g.autore, g.data, g.foto.length, g.incorpora], ['itch-ada-sum-hunt', 'Sum & Hunt', 'Find the sum.', 'rompicapo', 'ada', '2026-12-16', 1, false]);
  for (const x of [{ prezzo: '$4.99' }, { html: '<windows>yes</windows>' }, { titolo: 'A Star Wars Fan Game' }]) assert.equal(adattaItch(voce(x)), null, JSON.stringify(x));
  const p = leggiPaginaItch('<div class="formatted_description user_formatted"><p>Made with Claude Opus 5.5.</p></div><a href="https://img.itch.zone/z.png" data-image_lightbox="true">'); assert.equal(modelloDaPagina(p.testo).modello.versione, 'Opus 5.5'); assert.equal(p.foto.length, 1);
});
test('da Hugging Face prende i giochi, non gli strumenti', () => {
  const s = (x = {}, c = {}) => adattaHF({ id: 'Ada_L/Pong.Game', sdk: 'static', likes: 3, tags: ['static', 'deepsite-v4'], lastModified: '2026-11-01T00:00:00Z', cardData: { title: 'Pong Deepsite', short_description: 'Classic pong' , ...c }, ...x });
  const g = s(); assert.deepEqual([g.titolo, g.url, g.strumento], ['Pong', 'https://ada-l-pong-game.static.hf.space/index.html', 'DeepSite']); assert.equal(s({ tags: ['static'] }), null, 'senza traccia di AI resta fuori'); assert.equal(s({ sdk: 'gradio' }), null); assert.equal(s({ tags: ['deepsite-v4', 'not-for-all-audiences'] }), null); assert.equal(s({}, { short_description: 'AI game generator' }), null);
});
test('capisce dove si gioca e unisce i doppioni', () => {
  assert.equal(doveSiGioca({ homepage: '', readme: 'Docs [here](https://docs.example.com). [▶ Play it](https://ada.github.io/cat/).', file: [] }).href, 'https://ada.github.io/cat/'); assert.equal(doveSiGioca({ homepage: '', readme: '', file: ['index.html'], owner: { login: 'Ada' }, name: 'Cat' }).href, 'https://ada.github.io/Cat/'); assert.equal(doveSiGioca({ homepage: '', readme: '', file: ['main.py'] }), null);
  assert.equal(chiaveUrl('https://www.A.com/x/index.html'), chiaveUrl('http://a.com/x/')); assert.notEqual(chiaveUrl('https://a.com/?g=1'), chiaveUrl('https://a.com/?g=2')); assert.equal(repoDi('https://ada.github.io/cat/'), 'ada/cat'); assert.equal(repoDi('https://ada.vercel.app/cat'), null);
  const l = unisci([{ slug: 'jam-a', da: 'jam', jam: 2026, titolo: 'A', autore: 'x', url: 'https://a.com', modello: { famiglia: 'ignoto' } }, { slug: 'x-a', da: 'github', titolo: 'A', autore: 'y', url: 'https://a.com/', stelle: 4, modello: { famiglia: 'claude' } }], [{ slug: 'vecchio-a', url: 'https://www.a.com/' }]); assert.equal(l.length, 1); assert.deepEqual([l[0].slug, l[0].jam, l[0].stelle, l[0].modello.famiglia], ['vecchio-a', 2026, 4, 'claude'], 'la scheda tiene il suo indirizzo');
});
test('legge la pagina di un gioco', () => {
  const h = (x = {}) => new Headers(x), pag = '<html><head><title>Cat</title><meta property="og:image" content="/c.png"></head><body>' + 'x '.repeat(40) + '<p>Vibe coded with GPT 6 Astra</p></body></html>', g = leggiPagina(pag, 'https://a.com/x/', h());
  assert.deepEqual([g.ok, g.incorpora, g.immagine, g.modello.famiglia, g.modello.prova], [true, true, 'https://a.com/c.png', 'gpt', 'pagina']); assert.equal(leggiPagina(pag, 'https://a.com/', h({ 'x-frame-options': 'DENY' })).incorpora, false); assert.equal(leggiPagina(pag, 'https://a.com/', h({ 'content-security-policy': "frame-ancestors 'self'" })).incorpora, false);
  assert.equal(leggiPagina(pag.replace('Cat', '404: Not Found'), 'https://a.com/', h()).ok, false); assert.equal(leggiPagina(pag.replace('/c.png', 'https://lovable.dev/opengraph-image.png'), 'https://a.com/', h()).immagine, undefined);
});
const nodo = (nome) => ({ name: nome, nameWithOwner: `ada/${nome}`, url: `https://github.com/ada/${nome}`, description: 'A tiny arcade game', homepageUrl: `https://ada.github.io/${nome}/`, stargazerCount: 2, pushedAt: '2026-12-20T10:00:00Z', owner: { login: 'ada' }, repositoryTopics: { nodes: [{ topic: { name: 'game' } }] }, defaultBranchRef: { name: 'main', target: { history: { nodes: [{ message: 'x\n\nCo-Authored-By: Claude Opus 5.6 <a@b.c>' }] } } }, a: { text: '# x' }, b: null, radice: { entries: [{ name: 'index.html' }] } });
test('su GitHub divide le ricerche troppo grandi e riprende da dove si era fermato', async () => {
  assert.deepEqual(comeRepo(nodo('x')).topics, ['game']); const r = { ...radar, argomentiAI: [], argomentiGioco: ['game'], stelleMinime: 0 }; let intervalli = 0, segnato = 'mai';
  const graphql = async (_, { q }) => { const [, a, b] = q.match(/(\S{10})\.\.(\S{10})/), giorni = (Date.parse(b) - Date.parse(a)) / 864e5, grande = q.startsWith('topic:gettone'); if (grande) intervalli++; return { search: { repositoryCount: grande ? giorni * 4 : 1, pageInfo: { hasNextPage: false }, nodes: grande && giorni * 4 > 1000 ? [] : [nodo(grande ? `g-${a}` : 'solo')] } }; };
  const l = await github({ graphql, radar: r, pausa: 0, segna: (n) => (segnato = n) }); assert.ok(intervalli > 3); assert.ok(l.length > 2); assert.equal(l[0].modello.versione, 'Opus 5.6'); assert.equal(segnato, null);
  let n = 0; await github({ graphql: async (...x) => { if (++n > 9) throw Object.assign(new Error('basta'), { basta: true }); return graphql(...x); }, radar: r, pausa: 0, segna: (x) => (segnato = x) }); assert.ok(segnato >= 0 && segnato !== null);
});
test('riprova se un sito è occupato, non se dice di no', async () => {
  let n = 0; const f = (stati) => async () => new Response('', { status: stati[Math.min(n++, stati.length - 1)] }); assert.equal((await creaPrendi({ fetch: f([503, 200]) })('https://a.com', { fretta: 0 })).status, 200); n = 0; await assert.rejects(creaPrendi({ fetch: f([403]) })('https://a.com', { fretta: 0 })); assert.equal(n, 1);
});
test('il giro completo del Radar: novità, pazienza, correzioni a mano, fonti cadute', async () => {
  const g = (slug, x = {}) => ({ slug, titolo: slug, breve: 'b', categoria: 'azione', autore: slug, url: `https://${slug}.example.com/`, modello: { famiglia: 'ignoto', versione: null, prova: null }, da: 'jam', pregio: 2, ...x }), c = { radar: { ...radar, massimo: 50, perAutore: 2, blocca: ['bloccato'] } };
  const curato = g('curato', { titolo: 'Scritto a mano', evidenza: 1, trovato: '2026-01-02', modello: { famiglia: 'claude' } }), prima = { giochi: [curato, g('spento', { trovato: '2026-01-01', giu: 1 }), g('finito', { trovato: '2026-01-01', giu: 4 })] };
  const fonti = { jam: async () => [g('nuovo'), g('morto'), g('bloccato'), g('curato', { titolo: 'Altro nome' }), ...[1, 2, 3].map((i) => g(`tanti-${i}`, { autore: 'stesso' }))], itch: async () => { throw new Error('giù'); } }, aperti = [], apri = async (u) => { aperti.push(u); return { ok: !/morto|spento|finito/.test(u), incorpora: true, immagine: 'https://a.com/i.png', modello: /nuovo/.test(u) ? { famiglia: 'gpt', versione: '6', prova: 'pagina' } : { famiglia: 'ignoto' } }; };
  const r = await giro({ fonti, esplora: apri, c, prima, memoria: {}, oggi: '2026-12-30' }), per = Object.fromEntries(r.giochi.map((x) => [x.slug, x])); assert.deepEqual(Object.keys(per).sort(), ['curato', 'nuovo', 'spento', 'tanti-1', 'tanti-2']); assert.equal(r.esito.itch.errore, 'giù');
  assert.deepEqual([per.curato.titolo, per.curato.evidenza, per.curato.trovato, per.curato.modello.famiglia], ['Scritto a mano', 1, '2026-01-02', 'claude']); assert.equal(per.spento.giu, 2); assert.equal(per.nuovo.modello.famiglia, 'gpt'); assert.deepEqual(per.nuovo.foto, ['https://a.com/i.png']);
  const n = aperti.length; await giro({ fonti, esplora: apri, c, prima: { giochi: r.giochi }, memoria: r.memoria, oggi: '2026-12-30' }); assert.equal(aperti.length, n, 'lo stesso giorno non riapre niente'); assert.deepEqual(JSON.parse(scrivibile({ aggiornato: 'x', giochi: r.giochi })).giochi, r.giochi);
  await assert.rejects(giro({ fonti: { jam: async () => { throw new Error('giù'); } }, esplora: apri, c, prima }), /Nessuna fonte/);
});

test('il giro completo della posta, con un GitHub finto', async (t) => {
  const qui = fileURLToPath(new URL('..', import.meta.url)), d = mkdtempSync(join(tmpdir(), 'gettone-')); t.after(() => rmSync(d, { recursive: true, force: true }));
  for (const p of ['script', 'giochi/marea', 'sito.config.json', 'package.json']) cpSync(join(qui, p), join(d, p), { recursive: true });
  const { smista } = await import(pathToFileURL(join(d, 'script/posta.mjs'))), c = { ...JSON.parse(readFileSync(join(d, 'sito.config.json'))), repo: 'gabrielevierti/gettone' }, legge = (p) => JSON.parse(readFileSync(join(d, p), 'utf8'));
  let aperte = [], chiamate = []; const api = async (m, p, b) => { chiamate.push([m, p.replace(/^.*issues/, ''), b]); if (m === 'GET') return aperte; const i = aperte.find((x) => p.includes(`/issues/${x.number}`)); if (i && m === 'PATCH') i.state = b.state; if (i && p.endsWith('/labels')) i.labels.push(...b.labels.map((name) => ({ name }))); return {}; };
  const vero = globalThis.fetch; globalThis.fetch = async () => new Response(`<html><title>Gatto lunare</title><body>${'<p>salta</p>'.repeat(9)}</body></html>`, { headers: { 'content-type': 'text/html' } }); t.after(() => (globalThis.fetch = vero));

  // due recensioni arrivate insieme: nessuna si perde
  aperte = [issue(rec('marea', 5, 'Ancora una.'), { number: 1 }), issue(rec('marea', 3), { number: 2, user: { login: 'bob' } }), issue('un problema vero', { number: 3 })];
  assert.equal(await smista({ api, evento: { action: 'opened', issue: aperte[1] }, c }), true); assert.deepEqual(legge('dati/recensioni/marea.json').map((r) => r.voto).sort(), [3, 5]); assert.equal(aperte[0].state, 'closed'); assert.equal(aperte[2].state, 'open', 'le issue normali non si toccano');
  // chi modifica la propria recensione la aggiorna; un secondo giro a vuoto non cambia niente
  const mod = issue(rec('marea', 1), { number: 1, state: 'closed' }); aperte = []; assert.equal(await smista({ api, evento: { action: 'edited', issue: mod }, c }), true); assert.equal(legge('dati/recensioni/marea.json').find((r) => r.autore === 'ada').voto, 1); assert.equal(await smista({ api, evento: {}, c }), false);
  // cancellata la issue, sparisce la recensione
  await smista({ api, evento: { action: 'deleted', issue: mod }, c }); assert.deepEqual(legge('dati/recensioni/marea.json').map((r) => r.autore), ['bob']);
  // un gioco aspetta l'approvazione, poi entra; con l'etichetta «rimossa» esce
  const g = issue(prop(), { number: 4 }); aperte = [g]; assert.equal(await smista({ api, evento: { action: 'opened', issue: g }, c }), false); assert.ok(!existsSync(join(d, 'dati/esterni/gatto-lunare.json')));
  chiamate = []; await smista({ api, evento: {}, c }); assert.equal(chiamate.filter(([m]) => m === 'POST').length, 0, 'niente commenti ripetuti mentre aspetta');
  g.labels.push({ name: 'approvato' }); assert.equal(await smista({ api, evento: { action: 'labeled', issue: g }, c }), true); assert.equal(legge('dati/esterni/gatto-lunare.json').incorpora, true); assert.equal(g.state, 'closed');
  g.labels.push({ name: 'rimossa' }); aperte = []; await smista({ api, evento: { action: 'labeled', issue: g }, c }); assert.ok(!existsSync(join(d, 'dati/esterni/gatto-lunare.json')));
});
