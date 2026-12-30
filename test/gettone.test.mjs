import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voti } from '../script/dati.mjs';
import { aggiungi, giocoDa, leggiModulo, recensioneDa, tipoDi } from '../script/posta.mjs';
import { adatta, adattaHN, categoriaDi, cerca, fotoDa } from '../script/radar.mjs';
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
test('il giro completo del Radar, con un GitHub finto', async () => {
  let n = 0; const b64 = (s) => ({ content: Buffer.from(s).toString('base64') });
  const api = async (m, p) => {
    if (p.startsWith('/search')) { if (n++ === 0) throw new Error('403'); return { items: [repo(), repo({ name: 'morto', full_name: 'ada/morto', homepage: 'https://morto.example.com' }), repo({ name: 'muto', full_name: 'ada/muto', homepage: 'https://muto.example.com', topics: ['game'] })] }; }
    if (p.endsWith('/readme') && p.includes('space-cat')) return b64('![](shot.png)\nVibe coded with GPT 6 Astra.'); if (p.includes('/commits')) return []; if (p.endsWith('/contents/')) return []; throw new Error('404');
  };
  const vecchio = { slug: 'x-vecchio', titolo: 'Vecchio', url: 'https://vecchio.example.com/', modello: { famiglia: 'grok' }, trovato: '2026-01-01' }, spento = { ...vecchio, slug: 'x-spento', url: 'https://spento.example.com/' }, curato = { slug: 'ada-space-cat', titolo: 'Gatto spaziale', breve: 'Scritto a mano', categoria: 'corse', url: 'https://ada.github.io/space-cat', modello: { famiglia: 'claude' }, trovato: '2026-01-02', evidenza: 1 };
  const l = await cerca({ api, hn: async () => [{ title: 'Show HN: Fruito – match-3 puzzle game I made with Claude Code', url: 'https://fruito.example.com/', author: 'y', points: 1, created_at: '2026-01-13T00:00:00Z' }], c: { radar }, prima: { giochi: [vecchio, spento, curato] }, guarda: async (u) => ({ ok: !/morto|spento/.test(u), incorpora: true }), pausa: 0, oggi: '2026-12-30' });
  const per = Object.fromEntries(l.map((g) => [g.slug, g])); assert.deepEqual(Object.keys(per).sort(), ['ada-space-cat', 'hn-fruito', 'x-spento', 'x-vecchio']);
  const g = per['ada-space-cat']; assert.equal(g.titolo, 'Gatto spaziale', 'quello scritto a mano resta'); assert.equal(g.evidenza, 1); assert.equal(g.trovato, '2026-01-02'); assert.deepEqual([g.modello.famiglia, g.modello.versione], ['gpt', '6 Astra']); assert.equal(g.foto.length, 1); assert.equal(g._r, undefined);
  assert.equal(per['x-spento'].giu, 1, 'un sito giù per un giorno non sparisce'); assert.equal(per['hn-fruito'].trovato, '2026-12-30');
  await assert.rejects(cerca({ api: async () => { throw new Error('giù'); }, c: { radar }, prima: { giochi: [] }, pausa: 0 }));
});

test('il giro completo della posta, con un GitHub finto', async (t) => {
  const qui = fileURLToPath(new URL('..', import.meta.url)), d = mkdtempSync(join(tmpdir(), 'gettone-')); t.after(() => rmSync(d, { recursive: true, force: true }));
  for (const p of ['script', 'giochi/marea', 'sito.config.json', 'package.json']) cpSync(join(qui, p), join(d, p), { recursive: true });
  const { smista } = await import(pathToFileURL(join(d, 'script/posta.mjs'))), c = { ...JSON.parse(readFileSync(join(d, 'sito.config.json'))), repo: 'gabrielevierti/gettone' }, legge = (p) => JSON.parse(readFileSync(join(d, p), 'utf8'));
  let aperte = [], chiamate = []; const api = async (m, p, b) => { chiamate.push([m, p.replace(/^.*issues/, ''), b]); if (m === 'GET') return aperte; const i = aperte.find((x) => p.includes(`/issues/${x.number}`)); if (i && m === 'PATCH') i.state = b.state; if (i && p.endsWith('/labels')) i.labels.push(...b.labels.map((name) => ({ name }))); return {}; };
  const vero = globalThis.fetch; globalThis.fetch = async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }); t.after(() => (globalThis.fetch = vero));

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
