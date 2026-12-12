// 농부 사람-날 소출 비(켬 ÷ 끔)를 배수로 가르기: node split.js <켬> <끔> 마을 a b
const [,,fA,fB,VN,a,b]=process.argv;const A=require(fA),B=require(fB);
const K=['lb','sk','tb','pad','clr','hpm','hwm','prod','lab','cap','t1422'];
function g(J){let n=0,s={},food=0,sm=0,smN=0,bare=0,dep=0;for(let d=+a;d<=+b;d++){const r=(J.days[d]||{})[VN];if(!r)continue;n+=r.fmN;for(const k in r.fm)s[k]=(s[k]||0)+r.fm[k];food+=(r.outByRes.food||0);sm+=r.sm;smN+=r.smN;if(r.head&&r.head.deps){bare+=r.head.mix[3];dep+=r.head.deps}}
 const m={};for(const k of K)m[k]=s[k]/n;m.sm=sm/smN;return{n,food,per:food/n,m,bare:bare/dep}}
const x=g(A),y=g(B);const R=x.per/y.per;let P=1;const rows=[];
for(const k of [...K,'sm']){const r=x.m[k]/y.m[k];P*=r;rows.push(`| ${k} | ${x.m[k].toFixed(3)} | ${y.m[k].toFixed(3)} | ${r.toFixed(3)} | ${(100*Math.log(r)/Math.log(R)).toFixed(0)} % |`)}
console.log(`날 ${a} ~ ${b} · ${VN} · 농부 사람-날 켬 ${x.n} ↔ 끔 ${y.n} · food 소출 켬 ${x.food.toFixed(0)} ↔ 끔 ${y.food.toFixed(0)} · 한 사람-날 ${x.per.toFixed(3)} ↔ ${y.per.toFixed(3)} (비 ${R.toFixed(3)}) · 맨손 몫(도구 쓰는 사람 중) ${(100*x.bare).toFixed(0)} % ↔ ${(100*y.bare).toFixed(0)} %`);
console.log('| 배수 | 켬 | 끔 | 켬÷끔 | 비(로그)에서 몫 |\n|---|---|---|---|---|');console.log(rows.join('\n'));
console.log(`| 곱 | | | ${P.toFixed(3)} | ${(100*Math.log(P)/Math.log(R)).toFixed(0)} % · 남는 몫 ${(R/P).toFixed(3)} |`);
