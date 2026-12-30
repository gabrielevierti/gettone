// Capire con quale modello è stato fatto un gioco, usando solo quello che l'autore ha lasciato scritto.
// Ordine di fiducia: una frase esplicita («made with Claude Opus 5.5»), la firma nei commit,
// gli argomenti della repo, i file lasciati dagli strumenti. Se non basta, si dice che non si sa.

const N = '(\\d{1,2}(?:[.-]\\d{1,2})?)';
export const FAMIGLIE = {
  claude: { e: /\bclaude\b|\banthropic\b|\b(?:opus|sonnet|haiku|fable|mythos)[\s-]?\d/i, v: [[new RegExp(`\\b(opus|sonnet|haiku|fable|mythos)[\\s-]*${N}`, 'i'), (m) => `${su(m[1])} ${num(m[2])}`], [new RegExp(`\\bclaude[\\s-]*${N}[\\s-]*(opus|sonnet|haiku)`, 'i'), (m) => `${su(m[2])} ${num(m[1])}`], [/\b(opus|sonnet|haiku|fable|mythos)\b/i, (m) => su(m[1])]] },
  gpt: { e: /\bchat-?gpt\d*\b|\bgpt[\s-]?\d|\bgpt\b|\bcodex\b|\bopenai\b/i, v: [[new RegExp(`\\bgpt[\\s-]*${N}(?:[\\s-]*(astra|sol|luna|terra|mini|pro|turbo)\\b)?`, 'i'), (m) => `${num(m[1])}${m[2] ? ' ' + su(m[2]) : ''}`], [/\b(astra)\b/i, () => 'Astra'], [/\bchatgpt[\s-]*(\d(?:\.\d)?)/i, (m) => m[1]]] },
  gemini: { e: /\bgemini\b|\bgoogle ai studio\b|\bgoogle-ai-studio\b/i, v: [[new RegExp(`\\bgemini[\\s-]*${N}(?:[\\s-]*(ultra|pro|flash)\\b)?`, 'i'), (m) => `${num(m[1])}${m[2] ? ' ' + su(m[2]) : ''}`]] },
  grok: { e: /\bgrok\b|\bgrok-?\d|\bxai\b/i, v: [[new RegExp(`\\bgrok[\\s-]*${N}`, 'i'), (m) => num(m[1])]] },
  deepseek: { e: /\bdeepseek\b/i, v: [[/\bdeepseek[\s-]*([vr]\d(?:[.-]\d)?)(?:[\s-]*(pro|flash|chat|coder)\b)?/i, (m) => `${num(m[1]).toUpperCase()}${m[2] ? ' ' + su(m[2]) : ''}`]] },
  qwen: { e: /\bqwen\d*/i, v: [[new RegExp(`\\bqwen[\\s-]*${N}`, 'i'), (m) => num(m[1])]] },
  kimi: { e: /\bkimi\b|\bmoonshot\b/i, v: [[/\bkimi[\s-]*(k\d(?:[.-]\d)?)/i, (m) => num(m[1]).toUpperCase()]] },
  glm: { e: /\bglm\b|\bglm-?\d|\bz\.ai\b/i, v: [[new RegExp(`\\bglm[\\s-]*${N}`, 'i'), (m) => num(m[1])]] },
  mistral: { e: /\bmistral\b|\bdevstral\b|\bcodestral\b/i, v: [[new RegExp(`\\b(?:mistral|devstral|codestral)[\\s-]*${N}`, 'i'), (m) => num(m[1])]] },
};
const su = (s) => s[0].toUpperCase() + s.slice(1).toLowerCase(), num = (s) => s.replace('-', '.');
export const versioneDi = (fam, t) => { for (const [e, f] of FAMIGLIE[fam]?.v || []) { const m = String(t).match(e); if (m) return f(m); } return null; };
const trova = (t) => Object.keys(FAMIGLIE).filter((f) => FAMIGLIE[f].e.test(t));

// «made with…», «every line written by…», «single prompt to…», «one-shot with…»
const FATTO = /\b(?:made|built|created|written|wrote|coded|vibe[\s-]?coded|generated|developed|designed|programmed|authored|implemented|one[\s-]?shot(?:ted)?|vibe coding|single prompt|fatto|creato|scritto|generato|hecho|creado|feito|zrobione)\b[^.!?\n]{0,90}?/gi;
// …ma non «play against Claude» o «powered by the Gemini API», dove il modello è dentro il gioco.
const DENTRO = /\b(?:play|chat|talk|battle|poker|compete)\b[^.\n]{0,30}\b(?:against|with|vs)\b|\bapi[\s-]?key\b|\bpowered by\b[^.\n]{0,40}\bapi\b|\b(?:npc|opponent|dungeon master|benchmark|leaderboard)s?\b/i;
const SPAZIO = /\b(?:apollo|nasa|mercury|soyuz|vostok|spaceflight|orbital|zodiac)\b/i;

