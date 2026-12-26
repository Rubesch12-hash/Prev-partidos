// Publica en Telegram los picks NBA del día y cómo fueron los anteriores.
// Usa las mismas fórmulas que basket.html. Sin TELEGRAM_TOKEN solo enseña el mensaje en pantalla.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { picksCard, resultsCard, avatar } from './tarjeta.mjs';

const FILE = new URL('./historial.json', import.meta.url);
const ESPN = process.env.ESPN_BASE || 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
const TG = process.env.TG_BASE || 'https://api.telegram.org';
const TOKEN = (process.env.TELEGRAM_TOKEN || '').trim();
const NOW = process.env.NOW ? new Date(process.env.NOW) : new Date();
const WEB = 'https://rubesch12-hash.github.io/Prev-partidos/basket.html';

// --- fórmulas ---
const SM = 13.6, ST = 18, SP = 14.5;
const dec = a => !a ? null : a > 0 ? 1 + a / 100 : 1 + 100 / -a;
const cdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p };
const inv = p => { let a = -5, b = 5; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; cdf(m) < p ? a = m : b = m } return (a + b) / 2 };
const nv = (a, b) => a && b ? (1 / a) / (1 / a + 1 / b) : .5;
export function market(s) {
  const o = (s.pickcenter || []).find(x => x.homeTeamOdds?.moneyLine && x.spread != null && x.overUnder);
  if (!o) return null;
  return { ph: nv(dec(o.homeTeamOdds.moneyLine), dec(o.awayTeamOdds?.moneyLine)), ou: o.overUnder, mt: o.overUnder + ST * inv(nv(dec(o.overOdds), dec(o.underOdds))) };
}
export function pick(M, H, A) {
  const h = M.ph >= .5, p = h ? M.ph : 1 - M.ph, mu = SP * inv(p), T = h ? H : A, w = h ? 'h' : 'a';
  if (p >= .65 && p <= .8) return { n: `Gana ${T}`, k: ['m', w, 0], p };
  const l = Math.floor(-mu + SP * inv(.73)) + .5;
  return { n: `${T} ${l > 0 ? '+' : ''}${num(l)}`, k: ['s', w, l], p: cdf((mu + l) / SP) };
}

// --- textos ---
const num = (x, d = 1) => x.toFixed(d).replace('.', ',');
const pc = p => Math.round(p * 100) + ' %';
const min = p => num(Math.ceil(100 / p - 1e-9) / 100, 2);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = t => new Date(t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit' });
const dia = d => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const noche = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

async function J(u) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('ESPN respondió ' + r.status); return await r.json() }
    catch (e) { if (i >= 2) throw e; await new Promise(r => setTimeout(r, 2000)) }
  }
}
async function games(d) {
  const j = await J(`${ESPN}scoreboard?dates=${d.replaceAll('-', '')}`);
  return (j.events || []).map(e => {
    const c = e.competitions[0].competitors, H = c.find(x => x.homeAway === 'home'), A = c.find(x => x.homeAway === 'away');
    return { id: e.id, t: e.date, st: e.status.type, H: H.team.displayName, A: A.team.displayName, hh: H.team.abbreviation, ha: A.team.abbreviation, sh: +H.score, sa: +A.score };
  });
}

