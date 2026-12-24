const fs=require('fs');const L=f=>fs.readFileSync(f,'utf8').split(/\\n|\n/).map(x=>JSON.parse(x));
const A=L(process.argv[2]),B=L(process.argv[3]);const a={},b={};const drop=new Set((process.argv[4]||'').split(','));let shown=0;const t0=A[0][0];let was='';
for(let i=0;i<Math.min(A.length,B.length)&&shown<25;i++){Object.assign(a,A[i][1]);Object.assign(b,B[i][1]);const d=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)])){if(k[0]=='$'||drop.has(k))continue;if(a[k]!==b[k])d.push(k+': '+String(a[k]).slice(0,70)+' | '+String(b[k]).slice(0,70));}
const key=d.map(x=>x.split(':')[0]).join();if(key!==was){was=key;shown++;console.log('t+'+(A[i][0]-t0),'TK',a.$TK,'DS',a.$DS,'NDA',a.$NDA-A[i][0],d.join(' ;; ')||'(same)');}}
