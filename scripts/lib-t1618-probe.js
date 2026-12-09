'use strict';
// T1618 experiment only: isolated module-load cap substitution; no product file writes.
require('./lib-t1589-probe');
const H = global.__T1589P;
if (!H) return;
const fs = require('fs'), path = require('path'), crypto = require('crypto'), Module = require('module');
const cap = Number(process.env.T1618_CAP);
if (![50,100,200].includes(cap)) throw Error('T1618 cap');
const cpu0 = process.cpuUsage(), rows = [], records = new Map();
const C = global.__T1618 = {cap, ticks:0, huntUs:0, maxUs:0};
const prior = Module.prototype._compile;
Module.prototype._compile = function(content, filename) {
  if (/server[\\/]wildlife\.js$/.test(filename)) {
    const needle = 'const MOB_CAP=50,', n = content.split(needle).length - 1;
    if (n !== 1) throw Error('cap source matches '+n);
    C.matches=n; C.sourceSha256=crypto.createHash('sha256').update(content).digest('hex');
    content=content.replace(needle, 'const MOB_CAP='+cap+',');
    C.effectiveSha256=crypto.createHash('sha256').update(content).digest('hex');
    content += `\n;global.__T1618.effectiveCap=MOB_CAP;
    global.__T1618.inspect=function(a,s){let awake=0,perception=0,other=0,claimed=0,eligible=0;
      for(const m of (s.mobs||[])){ if(m.hp<=0||m.st==='dead')continue; awake++;
        const D=MOB_DEF[m.type]; if(!D||m.type==='🐯'){other++;continue;}
        if(m.st==='hide'||losRk(a.px,a.py,m.px,m.py)){perception++;continue;}
        const rr=Math.hypot(m.px-a.px,m.py-a.py),calm=m.st==='graze'||m.st==='raid'||m.st==='prowl'||m.st==='sleep'||m.st==='feed'||m.pause>0;
        if(D.pred&&!(m.st==='sleep'||m.st==='feed'||m.st==='rest'||(m.pause>0&&m.st!=='stalk'&&m.st!=='chase'))){other++;continue;}
        const wnd=m.hp<D.hp&&rr<MOB_HUNT_R*1.8;
        if(rr>(wnd?MOB_HUNT_R*1.8:(calm?216:((m.st==='flee'||m.fcd>0)?50:130))*Math.pow(0.85,losFT(a.px,a.py,m.px,m.py)/4))){perception++;continue;}
        eligible++; if(m._hcl&&m._hcl!==a&&!m._hcl._dead&&(lifeGM-(m._hclG||0))<20)claimed++;
      }return {awake,perception,other,eligible,claimed,night:(lifeGM%L_MINDAY)/L_MINDAY<L_DAWN||(lifeGM%L_MINDAY)/L_MINDAY>=L_DUSK};};
    var _t1618Tick=_t1393Tick; _t1393Tick=function(){const c=process.cpuUsage();try{return _t1618Tick.apply(this,arguments);}finally{const d=process.cpuUsage(c),u=d.user+d.system;global.__T1618.huntUs+=u;global.__T1618.ticks++;global.__T1618.maxUs=Math.max(global.__T1618.maxUs,u);}};`;
    arguments[0]=content;
  }
  return prior.apply(this,arguments);
};
function record(p){let r=records.get(p.pid);if(!r)records.set(p.pid,r={samples:0,awake:0,perceptionOnly:0,other:0,eligible:0,claimed:0,night:0,departNight:null,R:null});return r;}
const preBrain=H.preBrain;
H.preBrain=function(a,s,dt){const p=a._real;if(p){const r=record(p),q=C.inspect(a,s);r.samples++;if(q.awake)r.awake++;if(q.awake&&q.perception===q.awake)r.perceptionOnly++;if(q.other)r.other++;if(q.eligible)r.eligible++;if(q.claimed)r.claimed++;if(q.night)r.night++;}return preBrain.apply(this,arguments);};
const postLife=H.postLife;
H.postLife=function(p,now,R){postLife.apply(this,arguments);if(!R)return;const r=record(p);r.R=R;if(r.departNight===null&&(R.maxD>300||R.own||R.at)){const st=H.V.state,V=require('../server/villages'),wp=V.t1295Wp(p,now),f=wp==null?st.deps.worldPhase(now):wp;const fv=((f+(p.simLonOff||0))%1+1)%1;r.departNight=fv>=(st.deps.dayPhaseRatio||0.7);}};
const preIn=H.preIn;
H.preIn=function(v){const ps=H.V&&H.V.state.deps.players,day=v.econ&&v.econ._world&&v.econ._world.day;let hunters=0;if(ps)for(const pid of v.npcPids||[]){const p=ps.get(pid);if(p&&p.simJob==='hunter')hunters++;}
 if(ps)for(const pid of v.npcPids||[]){const p=ps.get(pid);if(!p||p.simJob!=='hunter')continue;const r=record(p),R=r.R; // postBrain-only bodies may have no life record; capture below too.
 const at=!!r.own||!!(R&&(R.own||R.at))||!!p._t1195At,see=!!r.see||!!(R&&R.see),kill=!!r.kill||Math.max(R?R.kil:0,p._huntKil||0)>0;
 const noSee=at&&!see&&!kill&&!r.chase&&!(R&&R.chase);let category=null;if(noSee)category=!r.samples?'other_no_brain':!r.awake?'no_awake':r.perceptionOnly===r.samples?'perception':'other';
 rows.push({v:v.name,day,pid,hunters,site:!!p._workSite,season:require('../server/calendar').seasonOf(day),at,see,noSee,category,...r,R:undefined});records.delete(pid);}
 return preIn.apply(this,arguments);};
const postBrain=H.postBrain;
H.postBrain=function(a,s,dt,p0){postBrain.apply(this,arguments);if(a._real){const r=record(a._real);r.own=true;if(a._bm||a._tgt)r.see=true;if(['접근','잠행','추적'].includes(a.action)||['접근','잠행','추적'].includes(p0&&p0.act))r.chase=true;if((a._real._huntKil||0)>(p0?p0.k:0))r.kill=true;}};
process.on('exit',()=>{const u=process.cpuUsage(cpu0);C.probeWindowCpuSec=(u.user+u.system)/1e6;C.finalProcessCpuUsage=process.cpuUsage();C.processCpuSec=(C.finalProcessCpuUsage.user+C.finalProcessCpuUsage.system)/1e6;C.huntCpuSec=C.huntUs/1e6;C.huntShare=C.huntUs/(C.finalProcessCpuUsage.user+C.finalProcessCpuUsage.system);C.meanTickCpuMs=C.ticks?C.huntUs/C.ticks/1000:null;fs.writeFileSync(path.join(process.env.T1589_PROBE,'detail.json'),JSON.stringify({cpu:C,rows}));});
