'use strict';
// Read-only instrumentation. Counters live outside the product state graph.
if(process.env.T577_OUT){
 const fs=require('fs'),path=require('path'),Module=require('module'),root=process.env.T1977_ROOT||path.resolve(__dirname,'../..');
 const tasks=new Map(),byNpc=new Map(),active=new Map(),firstClear=new Map(),events=[],cancellations=[],days=[];
 let V,tick=0,current=null,next=0,stmt;const wallStart=process.hrtime.bigint();let lastWall=wallStart;
 const S=()=>V&&V.__t740(),key=(v,t)=>v.dbId+':'+t.cx+','+t.cy;
 const totals={walkMin:0,workMin:0,staleWalkMin:0,staleWorkMin:0,completedDuplicateWalkMin:0,completedDuplicateWorkMin:0,completionCalls:0,duplicateCompletionCalls:0,bodyDuplicateCompletionCalls:0,staleTasksCancelled:0};
 function untrack(npc){const m=byNpc.get(npc.pid);if(m){const a=active.get(m.key);if(a){a.delete(m);if(!a.size)active.delete(m.key);}byNpc.delete(npc.pid);}}
 function track(v,npc,t){if(!t||t.k!=='clear'){untrack(npc);return null;}if(byNpc.get(npc.pid)?.task===t)return byNpc.get(npc.pid);
  untrack(npc);let m=tasks.get(t);if(!m){m={id:++next,task:t,pid:npc.pid,name:v.name,key:key(v,t),cx:t.cx,cy:t.cy,startDay:S().world.day,startBodyDay:npc._hd,alreadyAtAssignment:v._farmSet.has(t.cx+','+t.cy),concurrent:false,walkMin:0,workMin:0,staleWalkMin:0,staleWorkMin:0};tasks.set(t,m);}
  let a=active.get(m.key);if(!a)active.set(m.key,a=new Set());if(a.size){m.concurrent=true;for(const old of a)old.concurrent=true;}a.add(m);byNpc.set(npc.pid,m);return m;
 }
 function step(v,npc,now,t){if(t.k!=='clear')return;const m=track(v,npc,t),el=Math.max(0,Math.min(3000,now-(npc._workT||now))),minutes=el*1440/S().dayMs,walking=Math.hypot(npc.x-t.px,npc.y-t.py)>44,part=walking?'walkMin':'workMin';
  m[part]+=minutes;totals[part]+=minutes;if(v._farmSet.has(t.cx+','+t.cy)){const p=walking?'staleWalkMin':'staleWorkMin';m[p]+=minutes;totals[p]+=minutes;}
 }
 function complete(v,cx,cy,type){const k=key(v,{cx,cy}),old=v._farmSet.has(cx+','+cy),m=current&&track(v,current,current._lifeTask);totals.completionCalls++;
  if(old){totals.duplicateCompletionCalls++;if(m)totals.bodyDuplicateCompletionCalls++;
   const first=firstClear.get(k),category=m&&m.concurrent&&first?.pid&&first.pid!==m.pid?'two-bodies':m&&first&&!first.pid&&m.startDay< S().world.day?'prior-day-task-after-headless':m?.alreadyAtAssignment?'already-at-assignment':'other';
   const e={day:S().world.day,tick,name:v.name,cx,cy,type,pid:current?.pid||null,category,first:first||null,task:m?{id:m.id,startDay:m.startDay,startBodyDay:m.startBodyDay,concurrent:m.concurrent,walkMin:m.walkMin,workMin:m.workMin,staleWalkMin:m.staleWalkMin,staleWorkMin:m.staleWorkMin}:null,call:new Error().stack};events.push(e);
   if(m){totals.completedDuplicateWalkMin+=m.walkMin;totals.completedDuplicateWorkMin+=m.workMin;m.completedDuplicate=true;}
  }else firstClear.set(k,{day:S().world.day,tick,pid:current?.pid||null,call:new Error().stack});
  if(m)m.completed=true;
 }
 function cancel(v,npc){const m=track(v,npc,npc._lifeTask);if(m){m.cancelled=true;totals.staleTasksCancelled++;cancellations.push({day:S().world.day,pid:npc.pid,name:v.name,cx:m.cx,cy:m.cy,walkMin:m.walkMin,workMin:m.workMin,staleWalkMin:m.staleWalkMin,staleWorkMin:m.staleWorkMin});}untrack(npc);}
 globalThis.__t1704Observe={step,complete,cancel};
 const compile=Module.prototype._compile;Module.prototype._compile=function(src,file){if(file===path.join(root,'server/villages.js')){
  const insert=(a,b)=>{if(src.split(a).length-1!==1)throw Error('T1704 observer unique site missing: '+a);src=src.replace(a,b);};
  insert('  const t = npc._lifeTask;\n  if (t) {','  const t = npc._lifeTask;\n  if (t) {\n    globalThis.__t1704Observe.step(vil,npc,now,t);');
  const head=src.includes('function _lifeLiveFarmTile(vil, cx, cy, type, actor) {')?'function _lifeLiveFarmTile(vil, cx, cy, type, actor) {':'function _lifeLiveFarmTile(vil, cx, cy, type) {';insert(head,head+'\n  globalThis.__t1704Observe.complete(vil,cx,cy,type);');
  if(src.includes('function _t1704DropClear(vil, npc) {'))insert('function _t1704DropClear(vil, npc) {','function _t1704DropClear(vil, npc) {\n  globalThis.__t1704Observe.cancel(vil,npc);');
  const r=compile.call(this,src,file);V=this.exports;const f=V.npcLifeTick;
  V.npcLifeTick=function(npc,now){const v=S().byDbId?.get(npc.simVillageId),before=npc._lifeTask,old=v&&track(v,npc,before),stale=v&&before?.k==='clear'&&v._farmSet?.has(before.cx+','+before.cy);current=npc;try{return f.call(this,npc,now);}finally{current=null;if(old&&stale&&npc._lifeTask!==before&&!old.completed&&!old.cancelled)totals.staleTasksCancelled++;if(v)track(v,npc,npc._lifeTask);}};
  const on=V.onGameTick;V.onGameTick=function(...a){tick++;for(const [pid,m]of byNpc){const p=S().deps?.players?.get(pid);if(!p||p._lifeTask!==m.task)untrack({pid});}return on.apply(this,a);};return r;
 }return compile.call(this,src,file);};
 const E=require(root+'/server/events'),mk=E.createLedger;
 E.createLedger=function(...a){const L=mk.apply(this,a),scan=L.scanDay;L.scanDay=function(w,d,...rest){const st=S();if(!stmt)stmt=st.db.db.prepare("SELECT village_id,cx,cy,type,id FROM village_buildings WHERE type IN ('farmland','dryfield') ORDER BY id");
  const rows=stmt.all(),groups=new Map(),globalGroups=new Map(),dry=new Map();for(const r of rows){const k=r.village_id+':'+r.cx+','+r.cy;let g=groups.get(k);if(!g)groups.set(k,g=[]);g.push(r);const p=r.cx+','+r.cy;let gg=globalGroups.get(p);if(!gg)globalGroups.set(p,gg=new Set());gg.add(r.village_id);if(r.type==='dryfield'&&(process.env.T1704_CLEAR_ONCE!=='1'||g.length===1)){let dd=dry.get(r.village_id);if(!dd)dry.set(r.village_id,dd=new Set());dd.add(p);}}
  const villages=w.villages.map(e=>{const v=st.villages.find(v=>v.econ===e);return{name:e.name,pop:v.pop,econ:e.npcs.length,roster:e.npcs.map(n=>n.id??n.pid).length,bodies:v.npcPids.length,dryN:v._dryN,drySet:v._drySet.size,physicalDry:dry.get(v.dbId)?.size||0};});
  const dup=[...groups].filter(([,g])=>g.length>1),wallNow=process.hrtime.bigint(),metrics={population:w.villages.reduce((n,e)=>n+e.npcs.length,0),starved:w.villages.reduce((n,e)=>n+(e._fdDeadTot||0),0),empty:w.villages.filter(e=>!e.npcs.length).length,farmCells:st.villages.reduce((n,v)=>n+(v._farmSet?.size||0),0),dryCells:st.villages.reduce((n,v)=>n+(v._drySet?.size||0),0),clearBodyMinutes:totals.walkMin+totals.workMin,duplicateCompletions:totals.duplicateCompletionCalls},timing={elapsedRealSec:Number(wallNow-wallStart)/1e9,dayRealSec:Number(wallNow-lastWall)/1e9,cpu:process.cpuUsage()};lastWall=wallNow;days.push({d,villages,metrics,timing,duplicateCoordinates:dup.map(([key,g])=>({key,rows:g.length,types:[...new Set(g.map(r=>r.type))],ids:g.map(r=>r.id)})),moreThanTwo:dup.filter(([,g])=>g.length>2).length,crossVillageCoordinates:[...globalGroups].filter(([,g])=>g.size>1).length});return scan.call(this,w,d,...rest);
 };return L;};
 process.on('exit',()=>{const serial=[...tasks.values()].map(({task,...m})=>m);fs.writeFileSync(process.env.T577_OUT+'.clear.json',JSON.stringify({sourceRoot:root,actualChildCap:process.env.VILLAGE_NPC_CAP??'unset',dayMs:S()?.dayMs,flag:process.env.T1704_CLEAR_ONCE??'unset',totals,events,cancellations,tasks:serial,days}));});
}
