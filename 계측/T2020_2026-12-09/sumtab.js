// [T2020] runs/*.jsonl → 표 · 칸 = 이름 앞머리(f/w/fast) × 끔/켬
const fs=require('fs'),path=require('path');const D=path.join(__dirname,'runs');const rows=[];
for(const f of fs.readdirSync(D).filter(x=>x.endsWith('.jsonl')).sort())for(const l of fs.readFileSync(path.join(D,f),'utf8').split('\n').filter(Boolean)){const r=JSON.parse(l);rows.push({f:f.replace('.jsonl',''),...(r.res||r)});}
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[(a.length-1)>>1]:null};
console.log('| 판 | 켬 | 날 | kbps | calOk | 첫 그림 s | 조작 s | 받은 KB(첫 그림까지) | 받은 KB(총) | 철 잎 바뀐 s | err |\n|---|---|---|---|---|---|---|---|---|---|---|');
for(const r of rows)console.log(`| ${r.f} | ${r.wb} | ${r.date} | ${r.kbps} | ${r.calOk} | ${r.frame1Sec} | ${r.inputSec} | ${r.recvKB} | ${r.recvKBTotal} | ${r.swapSec} | ${r.err||''} |`);
console.log('\n| 칸 | n | 첫 그림 s 원값 | 가운데 | 받은 KB(첫 그림까지) 가운데 |\n|---|---|---|---|---|');
const keys=[...new Set(rows.map(r=>r.f.split('_').slice(0,1)[0]+' '+r.date+' '+r.kbps))];
for(const k of keys)for(const wb of [0,1]){const c=rows.filter(r=>r.f.split('_')[0]+' '+r.date+' '+r.kbps===k&&r.wb===wb&&!r.err);if(!c.length)continue;console.log(`| ${k} ${wb?'켬':'끔'} | ${c.length} | ${c.map(r=>r.frame1Sec).join(' · ')} | ${med(c.map(r=>r.frame1Sec))} | ${med(c.map(r=>r.recvKB))} |`);}
