// node prof.js <cpuprofile> — 자기 시간 위 25 (함수 · 파일:줄)
const p=JSON.parse(require('fs').readFileSync(process.argv[2]));
const byId=new Map(p.nodes.map(n=>[n.id,n]));const self=new Map();
const dt=p.timeDeltas;let tot=0;
for(let i=0;i<p.samples.length;i++){const n=byId.get(p.samples[i]);const d=(dt[i]||0)/1000;tot+=d;const cf=n.callFrame;const k=(cf.functionName||'(anon)')+' '+cf.url.replace(/.*\/(server|scripts)\//,'$1/')+':'+(cf.lineNumber+1);self.set(k,(self.get(k)||0)+d);}
console.log('total ms',tot.toFixed(1));
// 포함 시간
const parent=new Map();for(const n of p.nodes)for(const c of n.children||[])parent.set(c,n.id);
const incl=new Map();for(let i=0;i<p.samples.length;i++){const d=(dt[i]||0)/1000;let id=p.samples[i];const seen=new Set();while(id!=null){const n=byId.get(id);const cf=n.callFrame;const k=(cf.functionName||'(anon)')+' '+cf.url.replace(/.*\/(server|scripts)\//,'$1/')+':'+(cf.lineNumber+1);if(!seen.has(k)){seen.add(k);incl.set(k,(incl.get(k)||0)+d);}id=parent.get(id);}}
console.log('--self');for(const [k,v] of [...self].sort((a,b)=>b[1]-a[1]).slice(0,+(process.argv[3]||20)))console.log(v.toFixed(1),k);
console.log('--incl');for(const [k,v] of [...incl].sort((a,b)=>b[1]-a[1]).slice(0,+(process.argv[4]||40)))console.log(v.toFixed(1),k);
