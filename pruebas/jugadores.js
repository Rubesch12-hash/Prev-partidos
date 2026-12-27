// Prueba del cálculo de jugadores con partidos ya jugados. Uso: jugadores(sha,ligas); luego medir(parches)
window.L=t=>{document.getElementById('o').append(t+'\n')};
window.jugadores=async(sha,ligas)=>{try{
const h=await(await fetch('https://raw.githubusercontent.com/Rubesch12-hash/Prev-partidos/'+sha+'/index.html')).text(),w=document.createElement('div');w.hidden=true;w.innerHTML=h.slice(h.indexOf('<main'),h.indexOf('</main>')+7);document.body.append(w);
window.JS=h.slice(h.indexOf("'use strict'"),h.lastIndexOf('</script>'));
window.arma=(ps=[])=>{let s=JS.replace('async function tackles(','async function tackles(){}async function _t(').replace('return{k,T,p:v/EW,u:u/EW}','return{k,T,p:v/EW,u:u/EW,la:E.reduce((s,q)=>s+q[1]*a*q[0]/90,0)/EW,lb:E.reduce((s,q)=>s+q[1]*b*(90-q[0])/90,0)/EW}');for(const[a,b]of ps){if(!s.includes(a))throw Error('parche '+a);s=s.replace(a,b)}return new Function(s+';return{J,B,CO,jug,cuotas,digest,pool,gp}')()};
const A=window.A=arma(),V=new Map();
for(const lg of ligas)try{const g=await A.J('https://site.api.espn.com/apis/v2/sports/soccer/'+lg+'/standings'),T=(g.children||[]).flatMap(c=>c.standings.entries).map(e=>e.team.id);
 for(const y of['','?season=2025'])await A.pool(T,8,async id=>{try{const s=await A.J(A.B+lg+'/teams/'+id+'/schedule'+y);for(const e of s.events||[]){const c=e.competitions[0];if(!c.status.type.completed)continue;const f=k=>c.competitors.find(x=>x.homeAway===k);V.set(e.id,{id:e.id,lg,t:+new Date(e.date),h:f('home').team.id,a:f('away').team.id})}}catch{}})}catch(e){L('mal '+lg+' '+e)}
const M=window.M=[...V.values()].sort((x,y)=>x.t-y.t);L('CAL '+M.length);let n=0;await A.pool(M,16,async m=>{try{m.d=A.digest(await A.J(A.B+m.lg+'/summary?event='+m.id))}catch{}if(++n%500===0)L('leidos '+n)});
const H={};window.R=[];for(const m of M){if(!m.d||!m.d[m.h]||!m.d[m.a])continue;const la=(H[m.h]||[]).slice(-15).reverse(),lb=(H[m.a]||[]).slice(-15).reverse(),ok=[m.h,m.a].every(i=>m.d[i].pl.filter(p=>p[2]).length===11&&m.d[i].st);
 if(la.length>=8&&lb.length>=8&&ok)for(const[i,U,W]of[[m.h,la,lb],[m.a,lb,la]])R.push({m,i,U,V:W,hoy:new Map(m.d[i].pl.map(p=>[p[0],{id:p[0],n:p[1],st:!!p[2],ab:p[3]}]))});
 for(const[i,op]of[[m.h,m.a],[m.a,m.h]])if(m.d[i].pl.length>=11)(H[i]||(H[i]=[])).push({m:m.d[i],r:m.d[op]})}
L('EQUIPOS '+R.length);L('LISTO')}catch(e){L('ERR '+e+(e.stack||'').slice(0,300))}};
// filas: {x,j,r,y (total), ys (titular), yb (sustituto)}
window.filas=async(X=A,ps=R)=>{const F=[];for(const r of ps){const js=await X.jug({slug:r.m.lg,id:r.i,name:'',out:[]},r.U,r.V,r.hoy,r.m.t),pl=r.m.d[r.i].pl,D=new Map(pl.map(p=>[p[0],p]));for(const j of js){const p=D.get(j.id),z=p[12]&&D.get(p[12]);for(const x of j.x){const c=[6,7,9,8][x.k];F.push({x,j,r,ys:p[c],yb:z?z[c]:0,y:p[c]+(z?z[c]:0)>=x.T})}}}return F};
window.cal=(n,l,k='p')=>L(n+' n'+l.length+' dice'+(100*l.reduce((s,f)=>s+f.x[k],0)/l.length).toFixed(1)+' sale'+(100*l.filter(f=>f.y).length/l.length).toFixed(1));
window.lam=(n,l)=>{const s=g=>(l.reduce((a,f)=>a+g(f),0)/l.length).toFixed(3);L(n+' n'+l.length+' tit '+s(f=>f.x.la)+'/'+s(f=>f.ys)+' sus '+s(f=>f.x.lb)+'/'+s(f=>f.yb))};
window.ll=l=>(l.reduce((a,f)=>a-Math.log(f.y?f.x.p:1-f.x.p),0)/l.length).toFixed(4);
window.elige=(F,ks,n)=>{const G=new Map();for(const f of F){const k=f.r.m.id;(G.get(k)||G.set(k,[]).get(k)).push(f)}const o=[];for(const l of G.values()){const J=new Map();for(const f of l){const x=f.x;if(f.j.mi<360||!ks.includes(x.k)||x.p<.5||x.p>.85||(x.k===0&&x.T===1))continue;const s=.9+(x.p-x.u)/2,b=J.get(f.j.id);if(!b||s>b.s)J.set(f.j.id,{f,s})}o.push(...[...J.values()].sort((a,b)=>b.s-a.s).slice(0,n).map(z=>z.f))}return o};