// --- picks ---
const CUOTA = 1.89;
function lineas(g) {
  const q = 1.04 / CUOTA / g.f; if (q > .93) return [];
  const a = ST * inv(q), F = (s, l) => g.f * cdf((s === '+' ? g.mt - l : l - g.mt) / ST);
  return [['+', Math.floor(g.mt - a - .5 + 1e-9) + .5], ['-', Math.ceil(g.mt + a - .5 - 1e-9) + .5]].map(([s, l]) => ({ s, l, p: F(s, l) }));
}
const pide = x => x.pide ? num(x.pide, 2) : min(x.p);
export async function make(d) {
  const L = (await games(d)).filter(g => g.st.state === 'pre' && new Date(g.t) > NOW), R = [];
  for (const g of L) {
    const M = market(await J(`${ESPN}summary?event=${g.id}`));
    if (M) R.push({ id: g.id, t: g.t, m: `${g.ha} @ ${g.hh}`, ...pick(M, g.H, g.A), ou: M.ou, mt: M.mt, f: Math.max(M.ph, 1 - M.ph), w: M.ph >= .5 ? 'h' : 'a', T: M.ph >= .5 ? g.H : g.A });
  }
  R.sort((a, b) => b.p - a.p);
  const leg = x => ({ id: x.id, n: x.n, k: x.k }), P = [];
  if (R[0]) P.push({ c: 'simple', legs: [leg(R[0])], p: R[0].p });
  if (R[1]) P.push({ c: 'combinada', legs: [leg(R[0]), leg(R[1])], p: R[0].p * R[1].p });
  // favorito + más/menos puntos, con la línea que deja un 4 % a favor si la casa paga CUOTA
  const V = R.flatMap(g => lineas(g).map(x => ({ c: 'valor', pide: CUOTA, f: g.f, s: x.s, p: x.p, legs: [{ id: g.id, n: `Gana ${g.T}`, k: ['m', g.w, 0] }, { id: g.id, n: `${x.s === '+' ? 'Más' : 'Menos'} de ${num(x.l)} puntos`, k: ['t', x.s, x.l] }] })))
    .sort((a, b) => (a.s === '-') - (b.s === '-') || Math.abs(a.f - .7) - Math.abs(b.f - .7)).map(({ f, s, ...x }) => x);
  if (V[0]) P.unshift(V[0]);
  return { total: L.length, R, P, otras: V.slice(1, 5) };
}
const NAME = { valor: 'Valor', simple: 'Más probable', combinada: 'Combinada', puntos: 'Gana + puntos' };
export function text(d, { R, P, otras }) {
  const by = Object.fromEntries(R.map(x => [x.id, x]));
  const b = P.map((x, i) => `<b>${i + 1}. ${NAME[x.c]}</b>\n${x.legs.map(l => '• ' + esc(l.n)).join('\n')}\n<i>${[...new Set(x.legs.map(l => l.id))].map(i => esc(by[i].m) + ', ' + hora(by[i].t)).join(' · ')}</i>\nSale un ${pc(x.p)} · ${x.pide ? 'juégala solo si pagan' : 'cuota mínima'} <b>${pide(x)}</b>`);
  return `<b>NBA · ${dia(d)}</b>\n\n${b.join('\n\n')}${mas(otras)}\n\nSi tu casa paga menos de la mínima, pasa. Es lo más probable, no una ventaja: mira bajas y cuotas antes del partido.\n<a href="${WEB}">Ver todos los partidos</a>`;
}

export function card(d, { R, P }) {
  const by = Object.fromEntries(R.map(x => [x.id, x]));
  return picksCard(dia(d), P.map(x => ({ c: x.c, n: x.legs.map(l => l.n), s: [...new Set(x.legs.map(l => l.id))].map(i => by[i].m + ' · ' + hora(by[i].t)), p: pc(x.p), q: pide(x), e: 'desde' })));
}
const mas = o => o?.length ? '\n\n<b>Otras opciones a ' + num(CUOTA, 2) + '</b>\n' + o.map(x => '• ' + esc(x.legs.map(l => l.n).join(' + '))).join('\n') : '';
const caption = ({ P, otras }) => P.map((x, i) => `<b>${i + 1}. ${NAME[x.c]}</b>\n${esc(x.legs.map(l => l.n).join(' + '))}\nDesde <b>${pide(x)}</b>`).join('\n\n') + (otras?.length ? '\n\nHay más opciones en la app.' : '') + '\n\nSi tu casa paga menos, pasa. Mira las bajas antes del partido.';

