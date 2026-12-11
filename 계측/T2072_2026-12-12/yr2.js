// yr2.js <file> <villages,> — 날 200 ~ 400 곳간 날치 가장 낮음 · 날치 < 버틸 날 날 수 · 밭 곱 가장 낮음 · 도구 모자란 날
const fs=require('fs'); const [F,VS]=process.argv.slice(2); const J=JSON.parse(fs.readFileSync(F)); const D=J.D||J;
for (const n of VS.split(',')) { let mn=1e9,mnd=0,cnt=0,first=null,fm=1e9,ts=0,N0=null,N1=null,fd0=null,fd1=0; for (const [d,row] of D) { if (d<200) continue; const r=row[n]; if(!r) continue; if(N0==null){N0=r[0];fd0=r[18]} N1=r[0]; fd1=r[18]; if (r[0]>0&&r[15]!=null){ if(r[15]<mn){mn=r[15];mnd=d} if(r[16]!=null&&r[15]<r[16]){cnt++; if(first==null)first=d} } if(r[19]&&r[19][3]<fm)fm=r[19][3]; const t=r[22]; if(t&&t[0]+t[1]+t[2]<t[5])ts++; }
  console.log(n, N0+'→'+N1, '날치최저', mn+'@'+mnd, '<버틸날', cnt+'('+first+')', '밭곱최저', fm, '도구<도구일꾼 날', ts, '굶어', fd1-fd0); }
