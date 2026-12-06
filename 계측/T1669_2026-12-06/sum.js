const fs=require('fs');
const rows=[];for(const [f,code] of [['main.jsonl','new'],['old.jsonl','old']])for(const l of fs.readFileSync(f,'utf8').trim().split('\n')){const r=JSON.parse(l);r.code=code;rows.push(r);}
const g={};
for(const r of rows){ if(r.calOk===false) continue; const arm=r.arm==='wb0l0'?'끔':'켬'; const k=[r.code,arm,r.date,r.ruler==='http'?'그림도느린':(r.kbps?'소켓만느린':'빠른')].join(' | '); (g[k]=g[k]||[]).push(r);}
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
for(const k of Object.keys(g).sort()){const a=g[k];const f=a.map(r=>r.frame1Sec);const h=a.map(r=>r.leafHoldMs||0);
 console.log(k,'n='+a.length,'첫그림 '+med(f).toFixed(2)+' ['+Math.min(...f)+' '+Math.max(...f)+']','미룸ms '+(a[0].leafHoldMs==null?'-':med(h)+' ['+Math.min(...h)+' '+Math.max(...h)+']'),'상한닿음 '+a.filter(r=>r.leafCapHit).length,'어림포기 '+a.filter(r=>r.leafGaveUp).length,'여름먼저 '+a.filter(r=>r.summerFirst).length);}
