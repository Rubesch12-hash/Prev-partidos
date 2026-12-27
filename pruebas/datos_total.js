// baja marcadores, estadísticas de equipo y línea de puntos; lo deja compacto en localStorage.tot1
(async()=>{const B='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/',o=document.getElementById('o'),S=t=>o.textContent=t;
const J=async u=>{for(let i=0;;i++)try{const r=await fetch(u);if(!r.ok)throw Error(r.status);return await r.json()}catch(e){if(i>3)throw e;await new Promise(r=>setTimeout(r,800*(i+1)))}};
const pool=async(l,n,f)=>{let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<l.length)await f(l[i++])}))};
const dec=a=>!a?null:a>0?1+a/100:1+100/-a;
const days=[];for(const[a,b]of[['2025-10-20','2026-04-13'],['2026-10-18','2026-12-26']])for(let t=+new Date(a+'T12:00Z');t<=+new Date(b+'T12:00Z');t+=864e5)days.push(new Date(t).toISOString().slice(0,10).replace(/-/g,''));
const G=[];let n=0,names='',bad=0;
await pool(days,8,async d=>{try{const q=await J(B+'scoreboard?dates='+d);for(const e of q.events||[]){if(e.season.type!==2||!e.status.type.completed)continue;const c=e.competitions[0],H=c.competitors.find(x=>x.homeAway==='home'),A=c.competitors.find(x=>x.homeAway==='away');if(+H.team.id>30||+A.team.id>30)continue;names=names||(H.statistics||[]).map(s=>s.name+'='+s.displayValue).join(',');const st=(T,k)=>{const s=(T.statistics||[]).find(s=>s.name===k);return s?parseFloat(s.displayValue):null};
 G.push({id:e.id,d:+d,s:+d>20260801?1:0,h:+H.team.id,a:+A.team.id,ph:+H.score,pa:+A.score,ot:Math.max(0,(H.linescores||[]).length-4),fh:[st(H,'fieldGoalsAttempted'),st(H,'freeThrowsAttempted')],fa:[st(A,'fieldGoalsAttempted'),st(A,'freeThrowsAttempted')]})}}catch{bad++}S('dias '+ ++n+'/'+days.length+' '+G.length)});
G.sort((a,b)=>a.d-b.d);n=0;let sin=0;
await pool(G,12,async g=>{try{const s=await J(B+'summary?event='+g.id);const p=(s.pickcenter||[]).find(x=>x.overUnder);if(p){g.ou=p.overUnder;g.oo=dec(p.overOdds);g.uo=dec(p.underOdds)}else sin++;for(const t of(s.boxscore&&s.boxscore.teams)||[]){const v=k=>{const z=(t.statistics||[]).find(x=>x.name===k);return z?parseFloat(z.displayValue):null};g[+t.team.id===g.h?'xh':'xa']=[v('offensiveRebounds'),v('totalTurnovers')??v('turnovers')]}}catch{bad++}if(++n%20===0)S('odds '+n+'/'+G.length)});
let ok;try{localStorage.tot1=JSON.stringify(G);ok=localStorage.tot1.length}catch(e){ok=e.message}
S('FIN! '+G.length+' sin '+sin+' bad '+bad+' ls '+ok+' '+names+' '+JSON.stringify(G[5]))})()
