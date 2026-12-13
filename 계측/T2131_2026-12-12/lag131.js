// T2131 덧: 재료 빠진 뒤(쉰 날 시작) → 바꿈 날. obs109 마을 날 줄(arIdle/smIdle · outArm)에서 FIFO 로 사람을 되짚음(값 근사).
const fs=require('fs');const f=process.argv[2];const j=JSON.parse(fs.readFileSync(f));
const res={armorsmith:{lag:[],to:{},open:0},smith:{lag:[],to:{},open:0}};
const Q={};
for(const [d,rows] of j.D){rows.forEach((r,i)=>{const o=r[r.length-1];if(!o||o.err)return;const nm=j.names[i];
 for(const [job,idleK] of [['armorsmith','arIdle'],['smith','smIdle']]){const k=nm+job;const q=Q[k]||(Q[k]=[]);
  let ex=0;for(const [key,c] of Object.entries(o.outArm||{})){const [oj,door,nj]=key.split('|');if(oj!==job)continue;ex+=c;
   for(let t=0;t<c;t++){const s=q.length?q.shift():d;res[job].lag.push(d-s);res[job].to[nj]=(res[job].to[nj]||0)+1;}
   res[job].door=res[job].door||{};res[job].door[door]=(res[job].door[door]||0)+c;}
  const idle=o[idleK]||0;while(q.length>idle)q.pop();while(q.length<idle)q.push(d);}
});}
for(const k in Q){const job=k.endsWith('armorsmith')?'armorsmith':'smith';res[job].open+=Q[k].length;}
const pct=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)+0.5))];};
for(const job in res){const r=res[job];const pos=r.lag.filter(x=>x>0);
 console.log(job,'바꿈',r.lag.length,'· 쉬지 않고 바꿈(0날)',r.lag.length-pos.length,'· 쉰 뒤 바꿈',pos.length,'중앙',pct(pos,0.5),'90%',pct(pos,0.9),'최대',pos.length?Math.max(...pos):null,'· 날 400 에 쉬는 채 남음',r.open);
 console.log('  문',JSON.stringify(r.door),' 고른 일',JSON.stringify(Object.entries(r.to).sort((a,b)=>b[1]-a[1])));}