// --- resultados ---
export function leg(l, g) { // 1 sale, 0 falla, null nulo, undefined pendiente
  if (!g || /POSTPONED|CANCELED/.test(g.st.name || '')) return null;
  if (!g.st.completed) return undefined;
  if (l.k[0] === 't') return +((g.sh + g.sa > l.k[2]) === (l.k[1] === '+'));
  const m = l.k[1] === 'h' ? g.sh - g.sa : g.sa - g.sh;
  return +(m + l.k[2] > 0);
}
const settle = r => r.includes(undefined) ? undefined : r.includes(null) ? null : +r.every(Boolean);
export async function review(S) {
  const out = [], F = [], D = [];
  for (const [d, N] of Object.entries(S.noches)) {
    if (N.hecho) continue;
    const G = Object.fromEntries((await games(d)).map(g => [g.id, g]));
    const rs = N.picks.map(x => settle(x.legs.map(l => leg(l, G[l.id]))));
    if (rs.includes(undefined)) continue;
    N.picks.forEach((x, i) => { x.r = rs[i] }); N.hecho = true; D.push(d);
    N.picks.forEach(x => F.push({ r: x.r, n: x.legs.map(l => l.n), s: [...new Set(x.legs.map(l => l.id))].map(i => G[i] ? `${G[i].ha} ${G[i].sa}-${G[i].sh} ${G[i].hh}` : '').join(' · ') }));
    out.push(`<b>Cómo fue · ${dia(d)}</b>\n` + N.picks.map(x => `${x.r === null ? '➖' : x.r ? '✅' : '❌'} ${esc(x.legs.map(l => l.n).join(' + '))}\n<i>${[...new Set(x.legs.map(l => l.id))].map(i => G[i] ? `${esc(G[i].ha)} ${G[i].sa}-${G[i].sh} ${esc(G[i].hh)}` : '').join(' · ')}</i>`).join('\n'));
  }
  if (!out.length) return null;
  const all = Object.values(S.noches).flatMap(n => n.picks).filter(x => x.r === 0 || x.r === 1);
  const tot = Object.entries({ valor: 'Valor a 1,89', simple: 'Más probable', combinada: 'Combinadas', puntos: 'Gana + puntos' }).map(([c, n]) => {
    const l = all.filter(x => x.c === c); return l.length ? `${n}: ${l.filter(x => x.r).length} de ${l.length} (esperado ${num(l.reduce((s, x) => s + x.p, 0))})` : null;
  }).filter(Boolean);
  const T = Object.entries({ valor: 'Valor a 1,89', simple: 'Más probable', combinada: 'Combinadas', puntos: 'Gana + puntos' }).map(([c, n]) => { const l = all.filter(x => x.c === c); return l.length && [n, `${l.filter(x => x.r).length} de ${l.length}`, num(l.reduce((a, x) => a + x.p, 0))] }).filter(Boolean);
  const texto = out.join('\n\n') + `\n\n<b>Acumulado</b>\n${tot.join('\n')}`;
  return { texto, img: () => resultsCard(D.length > 1 ? 'Últimas noches' : dia(D[0]), F, T) };
}

