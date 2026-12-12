const [fa,fb]=process.argv.slice(2);const A=require(fa),B=require(fb);
const dA=new Map(A.days.map(r=>[r[0],r])),dB=new Map(B.days.map(r=>[r[0],r]));
let both=0,sameF=0,sameW=0,firstF=null,firstW=null,wN={};
for(const d of [...dA.keys()].filter(d=>dB.has(d)).sort((a,b)=>a-b)){both++;const a=dA.get(d),b=dB.get(d);
 const f=a[2].every((x,i)=>x===b[2][i]); if(f)sameF++; else if(firstF==null)firstF=[d,a[2].map((x,i)=>x!==b[2][i]?A.names[i]:null).filter(Boolean).slice(0,5)];
 let w=true; for(let i=0;i<a[3].length;i++){const ka=a[3][i],kb=b[3][i];for(const k of new Set([...Object.keys(ka),...Object.keys(kb)])) if(ka[k]!==kb[k]){w=false;wN[k]=(wN[k]||0)+1;}}
 if(w)sameW++; else if(firstW==null)firstW=d;}
console.log(JSON.stringify({both,sameF,firstF,sameW,firstW,wTop:Object.entries(wN).sort((a,b)=>b[1]-a[1]).slice(0,12)}));
