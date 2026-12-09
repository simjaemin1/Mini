const fs=require('fs');const [tag,f,dir]=process.argv.slice(2);const j=JSON.parse(fs.readFileSync(f));const s=JSON.parse(fs.readFileSync(dir+'/sbc-1020.json'));const fd=JSON.parse(fs.readFileSync(dir+'/sbc-1020.fd-deaths.json')).fdDeadTot;
const last=s.rows[s.rows.length-1];const nm=j.names;const by=new Map();for(const r of j.V)by.set(r[0]*100+r[1],r);
const pop=last[1].reduce((a,b)=>a+b,0),empty=s.names.filter((n,k)=>last[1][k]===0);let em=0;for(let i=0;i<nm.length;i++){const r=by.get(400*100+i);if(r&&r.length>10)em+=r[10];}
console.log(`${tag}: 사람 ${pop} · 굶어 죽음 ${fd} · 빈 마을 ${empty.length}${empty.length?'('+empty.join(' · ')+')':''} · 떠남 ${em}`);
const rice=[];for(let d=110;d<=190;d++){const a=[];for(let i=0;i<nm.length;i++){const r=by.get(d*100+i);if(r&&r[7]!=null)a.push(r[7]);}}
const out=[];for(const n of ['농촌10','농촌18','농촌14','농촌9','농촌15','농촌20']){const i=nm.indexOf(n);let pr=0,ea=0,ip=0,ie=0;for(let d=1;d<=400;d++){const r=by.get(d*100+i);if(!r||r.length<7)continue;pr+=r[5];ea+=r[6];if(d>=110&&d<=190){ip+=r[5];ie+=r[6];}}out.push(`${n} ${last[1][s.names.indexOf(n)]} · ${ea?(pr/ea).toFixed(2):'—'} · ${ie?Math.max(0,100*(1-ip/ie)).toFixed(0)+' %':'—'}`);}
console.log(out.join(' | '));
