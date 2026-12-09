// T1872 표 — node an72.js  (팔 폴더 /tmp/t1872/<A|B|C|K>)
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:null;};
const ARMS=[['A','ⓐ 끔'],['B','ⓑ + 나무 바탕'],['C','ⓒ + ㉲'],['K','㉮ 가짜 일']].filter(([a])=>fs.existsSync('/tmp/t1872/'+a+'/progress.json')&&fs.readdirSync('/tmp/t1872/'+a).some(x=>/^obs\.json\.\d+$/.test(x)));
const L={};let names=null;
for(const [a] of ARMS){const D='/tmp/t1872/'+a;const rows=[],C={};let K=null,fake=null;for(const x of fs.readdirSync(D).filter(x=>/^obs\.json\.\d+$/.test(x))){const j=JSON.parse(fs.readFileSync(D+'/'+x));rows.push(...j.rows);for(const k in j.C)C[k]=(C[k]||0)+j.C[k];if(j.regrowK!=null)K=j.regrowK;if(j.fake)fake=j.fake;}
 const by={};for(const r of rows)(by[r[0]]||(by[r[0]]=[]))[r[1]]=r;const days=Object.keys(by).map(Number).sort((p,q)=>p-q);
 const sb=[];for(const x of fs.readdirSync(D).filter(x=>/^seg-\d+\.json\.sbc\.json$/.test(x)).sort()){try{const j=JSON.parse(fs.readFileSync(D+'/'+x));sb.push(...j.days.map(z=>[z[0],z[2]]));names=names||j.names;}catch(e){}}
 const P=JSON.parse(fs.readFileSync(D+'/progress.json'));L[a]={by,days,C,K,fake,sb,segs:P.segs.filter(s=>s.from>=1130)};}
const sum=(a,fn)=>a.reduce((s,r)=>s+(r?fn(r):0),0);
let out='### 팔 넷(서버 뜬 세계 FR-d1130 · main 코드 --resume)\n\n| 팔 | 날 | 사람 | 굶어 죽음(1,131 뒤 누계) | 땔감 모자란 마을-날(덮임 < 1 · 누계) | 곳간 통나무 날치 가운데 · 낮은 다섯 | 둘레 서 있는 그루 합 · 몫 가운데(날 1,131 = 1) · 0.4 밑 | econ 숲 장부 그루터기 · 어린나무 합 | 나무 일(나무꾼 머릿수 · 몫 일 L 합) · 그날 벤 단 | 하루 초 | ⓐ 와 갈린 첫 날 |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
for(const [a,lab] of ARMS){const X=L[a];if(!X.days.length)continue;const d0=X.days[0];const fd0=sum(X.by[d0],r=>r[3]);
 let short=0;const shortAt={};for(const d of X.days){for(const r of X.by[d])if(r&&r[2]>0&&r[4]!=null&&r[4]<1)short++;shortAt[d]=short;}
 let fdiff='—';if(a!=='A'){const m=new Map(L.A.sb);for(const [d,h] of X.sb){if(m.has(d)&&m.get(d)!==h){fdiff=d;break;}}}
 for(const d of [d0,1160,1190].filter(d=>X.by[d])){const R=X.by[d].filter(r=>r&&r[2]>0);const wd=R.map(r=>r[6]>0?r[5]/r[6]:null).filter(x=>x!=null).sort((p,q)=>p-q);
  const sh=R.map(r=>r[7]!=null&&r[8]>0?r[7]/r[8]:null);const ring=sum(R,r=>r[7]||0);const st=sum(R,r=>r[13]?r[13][0]:0),sp=sum(R,r=>r[13]?r[13][1]:0);
  const seg=X.segs.find(s=>s.to===d||(s.from<d&&s.to>=d));const sec=seg?seg.sec/(seg.to-seg.from):null;
  out+=`| ${lab} | ${d} | ${f(sum(R,r=>r[2]))} | ${sum(R,r=>r[3])-fd0} | ${shortAt[d]} | ${f(med(wd),1)} · ${wd.slice(0,5).map(x=>f(x,1)).join(' ')} | ${f(ring)} · ${f(med(sh),3)} · ${sh.filter(x=>x!=null&&x<0.4).length} | ${R.some(r=>r[13])?f(st)+' · '+f(sp):'—'} | ${sum(R,r=>r[9])} · ${f(sum(R,r=>r[10]),1)} · ${f(sum(R,r=>r[11]),0)} | ${f(sec,0)} | ${fdiff} |\n`;}}
out+='\n부름 셈(10날이 아니라 판 전체 · 관찰기 자신이 부른 t1710ForestDay 는 마을-날마다 1 이 섞임): \n';for(const [a,lab] of ARMS)out+=`- ${lab}: REGROW_K ${L[a].K} · ${JSON.stringify(L[a].C)}${L[a].fake?' · 가짜 일 '+JSON.stringify(L[a].fake):''}\n`;
// 얇은 일곱
const A=L.A;const d0=A.days[0];const thin=A.by[d0].filter(r=>r&&r[2]>0&&r[7]!=null).sort((p,q)=>p[7]-q[7]).slice(0,7).map(r=>r[1]);
out+='\n### 얇은 일곱 마을(날 1,131 둘레 서 있는 그루가 가장 적은 일곱)\n\n| 마을 | 팔 | 사람 1,131 → 1,190 | 둘레 그루 1,131 → 1,190 | 하루 땔 바람(가운데) | 하루 벤 단(가운데) | 숲이 견디는 양(단/날) | 곳간 통나무 날치 1,131 → 1,160 → 1,190 | 땔감 덮임 < 1 인 날 |\n|---|---|---|---|---|---|---|---|---|\n';
for(const i of thin)for(const [a,lab] of ARMS){const X=L[a];const R=X.days.map(d=>X.by[d][i]).filter(Boolean);if(!R.length)continue;const r0=R[0],r1=R[R.length-1];const wdAt=d=>{const r=X.by[d]&&X.by[d][i];return r&&r[6]>0?f(r[5]/r[6],1):'—';};
 out+=`| ${names?names[i]:i} | ${lab} | ${r0[2]} → ${r1[2]} | ${f(r0[7])} → ${f(r1[7])} | ${f(med(R.map(r=>r[6])),2)} | ${f(med(R.map(r=>r[11])),2)} | ${f(med(R.map(r=>r[12])),2)} | ${wdAt(X.days[0])} → ${wdAt(1160)} → ${wdAt(1190)} | ${R.filter(r=>r[4]!=null&&r[4]<1).length} |\n`;}
fs.writeFileSync('/tmp/t1872/an72.md',out);console.log(out);
