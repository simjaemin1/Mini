const fs=require('fs');const V=process.argv[2];
for(const t of process.argv.slice(3)){const S=JSON.parse(fs.readFileSync(fs.readdirSync('.').find(x=>x.startsWith(t+'.srv.'))));const E=JSON.parse(fs.readFileSync(fs.readdirSync('.').find(x=>x.startsWith(t+'.e.'))));const i=S.names.indexOf(V);
console.log('==',t,V,S.cols.join(','));
for(const [d,R] of S.D){if([280,300,310,320,330,340,350,360,370,380,390,398].includes(d)){const x=R[i];console.log(d,'N',x[0],'농부',x[1],'도구씀',x[2],'쥔몫',x[3],'연장',x[4],'돌',x[5],'석공',x[6],'곳간날',x[0]?(x[10]/x[0]).toFixed(1):'-','굶어죽음',x[11]);}}
const win=(a,b)=>E.ARR.filter(r=>r[0]>=a&&r[0]<=b&&r[3]===V);
for(const [a,b] of [[291,320],[321,350],[351,380],[381,400]]){const w=win(a,b);console.log(`날 ${a}~${b} 들어온 캐러밴 ${w.length} · 먹을 것 ${w.reduce((s,r)=>s+r[4],0).toFixed(0)} · 돌 ${w.reduce((s,r)=>s+r[5],0).toFixed(0)} · 연장 ${w.reduce((s,r)=>s+(r[6]||0),0).toFixed(0)}`);}
const ev=E.EV.filter(e=>e[0]>=280&&e[3]===V&&/tool/.test(e[4]));console.log('판 연장(날 280+)',ev.map(e=>[e[0],e[2],e[4],+e[5].toFixed(1),+(e[6]/e[5]).toFixed(1)]).map(x=>x.join(':')).join(' '));}
