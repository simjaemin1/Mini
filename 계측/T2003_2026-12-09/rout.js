const fs=require('fs');
const load=a=>{let F=[];for(const x of fs.readdirSync('/tmp/t2003/'+a).filter(x=>x.startsWith('obs')))F=F.concat(JSON.parse(fs.readFileSync('/tmp/t2003/'+a+'/'+x)).fights);return F;};
for(const a of process.argv.slice(2)){const F=load(a);F.forEach((x,i)=>{const R=Object.entries(x.U).filter(([k,u])=>u.side==='A'&&u.routT!=null).sort((p,q)=>p[1].routT-q[1].routT);
 const s=(k)=>R.reduce((t,[,u])=>t+(u[k]||0),0);
 console.log(`${a} 교전${i}: 궤주 ${R.length} · 죽음 ${R.filter(([,u])=>u.deadT!=null).length} · 손안초 합 ${s('inReach').toFixed(1)} · 15안 합 ${s('in15').toFixed(1)} · 걸음합 ${s('walk').toFixed(0)} · 곧 ${s('straight').toFixed(0)} 길 ${s('pathed').toFixed(0)}`);
 if(process.env.V) for(const [k,u] of R) console.log(`   #${k} ${u.type} rout ${u.routT} hp${u.routHp} @${u.routAt} ${u.deadT!=null?'죽 '+u.deadT:'산'} minE ${(+u.minE).toFixed(1)} 손안 ${u.inReach.toFixed(1)} 15안 ${u.in15.toFixed(1)} 걸음 ${u.walk.toFixed(1)} 곧 ${u.straight.toFixed(1)} 길 ${u.pathed.toFixed(1)} 풀림 ${u.unroutT??'-'}`);
});}
