const fs=require('fs');
for(const t of ['t5off','t5on','t5on2']){
 const A=JSON.parse(fs.readFileSync(`/root/t2103/${t}/blocks-attr.json`)); const B=A.blocks; const span=(A.profSpan[1]-A.profSpan[0])/1000;
 const t0=A.profSpan[0];
 const big=B.filter(b=>b.ms>50); const f20=big.filter(b=>(b.abs-t0)/1000<=1200);
 const med=a=>{const s=a.map(b=>b.ms).sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
 const sum=a=>a.reduce((s,b)=>s+b.ms,0);
 const S=fs.readFileSync(`/root/t2176/${t}/t2176.jsonl`,'utf8').trim().split('\n').map(JSON.parse).filter(o=>o.save);
 const saves=S.map(s=>{const b=B.find(b=>s.at>=b.abs-50&&s.at<=b.abs+b.ms+50);return {tickMs:b?b.ms:null,dbMs:+s.totMs.toFixed(0),rowMs:+s.rowMs.toFixed(0),metaMs:+s.metaMs.toFixed(0),MB:+((s.bytes+s.metaB)/1e6).toFixed(1),rowMB:+(s.bytes/1e6).toFixed(1),metaMB:+(s.metaB/1e6).toFixed(1),caller:(s.caller||'').replace(/^at /,'').split(' ')[0]}});
 const first=B.slice(0,3).map(b=>[+((b.abs-t0)/1000).toFixed(1),b.ms]);
 console.log(t,JSON.stringify({profSec:+span.toFixed(0),n50:big.length,n50f20:f20.length,med50f20:med(f20),sum50f20:sum(f20),pctf20:+(100*sum(f20)/Math.min(1200,span)/1000).toFixed(2),max:Math.max(...B.map(b=>b.ms)),first,saves}));
}
