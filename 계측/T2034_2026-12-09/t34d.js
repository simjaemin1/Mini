// T2034 덧: 농촌18 이 food 를 고른 54 번 — 간 곳 · 그곳 곳간 날치(적자 깃발 대용) · 닿을 만한 곳 가운데 30날 위 · 식량 가장 많은 곳
const fs=require('fs');const p=f=>fs.readdirSync('.').find(x=>x.startsWith(f));
const O=JSON.parse(fs.readFileSync(p('o-42.o28.'))),R=JSON.parse(fs.readFileSync(p('o-42.o21.'))),E=JSON.parse(fs.readFileSync('/home/user/t2021/'+fs.readdirSync('/home/user/t2021').find(x=>x.startsWith('s-42.e.'))));
const V='농촌18',names=R.names,ix=n=>names.indexOf(n),c0=R.coords[ix(V)];const dist=n=>{const c=R.coords[ix(n)];return Math.hypot(c[0]-c0[0],c[1]-c0[1]);};
const went=new Set(E.ARR.filter(r=>r[2]===V).map(r=>r[3]));const maxD=Math.max(...[...went].map(dist));
const day=d=>R.D.find(r=>r[0]===d);
const S=O.S.filter(r=>r[1]===V&&r[10]&&r[6]==='food');
let n30=0,alt=0,altDays=[];const rows=[];
for(const r of S){const d=day(r[0]-1)||day(r[0]);const dd=(n)=>{const x=d[1][ix(n)];return x[0]?x[1]/x[0]:0;};
 const to=r[2],toD=dd(to);if(toD>=30)n30++;
 let best=null;for(const n of names){if(n===V||dist(n)>maxD)continue;const x=d[1][ix(n)];if(!x[0])continue;const dy=x[1]/x[0];if(dy>=30&&(!best||x[1]>best[1]))best=[n,x[1],dy];}
 if(best&&best[0]!==to){alt++;}
 rows.push([r[0],to,Math.round(dist(to)),(r[12].food||0),toD.toFixed(1),r[9].toFixed(0),r[7].toFixed(2),best?best[0]+' '+best[1].toFixed(0)+'FE/'+best[2].toFixed(0)+'날 ('+Math.round(dist(best[0]))+')':'없음']);}
console.log('농촌18 이 간 곳',went.size,'곳 · 가장 먼 거리',maxD.toFixed(0),'(닿을 만한 곳 = 이 거리 안)');
console.log('food 고른 54 번 가운데 간 곳이 곳간 30날치 위',n30,'· 30날 위 마을이 반경 안에 있었는데 다른 곳으로 간 것',alt);
console.log('날 | 간 곳 | 거리 | 그곳 food | 그곳 곳간 날치 | 예산 | 산 양 | 반경 안 30날 위 · FE 가장 많은 곳');
for(const x of rows)console.log(x.join(' | '));
