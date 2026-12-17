const fs=require('fs');for(const p of process.argv.slice(2)){const [l,f]=p.split('=');const o=JSON.parse(fs.readFileSync(f));const t=d=>{const r=o.D.find(x=>x[0]===d);return r?r[1].reduce((q,x)=>q+x[0],0):'-'};
console.log(l.padEnd(6),[200,250,300,330,350,360,370,375,380,385,390,395,400].map(d=>d+':'+t(d)).join(' '));}
