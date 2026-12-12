// [T2020] 코너 판 JSON → 마을별 "화면 안 건물이 마지막으로 빠진 프레임 초" (gap>0 마지막 프레임) · 쥔 건물 · welcome KB
const fs=require('fs');for(const f of process.argv.slice(2)){const d=JSON.parse(fs.readFileSync(f,'utf8'));
 const o=d.moves.map(m=>{const g=(m.fin&&m.fin.gap)||[];let last=null,max=0;for(const [t,n] of g){if(n>0){last=t;} if(n>max)max=n;}
  return `${m.name}: 마지막 빠짐 ${last==null?0:(last/1000).toFixed(2)}s · 최대 ${max}채 · 쥔 ${m.mv&&m.mv.heldBefore} · 총 ${m.fin&&m.fin.totalAfter} · spawn ${m.fin&&m.fin.spawn&&m.fin.spawn.n}채/${m.fin&&m.fin.spawn&&Math.round(m.fin.spawn.chars/1024)}KB`});
 console.log(f.split('/').pop(), 'wel', JSON.stringify(d.wel).slice(0,150), '\n  '+o.join('\n  '));}
