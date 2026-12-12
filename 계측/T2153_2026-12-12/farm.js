// 농부 배수 표: node farm.js <켬 json> <끔 json> 마을 a b [마디]
const [,,fA,fB,VN,a,b,S0]=process.argv;const S=+(S0||10);const A=require(fA),B=require(fB);
const K=['lb','sk','tb','pad','clr','hpm','hwm','prod','lab','cap','t1422'];
const f=(x,n=3)=>x==null||isNaN(x)?'-':(+x).toFixed(n);
function blk(J,d0,d1){let fmN=0,sum={},out=0,sm=0,smN=0,off=0,skip={},head=null,nD=0,res={};
 for(let d=d0;d<d1;d++){const r=(J.days[d]||{})[VN];if(!r)continue;nD++;fmN+=r.fmN;for(const k in r.fm)sum[k]=(sum[k]||0)+r.fm[k];out+=r.out;sm+=r.sm;smN+=r.smN;off+=r.off;for(const k in r.skip)skip[k]=(skip[k]||0)+r.skip[k];head=r.head||head;for(const k in r.outByRes)res[k]=(res[k]||0)+r.outByRes[k];}
 const m={};for(const k of K)m[k]=fmN?sum[k]/fmN:null;return{fmN,m,out,food:res.food||0,sm:smN?sm/smN:null,off,skip,head,nD,base:fmN?sum.base/fmN:null}}
console.log(`| 날 | 팔 | 농부 사람-날(생산 고리) · 원정 빠짐 · 꺼진 식 | food 소출 · 한 사람-날 | baseAmt 평균 | ${K.join(' | ')} | 포만 sm | 도구 섞임(철·청동·석기·맨손) · tb | 건강 · 행복 |`);
console.log('|'+'---|'.repeat(8+K.length));
for(let d=+a;d<+b;d+=S)for(const [nm,J] of [['켬',A],['끔',B]]){const x=blk(J,d,Math.min(+b,d+S));const h=x.head||{};
 console.log(`| ${d}~${Math.min(+b,d+S)-1} | ${nm} | ${x.fmN} · ${JSON.stringify(x.skip)} · ${x.off} | ${f(x.food,0)} · ${f(x.fmN?x.food/x.fmN:null,2)} | ${f(x.base,2)} | ${K.map(k=>f(x.m[k])).join(' | ')} | ${f(x.sm)} | ${(h.mix||[]).join('·')} · ${f(h.tb)} | ${f(h.health,2)} · ${f(h.happy,2)} |`)}
