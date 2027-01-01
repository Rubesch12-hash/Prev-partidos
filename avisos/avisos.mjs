// Avisa en Telegram cuando una línea de la NBA o de la WNBA se mueve de golpe, y apunta si tu casa seguía con la vieja.
// Las fórmulas son las de la pestaña Caza de basket.html. Nada de esto apuesta: solo avisa y lleva la cuenta.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash, createDecipheriv } from 'node:crypto';

const ENV = process.env, LIGAS = ['nba', 'wnba'];
const ESPN = l => ENV.ESPN_BASE ? `${ENV.ESPN_BASE}${l}/` : `https://site.api.espn.com/apis/site/v2/sports/basketball/${l}/`;
const CORE = l => ENV.CORE_BASE ? `${ENV.CORE_BASE}${l}/` : `https://sports.core.api.espn.com/v2/sports/basketball/leagues/${l}/`;
const TG = ENV.TG_BASE || 'https://api.telegram.org', GH = ENV.GH_BASE || 'https://api.github.com';
const TOKEN = (ENV.TELEGRAM_TOKEN || '').trim(), REPO = ENV.GITHUB_REPOSITORY, FOTO = '.cache/foto.json';
const now = () => ENV.NOW ? +new Date(ENV.NOW) : Date.now();
const MAX = 5, POR_VEZ = 2, VENTAJA = .08, VIEJA = 90 * 6e4, ESCUCHA = ENV.ESCUCHA ? +ENV.ESCUCHA : 12 * 6e4;

const cdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p };
const inv = p => { let a = -5, b = 5; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; cdf(m) < p ? a = m : b = m } return (a + b) / 2 };
const fair = (mu, sd, l) => { const e = Number.isInteger(l) ? .5 : 0, w = 1 - cdf((l + e - mu) / sd), x = cdf((l - e - mu) / sd); return w / (w + x) };
const dec = a => { a = a === 'EVEN' ? 100 : +a; return !a ? 0 : a > 0 ? 1 + a / 100 : 1 - 100 / a };
const lin = x => { const v = parseFloat(String(x ?? '').replace(/^[ou]/, '')); return Number.isFinite(v) ? v : null };
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ','), n2 = v => v.toFixed(2).replace('.', ','), sg = v => (v > 0 ? '+' : '') + n1(v);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = t => new Date(t).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
const noche = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const duerme = ms => new Promise(r => setTimeout(r, ms));
const ES = [['Total Points', 'puntos', 2.648, .339], ['Total Rebounds', 'rebotes', 1.216, .471], ['Total Assists', 'asistencias', 1.404, .34], ['Total 3-Point Field Goals', 'triples', 1.286, .277], ['Total Points, Rebounds, and Assists', 'puntos + rebotes + asistencias', 2.359, .387], ['Total Points and Rebounds', 'puntos + rebotes', 2.618, .352], ['Total Points and Assists', 'puntos + asistencias', 2.317, .381], ['Total Assists and Rebounds', 'rebotes + asistencias', 1.392, .434]];
const VAL = [v => v[0], v => v[1], v => v[2], v => v[3], v => v[0] + v[1] + v[2], v => v[0] + v[1], v => v[0] + v[2], v => v[1] + v[2]];

