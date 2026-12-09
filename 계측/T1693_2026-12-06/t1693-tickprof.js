const fs=require('fs');const P=JSON.parse(fs.readFileSync(process.argv[2]));const ROOT='tickCaravanBodies';const MIN=+(process.argv[3]||15);
const byId=new Map();for(const n of P.nodes)byId.set(n.id,n);const par=new Map();for(const n of P.nodes)for(const c of (n.children||[]))par.set(c,n.id);
const nm=(q)=>{const f=byId.get(q).callFrame;return `${f.functionName||'(anon)'} ${f.url.split('/').pop()}:${f.lineNumber+1}`};
const cc=new Map();function chainOf(id){if(cc.has(id))return cc.get(id);let x=id,p=[];while(x!=null){p.push(x);x=par.get(x);}p.reverse();const i=p.findIndex(q=>{const f=byId.get(q).callFrame;return f.functionName===ROOT&&/villages/.test(f.url)});const r=i<0?null:p.slice(i);cc.set(id,r);return r;}
const s=P.samples,t=P.timeDeltas;let T=0,runs=[],cur=null;
for(let i=0;i<s.length;i++){T+=t[i]||0;const d=t[i+1]||0;const c=chainOf(s[i]);const fn=byId.get(s[i]).callFrame.functionName;
 if(c){if(!cur){cur={t0:T,us:0,smp:[]};runs.push(cur);}cur.us+=d;cur.smp.push([c,d]);}
 else if(cur&&fn==='(garbage collector)'){cur.us+=d;cur.smp.push([[s[i]],d]);}
 else cur=null;}
const has=(r,f)=>r.smp.some(([c])=>c.some(q=>byId.get(q).callFrame.functionName===f));
const sel=runs.filter(r=>r.us/1000>=MIN&&(!process.env.NEED||has(r,process.env.NEED)));
const tag=process.env.TAG||'';
let TT=0;const incl={},self={};
for(const r of sel){TT+=r.us;for(const [c,d] of r.smp){const leaf=nm(c[c.length-1]);self[leaf]=(self[leaf]||0)+d;const seen=new Set();for(const q of c.slice(1)){const k=nm(q);if(seen.has(k))continue;seen.add(k);incl[k]=(incl[k]||0)+d;}}}
const f=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>`  ${(v/1000).toFixed(1)} ms ${(100*v/TT).toFixed(1)}% ${k}`).join('\n');
console.log(`${tag} 틱 ${sel.length} 개 · 합 ${(TT/1000).toFixed(1)} ms · 낱 ms ${sel.map(r=>(r.us/1000).toFixed(1)).join(' ')}\n통:\n${f(incl,+(process.env.K||22))}\n자기:\n${f(self,12)}`);
