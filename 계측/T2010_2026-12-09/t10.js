// t10.js <tag...> — 한 판 한 줄: 사람 · 굶어 죽음 · 빈 · 여덟 수 · 처음 갈린 날(대조 c-<시드> 관찰기 칸) · 세계 통나무 · 숯 · 청동 · 원석(날 400 · 400날 평균) · 농촌10 · 18 · 21 날 400 사람
const fs=require('fs');const pick=(p)=>fs.readdirSync('.').find(x=>x.startsWith(p)&&!x.endsWith('err'));
const ld=(t)=>{const txt=fs.readFileSync(t+'.txt','utf8');const seed=(txt.match(/— (\d+):400일/)||[])[1];const sb=JSON.parse(fs.readFileSync(`sbc/${t}/sbc-${seed}.json`));const fd=JSON.parse(fs.readFileSync(`sbc/${t}/sbc-${seed}.fd-deaths.json`)).fdDeadTot;const S=JSON.parse(fs.readFileSync(pick(t+'.srv.')));return {t,seed,sb,fd,S};};
const out=[];for(const t of process.argv.slice(2)){const R=ld(t);const last=R.sb.rows[R.sb.rows.length-1];
 const emp=R.sb.names.filter((n,k)=>last[1][k]===0).map(n=>{let z=null;for(const r of R.sb.rows)if(r[1][R.sb.names.indexOf(n)]===0&&z==null)z=r[0];return n+' 날 '+z;});
 let div=null;const ct='c-'+R.seed;if(t!==ct&&fs.existsSync(ct+'.txt')&&pick(ct+'.srv.')){const C=JSON.parse(fs.readFileSync(pick(ct+'.srv.')));for(let i=0;i<Math.min(C.D.length,R.S.D.length);i++){if(JSON.stringify(C.D[i][1].map(x=>x.slice(0,10)))!==JSON.stringify(R.S.D[i][1].map(x=>x.slice(0,10)))||JSON.stringify(C.D[i][4])!==JSON.stringify(R.S.D[i][4])){div=C.D[i][0];break;}}}
 const W=R.S.D.map(r=>r[4]).filter(Boolean);const avg=k=>+(W.reduce((s,w)=>s+w[k],0)/W.length).toFixed(0);const L=W[W.length-1]||{};
 const nm=(n)=>last[1][R.sb.names.indexOf(n)];
 out.push({t,seed:R.seed,pop:last[1].reduce((a,b)=>a+b,0),fd:R.fd,emp:emp.join(' · ')||'0',eight:[R.sb.eight.weapQ,R.sb.eight.expand,R.sb.eight.board,R.sb.eight.toolQ,R.sb.eight.preserve,R.sb.eight.grain].join(' · '),div,
  wood:[L.wood,avg('wood')],charcoal:[L.charcoal,avg('charcoal')],bronze:[L.bronze,avg('bronze')],ore:[L.ore,avg('ore')],r10:nm('농촌10'),r18:nm('농촌18'),r21:nm('농촌21')});}
for(const o of out)console.log(JSON.stringify(o));
