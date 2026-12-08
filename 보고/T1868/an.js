const fs=require('fs');const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=d=>Math.max(1,Math.floor((d-1825)/365)+1);
function W(P){const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const W={};for(const l of L)if(l.year!=null){W[l.year-5]={pop:l.pop,val:0,b:0};}
 for(const r of J(P+'.cl.json')||[]){const w=W[yD(r[0])];if(w&&r[8]>0)w.val+=r[8];}
 const YB=J(P+'.yb.json')||{};for(const n in YB)for(const y in W){const x=YB[n][5+ +y];if(x)W[y].b+=x.b;}return W;}
const pc=(a,b)=>b?(a/b-1)*100:null;const sg=x=>x==null?'—':(x>=0?'+':'')+f(x,2)+' %';
const S={'1020':{on:'/tmp/t1856/y/e5.jsonl',base:'/tmp/t1842/y/w1020arm.jsonl',fk:'/tmp/t1868/f5/y/k1020.jsonl'},'7':{on:'/tmp/t1856/y/f5.jsonl',base:'/tmp/t1856/y/c5.jsonl',fk:'/tmp/t1868/f5/y/k7.jsonl'}};
let out='| 시드 | 해 | 사람 바탕 · 켬 · 가짜 | 켬 ÷ 바탕 | 가짜 ÷ 켬 | 교역 값 켬 ÷ 바탕 | 가짜 ÷ 켬 | 출생 켬 ÷ 바탕 | 가짜 ÷ 켬 |\n|---|---|---|---|---|---|---|---|---|\n';
for(const s in S){let B,O,K;try{B=W(S[s].base);O=W(S[s].on);K=W(S[s].fk);}catch(e){out+=`| ${s} | ${e.message} |\n`;continue;}
 for(let y=1;y<=5;y++){const b=B[y],o=O[y],k=K[y];if(!o)continue;out+=`| ${s} | ${y} | ${b?f(b.pop):'—'} · ${f(o.pop)} · ${k?f(k.pop):'—'} | ${b?sg(pc(o.pop,b.pop)):'—'} | ${k?sg(pc(k.pop,o.pop)):'—'} | ${b?sg(pc(o.val,b.val)):'—'} | ${k?sg(pc(k.val,o.val)):'—'} | ${b?sg(pc(o.b,b.b)):'—'} | ${k?sg(pc(k.b,o.b)):'—'} |\n`;}}
console.log(out);
