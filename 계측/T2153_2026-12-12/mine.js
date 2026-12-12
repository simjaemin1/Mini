// 광산7 덧: node mine.js <켬 json> <끔 json> 마을 a b
const [,,fA,fB,VN,a,b]=process.argv;const A=require(fA),B=require(fB);
const row=(J,d)=>(J.days[d]||{})[VN]||null;
for(const [nm,J] of [['켬',A],['끔',B]]){console.log('## '+nm);
 for(let d=+a;d<=+b;d+=5){let inN=0,inPos=0,src=0,best=[],stop={},go=0,goOut=[],sw=[];let cand=null,head=null;
  for(let e=d;e<d+5;e++){const r=row(J,e);if(!r)continue;head=r.head||head;cand=r.cand||cand;
   for(const [k,x] of Object.entries(r.legIn)){inN+=x.n;inPos+=x.pos;if(x.pos)src++;best.push([k,x.best,x.bestRes])}
   for(const k in r.stop)stop[k]=(stop[k]||0)+r.stop[k];
   for(const g of r.go){if(g[0]===VN)goOut.push(g[1]+':'+g[2]+' '+g[3]);else go++}
   for(const s of r.sw)sw.push(s[0]+'→'+s[1]+'('+s[2].split('<')[1]+')')}
  best.sort((p,q)=>q[1]-p[1]);
  const c=head&&head.counts||{};
  console.log(`${d}~${d+4} | 들어올 다리 ${inN} · 이익>0 ${inPos} · 가장 큰 이익 ${best.slice(0,2).map(x=>x[0]+' '+x[2]+' '+x[1]).join(', ')} | 실제 온 행상 ${go} | 팔 것 ${cand?cand.slice(0,5).map(x=>x[0]+' '+x[1]).join(' · '):'-'} | 멈춘 문 ${JSON.stringify(stop)} | 떠남 ${goOut.join(', ')} | 농 ${c.farmer} 어 ${c.fisher} | 바꿈 ${sw.slice(0,6).join(' ')}${sw.length>6?' …'+sw.length:''}`);
 }}
