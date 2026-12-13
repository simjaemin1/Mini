const fs=require('fs');const tags=process.argv.slice(2);const M={};
for(const t of tags){const j=JSON.parse(fs.readFileSync(`/root/t2103/${t}/t2221.json`));let s=0;for(const r of j.per){s+=r.hp;(M[r.id]=M[r.id]||{job:r.job,vid:r.vid,where:{}})[t]=r.hp;M[r.id].where[t]=`${Math.round(r.x)},${Math.round(r.y)} ${r.beh||''}/${r.task||''}`;}console.log(t,'bodies',j.per.length,'hp',s);}
const rows=Object.entries(M).map(([id,o])=>[id,o,tags.reduce((a,t)=>a+(o[t]||0),0)]).sort((a,b)=>b[2]-a[2]);
for(const [id,o] of rows){console.log(id.padEnd(28),String(o.job).padEnd(10),String(o.vid).padStart(3),tags.map(t=>String(o[t]||0).padStart(4)).join(''),' ',o.where[tags.find(t=>o.where[t])]);}
