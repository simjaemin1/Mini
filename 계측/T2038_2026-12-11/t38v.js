// t38v.js <out> 라벨=경로.o21 ... — 첫 것이 기준(정본) · 둘째가 셋 얹음. 마을 줄.
const fs=require('fs');const args=process.argv.slice(2);
const R=args.map(a=>{const [l,p]=a.split('=');return {l,O:JSON.parse(fs.readFileSync(p))};});
function sum(O){const n=O.names.length;const s={N:[],born:Array(n).fill(0),arr:Array(n).fill(0),mv:Array(n).fill(0),gone:Array(n).fill(0)};
 const L=O.D[O.D.length-1];for(const r of O.D){if(r[0]<=1)continue;r[1].forEach((x,j)=>{s.born[j]+=x[2];s.arr[j]+=x[3];s.mv[j]+=x[4];s.gone[j]+=x[5];});}
 s.L=L;s.at=(d,j)=>{const r=O.D.find(q=>q[0]===d);return r?r[1][j]:null;};return s;}
const S=R.map(r=>sum(r.O));const names=R[0].O.names;
const tot=(k)=>S[k].L[1].reduce((q,x)=>q+x[0],0);
console.log('판:',R.map((r,k)=>r.l+' 날 '+S[k].L[0]+' 사람 '+tot(k)).join(' · '));
const drop=names.map((n,j)=>[n,j,S[1].L[1][j][0]-S[0].L[1][j][0]]).sort((a,b)=>a[2]-b[2]);
console.log('전체 Δ',tot(1)-tot(0),'· 준 마을 합',drop.filter(x=>x[2]<0).reduce((q,x)=>q+x[2],0),'· 는 마을 합',drop.filter(x=>x[2]>0).reduce((q,x)=>q+x[2],0));
console.log('가장 준 열:',drop.slice(0,10).map(x=>x[0]+' '+x[2]).join(' · '));
const top=drop.slice(0,5);
console.log('\n마을 | 판 | 사람 400 | 출생 | 들어옴 | 옮겨 감 | 죽음(굶어 아님) | 굶어 | 떠남 누계(_emigTot) | 날치 100 · 200 · 300 · 400');
for(const [n,j] of top){for(let k=0;k<R.length;k++){const L=S[k].L[1][j];const fd=[100,200,300,400].map(d=>{const x=S[k].at(d,j);return x&&x[0]?(x[1]/x[0]).toFixed(0):'-'}).join(' · ');
 console.log([n,R[k].l,L[0],S[k].born[j],S[k].arr[j],S[k].mv[j],L[6]-L[7],L[7],L[8],fd].join(' | '));}}
// 전체 판별 합
console.log('\n판 | 출생 합 | 들어옴 | 옮겨 감 | 죽음(굶어 아님) | 굶어 | 떠남 누계');
for(let k=0;k<R.length;k++){const L=S[k].L[1];console.log([R[k].l,S[k].born.reduce((a,b)=>a+b,0),S[k].arr.reduce((a,b)=>a+b,0),S[k].mv.reduce((a,b)=>a+b,0),L.reduce((q,x)=>q+x[6]-x[7],0),L.reduce((q,x)=>q+x[7],0),L.reduce((q,x)=>q+x[8],0)].join(' | '));}
// 가장 준 다섯의 날 줄(50날 마디 사람)
console.log('\n50날 마디 사람(기준 / 셋 얹음):');for(const [n,j] of top){console.log(n,[50,100,150,200,250,300,350,400].map(d=>{const a=S[0].at(d,j),b=S[1].at(d,j);return (a?a[0]:'-')+'/'+(b?b[0]:'-')}).join(' '));}
