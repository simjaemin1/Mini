// node emig.js <seed> — 떠남 넘친 몫: 마을별 ⓓᶠ 셋 ↔ 끔 · 넘친 몫 · 떠난 날 N÷K(떠남 가중) · K 위 날 몫 · 몰린 30날 칸 · 몰린 달
const fs=require('fs');const sd=process.argv[2];const rd=f=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.r);
const agg=L=>{const M={};for(const x of L)for(const r of x.r){const m=M[r[0]]||(M[r[0]]={em:0,emK:0,nk:0,w:[],mo:{},N:0});const e=r[9];M[r[0]].N=r[1];if(!e)continue;m.em+=e;const N0=r[1]+e;if(r[17])m.emK+=e;if(r[14]>0)m.nk+=e*N0/r[14];const i=Math.floor((x.d-1)/30);m.w[i]=(m.w[i]||0)+e;m.mo[x.mo]=(m.mo[x.mo]||0)+e;}return M;};
const A=agg(rd(`/tmp/t1968/srv/df3-${sd}.jsonl`)),O=agg(rd(`/tmp/t1954/srv/off-${sd}.jsonl`));
const rows=Object.keys(A).map(k=>({k,a:A[k],o:O[k]||{em:0,N:0}})).filter(x=>x.a.em>0).sort((p,q)=>(q.a.em-q.o.em)-(p.a.em-p.o.em));
const T=rows.reduce((s,x)=>s+x.a.em,0),TO=Object.values(O).reduce((s,x)=>s+x.em,0);
console.log(`시드 ${sd} · 떠남 ⓓᶠ셋 ${T} ↔ 끔 ${TO}`);
console.log('| 마을 | 떠남 셋 | 끔 | 넘친 몫 | K 위 날 몫 | 떠난 날 N÷K | 몰린 30날 칸(날) | 몰린 달 | 날 400 사람 셋 · 끔 |\n|---|---|---|---|---|---|---|---|---|');
for(const x of rows.slice(0,+process.argv[3]||12)){const a=x.a;const wi=a.w.reduce((b,v,i)=>(v||0)>(a.w[b]||0)?i:b,0);const mo=Object.entries(a.mo).sort((p,q)=>q[1]-p[1])[0];
console.log(`| ${x.k} | ${a.em} | ${x.o.em} | ${a.em-x.o.em} | ${(100*a.emK/a.em).toFixed(0)} % | ${(a.nk/a.em).toFixed(2)} | ${wi*30+1} ~ ${wi*30+30} (${a.w[wi]}) | ${mo[0]} (${mo[1]}) | ${a.N} · ${x.o.N} |`);}