async function J(u, nul) {
  for (let i = 0; ; i++) try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (nul && r.status === 404) return null; if (!r.ok) throw Error('ESPN ' + r.status); return await r.json() }
  catch (e) { if (i >= 2) throw e; await duerme(ENV.NOW ? 10 : 2000) }
}
// --- registro de avisos: rama «avisos», para no republicar la web en cada cambio ---
const ghh = { authorization: 'Bearer ' + ENV.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'avisos' };
const FILE = `${GH}/repos/${REPO}/contents/avisos.json`;
let S, sha;
async function abre() { const r = await fetch(FILE + '?ref=avisos', { headers: ghh }); if (!r.ok) throw Error('No se pudo leer el registro: ' + r.status); const j = await r.json(); sha = j.sha; S = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')) }
async function guarda() { const r = await fetch(FILE, { method: 'PUT', headers: ghh, body: JSON.stringify({ message: 'Avisos', branch: 'avisos', sha, content: Buffer.from(JSON.stringify(S, null, 1)).toString('base64') }) }); if (!r.ok) throw Error('No se pudo guardar el registro: ' + r.status); sha = (await r.json()).content.sha }
// --- Telegram ---
async function tg(m, b, ms = 20000) { let j; try { j = await (await fetch(`${TG}/bot${TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}), signal: AbortSignal.timeout(ms) })).json() } catch { throw Error('No se pudo hablar con Telegram') } if (!j.ok) throw Error('Telegram: ' + j.description); return j.result }
function destino() { const H = JSON.parse(readFileSync(new URL('../telegram/historial.json', import.meta.url), 'utf8')); if (!H.destino) return null; try { const b = Buffer.from(H.destino, 'base64'), c = createDecipheriv('aes-256-gcm', createHash('sha256').update(TOKEN).digest(), b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); return c.update(b.subarray(28), undefined, 'utf8') + c.final('utf8') } catch { return null } }
const teclas = id => ({ inline_keyboard: [[{ text: 'Sigue la vieja', callback_data: `v|${id}` }], [{ text: 'Paga poco', callback_data: `p|${id}` }, { text: 'Ya cambió', callback_data: `c|${id}` }]] });
const casas = id => ({ inline_keyboard: [[{ text: 'Bet365', callback_data: `h|${id}|Bet365` }, { text: 'Betfair', callback_data: `h|${id}|Betfair` }], [{ text: 'Speedybet', callback_data: `h|${id}|Speedybet` }, { text: 'Otra', callback_data: `h|${id}|Otra` }]] });
const DICE = { v: 'seguía la vieja', p: 'pagaba poco', c: 'ya había cambiado' };
async function pulsa(q, chat) {
  if (String(q.message?.chat.id) !== chat) return;
  const [k, id, casa] = String(q.data).split('|'), prueba = id === 'prueba', a = prueba ? { x: S.prueba || (S.prueba = {}) } : S.avisos.find(z => String(z.id) === id);
  const listo = async t => { try { await tg('answerCallbackQuery', { callback_query_id: q.id, text: t }) } catch { /* pulsado hace rato */ } };
  if (!a) return listo('Ese aviso ya no está');
  const r = prueba ? a.x : a, txt = q.message.text || '', base = esc(txt.split('\n\n✅')[0].split('\n\n¿En qué casa')[0]);
  if (k === 'h') r.casa = casa; else if (DICE[k]) { r.r = k; if (k !== 'v') delete r.casa } else return;
  await listo('Apuntado');
  const pide = r.r === 'v' && !r.casa, fin = prueba ? '✅ ¡Muy bien! Así se hace. Los de verdad llegarán igual.' : `✅ Apuntado: ${DICE[r.r]}${r.casa ? ' en ' + r.casa : ''}.`;
  try { await tg('editMessageText', { chat_id: chat, message_id: q.message.message_id, parse_mode: 'HTML', text: base + (pide ? '\n\n¿En qué casa la has visto?' : '\n\n' + fin), ...(pide ? { reply_markup: casas(id) } : {}) }) } catch (e) { if (!/not modified/.test(e.message)) console.log(e.message) }
  return true;
}
async function escucha(chat, hasta) {
  let off, cambio = false;
  do {
    const queda = Math.max(0, hasta - Date.now()), s = Math.min(25, Math.floor(queda / 1000));
    const U = await tg('getUpdates', { ...(off ? { offset: off } : {}), timeout: s, allowed_updates: ['message', 'callback_query'] }, (s + 15) * 1000);
    for (const u of U) { off = u.update_id + 1; if (u.callback_query && await pulsa(u.callback_query, chat)) cambio = true }
    if (cambio) { await guarda(); cambio = false }
    if (!U.length && Date.now() >= hasta) break;
  } while (true);
  if (off) await tg('getUpdates', { offset: off, timeout: 0, allowed_updates: ['message', 'callback_query'] });
}
// --- líneas ---
async function partidos(d, lg) { return ((await J(`${ESPN(lg)}scoreboard?dates=${d.replaceAll('-', '')}`)).events || []).map(e => { const c = e.competitions[0].competitors, H = c.find(x => x.homeAway === 'home'), A = c.find(x => x.homeAway === 'away'); return { lg, id: e.id, t: +new Date(e.date), st: e.status.type, H: H.team.displayName, A: A.team.displayName, h: H.team.shortDisplayName || H.team.displayName, a: A.team.shortDisplayName || A.team.displayName, hid: H.team.id, aid: A.team.id } }) }
async function lineas(g, N) {
  const O = {}, put = (k, l, a, b) => { if (l != null && a >= 1.6 && a <= 2.4 && b >= 1.6 && b <= 2.4) O[k] = [l, +a.toFixed(3), +b.toFixed(3)] };
  const [s, j] = await Promise.all([J(`${ESPN(g.lg)}summary?event=${g.id}`), J(`${CORE(g.lg)}events/${g.id}/competitions/${g.id}/odds/100/propBets?limit=1000`, 1)]);
  const m = (s.pickcenter || []).find(x => x.total && x.pointSpread), q = (a, b) => m?.[a]?.[b]?.close || {};
  if (m) { put('t', lin(q('total', 'over').line), dec(q('total', 'over').odds), dec(q('total', 'under').odds)); const l = lin(q('pointSpread', 'home').line); put('s', l == null ? null : -l, dec(q('pointSpread', 'home').odds), dec(q('pointSpread', 'away').odds)) }
  const M = new Map(); for (const x of j?.items || []) { const k = ES.findIndex(e => e[0] === x.type?.name), a = (x.athlete?.$ref.match(/athletes\/(\d+)/) || [])[1]; if (k < 0 || !a || !x.odds?.total) continue; const c = a + '.' + k; (M.get(c) || M.set(c, []).get(c)).push(x.odds) }
  for (const [c, l] of M) if (l.length === 2 && l[0].total.value === l[1].total.value) put(c, lin(l[0].total.value), dec(l[0].american?.value), dec(l[1].american?.value));
  const falta = [...M.keys()].some(c => !N[c.split('.')[0]]);
  if (falta) for (const t of [g.hid, g.aid]) try { for (const a of (await J(`${ESPN(g.lg)}teams/${t}/roster`)).athletes.flatMap(a => a.items || [a])) N[a.id] = a.displayName } catch { /* saldrá en la próxima */ }
  return O;
}
export function salto(k, v, c) { // línea vieja v, línea actual c
  const p = +k.split('.')[1], sd = k === 't' ? 18 : k === 's' ? 13.6 : ES[p][2] * Math.pow(c[0], ES[p][3]), pn = (1 / c[1]) / (1 / c[1] + 1 / c[2]), mu = c[0] + sd * inv(pn), P = fair(mu, sd, v[0]);
  const a = P * v[1] - 1, b = (1 - P) * v[2] - 1; return a >= b ? { s: '+', ev: a, p: P } : { s: '-', ev: b, p: 1 - P };
}
function texto(g, k, x, N) { const mas = x.s === '+' ? 'Más' : 'Menos', L = l => k === 's' ? sg(x.s === '+' ? -l : l) : n1(l), p = +k.split('.')[1];
  const quien = k === 't' ? 'Total del partido' : k === 's' ? 'Hándicap: ' + (x.s === '+' ? g.H : g.A) : N[k.split('.')[0]], que = k === 's' ? `<b>${L(x.v)}</b>` : `${mas} de <b>${L(x.v)}</b> ${k === 't' ? 'puntos' : ES[p][1]}`;
  return `⚡ <b>${esc(quien)}</b>\n${g.lg === 'wnba' ? 'WNBA · ' : ''}${esc(g.a)} - ${esc(g.h)}, a las ${hora(g.t)}\n\n${que}\nInteresa si paga <b>${n2(x.q)}</b> o más.\n\n${x.v === x.c ? 'En otra casa la línea es la misma, pero ya paga menos.' : `En otra casa ya va por ${L(x.c)}.`}\nMira tu casa y pulsa lo que veas:` }
async function busca(chat) {
  let F; try { F = JSON.parse(readFileSync(FOTO, 'utf8')) } catch { F = {} } const T = now(), d = noche(T); if (F.d !== d) F = { d, L: {}, N: F.N || {} };
  let E = [], mal = 0; for (const lg of LIGAS) try { E = E.concat(await partidos(d, lg)) } catch (e) { mal++; console.log('Liga sin leer:', lg, e.message) }
  if (mal === LIGAS.length) throw Error('No se pudo leer ninguna liga');
  const G = E.filter(g => g.st.state === 'pre' && g.t > T + 10 * 6e4), C = []; let n = 0;
  for (const g of G) try {
    const O = await lineas(g, F.N); n += Object.keys(O).length;
    for (const [k, c] of Object.entries(O)) {
      const id = g.id + '|' + k, r = F.L[id]; if (!r) { F.L[id] = [...c, T]; continue }
      const x = salto(k, r, c);
      if (x.ev >= VENTAJA && (k.length < 2 || F.N[k.split('.')[0]])) C.push({ ...x, g, k, id, v: r[0], c: c[0], q: Math.ceil(104 / x.p - 1e-9) / 100, now: c });
      else if (T - r[3] > VIEJA) F.L[id] = [...c, T];
    }
  } catch (e) { console.log('Partido sin leer:', g.id, e.message) }
  C.sort((a, b) => b.ev - a.ev); const hoy = S.avisos.filter(a => a.d === d), ya = new Set(hoy.map(a => a.g + '|' + a.k.split('.')[0])); let env = 0;
  for (const x of C) {
    F.L[x.id] = [...x.now, T]; const quien = x.g.id + '|' + x.k.split('.')[0];
    if (env >= POR_VEZ || hoy.length + env >= MAX || ya.has(quien)) continue; ya.add(quien);
    const a = { id: (S.n = (S.n || 0) + 1), d, ...(x.g.lg === 'nba' ? {} : { lg: x.g.lg }), g: x.g.id, k: x.k, s: x.s, l: x.v, c: x.c, p: +x.p.toFixed(3), q: x.q, n: x.k.length < 2 ? (x.k === 't' ? 'Total' : 'Hándicap') : F.N[x.k.split('.')[0]], h: new Date(T).toISOString() };
    await tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: texto(x.g, x.k, x, F.N), reply_markup: teclas(a.id) }); S.avisos.push(a); env++; await guarda();
  }
  mkdirSync('.cache', { recursive: true }); writeFileSync(FOTO, JSON.stringify(F)); console.log(`${G.length} partidos, ${n} líneas, ${C.length} saltos, ${env} avisos.`); return env;
}
// --- resultados: 1 salió, 0 falló, null nula, undefined pendiente ---
export function cierra(a, s) {
  const c = s.header.competitions[0]; if (/POSTPONED|CANCELED/.test(c.status.type.name || '')) return null; if (!c.status.type.completed) return undefined;
  const pt = w => +c.competitors.find(x => x.homeAway === w).score; let y;
  if (a.k === 't') y = pt('home') + pt('away'); else if (a.k === 's') y = pt('home') - pt('away');
  else { const [id, k] = a.k.split('.'); for (const t of s.boxscore?.players || []) { const b = t.statistics?.[0], z = b?.athletes.find(z => z.athlete.id === id); if (!z?.stats?.length) continue; const v = n => parseInt(z.stats[b.names.indexOf(n)]) || 0; if (v('MIN')) y = VAL[k]([v('PTS'), v('REB'), v('AST'), v('3PT')]) } if (y == null) return null }
  return y === a.l ? null : +((y > a.l) === (a.s === '+'));
}
async function repasa(chat) {
  const d = noche(now()), P = S.avisos.filter(a => a.d < d && !a.f); if (!P.length) return;
  for (const a of P) try { const y = cierra(a, await J(`${ESPN(a.lg || 'nba')}summary?event=${a.g}`)); if (y !== undefined) { a.y = y; a.f = 1 } } catch { /* mañana */ }
  const R = P.filter(a => a.f); if (!R.length) return; const V = S.avisos.filter(a => a.r === 'v'), B = V.filter(a => a.y === 0 || a.y === 1), T = S.avisos.filter(a => a.r);
  const l = R.map(a => `${a.y == null ? '➖' : a.y ? '✅' : '❌'} ${esc(a.n)}: ${a.k === 's' ? sg(a.s === '+' ? -a.l : a.l) : (a.s === '+' ? 'más' : 'menos') + ' de ' + n1(a.l)}${a.r ? ` · ${DICE[a.r]}${a.casa ? ' en ' + a.casa : ''}` : ' · sin mirar'}`);
  await tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: `<b>Cómo salieron los últimos avisos</b>\n${l.join('\n')}\n\n<b>Llevas ${T.length} de 50 mirados</b>\nTu casa seguía con la vieja: ${V.length}${B.length ? `, y salieron ${B.filter(a => a.y).length} de ${B.length}` : ''}.` }); await guarda();
}
const PRUEBA = '👋 <b>Avisos activados</b>\nTe escribiré entre las 18:00 y la 1:00 si una línea se mueve de golpe, 5 veces por noche como mucho. Hay noches en las que no llegará ninguno.\n\n<b>Practica con este ejemplo:</b>\n⚡ Jugador de prueba\nMás de 13,5 puntos\nInteresa si paga 1,51 o más.\n\nImagina que abres tu casa y pone 16,5. Entonces ya lo han cambiado: pulsa «Ya cambió».';
async function main() {
  if (!TOKEN) { console.log('Falta la clave de Telegram.'); return } const chat = destino(); if (!chat) { console.log('El bot aún no tiene destino.'); return }
  await abre(); let env = 0;
  if (!S.hola) { await tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: PRUEBA, reply_markup: teclas('prueba') }); S.hola = 1; await guarda(); env = 1 }
  await escucha(chat, 0); await repasa(chat); env += await busca(chat);
  if (env) await escucha(chat, Date.now() + ESCUCHA);
}
if (process.argv[1]?.endsWith('avisos.mjs')) main().catch(e => { console.error(e.message); process.exit(1) });
