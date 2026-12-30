// Acierto real del modo «que acierte al menos», con partidos ya jugados y las mismas cuotas (DraftKings, en ESPN) que usa la app.
// Usa el código de index.html tal cual. Uso: node pruebas/acierto.mjs [mes desde] [mes hasta] [caché.json]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = h.slice(h.indexOf('/* ---------- cuotas y Poisson'), h.indexOf('/* ---------- partidos del día'));
const A = new Function("const store={get:(k,d)=>d},P0=String,n1=v=>String(v).replace('.',','),n2=n1;" + js + ';return{demk,mercado,seguras,mejores,us}')();
const [D = '2025-08', H = '2026-12', C] = process.argv.slice(2);
const LG = 'eng.1,esp.1,esp.2,ita.1,ger.1,fra.1,uefa.champions,uefa.europa,uefa.europa.conf,ned.1,por.1,eng.2,bel.1,sco.1,tur.1,arg.1,bra.1,mex.1,usa.1'.split(',');
const J = async u => { for (let i = 0; ; i++) try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return {}; if (!r.ok) throw Error(r.status); return await r.json() } catch (e) { if (i > 1) throw e; await new Promise(r => setTimeout(r, 800)) } };
const pool = async (l, n, f) => { let i = 0, mal = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) try { await f(l[i++]) } catch { mal++ } })); return mal };
let K = C && existsSync(C) ? JSON.parse(readFileSync(C, 'utf8')) : null;
if (!K) {
  const V = new Map(), Q = [];
  for (let [y, m] = D.split('-').map(Number); y * 100 + m <= +H.replace('-', ''); m === 12 ? (y++, m = 1) : m++) for (const l of LG) Q.push([l, y * 100 + m]);
  const m1 = await pool(Q, 12, async ([l, ym]) => { for (const e of (await J(`https://site.api.espn.com/apis/site/v2/sports/soccer/${l}/scoreboard?dates=${ym}&limit=500`)).events || []) { const c = e.competitions[0], g = w => +c.competitors.find(x => x.homeAway === w)?.score; if (e.status.type.name === 'STATUS_FULL_TIME') V.set(e.id, { id: e.id, l, t: e.date, h: g('home'), a: g('away') }) } });
  K = [...V.values()];
  const m2 = await pool(K, 24, async m => { const z = ((await J(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${m.l}/events/${m.id}/competitions/${m.id}/odds?limit=50`)).items || []).find(y => y.provider.id === '100'); if (z) m.o = [z.homeTeamOdds?.moneyLine, z.drawOdds?.moneyLine, z.awayTeamOdds?.moneyLine, z.overUnder, z.overOdds, z.underOdds] });
  console.log('fallos de lectura', m1, m2); if (C) writeFileSync(C, JSON.stringify(K));
}
if (!K.length) throw Error('sin partidos');
console.log('acabados', K.length);
K = K.filter(m => m.o && (m.M = A.mercado(A.us(m.o[0]), A.us(m.o[1]), A.us(m.o[2]), m.o[3], A.us(m.o[4]), A.us(m.o[5])))).sort((a, b) => a.t < b.t ? -1 : 1);
const pc = x => (100 * x).toFixed(1), re = l => { const n = l.length, w = l.filter(x => x.y).length, y = w / n; return `${w} de ${n} · dice ${pc(l.reduce((s, x) => s + x.p, 0) / n)} · sale ${pc(y)} ± ${pc(1.96 * Math.sqrt(y * (1 - y) / n))}` };
console.log('CON CUOTAS', K.length, K[0]?.t.slice(0, 10), K.at(-1)?.t.slice(0, 10));
for (const o of [.99, .95, .9, .8]) {
  const R = K.map(m => { const b = A.seguras(m.M, 'L', 'V', o)[0]; return { k: b.k, p: b.p, y: b.f(m.h, m.a), c: b.corta } }), L = R.filter(x => !x.c);
  console.log(`\nACIERTO ${o}: ${re(R)}\n  llegan: ${L.length ? re(L) : 0}\n  1a mitad ${re(R.slice(0, R.length >> 1))}\n  2a mitad ${re(R.slice(R.length >> 1))}`);
  const G = Object.groupBy(R, x => x.k); for (const k in G) if (G[k].length > 100) console.log('    ', k, re(G[k]));
}
for (const o of [1.5, 2]) console.log(`\nCUOTA ${o}: ${re(K.map(m => { const b = A.mejores(m.M, 'L', 'V', o)[0]; return { p: b.p, y: b.f(m.h, m.a) } }))}`);
