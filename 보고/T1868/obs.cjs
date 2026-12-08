// T1868 랩 관찰기(읽기만): 날 100 · 200 · 400 · 800 줄 — 사람 · 굶어 죽음 · 빈 마을 · 재봉사 몫 · 옷 곳간 ÷ 목표 · 옷 덮임
const Module=require('module'), fs=require('fs'); const OUT=process.env.OBS_OUT; const AT=new Set([100,200,400,600,800]);
const L=Module._load; let done=false; const rows=[]; let n=0, covS=0, covD=0;
Module._load=function(req,parent,isMain){ const m=L.apply(this,arguments);
  if(!done && /economy-sim-v2(\.js)?$/.test(req) && m && m.tickWorldV2){ done=true; const t=m.tickWorldV2;
    m.tickWorldV2=function(world){ const r=t.apply(this,arguments); n++;
      for(const v of world.villages){ if((v.npcs||[]).length){ covS+=Math.min(1,v._clothCov!=null?v._clothCov:0); covD++; } }
      if(AT.has(n)){ let pop=0,fd=0,emp=0,tl=0,cl=0; for(const v of world.villages){ const k=(v.npcs||[]).length; pop+=k; fd+=v._fdDeadTot||0; if(!k) emp++; for(const p of v.npcs||[]) if(p.currentJob==='tailor') tl++; cl+=(v.storage&&v.storage.clothes)||0; }
        rows.push({d:n,pop,fd,emp,tl,tlPc:+(100*tl/Math.max(1,pop)).toFixed(2),clRatio:+(cl/(1.2*Math.max(1,pop))).toFixed(3),cov:+(covS/Math.max(1,covD)).toFixed(4)}); covS=0; covD=0;
        fs.writeFileSync(OUT,JSON.stringify(rows)); }
      return r; }; }
  return m; };
