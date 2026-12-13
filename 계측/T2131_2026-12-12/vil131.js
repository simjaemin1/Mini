const fs=require('fs');const j=JSON.parse(fs.readFileSync(process.argv[2]));const T={};
for(const [d,rows] of j.D)rows.forEach((r,i)=>{const o=r[r.length-1];if(!o||o.err)return;for(const [k,c] of Object.entries(o.outArm||{})){const [oj,,nj]=k.split('|');const key=j.names[i]+'|'+oj;(T[key]=T[key]||{});T[key][nj]=(T[key][nj]||0)+c;}});
console.log('| 마을 · 빠진 일 | 문이 대신 고른 일 |\n|---|---|');for(const k of Object.keys(T).sort())console.log('| '+k.replace('|',' · ')+' | '+Object.entries(T[k]).sort((a,b)=>b[1]-a[1]).map(([a,b])=>a+' '+b).join(' · ')+' |');
