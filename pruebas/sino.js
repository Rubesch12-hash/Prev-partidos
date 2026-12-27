// busca ventaja: se ajusta con la primera parte de los datos y se mide en la segunda
(()=>{const out=[],L=t=>out.push(t),G=JSON.parse(localStorage.tot1),X=JSON.parse(localStorage.tot2),P=JSON.parse(localStorage.tot3),f=(x,k=1)=>Number.isFinite(x)?x.toFixed(k):'-',lg=p=>Math.log(p/(1-p)),sg=z=>1/(1+Math.exp(-z)),avg=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:NaN;
const TT=d=>Date.UTC(d/1e4|0,(d/100|0)%100-1,d%100)/864e5;
const roi=(n,b)=>{const N=b.length,u=b.map(x=>x.w?x.q-1:-1),m=avg(u),s=Math.sqrt(avg(u.map(v=>(v-m)**2))/N);L(n+' n'+N+' acierta '+f(100*avg(b.map(x=>x.w?1:0)))+' cuota '+f(avg(b.map(x=>x.q)),2)+' ROI '+f(100*m)+'±'+f(100*s))};
const fit=(R,k)=>{let w=Array(k).fill(0);for(let it=0;it<20;it++){const H=w.map(()=>w.map(()=>0)),g=w.map(()=>0);for(const r of R){const p=sg(r.x.reduce((s,v,i)=>s+v*w[i],0)),e=r.y-p;for(let i=0;i<k;i++){g[i]+=e*r.x[i];for(let j=0;j<k;j++)H[i][j]+=p*(1-p)*r.x[i]*r.x[j]}}for(let i=0;i<k;i++){g[i]-=.5*(i?w[i]:0);H[i][i]+=.5}for(let i=0;i<k;i++){const d=H[i][i];for(let j=0;j<k;j++)H[i][j]/=d;g[i]/=d;for(let r=0;r<k;r++)if(r!==i){const m=H[r][i];for(let j=0;j<k;j++)H[r][j]-=m*H[i][j];g[r]-=m*g[i]}}w=w.map((v,i)=>v+g[i])}return w};
// ---- partido ----
const last={},hist={},GR=[];for(const g of G){const x=X[g.id];if(!x)continue;const t=TT(g.d);g.t=t;const S=[g.h,g.a].map((T,k)=>{const key=g.s+'|'+T,H=hist[key]||(hist[key]=[]),pl=k?x.a:x.h,on=new Set(pl.map(p=>p[0]));const rec=H.slice(-10),M={};for(const q of rec)for(const p of q)(M[p[0]]||(M[p[0]]=[])).push(p);let miss=0,mp=0,fre=0;for(const id in M){const l=M[id],m=avg(l.map(p=>p[2]));if(l.length>=4&&m>=18&&!on.has(+id)){const jug=H.length&&H[H.length-1].some(p=>p[0]===+id);miss+=m;mp+=avg(l.map(p=>p[3]));if(jug)fre+=m}}const b2=last[key]!=null&&t-last[key]===1?1:0;return{n:H.length,miss,mp,fre,b2}});
 if(x.o&&S[0].n>=8&&S[1].n>=8)GR.push({g,o:x.o,S});[g.h,g.a].forEach((T,k)=>{const key=g.s+'|'+T;last[key]=t;hist[key].push(k?x.a:x.h)})}
// ---- jugadores ----
const TY=['PTS','REB','AST','TRI','PRA','PR','PA','AR'],val=[p=>p[3],p=>p[4],p=>p[5],p=>p[6],p=>p[3]+p[4]+p[5],p=>p[3]+p[4],p=>p[3]+p[5],p=>p[4]+p[5]],PH={},TH={},R=[];let nul=0;
for(const g of G.filter(g=>g.s)){const x=X[g.id];if(!x)continue;const mira=(pl,T)=>new Map(pl.map(p=>[p[0],[p,T]])),on=new Map([...mira(x.h,g.h),...mira(x.a,g.a)]);
 const falta={},sab={};for(const T of[g.h,g.a]){const M={};for(const q of(TH[T]||[]).slice(-8))for(const p of q)(M[p[0]]||(M[p[0]]=[])).push(p);falta[T]=0;sab[T]=0;const ul=(TH[T]||[]).at(-1)||[];for(const id in M){const l=M[id];if(l.length>=3&&!on.has(+id)){const v=avg(l.map(p=>p[3]));falta[T]+=v;if(!ul.some(p=>p[0]===+id))sab[T]+=v}}}
 for(const r of P[g.id]||[]){const z=on.get(r[0]);if(!z){nul++;continue}const h=PH[r[0]]||[];if(h.length<8)continue;const[p,T]=z,v=val[r[1]],y=v(p);const W=h.map((_,i)=>Math.pow(.5,(h.length-1-i)/10)),sw=W.reduce((a,b)=>a+b,0),mu=h.reduce((s,q,i)=>s+W[i]*v(q),0)/sw,mm=h.reduce((s,q,i)=>s+W[i]*q[2],0)/sw,l3=avg(h.slice(-3).map(q=>q[2])),sd=Math.max(.8,Math.sqrt(h.reduce((s,q,i)=>s+W[i]*(v(q)-mu)**2,0)/sw)),st=h.slice(-5).filter(q=>q[1]).length>=3?1:0;
  R.push({d:g.d,ty:r[1],y0:y,mu,sd,mm,l3,st,falta:falta[T],sab:sab[T],g:g.id,id:r[0],o:r,h10:h.slice(-10).map(v),hh:h.map(v)})}
 for(const[pl,T]of[[x.h,g.h],[x.a,g.a]]){(TH[T]||(TH[T]=[])).push(pl);for(const p of pl)(PH[p[0]]||(PH[p[0]]=[])).push(p)}}
L('LINEAS '+R.length+' nulas '+nul);
{const l=R.filter(r=>r.ty===0&&r.o[5]),a=avg(l.map(r=>Math.abs(r.y0-r.o[2]))),b=avg(l.map(r=>Math.abs(r.y0-r.o[5])));L('error medio pts: apertura '+f(a,2)+' ultima '+f(b,2)+' cambio medio '+f(avg(l.map(r=>Math.abs(r.o[5]-r.o[2]))),2));if(b>a*.93)for(const r of R)r.o[8]=1}

const cl=(n,b)=>{const N=b.length;if(!N){L(n+' n0');return}const u=b.map(x=>x.w?x.q-1:-1),m=avg(u),K={};b.forEach((x,i)=>K[x.g]=(K[x.g]||0)+u[i]-m);const se=Math.sqrt(Object.values(K).reduce((a,v)=>a+v*v,0))/N;L(n+' n'+N+' partidos '+Object.keys(K).length+' acierta '+f(100*avg(b.map(x=>x.w?1:0)))+' cuota '+f(avg(b.map(x=>x.q)),2)+' ROI '+f(100*m)+'±'+f(100*se))};
const best=l=>{const M=new Map();for(const x of l){const k=x.g+'|'+x.id,b=M.get(k);if(!b||x.ev>b.ev)M.set(k,x)}return[...M.values()]};
const cq=(r,w)=>w?[r.o[5],r.o[6],r.o[7]]:[r.o[2],r.o[3],r.o[4]],ok=q=>q[1]>=1.6&&q[1]<=2.4&&q[2]>=1.6&&q[2]<=2.4,W=[[20261118,20261201],[20261201,20261210],[20261210,20261219],[20261219,20261228]];

const reg=(n,F)=>{for(const e of[0,1]){const l=R.filter(r=>(r.d>=20261201)===!!e).flatMap(r=>{const q=cq(r,1);if(!ok(q)||r.y0===q[0])return[];const s=F(r,q);return s?[{w:s>0?r.y0>q[0]:r.y0<q[0],q:s>0?q[1]:q[2],g:r.g,id:r.id,ev:Math.random()}]:[]});cl(n+(e?' DIC':' OCT-NOV'),l)}};
const m10=r=>avg(r.h10),k10=(r,q)=>r.h10.filter(v=>v>q[0]).length,pf=q=>(1/q[1])/(1/q[1]+1/q[2]);
reg('media10',(r,q)=>m10(r)>q[0]?1:-1);reg('veces10>=6/<=4',(r,q)=>{const k=k10(r,q);return r.h10.length<10?0:k>=6?1:k<=4?-1:0});
for(const c of[7,8,9]){reg('SI veces>='+c,(r,q)=>r.h10.length===10&&k10(r,q)>=c?1:0);reg('NO veces<='+(10-c),(r,q)=>r.h10.length===10&&k10(r,q)<=10-c?-1:0)}
reg('cuota mas baja',(r,q)=>q[1]<q[2]?1:q[2]<q[1]?-1:0);
for(const c of[.52,.54,.56])reg('todo coincide p>='+c,(r,q)=>{const k=k10(r,q),p=pf(q),m=m10(r);return r.h10.length<10?0:p>=c&&k>=6&&m>q[0]?1:p<=1-c&&k<=4&&m<q[0]?-1:0});
for(const c of[.54,.56,.58])reg('solo cuota p>='+c,(r,q)=>pf(q)>=c?1:pf(q)<=1-c?-1:0);
document.getElementById('o').textContent='FIN11! P'+out.join('\n')})()
