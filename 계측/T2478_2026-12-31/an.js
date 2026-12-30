const fs=require('fs'),T=require('/home/user/Mini/계측/T2472_2026-12-30/tab.js');
const J=[0,1].flatMap(i=>JSON.parse(fs.readFileSync(`o/ask.p${i}.json`)));
const md=a=>a.slice().sort((x,y)=>x-y)[a.length>>1],s=a=>a.reduce((x,y)=>x+y,0),f=x=>x.toFixed(1);
const A=J.filter(v=>v.A),B=J.filter(v=>v.B);
console.log('지금 물음 있는 마을',A.length,'· 더하면',B.length,'· 새 물음',B.filter(v=>!v.A).length);
console.log('㉠ ms 찬/더운 가운데·최대',f(md(A.map(v=>v.A.cold))),f(Math.max(...A.map(v=>v.A.cold))),'/',f(md(A.map(v=>v.A.warm))),f(Math.max(...A.map(v=>v.A.warm))),'합',f(s(A.map(v=>v.A.warm))));
console.log('㉡',f(md(B.map(v=>v.B.cold))),f(Math.max(...B.map(v=>v.B.cold))),'/',f(md(B.map(v=>v.B.warm))),f(Math.max(...B.map(v=>v.B.warm))),'합',f(s(B.map(v=>v.B.warm))));
const C=B.filter(v=>v.A&&v.all>v.own.length);console.log('같은 마을에서 품목만 더함',C.length,'더운 ms',f(md(C.map(v=>v.A.warm))),'→',f(md(C.map(v=>v.B.warm))),'찬',f(md(C.map(v=>v.A.cold))),'→',f(md(C.map(v=>v.B.cold))));
const D=J.flatMap(v=>v.T);console.log('㉢ 이웃 마을 물음',D.length,'마을마다',f(D.length/J.length),'찬',f(md(D.map(q=>q.cold))),'더운',f(md(D.map(q=>q.warm))),'최대',f(Math.max(...D.map(q=>q.cold))));
console.log('품목 수 최대',Math.max(...J.map(v=>v.all)));
const O={},W=[0,1].map(i=>JSON.parse(fs.readFileSync(`o/winter_0.p${i}.json`)));for(const w of W)Object.assign(O,w.V);
const c={};for(const k of ['지금','제 둘레','그 둘레','둘 다'])c[k]=[0,0,0];
for(const v of Object.values(O)){v.pick=v.picks[0].pick;const n=T.C.now(v),a0=T.T(v.arr);const best=h=>{let s=n.bad?Infinity:n.s,nm=n.bad||n.name;for(const q of v.trip)if(/^ore/.test(q.item)&&q.min<=15)for(const a of q.full.arms||[])if(a.how&&h.includes(a.how)&&a.walk+a.act<s-60){s=a.walk+a.act;nm=q.name+' '+q.item+' '+q.n+' '+a.how}return[(a0+s)/60,nm]};
const R={'지금':best([]),'제 둘레':best(['모아서 감']),'그 둘레':best(['가서 구함']),'둘 다':best(['모아서 감','가서 구함'])};
for(const k in R)[10,20,30].forEach((m,i)=>{if(R[k][0]<=m)c[k][i]++});
if(R['지금'][0]>20||R['둘 다'][0]<R['지금'][0]-5)console.log(v.name,Object.entries(R).map(([k,q])=>k+' '+(q[0]===Infinity?'없음':f(q[0]))+'('+q[1]+')').join(' | '));}
console.log(JSON.stringify(c));
