// T2415 — node stall-ana.js <cpuprofile>: 쉼 없이 바쁜 가장 긴 구간을 찾아 그 안의 자기 시간 · 합 시간을 적는다
const p=JSON.parse(require('fs').readFileSync(process.argv[2]||'/tmp/zone.cpuprofile'));const N=new Map(p.nodes.map(n=>[n.id,n]));for(const n of p.nodes)for(const c of n.children||[])N.get(c).par=n;
// 이어진 바쁜 구간(idle 틈 <20ms) 가운데 가장 긴 것
let t=p.startTime,segs=[],cur=null;p.samples.forEach((id,i)=>{const d=p.timeDeltas[i];t+=d;const nm=N.get(id).callFrame.functionName;const idle=nm==='(idle)'||nm==='(program)';if(idle){if(cur){cur.gap+=d;if(cur.gap>20000)cur=null;}}else{if(!cur){cur={a:t,b:t,i:i,j:i,gap:0};segs.push(cur);}cur.b=t;cur.j=i;cur.gap=0;}});
segs.sort((x,y)=>(y.b-y.a)-(x.b-x.a));for(const s of segs.slice(0,3)){console.log('구간',((s.b-s.a)/1e6).toFixed(2)+'초','뜬 뒤',((s.a-p.startTime)/1e6+600).toFixed(0));}
const s=segs[0],self={},tot={};for(let i=s.i;i<=s.j;i++){const d=p.timeDeltas[i]/1000;let n=N.get(p.samples[i]);const k=n=>n.callFrame.functionName+' '+n.callFrame.url.split('/').pop()+':'+(n.callFrame.lineNumber+1);self[k(n)]=(self[k(n)]||0)+d;const seen=new Set();for(;n;n=n.par){const q=k(n);if(!seen.has(q)){seen.add(q);tot[q]=(tot[q]||0)+d;}}}
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>v.toFixed(0).padStart(7)+' '+k).join('\n');console.log('-- self\n'+top(self,15)+'\n-- total\n'+top(tot,40));
