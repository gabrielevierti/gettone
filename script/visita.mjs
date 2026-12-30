// Apre la pagina di un gioco e ne ricava quello che serve: se risponde, se si lascia mostrare dentro Gettone,
// l'immagine scelta dall'autore, e l'eventuale «fatto con…» scritto in pagina.
import { modelloDi, strumentoDi } from './modello.mjs';
import { pulito } from './fonti.mjs';

const MORTE = /\b(404|not found|site not found|deployment (not found|disabled|paused)|account suspended|domain (is )?(for sale|parked|expired)|buy this domain|project paused|coming soon|page (isn.t|not) (available|found)|log ?in|sign ?in|just a moment|attention required)\b/i;
const FOTO_FINTE = /placeholder|favicon|\/logo|icon[-_.\d]|vite\.svg|lovable\.dev\/|gpt-?engineer|bolt\.new\/|replit\.com\/public|v0\.(dev|app)\/|og[-_]?default|apple-touch|\.svg($|\?)/i;
const meta = (html, nome) => { for (const m of html.matchAll(/<meta\b[^>]*>/gi)) if (new RegExp(`(?:property|name)=["']?${nome}["'\\s>]`, 'i').test(m[0])) { const c = m[0].match(/content=(?:"([^"]*)"|'([^']*)')/i); if (c) return pulito(c[1] ?? c[2]); } return ''; };

/* Legge al massimo 400 KB: certi giochi stanno tutti in un solo file da decine di mega. */
async function inizio(r, massimo = 4e5) {
  if (!r.body) return r.text(); const lettore = r.body.getReader(), pezzi = []; let n = 0;
  for (;;) { const { done, value } = await lettore.read(); if (done) break; pezzi.push(value); n += value.length; if (n >= massimo) { lettore.cancel().catch(() => {}); break; } }
  return Buffer.concat(pezzi).toString('utf8');
}
export function leggiPagina(html, url, testate = new Headers()) {
  const titolo = pulito(html.match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i)?.[1]); if (MORTE.test(titolo) || html.length < 60) return { ok: false, motivo: 'la pagina non è un gioco' };
  const csp = testate.get('content-security-policy') || '', isolata = /same-origin/.test(testate.get('cross-origin-opener-policy') || '') && /require-corp|credentialless/.test(testate.get('cross-origin-embedder-policy') || '');
  let immagine = meta(html, 'og:image(?::secure_url|:url)?') || meta(html, 'twitter:image(?::src)?'); try { immagine = immagine && !FOTO_FINTE.test(immagine) ? new URL(immagine, url).href.replace(/^http:/, 'https:') : ''; } catch { immagine = ''; }
  const descrizione = meta(html, 'description') || meta(html, 'og:description'), testo = `${titolo}. ${descrizione}. ${meta(html, 'generator')}. ${pulito(html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(svg|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|h\d|li|footer|section|span|a)>/gi, '. '))}`.slice(0, 9000);
  const m = modelloDi({ readme: testo, url });
  return { ok: true, incorpora: !testate.get('x-frame-options') && !/frame-ancestors(?!\s+\*)/.test(csp) && !isolata, immagine: immagine || undefined, titolo, descrizione, modello: m.prova === 'readme' ? { ...m, prova: 'pagina' } : m, strumento: strumentoDi({ url, readme: testo }) || (/gptengineer|lovable-(tagger|badge)|content="Lovable/i.test(html) ? 'Lovable' : /replit-dev-banner|replit\.com\/public/i.test(html) ? 'Replit' : /generator" content="v0\.(app|dev)/i.test(html) ? 'v0' : undefined) };
}
export async function esplora(url, { fetch: f = globalThis.fetch, base = (u) => u, ms = 15000, agente = 'Mozilla/5.0 (compatible; Gettone)' } = {}) {
  for (let i = 0; ; i++) try {
    const r = await f(base(url), { redirect: 'follow', signal: AbortSignal.timeout(ms), headers: { 'user-agent': agente, accept: 'text/html,*/*;q=0.8' } });
    if (!r.ok) { r.body?.cancel().catch(() => {}); if (i < 1 && (r.status >= 500 || r.status === 429)) { await new Promise((s) => setTimeout(s, 1500)); continue; } return { ok: false, motivo: `errore ${r.status}` }; }
    if (!/html/.test(r.headers.get('content-type') || '')) { r.body?.cancel().catch(() => {}); return { ok: false, motivo: 'non è una pagina web' }; }
    if (/^(vercel\.com|github\.com|accounts\.google\.com|app\.netlify\.com)$/.test(r.url && new URL(r.url).hostname)) { r.body?.cancel().catch(() => {}); return { ok: false, motivo: 'chiede di entrare' }; }
    return leggiPagina(await inizio(r), url, r.headers);
  } catch (e) { if (i < 1 && e.name !== 'TimeoutError') continue; return { ok: false, motivo: e.name === 'TimeoutError' ? 'troppo lento' : 'irraggiungibile' }; }
}
