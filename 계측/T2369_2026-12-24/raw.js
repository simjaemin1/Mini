const fs=require('fs');const L=f=>fs.readFileSync(f,'utf8').split(/\\n|\n/).map(x=>JSON.parse(x));
const A=L(process.argv[2]);const t0=A[0][0];const [lo,hi]=[+process.argv[3],+process.argv[4]];
for(const [t,c] of A){const d=t-t0;if(d<lo||d>hi)continue;console.log(d,JSON.stringify(c).slice(0,+process.argv[5]||420));}