export function frase(testo) {
  const t = String(testo || '').replace(/[#*_`>|]/g, ' ').replace(/\]\([^)]*\)/g, ' '), voti = new Map();
  for (const m of t.matchAll(FATTO)) {
    // si guarda la frase dal verbo in poi, senza scavalcare il punto (i numeri di versione hanno il punto dentro)
    const pezzo = (t.slice(m.index).match(/^(?:[^.!?\n]|\.(?=\d))*/) || [''])[0].slice(0, 170); if (DENTRO.test(pezzo)) continue;
    for (const f of trova(pezzo)) if (!voti.has(f) || !voti.get(f)) voti.set(f, versioneDi(f, pezzo));
  }
  return voti;
}
export function modelloDi({ titolo = '', descrizione = '', argomenti = [], readme = '', commit = [], file = [] }) {
  const esito = (famiglia, versione, prova) => ({ famiglia, versione: versione || null, prova });
  const tutto = `${titolo} ${descrizione} ${argomenti.join(' ')}`;
  const unisci = (voti, prova) => { const l = [...voti.keys()]; if (l.length === 1) return esito(l[0], voti.get(l[0]) || versioneDi(l[0], tutto) || versioneDi(l[0], commit.join('\n')), prova); if (l.length > 1 && l.length < 4) return { ...esito('misti', l.map((f) => nomeBreve(f, voti.get(f))).join(' + '), prova), insieme: l }; return null; };
  for (const [testo, prova] of [[`${titolo}. ${descrizione}`, 'descrizione'], [readme.slice(0, 12000), 'readme']]) { const r = unisci(frase(testo), prova); if (r) return r; }

  const firme = new Map(); for (const c of commit) for (const m of String(c).matchAll(/^\s*(?:co-authored-by|generated with|generated-by|assisted-by):?\s*(.+)$/gim)) for (const f of trova(m[1])) { const k = firme.get(f) || { n: 0, v: null }; k.n++; k.v ||= versioneDi(f, m[1]); firme.set(f, k); }
  if (firme.size) { const [f, k] = [...firme].sort((a, b) => b[1].n - a[1].n)[0]; return esito(f, k.v, 'firma nei commit'); }

  const arg = argomenti.join(' '); let l = trova(arg).filter((f) => !(f === 'gemini' && SPAZIO.test(`${arg} ${descrizione}`)));
  if (l.length && l.length < 4 && !DENTRO.test(descrizione)) { if (l.length === 1) return esito(l[0], versioneDi(l[0], arg) || versioneDi(l[0], descrizione), 'argomenti'); return { ...esito('misti', l.map((f) => nomeBreve(f, versioneDi(f, arg))).join(' + '), 'argomenti'), insieme: l }; }

  const nomi = file.map((f) => String(f).toLowerCase()), da = nomi.includes('claude.md') || nomi.includes('.claude') ? 'claude' : nomi.includes('gemini.md') || nomi.includes('.gemini') ? 'gemini' : nomi.includes('.codex') ? 'gpt' : null;
  return da ? esito(da, null, 'file nella repo') : esito('ignoto', null, null);
}
const nomeBreve = (f, v) => ({ claude: 'Claude', gpt: 'GPT', gemini: 'Gemini', grok: 'Grok', deepseek: 'DeepSeek', qwen: 'Qwen', kimi: 'Kimi', glm: 'GLM', mistral: 'Mistral' }[f] + (v ? ' ' + v : ''));
/* «Claude Opus 5.6», scritto a mano in gioco.json o nel modulo: qui basta il nome. */
export const daTesto = (t) => { const l = trova(t || ''); return l.length === 1 ? { famiglia: l[0], versione: versioneDi(l[0], t), prova: 'autore' } : l.length > 1 ? { famiglia: 'misti', versione: l.map((f) => nomeBreve(f, versioneDi(f, t))).join(' + '), insieme: l, prova: 'autore' } : { famiglia: 'ignoto', versione: null, prova: null }; };
