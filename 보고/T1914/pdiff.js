// node pdiff.js <off.cpuprofile> <on.cpuprofile> — 하루당 자기 시간(ms) 끔 ↔ 켬 · 늘어난 위 12 · 길 규칙 몫
const fs=require('fs');
function load(f){const p=JSON.parse(fs.readFileSync(f));const m=JSON.parse(fs.readFileSync(f.replace('.cpuprofile','.meta.json')));const byId=new Map(p.nodes.map(n=>[n.id,n]));const self=new Map();let tot=0;
 for(let i=0;i<p.samples.length;i++){const n=byId.get(p.samples[i]);const d=(p.timeDeltas[i]||0)/1000;tot+=d;const cf=n.callFrame;const k=(cf.functionName||'(anon)')+' '+cf.url.replace(/.*\/(server|scripts|sim)\//,'$1/')+':'+(cf.lineNumber+1);self.set(k,(self.get(k)||0)+d);}
 const days=Math.max(1,m.d1-m.d0);return {self,tot,days,m};}
const A=load(process.argv[2]),B=load(process.argv[3]);
const road=(k)=>/road-rule\.js|_t1440|_t1466|_t1899|_t1492|t1440|t1466|t1899|rIndex|RoadRule|_t1520|_t1447|grudge/i.test(k);
console.log(`끔 날 ${A.m.d0}→${A.m.d1}(${A.days}날 · CPU ${A.m.cpu}초 · 하루 ${(A.tot/A.days/1000).toFixed(2)}초) · 켬 날 ${B.m.d0}→${B.m.d1}(${B.days}날 · CPU ${B.m.cpu}초 · 하루 ${(B.tot/B.days/1000).toFixed(2)}초)`);
const keys=new Set([...A.self.keys(),...B.self.keys()]);const rows=[];
for(const k of keys){const a=(A.self.get(k)||0)/A.days,b=(B.self.get(k)||0)/B.days;rows.push([k,a,b,b-a]);}
rows.sort((x,y)=>y[3]-x[3]);
let rd=0,ot=0;for(const r of rows){if(road(r[0]))rd+=r[3];else ot+=r[3];}
console.log(`하루당 늘어남 합 ${(rows.reduce((s,r)=>s+r[3],0)).toFixed(0)} ms · 길 규칙 · 원한 글자 ${rd.toFixed(0)} · 그 밖 ${ot.toFixed(0)}`);
for(const r of rows.slice(0,+(process.argv[4]||12)))console.log(`${r[3].toFixed(0).padStart(6)} ms/날  (끔 ${r[1].toFixed(0)} → 켬 ${r[2].toFixed(0)})  ${road(r[0])?'[길]':'    '} ${r[0]}`);
