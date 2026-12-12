// 덧 ㉡: 농촌18 제 캐러밴 되사 온 짐(낱 캐러밴 정산) — o28 관찰기
const fs=require('fs');const f=fs.readdirSync('.').find(x=>x.startsWith('o-42.o28.'));const O=JSON.parse(fs.readFileSync(f));
const V=process.argv[2]||'농촌18';const FD={food:1,fish:1,meat:1,cooked_food:1,wheat:1,rice:1,barley:1};
console.log('hit',O.hit,'S',O.S.length,'H',O.H.length);
const S=O.S.filter(r=>r[1]===V), H=O.H.filter(r=>r[1]===V);
const seg=[[1,119],[120,311],[312,370]];
for(const [a,b] of seg){const s=S.filter(r=>r[0]>=a&&r[0]<=b), h=H.filter(r=>r[0]>=a&&r[0]<=b);
 const by={};for(const r of s){const k=(r[6]||'없음');by[k]=by[k]||[0,0,0];by[k][0]++;by[k][1]+=r[7];by[k][2]+=r[9];}
 const hb={};for(const r of h){hb[r[2]]=(hb[r[2]]||0)+r[3];}
 const cr=s.filter(r=>r[10]).length;const crFood=s.filter(r=>r[10]&&FD[r[6]]).length;
 const toHasFood=s.filter(r=>r[10]&&Object.keys(r[12]).length).length;
 console.log(`\n날 ${a}~${b}: 정산 ${s.length}번(굶음 깃발 ${cr} · 그중 먹을 것을 고름 ${crFood} · 도착지에 먹을 것 >0 ${toHasFood}) · 예산 합 ${s.reduce((q,r)=>q+r[9],0).toFixed(0)}`);
 console.log(' 고른 짐: '+Object.entries(by).sort((x,y)=>y[1][0]-x[1][0]).map(([k,v])=>`${k} ${v[0]}번 ${v[1].toFixed(1)}개(예산 ${v[2].toFixed(0)})`).join(' · '));
 console.log(' 집에 내림: '+Object.entries(hb).map(([k,v])=>`${k} ${v.toFixed(1)}`).join(' · '));
 const give={};for(const r of s){give[r[3]]=(give[r[3]]||0)+r[4];}console.log(' 실어 간 짐: '+Object.entries(give).map(([k,v])=>`${k} ${v.toFixed(1)}`).join(' · '));
}
console.log('\n굶음 깃발 날 정산 줄(뒤 25):');for(const r of S.filter(r=>r[10]).slice(-25))console.log(JSON.stringify(r));
