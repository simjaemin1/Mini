const fs=require('fs');const [P,s0,s1]=process.argv.slice(2);const p=JSON.parse(fs.readFileSync(P));
const by=new Map(p.nodes.map(n=>[n.id,n]));const par=new Map();for(const n of p.nodes)for(const c of n.children||[])par.set(c,n.id);
let t=p.startTime;const own=new Map(),inc=new Map();let S=0;
p.samples.forEach((id,i)=>{t+=p.timeDeltas[i];if(t<+s0||t>+s1)return;S++;let n=by.get(id);const k=c=>(c.callFrame.functionName||'(anon)')+':'+(c.callFrame.lineNumber+1)+' '+(c.callFrame.url||'').split('/').pop();own.set(k(n),(own.get(k(n))||0)+1);const seen=new Set();for(let m=n;m;m=by.get(par.get(m.id))){const kk=k(m);if(seen.has(kk))continue;seen.add(kk);inc.set(kk,(inc.get(kk)||0)+1);}});
console.log('samples',S);for(const [k,v] of [...own].sort((a,b)=>b[1]-a[1]).slice(0,15))console.log('own',v,k);
for(const [k,v] of [...inc].sort((a,b)=>b[1]-a[1]).filter(([k])=>/Blocked|Rect|Tree|Terr|blk|_searchStep|_t804|pathStep|localPathBegin|_warStandNear|_warClearLine|isTerrain|treeCell/.test(k)).slice(0,20))console.log('inc',v,k);
