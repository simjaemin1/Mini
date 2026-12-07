// ===== T1842 관찰기(읽기만): 직업 셈 · 옷 만듦 · 옷 덮임(_clothCov) · 곳간 식량 일 =====
const J42=[], Y42={}; let E42=null;
const _d42=module.exports.day; module.exports.day=function(world,d){ const r=_d42.call(this,world,d);
  if(!E42) E42=require(ROOT+'/sim/economy-sim.js');
  let tl=0; for(const v of world.villages){ const n=(v.npcs||[]).length; if(!n) continue; const a=Y42[v.name]||(Y42[v.name]={made:0,cov:0,days:0,tl:0});
    a.made+=((v.dailyProductionBuf||{}).clothes)||0; a.cov+=Math.min(1,v._clothCov!=null?v._clothCov:0); a.days++;
    let t=0; for(const p of v.npcs) if(p.currentJob==='tailor') t++; a.tl+=t; tl+=t; }
  if(d%365===364){ const y=(d+1)/365; for(const v of world.villages){ const n=(v.npcs||[]).length; const c={}; for(const p of v.npcs||[]) c[p.currentJob]=(c[p.currentJob]||0)+1; const a=Y42[v.name]||{made:0,cov:0,days:1,tl:0};
      let fe=null; try{ fe=n?+(E42.totalFoodEquivalent(v)/n).toFixed(1):null; }catch(e){}
      J42.push([y,v.name,n,c,+(a.made).toFixed(1),+(a.cov/Math.max(1,a.days)).toFixed(4),+(a.tl/Math.max(1,a.days)).toFixed(2),fe,+((v.storage||{}).clothes||0).toFixed(1),+(v._coldStress||0).toFixed(3)]); }
    for(const k in Y42) delete Y42[k]; }
  return r; };
const _e42=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.j42.json',JSON.stringify(J42)); return _e42.call(this,world,seed,days); };
