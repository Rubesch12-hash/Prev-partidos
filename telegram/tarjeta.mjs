// Dibuja las tarjetas con Chrome, que ya viene en los servidores de GitHub.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const font = () => readFileSync(new URL('./inter.woff2', import.meta.url)).toString('base64');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const css = () => `@font-face{font-family:I;src:url(data:font/woff2;base64,${font()});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0b1220;color:#f1f5f9;font:500 30px/1.35 I,sans-serif;width:1080px;padding:56px 60px;font-variant-numeric:tabular-nums}
header{display:flex;justify-content:space-between;align-items:baseline;height:64px}h1{font-size:46px;font-weight:750;letter-spacing:-.02em}.m{color:#a3b1c6}
.b{background:#162033;border-radius:28px;padding:0 40px;margin-top:28px;display:flex;align-items:center;justify-content:space-between;gap:32px}
.t{font-size:26px;color:#a3b1c6}.n{font-weight:700;font-size:38px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:660px}.p{text-align:right;flex:none}.p b{display:block;font-size:62px;line-height:1.1;font-weight:750;letter-spacing:-.03em}.p span{font-size:28px;color:#a3b1c6}.p em{font-style:normal;color:#f1f5f9;font-weight:700}
.h{background:#34d399;color:#04140d}.h .t,.h .p span{color:#064030}.h .p em{color:#04140d}.h .n{font-size:48px;line-height:1.15;white-space:normal;margin:4px 0;max-width:640px}.h .n+.n{margin-top:0}.h.d .n{font-size:42px;white-space:nowrap}.h .p b{font-size:92px}
footer{margin-top:30px;height:40px;font-size:25px;color:#a3b1c6}svg{flex:none}.r{justify-content:flex-start}.r .n{font-size:34px;max-width:800px}
table{width:100%;border-collapse:collapse}td{padding:9px 0}td+td{text-align:right}`;
function shot(html, w, h, out) {
  const d = mkdtempSync(join(tmpdir(), 'tj-')), f = join(d, 'a.html'), o = join(d, out || 'a.png');
  writeFileSync(f, `<!doctype html><html lang="es"><meta charset="utf-8"><style>${css()}</style>${html}`);
  execFileSync(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(d, 'p')}`, `--window-size=${w},${h}`, '--virtual-time-budget=2000', `--screenshot=${o}`, 'file://' + f], { stdio: 'ignore', timeout: 60000 });
  return readFileSync(o);
}
const LBL = { valor: 'Valor', simple: 'Más probable', combinada: 'Combinada', puntos: 'Gana + puntos' };
// filas: [{c, n:[líneas], s:'partido', p:'74 %', q:'1,36'}]
export function picksCard(fecha, filas) {
  let h = 56 + 64 + 70 + 56;
  const b = filas.map((x, i) => { const a = i ? 96 + 50 * x.n.length + 38 * x.s.length   : 200 + 62 * Math.max(x.n.length, 1.3); h += a + 28; return `<div class="b${i ? '' : x.n.length > 1 ? ' h d' : ' h'}" style="height:${a}px"><div><div class="t">${i + 1}. ${LBL[x.c]}</div>${x.n.map(l => `<div class="n">${esc(l)}</div>`).join('')}${x.s.map(l => `<div class="t">${esc(l)}</div>`).join('')}</div><div class="p"><b>${x.p}</b><span>${x.e || 'mínima'} <em>${x.q}</em></span></div></div>` }).join('');
  return shot(`<header><h1>Previa NBA</h1><span class="m">${esc(fecha)}</span></header>${b}<footer>Si tu casa paga menos, pasa.</footer>`, 1080, h);
}
const IC = { 1: '<svg width="60" height="60" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#34d399"/><path d="M7 12.5l3.4 3.4L17 9" fill="none" stroke="#04140d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>', 0: '<svg width="60" height="60" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fb7185"/><path d="M8 8l8 8M16 8l-8 8" stroke="#2a0610" stroke-width="2.4" stroke-linecap="round"/></svg>', null: '<svg width="60" height="60" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#64748b"/><path d="M7 12h10" stroke="#0b1220" stroke-width="2.4" stroke-linecap="round"/></svg>' };
// filas: [{r, n:[líneas], s:'marcador'}], tot: [[nombre, '3 de 4', '2,9']]
export function resultsCard(fecha, filas, tot) {
  let h = 56 + 64 + 56;
  const b = filas.map(x => { const a = 74 + 46 * x.n.length + 36; h += a + 28; return `<div class="b r" style="height:${a}px">${IC[x.r]}<div>${x.n.map(l => `<div class="n">${esc(l)}</div>`).join('')}<div class="t">${esc(x.s)}</div></div></div>` }).join('');
  const a = 110 + 59 * tot.length; h += a + 28;
  return shot(`<header><h1>Cómo fue</h1><span class="m">${esc(fecha)}</span></header>${b}<div class="b" style="height:${a}px"><div style="width:100%"><div class="t">Acumulado</div><table>${tot.map(t => `<tr><td>${t[0]}</td><td><b>${t[1]}</b> <span class="m">esperado ${t[2]}</span></td></tr>`).join('')}</table></div></div>`, 1080, h);
}
export function avatar() {
  return shot(`<style>body{padding:0;width:640px;height:640px;background:#34d399}</style><svg width="640" height="640" viewBox="0 0 640 640" fill="none" stroke="#0b1220" stroke-width="26" stroke-linecap="round"><circle cx="320" cy="320" r="190"/><path d="M130 320h380M320 130v380M186 186c74 74 74 194 0 268M454 186c-74 74-74 194 0 268"/></svg>`, 640, 640, 'a.png');
}
