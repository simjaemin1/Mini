const f=require("fs");const rd=n=>f.existsSync(n)?f.readFileSync(n,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse):[];
const md=x=>{x=x.filter(v=>v!=null&&!isNaN(v)).sort((p,q)=>p-q);return x.length?x[x.length>>1]:null};
for(const n of["main.jsonl","sock.jsonl"]){const g={};for(const r of rd(n)){if(r.err||r.frame1Sec==null)continue;const k=r.date+" "+r.arm;(g[k]=g[k]||[]).push(r)}
console.log("##",n);for(const k of Object.keys(g).sort()){const x=g[k];console.log(k.padEnd(14),"n",x.length,"f1",md(x.map(r=>r.frame1Sec)),"[",Math.min(...x.map(r=>r.frame1Sec)),Math.max(...x.map(r=>r.frame1Sec)),"] in",md(x.map(r=>r.inputSec)),"hold",md(x.map(r=>r.leafHoldMs)),"cap",x.filter(r=>r.leafCapHit).length,"sf",x.filter(r=>r.summerFirst).length,"cal",x.filter(r=>r.calOk).length)}
console.log("err",rd(n).filter(r=>r.err).length)}
