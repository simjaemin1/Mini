const fs=require('fs');
const load=a=>{const fs2=fs.readdirSync('/tmp/t2003/'+a).filter(x=>x.startsWith('obs'));let F=[];for(const x of fs2)F=F.concat(JSON.parse(fs.readFileSync('/tmp/t2003/'+a+'/'+x)).fights);return F;};
const A=process.argv[2],B=process.argv[3];const fa=load(A),fb=load(B);
for(let i=0;i<Math.min(fa.length,fb.length);i++){const x=fa[i],y=fb[i];
 const dA=Object.entries(x.U).filter(([k,u])=>u.side==='A'&&u.deadT!=null), dB=Object.entries(y.U).filter(([k,u])=>u.side==='A'&&u.deadT!=null);
 console.log(`\n== 교전 ${i} wid ${x.wid} 시작 A${x.start.A} B${x.start.B} · 집A ${JSON.stringify(x.home&&x.home.A)} · 공 죽음 ${A} ${dA.length} ↔ ${B} ${dB.length} · 방 죽음 ${Object.values(x.U).filter(u=>u.side==='B'&&u.deadT!=null).length} ↔ ${Object.values(y.U).filter(u=>u.side==='B'&&u.deadT!=null).length}`);
 const ids=new Set([...dA.map(e=>e[0]),...dB.map(e=>e[0])]);
 const rA=Object.values(x.U).filter(u=>u.side==='A'&&u.routT!=null), rB=Object.values(y.U).filter(u=>u.side==='A'&&u.routT!=null);
 console.log(`  궤주 공 ${rA.length} ↔ ${rB.length} · 궤주 뒤 죽음 ${rA.filter(u=>u.deadT!=null).length} ↔ ${rB.filter(u=>u.deadT!=null).length}`);
 const f=u=>!u?'-':u.deadT==null?`산다 rout ${u.routT??'-'} 걸음 ${u.walk!=null?u.walk.toFixed(1):'-'} 곧 ${u.straight!=null?u.straight.toFixed(1):'-'} 길 ${u.pathed!=null?u.pathed.toFixed(1):'-'} minE ${u.minE!=null?(+u.minE).toFixed(1):'-'} 손안 ${u.inReach!=null?u.inReach.toFixed(1):'-'} 15안 ${u.in15!=null?u.in15.toFixed(1):'-'}`:`죽 t${u.deadT} @${u.deadAt} 적${u.deadNear} 싸움적${u.deadNearFight} 집${u.deadHome} 궤주중${u.deadRouting?1:0} rout ${u.routT??'-'} 걸음 ${u.walk!=null?u.walk.toFixed(1):'-'} 곧 ${u.straight!=null?u.straight.toFixed(1):'-'} 길 ${u.pathed!=null?u.pathed.toFixed(1):'-'} minE ${u.minE!=null?(+u.minE).toFixed(1):'-'} 손안 ${u.inReach!=null?u.inReach.toFixed(1):'-'} 15안 ${u.in15!=null?u.in15.toFixed(1):'-'}`;
 for(const k of [...ids].sort((p,q)=>p-q)){const u=x.U[k],v=y.U[k]; const same=u&&v&&u.deadT===v.deadT; if(process.argv[4]!=='all'&&same)continue; console.log(`  #${k} ${(u||v).type}\n    ${A}: ${f(u)}\n    ${B}: ${f(v)}`);}
}
