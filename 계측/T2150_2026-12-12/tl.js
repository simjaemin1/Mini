// 광산7 tradeLog 날 a ~ b: 들어온 행상 · 나간 원정 · 빈손 까닭
const [,,f,a,b,V]=process.argv;const j=require(f);const seen=new Set();const tt=[];for(const r of (j.tl||[])){const k=JSON.stringify(Object.assign({},r,{_d:0}));if(seen.has(k))continue;seen.add(k);tt.push(r)}// 교역 장부는 둥근 버퍼라 잘릴 때 훅이 처음부터 다시 읽음 → 겹친 줄 걸러 냄 · 날은 줄의 day
const t=tt.filter(r=>r.day>=+a&&r.day<=+b);
const inn=t.filter(r=>r.to===V), out=t.filter(r=>r.from===V);
const sum=(rs,k)=>{const m={};for(const r of rs){const x=r[k];if(!x)continue;const key=x.res;m[key]=(m[key]||0)+(+x.amt||0);}return Object.entries(m).sort((p,q)=>q[1]-p[1]).map(([k,v])=>k+' '+v.toFixed(0)).join(' · ')};
const notes=rs=>{const m={};for(const r of rs){const n=r.note||r.reason||'';m[n]=(m[n]||0)+1}return m};
console.log('들어옴',inn.length,'보냄',sum(inn,'sent'),'| 받아감',sum(inn,'bought'));console.log(' 까닭',JSON.stringify(notes(inn)));
console.log('나감',out.length,'실어감',sum(out,'sent'),'| 받아옴',sum(out,'bought'));console.log(' 까닭',JSON.stringify(notes(out)));
const keys=new Set();for(const r of t)Object.keys(r).forEach(k=>keys.add(k));console.log([...keys].join(','));
