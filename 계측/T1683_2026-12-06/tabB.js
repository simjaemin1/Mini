// T1683 표 나 — 농부 몸의 심는 철 낮이 어디에 갔나 (T1682 ㉠ 원자료 · 새 판 0)
// rec.bd[pid][날] = [밭 분, 걸은 분, 쉼·잠 분, 그 밖 분, 표본 분 합, 일 분(_t1212Note), 일 건수, 개간 분, 걸은 px, 움직인 표본 분, 일 라벨 분] — 가벼운 관찰기는 10날마다 하루(날 % 10 == 0)만 잰다
const fs=require('fs'),zlib=require('zlib');
const R=JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])));
const D0=+(process.argv[3]||30), D1=+(process.argv[4]||120), PER=R.capInfo.per;
const f=(x,d=1)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
// 마을 크기(날 D0 인구) 셋으로
const popAt=(v,d)=>{let x=0;for(const r of R.ser[v]||[]){if(r[0]<=d)x=r[1];else break;}return x;};
const vids=Object.keys(R.ser);const pops=vids.map(v=>popAt(v,(D0+D1)>>1)).sort((a,b)=>a-b);
const t1=pops[Math.floor(pops.length/3)],t2=pops[Math.floor(2*pops.length/3)];
const grp=v=>{const p=popAt(v,(D0+D1)>>1);return p<=t1?'작은':p<=t2?'가운데':'큰';};
const G={};const add=(g,r)=>{const o=G[g]||(G[g]={n:0,s:[0,0,0,0,0,0,0,0,0,0,0]});o.n++;for(let i=0;i<11;i++)o.s[i]+=r[i]||0;};
const days=new Set();
for(const pid in R.bd){const b=R.bodies[pid];if(!b)continue;const v=String(b.vil);for(const d in R.bd[pid]){const dd=+d;if(dd<D0||dd>D1)continue;const r=R.bd[pid][d];if(!(r[4]>600))continue;days.add(dd);add('세계',r);add(grp(v),r);}}
console.log(`표본 날: ${[...days].sort((a,b)=>a-b).join(',')} · 몸 하루 일 시간(코드 \`_t1221DayS\` = capInfo.per) ${PER}분 · 마을 크기 가름(날 ${(D0+D1)>>1} 인구) 작은 ≤ ${t1} < 가운데 ≤ ${t2} < 큰`);
console.log('| 묶음 | 몸-날 | 표본 분/몸-날 | 밭(쉼 아닌 밭 칸 안) | 걷기 | 그 밖(밭 밖 · 쉼 아님) | 쉼 · 잠 | 밭 + 걷기 ÷ 일 시간 '+PER+'분 | 일 라벨 분 | 개간 분 | 일 분(_t1212Note) |');
console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const g of ['세계','작은','가운데','큰']){const o=G[g];if(!o)continue;const s=o.s,n=o.n,T=s[4];const h=x=>f(x/n/60,2)+' h ('+f(100*x/T,0)+' %)';
  console.log(`| ${g} | ${n} | ${f(T/n,0)} | ${h(s[0])} | ${h(s[1])} | ${h(s[3])} | ${h(s[2])} | **${f(100*(s[0]+s[1])/n/PER,0)} %** | ${f(s[10]/n/60,2)} h | ${f(s[7]/n/60,2)} h | ${f(s[5]/n/60,2)} h |`);}
