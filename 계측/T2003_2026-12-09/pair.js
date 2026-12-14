// node pair.js <obs A 파일> <obs B 파일> — 교전 차례대로: 시작 몸 · 공 · 방 몸 죽음 · 궤주 · 궤주 뒤 죽음 · 손 안 초 합
const fs=require('fs');const [a,b]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f)));
const s=F=>{const U=Object.values(F.U);const R=U.filter(u=>u.routT!=null);return `A${F.start.A}·B${F.start.B} 죽 공${U.filter(u=>u.side==='A'&&u.deadT!=null).length}·방${U.filter(u=>u.side==='B'&&u.deadT!=null).length} 궤주${R.length} 궤주뒤죽${R.filter(u=>u.deadT!=null).length} 손안${R.reduce((t,u)=>t+(u.inReach||0),0).toFixed(1)}s 길${R.reduce((t,u)=>t+(u.pathed||0),0).toFixed(0)}s`;};
for(let i=0;i<Math.max(a.fights.length,b.fights.length);i++)console.log(`#${i}  ${a.fights[i]?s(a.fights[i]):'-'}   ↔   ${b.fights[i]?s(b.fights[i]):'-'}`);
const bl=x=>(x.battles||[]).map(l=>l.replace(/ \[전술.*/,''));console.log('A 줄',bl(a));console.log('B 줄',bl(b));
