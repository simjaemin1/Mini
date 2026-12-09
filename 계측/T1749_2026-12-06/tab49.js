// T1749 표 — t1696 관찰기 JSON(밭 세계 판틀) → T1737 꼴 한 줄
const fs=require('fs');
for (const a of process.argv.slice(2)) {
  const f=`/home/user/t1749/farm/${a}.obs.json`; if(!fs.existsSync(f)){console.log(a,'없음');continue;}
  const o=JSON.parse(fs.readFileSync(f)); const D=o.days, t=o.meta.t724[o.meta.t724.length-1]||{};
  const mAvg=D.reduce((n,r)=>n+r[4],0)/D.length; let mj=0,ore={}; for(const v in o.ledger) for(const b of o.ledger[v].blk){mj+=(b.jobs&&b.jobs.miner)||0; for(const k in b.mOre) ore[k]=(ore[k]||0)+b.mOre[k];}
  const tot=Object.values(ore).reduce((n,x)=>n+x,0), tin=ore.ore_tin||0, cu=ore.ore_copper||0;
  const sum=i=>D.reduce((n,r)=>n+(r[i]||0),0);
  const run=JSON.parse(fs.readFileSync(`/home/user/t1749/farm/${a}.d/${a}.json`));
  console.log(`| ${a} | ${mAvg.toFixed(1)} | ${t.calls} | ${t.picks} · ${t.none} | ${t.walk} | ${t.done} | ${t.sw} | ${t.dusk} | ${t.walkVd} | ${(t.duskU+(t.granU||0)).toFixed(1)} | ${tin.toFixed(1)} · ${cu.toFixed(1)} | ${D[0][1].toFixed(0)} → ${D[D.length-1][1].toFixed(0)} | ${sum(13).toFixed(1)} · ${sum(14).toFixed(1)} | ${sum(7).toFixed(1)} | 광부-날 ${mj} · 주석 ${(tin/mj).toFixed(3)} · 구리 ${(cu/mj).toFixed(3)} · 다 합 ${(tot/mj).toFixed(2)} | 사람 ${run.eight.pop} · 굶어 죽음 ${sum(20)} |`);
}
