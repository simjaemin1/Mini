// 집 모자란 마을-날마다 왜 집이 안 서나(값 무변 · 관찰기 house 칸만 읽음). t4c 칸은 둘째 마디(날 115~)부터.
const fs=require('fs');const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(s=>{try{return JSON.parse(s)}catch(e){return null}}).filter(Boolean);
const seen=new Set();const A={n:0,short1:0,short3:0,site:0,noSite:0,miss:0,notSearched:0,cap:0,woodNeg:0,wood0:0};const B={n:0,crew:0,crew0site:0,adv:0,stall:0,took:0,noSiteNoMiss:0};const vils=new Set();const stall={};
for(const r of L){if(r.closedDay<0||seen.has(r.closedDay))continue;seen.add(r.closedDay);for(const [id,h] of Object.entries(r.house||{})){A.n++;vils.add(id);const sh=h.N-h.housing;
 if(sh<1)A.short1++;else if(sh>=3)A.short3++;if(h.site>0)A.site++;else A.noSite++;if(h.miss!=null)A.miss++;else A.notSearched++;if(h.cap)A.cap++;if(h.woodSpare<0)A.woodNeg++;if(!(h.wood>0))A.wood0++;
 if('t4c' in h){B.n++;if(h.t4c>0)B.crew++;else if(h.site>0)B.crew0site++;if(h.t4){if(h.t4.adv>0)B.adv++;if(h.t4.st>0){B.stall++;stall[id]=(stall[id]||0)+1}if(h.t4.tk>0)B.took++;}if(!(h.site>0)&&h.miss==null)B.noSiteNoMiss++;}}}
const p=(x,n)=>`${x} (${(100*x/n).toFixed(1)} %)`;
console.log(`집 모자란 마을-날 ${A.n} · 마을 ${vils.size} · 닫힌 날 ${seen.size}`);
for(const k of Object.keys(A))if(k!=='n')console.log(`| ${k} | ${p(A[k],A.n)} |`);
console.log(`\n둘째 마디(t4 칸 있는) 마을-날 ${B.n}`);for(const k of Object.keys(B))if(k!=='n')console.log(`| ${k} | ${p(B[k],B.n)} |`);
console.log('멈춤(stall) 마을별', JSON.stringify(stall));
