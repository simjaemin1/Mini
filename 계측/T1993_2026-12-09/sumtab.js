// [T1993] runs/*.jsonl → 표(첫 그림 · 받은 바이트 · 바뀐 초 · 인사 · 첫 의뢰). 칸 = 날 × 끔/켬, 판마다 원값 + 가운데값
const fs=require('fs'),path=require('path');const D=path.join(__dirname,'runs');
const rows=[];for(const f of fs.readdirSync(D).filter(x=>x.endsWith('.jsonl')).sort())for(const l of fs.readFileSync(path.join(D,f),'utf8').split('\n').filter(Boolean)){const r=JSON.parse(l);rows.push(Object.assign({f:f.replace('.jsonl','')},r));}
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[(a.length-1)>>1]:null};
console.log('| 판 | 켬 | 날 | calOk | 첫 그림 s | 받은 KB(첫 그림까지) | 받은 KB(총) | 철 잎 바뀐 s | 다 받은 s | 인사 s | 첫 의뢰 s | err |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const r of rows)console.log(`| ${r.f} | ${r.wb} | ${r.date} | ${r.calOk} | ${r.frame1Sec} | ${r.recvKB} | ${r.recvKBTotal} | ${r.swapSec} | ${r.allDoneSec} | ${r.greetSec} | ${r.questSec} | ${r.err?'ERR':''} |`);
console.log('\n| 칸 | n | 첫 그림 s 원값 | 가운데 | 받은 KB 가운데 |\n|---|---|---|---|---|');
for(const date of ['9/1','10/31'])for(const wb of [0,1]){const c=rows.filter(r=>r.date===date&&r.wb===wb&&!r.f.startsWith('full')&&r.calOk&&!r.err);console.log(`| ${date} ${wb?'켬':'끔'} | ${c.length} | ${c.map(r=>r.frame1Sec).join(', ')} | ${med(c.map(r=>r.frame1Sec))} | ${med(c.map(r=>r.recvKB))} |`);}
