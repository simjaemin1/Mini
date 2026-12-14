// node cmpcanon.js <판 폴더> — 마디 sbc 날 지문 ↔ bandit 정본 1020
const fs=require('fs');const C=require('/tmp/t1974/flip/계측/서버기준선_2026-12-09_bandit.json').byseed['1020'];
const D=process.argv[2];const m=new Map();for(const f of fs.readdirSync(D).filter(f=>/^seg-\d+\.json\.sbc\.json$/.test(f))){const o=JSON.parse(fs.readFileSync(D+'/'+f));for(const r of o.days)if(!m.has(r[0]))m.set(r[0],r);}
let n=0,s=0,first=null;for(const r of C.days){const q=m.get(r[0]);if(!q)continue;n++;if(q[2]===r[2])s++;else if(!first)first=[r,q];}
console.log(`같음 ${s}/${n}`);if(first){const [r,q]=first;const P=['곳간','사람','집','국고'];console.log('첫 갈림 날',r[0]);r[3].forEach((h,i)=>{if(h!==q[3][i]){const d=[];for(let k=0;k<4;k++)if(h.slice(4*k,4*k+4)!==q[3][i].slice(4*k,4*k+4))d.push(P[k]);console.log(' ',C.names[i],d.join(','))}});}
