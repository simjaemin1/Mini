// an59.js <dir> — T2059 표 셋
const fs=require('fs');const D=process.argv[2];const f=(p)=>JSON.parse(fs.readFileSync(D+'/'+fs.readdirSync(D).find(x=>x.startsWith(p)&&!x.endsWith('err'))));
const O=f('b.o59.'),G=f('b.leg.');const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null};const f1=x=>x==null?'-':(+x).toFixed(1);
const C=G.CNT;console.log(`## 1. 앞선 짐\n\n발주 ${C.picks} 번(고른 다리 없음 ${C.nullPick}) · 갈음 전 값으로 나무가 맨 위인 발주 ${C.woodOffBest} · 그 가운데 실제로도 나무 ${C.woodBoth} · 다른 짐이 앞섬 ${C.woodOffBestLost} · 실제 나무 고름 ${C.woodOnBest}\n`);
const P=G.PK;const by=(k)=>{const m={};for(const r of P){const x=k(r);m[x]=(m[x]||0)+1;}return Object.entries(m).sort((a,b)=>b[1]-a[1]);};
console.log('실제로 고른 품목(나무를 앞선 것): '+by(r=>r[7]??'(안 떠남)').map(([k,n])=>k+' '+n).join(' · '));
const kind=n=>n?n.replace(/\d+$/,''):'-';console.log('보내는 마을 갈래: '+by(r=>kind(r[1])).map(([k,n])=>k+' '+n).join(' · '));
console.log(`나무를 받을 마을이 그날 집 문 닫힘: ${P.filter(r=>r[3]).length}/${P.length}`);
const real=P.filter(r=>r[10]!=null);const sub=real.filter(r=>r[11]<r[12]);console.log(`고른 다리의 갈음 전 값이 잡힌 줄 ${real.length} · 그 가운데 고른 다리 손실이 갈음으로 내려간 줄 ${sub.length} · 나무 다리 손실이 갈음으로 내려간 줄 ${P.filter(r=>r[5]<r[6]).length}`);
console.log(`날 갈래: `+by(r=>((r[0]/100|0)*100)+'~').map(([k,n])=>k+' '+n).join(' · '));
console.log('\n앞 20 줄: 날 · 보냄 · 나무 받을 곳 · 문 · 나무 갈음 전 값 · 나무 손실 켬/전 · 고른 품목 · 고른 곳 · 고른 켬 값 · 고른 갈음 전 값 · 고른 손실 켬/전');for(const r of P.slice(0,20))console.log('| '+r.join(' | ')+' |');
console.log('\n## 2. 나무 값 · 목표(닫힘 g=1 ↔ 열림 g=0)\n\n| 날 | 갈래 | 마을 수 | 값 가운데 | 곳간 나무 가운데 | 목표 가운데 | 생존 몫(subsT) | 흐름(flowT) | 파생(derivT) | 짓기(buildT) | 모자란 집 × 1.5 가운데 · 합 | 집 하루 바람(houseWant) 가운데 | 나무 흐름 EMA 가운데 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const d of ['100','200','300']){const S=O.SNAP[d];if(!S||!S.rows){console.log('|'+d+'| 없음 |');continue;}for(const g of [1,0]){const R=Object.values(S.rows).filter(r=>r.g===g&&r.N>0);const m=k=>med(R.map(r=>r[k]));
 console.log(`| ${d} | ${g?'닫힘':'열림'} | ${R.length} | ${f1(m('price'))} | ${f1(m('wood'))} | ${f1(m('target'))} | ${f1(m('subsT'))} | ${f1(m('flowT'))} | ${f1(m('derivT'))} | ${f1(m('buildT'))} | ${f1(m('gap15'))} · ${f1(R.reduce((q,r)=>q+r.gap15,0))} | ${m('houseWant')?.toFixed(2)} | ${m('consW')?.toFixed(2)} |`);}}
console.log('\nT1213_ON(짓기 항이 서는 손잡이): '+['100','200','300'].map(d=>O.SNAP[d]&&O.SNAP[d].T1213_ON).join(' · '));
const tgt=[];for(const d of ['100','200','300']){const S=O.SNAP[d];if(S&&S.rows)for(const r of Object.values(S.rows))if(r.N>0)tgt.push(Math.abs(r.target-Math.max(r.subsT,r.flowT,r.derivT)-r.buildT)<0.2);}console.log(`목표 = max(생존 · 흐름 · 파생) + 짓기 와 맞는 마을-날 ${tgt.filter(x=>x).length}/${tgt.length}`);
// 3. 닫힌 마을 위 다섯 — 날 101~400 집 문 닫힌 날 많고 들어온 나무(실어 옴+되사 옴) > 0
const names=Object.keys(O.D[O.D.length-1][1]);const st=names.map(n=>{let g=0,inn=0,k=0;for(const [d,R] of O.D){if(d<=100||!R[n])continue;k++;g+=R[n][3];inn+=R[n][8]+R[n][9];}return {n,g:g/k,inn};}).filter(x=>x.g>=0.5&&x.inn>0).sort((a,b)=>b.inn-a.inn);
console.log(`\n## 3. 닫힌 마을(날 101 ~ 400 절반 넘게 닫힘 · 들어온 나무 > 0) ${st.length} 곳 가운데 들어온 나무 위 다섯 — 곳간 나무 장부(줄별 · 날 100 뒤)\n`);
const sites={};for(const x of st.slice(0,5)){const L=O.LED[x.n]||{};console.log(`### ${x.n} — 집 문 닫힌 날 ${Math.round(x.g*100)} % · 들어온 나무(tradeLog) ${x.inn.toFixed(0)}\n\n| 줄 | 듦 | 남 |\n|---|---|---|`);for(const [s,[a,b]] of Object.entries(L).sort((p,q)=>(q[1][0]+q[1][1])-(p[1][0]+p[1][1])).slice(0,12)){console.log(`| ${s} | ${a.toFixed(1)} | ${b.toFixed(1)} |`);sites[s]=1;}console.log('');}
fs.writeFileSync(D+'/sites.txt',Object.keys(sites).join('\n'));
// 4. 갈래 합(위 다섯 · 32 곳 전부)
{const cat=s=>/economy-sim\.js:7401$/.test(s)?'불':/economy-sim\.js:7447$/.test(s)?'집':/v2\.js:(2895|2208)$/.test(s)?"되팖":/v2\.js:1273$/.test(s)?"생존 인출":/v2\.js:2852$/.test(s)?'실어옴':/economy-sim\.js:6494$/.test(s)?'제 벌목':/v2\.js:2962$/.test(s)?'세금':'그밖';
for(const [lab,set] of [['위 다섯',st.slice(0,5)],['닫힌 '+st.length+' 곳 전부',st]]){const A={};for(const x of set){for(const [s,[a,b]] of Object.entries(O.LED[x.n]||{})){const c=cat(s);A[c]=A[c]||[0,0];A[c][0]+=a;A[c][1]+=b;}}
const out=Object.values(A).reduce((t,v)=>t+v[1],0),inn=Object.values(A).reduce((t,v)=>t+v[0],0);
console.log(`\n### 갈래 합 — ${lab} (듦 ${inn.toFixed(0)} · 남 ${out.toFixed(0)})\n\n| 갈래 | 듦 | 남 | 남 가운데 몫 |\n|---|---|---|---|`);
for(const [c,[a,b]] of Object.entries(A).sort((p,q)=>(q[1][0]+q[1][1])-(p[1][0]+p[1][1])))console.log(`| ${c} | ${a.toFixed(0)} | ${b.toFixed(0)} | ${(b/out*100).toFixed(0)} % |`);}}