// --- Telegram ---
async function tg(m, body) {
  let j;
  try { j = await (await fetch(`${TG}/bot${TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(20000) })).json() }
  catch { throw Error('No se pudo hablar con Telegram') } // sin detalles: la dirección lleva la clave
  if (!j.ok) throw Error('Telegram: ' + j.description);
  return j.result;
}
async function form(m, campos, png, nombre = 'photo') {
  const f = new FormData(); for (const [k, v] of Object.entries(campos)) f.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  f.append(nombre, new Blob([png]), nombre + (png[0] === 0xff ? '.jpg' : '.png'));
  let j; try { j = await (await fetch(`${TG}/bot${TOKEN}/${m}`, { method: 'POST', body: f, signal: AbortSignal.timeout(40000) })).json() } catch { throw Error('No se pudo hablar con Telegram') }
  if (!j.ok) throw Error('Telegram: ' + j.description); return j.result;
}
const BOTON = { inline_keyboard: [[{ text: 'Ver todos los partidos', url: WEB, style: 'success' }]] };
const PERFIL = '3';
async function perfil() {
  const paso = async (n, f) => { try { await f(); console.log('Aspecto:', n, 'bien') } catch (e) { console.log('Aspecto:', n, 'no se pudo ·', e.message) } };
  await paso('descripción', () => tg('setMyDescription', { description: 'Picks de la NBA cada mañana: valor a 1,89 (gana + puntos), la más probable y una combinada, con la cuota mínima que tiene que pagar tu casa.\n\nAl día siguiente, qué acertó y qué falló.\n\nSolo mayores de 18. Nada de esto garantiza ganar.' }));
  await paso('texto corto', () => tg('setMyShortDescription', { short_description: 'Picks NBA con cuota mínima y resultados a la vista. +18' }));
  await paso('botón de menú', () => tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Abrir app', web_app: { url: WEB } } }));
  await paso('foto', async () => {
    const a = `${tmpdir()}/avatar.png`, b = `${tmpdir()}/avatar.jpg`; writeFileSync(a, avatar());
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=95)', a, b], { stdio: 'ignore' });
    await form('setMyProfilePhoto', { photo: { type: 'static', photo: 'attach://avatar' } }, readFileSync(b), 'avatar');
  });
}
// El repositorio es público: el destino se guarda cifrado con la propia clave del bot.
const key = () => createHash('sha256').update(TOKEN).digest();
const lock = s => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv), e = Buffer.concat([c.update(s, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), e]).toString('base64') };
const open = s => { try { const b = Buffer.from(s, 'base64'), c = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); return c.update(b.subarray(28), undefined, 'utf8') + c.final('utf8') } catch { return null } };

async function main() {
  let S; try { S = JSON.parse(readFileSync(FILE, 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e; S = { noches: {} } }
  const save = () => writeFileSync(FILE, JSON.stringify(S, null, 1) + '\n');
  const d = noche(NOW);
  if (!TOKEN) {
    console.log('Sin clave de Telegram: solo prueba, no se envía ni se guarda nada.');
    for (let i = 0; i < 4; i++) { const x = noche(+NOW + i * 864e5), M = await make(x); if (M.P.length) { console.log(text(x, M)); return } }
    console.log('No hay partidos con cuotas en los próximos días.'); return;
  }
  let chat = S.destino && open(S.destino);
  if (!chat) {
    const find = async () => (await tg('getUpdates')).find(x => x.message?.chat.type === 'private');
    let u = await find();
    // al activarlo a mano espera hasta 30 minutos a que se pulse Iniciar
    for (let i = 0; !u && process.env.GITHUB_EVENT_NAME === 'push' && i < 180; i++) { await new Promise(r => setTimeout(r, 10000)); u = await find() }
    if (!u) { console.log('Falta abrir el bot en Telegram y pulsar Iniciar.'); return }
    chat = String(u.message.chat.id);
    await tg('sendMessage', { chat_id: chat, text: '✅ Conectado. Cada mañana con partidos te mandaré los picks de la NBA y cómo fueron los anteriores.' });
    S.destino = lock(chat); save();
  }
  const send = t => tg('sendMessage', { chat_id: chat, text: t, parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  // tarjeta con imagen; si algo falla al dibujarla, va en texto
  const foto = async (img, pie, texto) => {
    let png; try { png = img() } catch { console.log('No se pudo dibujar la tarjeta; va en texto.'); return send(texto) }
    return form('sendPhoto', { chat_id: chat, ...(pie ? { caption: pie, parse_mode: 'HTML' } : {}), reply_markup: BOTON }, png);
  };
  if (process.env.GITHUB_EVENT_NAME === 'push' && S.perfil !== PERFIL) {
    await perfil();
    for (let i = 0; i < 4; i++) { const x = noche(+NOW + i * 864e5), M = await make(x); if (M.P.length) { await foto(() => card(x, M), '<b>Nuevo: picks de valor a cuota 1,89</b>\n\n' + caption(M), text(x, M)); console.log('Muestra enviada.'); break } }
    S.perfil = PERFIL; save();
  }
  const r = await review(S);
  if (r) { await foto(r.img, '', r.texto); save(); console.log('Resultados enviados.') }
  if (S.noches[d]) { console.log('Los picks de hoy ya estaban enviados.'); return }
  const M = await make(d);
  if (!M.P.length) { console.log(M.total ? 'Hay partidos, pero aún sin cuotas.' : 'Hoy no hay partidos por jugar.'); return }
  await foto(() => card(d, M), caption(M), text(d, M));
  S.noches[d] = { enviado: NOW.toISOString(), picks: M.P }; save(); console.log('Picks enviados.');
}
if (process.argv[1]?.endsWith('bot.mjs')) main().catch(e => { console.error(e.message); process.exit(1) });
