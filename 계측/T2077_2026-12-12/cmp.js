// 날 지문 견줌: node cmp.js <U 폴더> <C 폴더>
const fs=require('fs');const ld=(D)=>{const r=[];for(const f of fs.readdirSync(D).filter(f=>/^seg-\d+\.json\.sbc\.json$/.test(f)).sort((a,b)=>parseInt(a.slice(4))-parseInt(b.slice(4)))){const o=JSON.parse(fs.readFileSync(D+'/'+f));for(const x of o.days)r.push(x);if(!r.names)r.names=o.names;}return r;};
const U=ld(process.argv[2]),C=ld(process.argv[3]);const cm=new Map();for(const r of C)if(!cm.has(r[0]))cm.set(r[0],r);
let n=0,first=null;for(const r of U){const q=cm.get(r[0]);if(!q)continue;n++;if(r[2]!==q[2]){first=[r,q];break}}
console.log('견준 날',n,'U',U.length,'C',C.length,'C 날 겹침',C.length-cm.size);
if(!first){console.log('같음');process.exit(0)}const [r,q]=first;console.log('첫 갈림 날',r[0],'world.day',r[1],q[1]);const parts=['곳간','사람','집','국고'];
r[3].forEach((h,i)=>{if(h!==q[3][i]){const d=[];for(let k=0;k<4;k++)if(h.slice(4*k,4*k+4)!==q[3][i].slice(4*k,4*k+4))d.push(parts[k]);console.log(' ',U.names[i],d.join(','))}});
