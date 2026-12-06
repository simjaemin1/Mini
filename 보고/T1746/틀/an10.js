const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();return new Set(y.vil.filter(x=>x[1]>0&&x[7]!=null&&x[7]<0.4).map(x=>x[0]));};
let s='';
for(const seed of ['1020','7']){const T=thinOf(seed);const A={};for(const a of ['mat','val']){const P=`/tmp/t1746/y/d${seed}${a}.jsonl`;A[a]={YX:JSON.parse(fs.readFileSync(P+'.yx.json')),L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse)};}
 const rows=[];let tot={m:0,v:0,nm:0,nv:0};
 for(const n of T){for(let y=6;y<=15;y++){const m=A.mat.YX[n][y],v=A.val.YX[n][y];if(!m||!v)continue;tot.m+=m.shNC;tot.v+=v.shNC;tot.nm+=m.nc;tot.nv+=v.nc;const em=A.mat.L.find(z=>z.year===y).vil.find(z=>z[0]===n),ev=A.val.L.find(z=>z.year===y).vil.find(z=>z[0]===n);rows.push({n,y:y-5,dm:m.shNC,dv:v.shNC,nc:v.nc,cm:m.shC,cv:v.shC,fm:em[7],fv:ev[7],pm:em[1],pv:ev[1],wm:em[10],wv:ev[10]});}}
 rows.sort((p,q)=>(q.dv-q.dm)-(p.dv-p.dm));
 const byV={};for(const r of rows){const b=byV[r.n]||(byV[r.n]={d:0,m:0});b.d+=r.dv;b.m+=r.dm;}const vs=Object.entries(byV).sort((p,q)=>(q[1].d-q[1].m)-(p[1].d-p[1].m));
 const share5=vs.slice(0,5).reduce((t,x)=>t+x[1].d-x[1].m,0)/vs.reduce((t,x)=>t+x[1].d-x[1].m,0);
 s+=`\n### ${seed} 얇은 ${T.size} — ㉱ 가 추위 없는 날 땔감 모자람을 키운 마을 · 해(켠 뒤 열 해 · ㉰ → ㉱)\n\n켠 뒤 열 해 합: 추위 없는 모자란 마을-날 ${tot.m} → ${tot.v}(${(tot.m/tot.nm*100).toFixed(1)} → ${(tot.v/tot.nv*100).toFixed(1)} %) · 늘어난 몫의 위 다섯 마을 몫 ${(share5*100).toFixed(0)} % · 늘어난 마을 ${vs.filter(x=>x[1].d>x[1].m).length} / ${vs.length}\n\n| 마을 · 켠 뒤 해 | 추위 없는 모자란 날 ㉰ → ㉱ | 추위 있는 모자란 날 ㉰ → ㉱ | 해 끝 숲 ㉰ → ㉱ | 해 끝 곳간 나무 ㉰ → ㉱ | 사람 ㉰ → ㉱ |\n|---|---|---|---|---|---|\n`;
 for(const r of rows.slice(0,12))s+=`| ${r.n} · ${r.y} | ${r.dm} → ${r.dv} / ${r.nc} | ${r.cm} → ${r.cv} | ${r.fm.toFixed(2)} → ${r.fv.toFixed(2)} | ${r.wm} → ${r.wv} | ${r.pm} → ${r.pv} |\n`;
 s+=`\n마을마다 열 해 합(위 여섯): ${vs.slice(0,6).map(([n,b])=>`${n} ${b.m} → ${b.d}`).join(' · ')}\n`;}
console.log(s);
