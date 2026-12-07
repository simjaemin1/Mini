// T1809 ③ 마을 표: 숲 0 마을(켬 · 위 다섯) — 나무 한 단위 내보낸 값 · 다시 서는 해 수 · 숲 0 뒤 사 온 땔감 값(값 = 그날 제 나무 값 ÷ 바탕 × 양 · 바탕 값 단위)
process.env.T1135_FUEL_EQ='1';process.env.T1135_REGROW_K='32';process.env.T1107_REGROW_K='32';
const fs=require('fs');const C=require('/tmp/t1809wt/server/chunk');const Y='/tmp/t1802/y/';const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
const mat=sp=>{for(let d=0;d<20000;d++)if(C.regrowStageOf('tree',d,sp)==='mature')return d;return null;};
let out='\n| 시드 · 판 | 마을 | 처음 < 0.1 해 | 열째 해 서 있는 몫 | 다시 서는 날(종 몫 가중 · 그루 벤 날 → 다 자람) | 열 해 나무 내보냄 양 · 값 | 한 단위 값(평균) | 처음 < 0.1 해부터 사 온 나무 양 · 값 | 한 단위 값(평균) | 판 값 − 사 온 값 |\n|---|---|---|---|---|---|---|---|---|---|\n';
for(const seed of ['1020','7'])for(const arm of ['on','off']){const P=Y+'f'+seed+arm+'.jsonl';
 const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null);const YL={};for(const l of L)YL[l.year-5]=Object.fromEntries(l.vil.map(x=>[x[0],x]));
 const ledger=JSON.parse(fs.readFileSync(P+'.ledger.json'));const ref=fs.readFileSync(Y+'f'+seed+'off.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year===15).pop();const offSt=Object.fromEntries(ref.vil.map(x=>[x[0],x[7]]));
 const zero=Object.keys(YL[10]).filter(n=>YL[10][n][7]!=null&&YL[10][n][7]<0.1).sort((a,b)=>(YL[10][a][7]-offSt[a])-(YL[10][b][7]-offSt[b])).slice(0,5);const Z=new Set(zero);
 const PR={};for(const r of JSON.parse(fs.readFileSync(P+'.dv.json')))if(Z.has(r[1]))PR[r[0]+'|'+r[1]]=r[15];
 const first={};for(const n of zero){for(let y=1;y<=10;y++)if(first[n]==null&&YL[y][n][7]<0.1)first[n]=y;}
 const S={};for(const r of JSON.parse(fs.readFileSync(P+'.rx.json'))){if(r[2]!=='wood'||!Z.has(r[1]))continue;const p=PR[r[0]+'|'+r[1]];if(p==null)continue;const o=S[r[1]]||(S[r[1]]={eq:0,ev:0,iq:0,iv:0});if(r[3]==='exp'){o.eq+=r[4];o.ev+=r[4]*p;}else if(r[3]==='imp'&&yD(r[0])>=first[r[1]]){o.iq+=r[4];o.iv+=r[4]*p;}}
 for(const n of zero){const sh=ledger[n].sh;let w=0,t=0;for(const sp in sh){const m=mat(sp);if(m!=null){w+=sh[sp]*m;t+=sh[sp];}}const o=S[n]||{eq:0,ev:0,iq:0,iv:0};
  out+=`| ${seed} ${arm==='on'?'켬':'끔'} | ${n} | ${first[n]} | ${f(YL[10][n][7],3)} | ${f(w/t)}날 | ${f(o.eq)} · ${f(o.ev)} | ${f(o.ev/o.eq,2)} | ${f(o.iq)} · ${f(o.iv)} | ${f(o.iv/o.iq,2)} | ${f(o.ev-o.iv)} |\n`;}}
fs.writeFileSync('/tmp/t1809/an09d.md',out);console.log(out);
