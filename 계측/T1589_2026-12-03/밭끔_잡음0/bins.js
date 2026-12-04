const fs=require('fs'),S=process.argv[2];
const rows=fs.readFileSync(S+'/on.p1589/days.jsonl','utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)).filter(r=>r.t==='v');
const B={};
for(const r of rows){const b=Math.floor((r.d-1)/25);const o=B[b]=B[b]||{n:0,nd:0,out:0,see:0,chase:0,kill:0,put:0};
 const f=r.fun;o.n+=f[0];o.out+=f[1];o.see+=f[3];o.chase+=f[4];o.kill+=f[5];o.put+=f[6];o.nd+=(r.why.not_dispatched||0);}
let m='\n## 5. 25일 구간별 not_dispatched 비\n\n| 구간(날) | 사냥꾼 몸날 | not_dispatched | 비 | 나섬 | 봄 | 쫓음 | 잡음 | 넣음 |\n|---|---|---|---|---|---|---|---|---|\n';
for(const b of Object.keys(B)){const o=B[b];m+=`| ${b*25+1}-${b*25+25} | ${o.n} | ${o.nd} | ${(100*o.nd/o.n).toFixed(1)}% | ${(100*o.out/o.n).toFixed(1)}% | ${(100*o.see/o.n).toFixed(1)}% | ${(100*o.chase/o.n).toFixed(1)}% | ${o.kill} | ${o.put} |\n`;}
fs.appendFileSync(S+'/table.md',m);console.log(m);
// t1393
const t=fs.readFileSync(S+'/on.t1393.jsonl','utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));
const pick=[0,50,100,150,199];console.log('t1393 rows',t.length,Object.keys(t[0]||{}));
for(const d of pick){const r=t.find(x=>x.d===d)||t.find(x=>x.d===d+1);console.log(d,r&&r.pop,r&&r.hun,r&&r.meat);}
const last=t[t.length-1];console.log('last',last.d,last.pop);
