// 1020 판 관찰기(obs92 꼴 · [d,i,N,...]) 에서 농촌10 · 18 · 14 가 0 이 된 날
const fs=require('fs');
for (const f of process.argv.slice(2)) { let j; try { j=JSON.parse(fs.readFileSync(f)); } catch(e){ console.log(f,'읽기 실패'); continue; }
  const names=j.names||j.N; const rows=j.rows||j.V; if(!names||!rows){console.log(f,Object.keys(j));continue;}
  const out=[]; for (const nm of ['농촌10','농촌18','농촌14']) { const i=names.indexOf(nm); if(i<0){out.push(nm+' 없음');continue;} let z=null,last=null,d180=null; for(const r of rows){ if(r[1]!==i)continue; if(r[0]===180)d180=r[2]; last=r; if(r[2]===0&&z==null)z=r[0]; } out.push(`${nm} d180 ${d180} 끝 ${last&&last[0]}:${last&&last[2]} 0날 ${z}`); }
  console.log(f.replace('/home/user/',''), '|', out.join(' · ')); }
