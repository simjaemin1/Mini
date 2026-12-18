// ring256.js <live.jsonl> — 마을마다 고리 kg 날치(첫 날 → 끝 날) · 하루 벤 kg(wb.kg · 날마다 한 번) · 하루 다시 자람 = (Δ고리 + 벤)/날 · 바닥 날 = 고리 ÷ (벤 − 자람)
const fs=require('fs');const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>{try{return JSON.parse(l)}catch(e){return null}}).filter(r=>r&&r.v&&r.d!=null);
const byD=new Map();for(const r of L)byD.set(r.d,r);const ds=[...byD.keys()].sort((a,b)=>a-b);const d0=ds[0],d1=ds[ds.length-1];
const out=[];
for(const n of Object.keys(byD.get(d0).v)){const a=byD.get(d0).v[n],b=byD.get(d1).v[n];if(!a||!a.ring||!b||!b.ring)continue;
 const cut={};for(const d of ds){if(d<=d0)continue;const x=byD.get(d).v[n];if(x&&x.wb&&x.wb.day!=null)cut[x.wb.day]=+x.wb.kg||0;}
 const cd=Object.keys(cut).map(Number);const C=cd.reduce((s,d)=>s+cut[d],0),days=d1-d0;
 const dR=b.ring.kg-a.ring.kg,reg=(dR+C)/days,cpd=C/days,net=cpd-reg;
 out.push({n,k0:a.ring.kg,k1:b.ring.kg,cpd:+cpd.toFixed(1),reg:+reg.toFixed(1),net:+net.toFixed(1),empty:net>0?Math.round(b.ring.kg/net):Infinity,N:b.N});}
out.sort((x,y)=>x.empty-y.empty);
const fin=out.filter(o=>isFinite(o.empty)).map(o=>o.empty).sort((a,b)=>a-b);
const all=out.map(o=>o.empty).sort((a,b)=>a-b);const med=all[Math.floor(all.length/2)];
console.log(`날 ${d0} → ${d1} · 마을 ${out.length} · 줄어드는 마을 ${fin.length} · 바닥 날 가운데(51곳) ${med} · 한 해 안 바닥 ${out.filter(o=>o.empty<=365).length}곳`);
for(const o of out.slice(0,10))console.log(JSON.stringify(o));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({d0,d1,med,rows:out},null,0));
