(()=>{const C=Date.UTC(2026,11,1),an=f=>f.r.m.t<C,K=[0,1,2,3],w={},s={};
for(const k of K){s[k]=fit(F0.filter(f=>f.x.k===k&&an(f)),f=>[1,lg(f.x.p)]);if(k!==2)w[k]=fit(Q.filter(f=>f.x.k===k&&an(f)),f=>[1,lg(f.x.p),lg(1/f.q)]);L('coef '+k+' solo '+s[k].map(v=>v.toFixed(3))+(w[k]?' mezcla '+w[k].map(v=>v.toFixed(3)):''))}
const P=window.P=f=>{const a=lg(f.x.p),k=f.x.k;return f.q&&w[k]?sg(w[k][0]+w[k][1]*a+w[k][2]*lg(1/f.q)):sg(s[k][0]+s[k][1]*a)};
const D=W.filter(f=>!an(f)),c=(n,l)=>L(n+' n'+l.length+' dice'+(100*l.reduce((a,f)=>a+P(f),0)/l.length).toFixed(1)+' sale'+(100*l.filter(f=>f.y).length/l.length).toFixed(1));
L('== DICIEMBRE');for(const k of K)for(const lo of[.3,.4,.5,.6,.7,.8])c('k'+k+' '+lo,D.filter(f=>f.x.k===k&&P(f)>=lo&&P(f)<lo+.1));
const sel=(ks,n,sc,min)=>{const G=new Map();for(const f of D)(G.get(f.r.m.id)||G.set(f.r.m.id,[]).get(f.r.m.id)).push(f);const o=[];for(const l of G.values()){const J=new Map();for(const f of l){const p=P(f);if(f.j.mi<360||!ks.includes(f.x.k)||p<min||p>.85||(f.x.k===0&&f.x.T===1))continue;const v=sc(f,p),b=J.get(f.j.id);if(!b||v>b.v)J.set(f.j.id,{f,v})}o.push(...[...J.values()].sort((a,b)=>b.v-a.v).slice(0,n).map(z=>z.f))}return o};
for(const[n,ks]of[['rem',[0,1]],['fal',[2,3]]]){const v=elDK(D,ks,4);cal('ANTES '+n,v);roi('  ',v.filter(f=>f.q));
 for(const[m,sc,min]of[['pago',(f,p)=>f.q?f.q*p:.9,.45],['prob',(f,p)=>p,.5],['pago50',(f,p)=>f.q?f.q*p:.9,.5]]){const z=sel(ks,4,sc,min);c('AHORA '+m+' '+n,z);roi('  ',z.filter(f=>f.q),P);c('   sinq',z.filter(f=>!f.q))}}
const g=D.filter(f=>f.q&&f.j.mi>=360&&f.x.k!==2);for(const[a,b]of[[.9,.95],[.95,1],[1,1.04],[1.04,1.08],[1.08,9]])roi('EV '+a,g.filter(f=>f.q*P(f)>=a&&f.q*P(f)<b),P)})();
