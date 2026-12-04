'use strict';
if(!process.env.T1531_LONG_OUT||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
if(!require('worker_threads').isMainThread)return;
const fs=require('fs'),path=require('path'),Module=require('module'),crypto=require('crypto');
const C=globalThis.__t1531RealClock;if(!C)throw Error('T1531 real clock must precede virtual clock');
const out=process.env.T1531_LONG_OUT;fs.mkdirSync(out,{recursive:true});
const root=path.join(__dirname,'..'),G=require('../server/war-snapshot'),from=+(process.env.T1531_LONG_FROM||866),to=+(process.env.T1531_LONG_TO||872),target=+(process.env.T1531_LONG_DAYS||1460);
const write=(file,o)=>fs.writeFileSync(path.join(out,file),JSON.stringify(o));
const append=(file,o)=>fs.appendFileSync(path.join(out,file),JSON.stringify(o)+'\n');
const hash=x=>crypto.createHash('sha256').update(Buffer.isBuffer(x)?x:typeof x==='string'?x:JSON.stringify(x)).digest('hex');
function hashFile(file){const h=crypto.createHash('sha256'),fd=fs.openSync(file,'r'),b=Buffer.allocUnsafe(1<<20);try{let n;while((n=fs.readSync(fd,b,0,b.length,null)))h.update(b.subarray(0,n));return h.digest('hex');}finally{fs.closeSync(fd);}}
const secs=()=>Number(C.ns())/1e9;
let H=null,s=null,lastDay=-1,lastWall=secs(),lastCPU=C.cpu(),done=false,context=false,activeDay=-1,counts=null,currentWar=null,currentUnit=null,depth=0,seen=new Map(),generation=null,seenGen=null;
const identityAliases=new Map(),identityReverse=new Map();
function rememberIdentity(pid,p){if(!p||!p.isNpc||typeof p.playerId!=='string')return;const m=/^(npc_.+_[0-9]+)_([a-z0-9]{0,4})$/.exec(p.playerId);if(!m)return;const stable=m[1]+'_'+pid,known=identityAliases.get(p.playerId),raw=identityReverse.get(stable);if((known&&known!==stable)||(raw&&raw!==p.playerId))throw Error('NPC identity mapping is not bijective');if(!known){identityAliases.set(p.playerId,stable);identityReverse.set(stable,p.playerId);append('identity-history.jsonl',{pid,raw:p.playerId,canonical:stable});}}
const expected=new Map();if(process.env.T1531_LONG_BASELINE)for(const line of fs.readFileSync(process.env.T1531_LONG_BASELINE,'utf8').trim().split('\n')){if(line){const r=JSON.parse(line);expected.set(r.day,r);}}
function counter(day){return{day,holdEntries:0,targetEntries:0,standEntries:0,spiralEntries:0,candidates:0,predicateCalls:0,closed:0,identified:0,repeatedQuestions:0,identifiedStand:0,repeatedStandWork:0,gates:{}};}
function active(){return !!(s&&s.world.day>=from&&s.world.day<=to);}
function touch(){if(!active())return false;if(activeDay!==s.world.day){flush();activeDay=s.world.day;counts=counter(activeDay);seen.clear();seenGen=s._warRectCells;}return true;}
function flush(){if(counts){append('actual-work.jsonl',{...counts,gateCollection:process.env.WAR_SNAP_MATURE_OUT?'mature observer':'local',canonicalLogicalStand:globalThis.__t1531CanonicalStand?globalThis.__t1531CanonicalStand():null,fastMemo:H&&H._t1531Hold?{...H._t1531Hold.stats}:null});counts=null;}}
function bodies(){return [...s.warBodies.values()].map(b=>({id:b.w.id,born:b.w.born,age:s.world.day-b.w.born,phase:b.phase,op:b.w.op,atks:(b.pids||[]).length,defs:(b.defPids||[]).length,fight:b.fight?{state:b.fight.state,physical:b.fight.physical,t:b.fight.t,arrows:b.fight.ctx.arrows.length,ammo:{A:{arrows:b.fight.ctx.sides.A.arrows,stones:b.fight.ctx.sides.A.stones},B:{arrows:b.fight.ctx.sides.B.arrows,stones:b.fight.ctx.sides.B.stones}},advance:b.fight.adv,engaged:b.fight.engagedOnce,units:b.fight.ctx.units.map(u=>({pid:u.agent,side:u.side,type:u.type,x:u.x,y:u.y,hp:u.hp,mrl:u.mrl,ctl:u.ctl,st:u.st,clear:u._clear}))}:null}));}
function normalizedGraphHash(snapshot, identities){if(!snapshot)return null;const n=snapshot.graph.nodes[snapshot.graph.root.r],at=n.v.find(([k])=>k==='at');if(at)at[1]=0;function visit(o){if(!o||typeof o!=='object')return;for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&identities.has(v))o[k]=identities.get(v);else visit(v);}}visit(snapshot.graph);return hash(snapshot.graph);}
function normalizeIds(o,ids){if(typeof o==='string')return ids.get(o)||o;if(!o||typeof o!=='object')return o;if(Array.isArray(o))return o.map(x=>normalizeIds(x,ids));return Object.fromEntries(Object.entries(o).map(([k,v])=>[ids.get(k)||k,normalizeIds(v,ids)]));}

function fingerprint(){
 const ids=identityAliases,identity=[];for(const [pid,p] of s.deps.players){rememberIdentity(pid,p);if(ids.has(p.playerId))identity.push([pid,ids.get(p.playerId)]);}
 if(s.world.day===0||s.world.day%100===0)write('identity-'+s.world.day+'.json',{kind:'independent fresh-world suffix normalization only; cold comparisons retain raw IDs',count:ids.size,pairs:[...s.deps.players].filter(([,p])=>ids.has(p.playerId)).map(([pid,p])=>({pid,raw:p.playerId,canonical:ids.get(p.playerId)}))});
 const now=Date.now(),externals=new Map([[s.world,'world']]);for(const v of s.villages){externals.set(v,'v:'+v.dbId);externals.set(v.econ,'e:'+v.dbId);for(const n of v.econ.npcs||[])externals.set(n,'n:'+v.dbId+':'+n.id);}
 const data={at:now,actors:[...s.deps.players].map(([id,p])=>[id,p.x,p.y,p.hp,p.maxHp,p.vx,p.vy,p.isNpc,p.isDown,p.simJob,p._sh,p.inventory]),npcs:[...s.deps.npcs],caravans:s.world.caravans,warSeq:s.world._warSeq,warStats:s.world._warStats,tributes:s.world._warTributes,transit:s.world._capTransit,rng:s.econ.rngState(),next:s.deps.t1372Pid.get()};
 const w=G.pack(data,{external:externals,atom:(v,p,k)=>{if(typeof v==='number'&&v>1e12&&Math.abs(v-now)<3.2e10&&!(p===data&&k==='at'))return{t:v-now};}});
 const e=s.villages.map(v=>[v.dbId,normalizeIds(JSON.parse(H.serializeEcon(v.econ)),ids)]),snapshot=H._warSnapPack();
 if(process.env.T1531_LONG_DEBUG==='1'&&s.world.day===0&&snapshot)fs.writeFileSync(path.join(out,'actual-fingerprint-host-0.json.gz'),require('zlib').gzipSync(JSON.stringify(snapshot)));
 const parts={world:normalizedGraphHash(w,ids),econ:hash(e),completeHost:normalizedGraphHash(snapshot,ids),identity:hash(identity)};
 return{fp:hash(parts),parts,actors:s.deps.players.size,npcs:s.deps.npcs.size,rng:data.rng,next:data.next,warCount:s.war.WARS.length,ctx:[...s.warBodies.values()].filter(b=>b.fight&&b.fight.ctx).length};
}
function archive(tag){
 const start=secs(),usage=C.cpu();H._warSnapAtomicSave();
 const base=process.env.DB_PATH,pending=path.join(out,'pending',tag);fs.mkdirSync(pending,{recursive:true});
 const suffixes=['','-wal','-shm'],before={},after={},copies={};
 for(const x of suffixes)if(fs.existsSync(base+x))before['w.db'+x]=hashFile(base+x);
 for(const x of suffixes)if(fs.existsSync(base+x))fs.copyFileSync(base+x,path.join(pending,'w.db'+x));
 for(const x of suffixes)if(fs.existsSync(base+x))after['w.db'+x]=hashFile(base+x);
 for(const file of Object.keys(before))copies[file]=hashFile(path.join(pending,file));
 if(JSON.stringify(before)!==JSON.stringify(after)||JSON.stringify(before)!==JSON.stringify(copies))throw Error('checkpoint source changed during synchronous three-file copy');
 write(path.relative(out,path.join(pending,'phase.json')),{V:Date.now(),phase:global.__t745Phase?global.__t745Phase('T1531 checkpoint'):null});
 write(path.relative(out,path.join(pending,'manifest.json')),{day:s.world.day,tag,original:base,before,after,copies,actors:s.deps.players.size,npcs:s.deps.npcs.size,bodyScope:'T1517 complete owner data',bodies:bodies()});
 fs.writeFileSync(path.join(pending,'ready'),'ready\n');const cpu=C.cpu(usage);append('saves.jsonl',{tag,day:s.world.day,seconds:secs()-start,cpuSeconds:(cpu.user+cpu.system)/1e6,bytes:Object.keys(before).reduce((n,f)=>n+fs.statSync(path.join(pending,f)).size,0)});
}
function fail(error){if(done)return;done=true;write('invalid.json',{day:s&&s.world.day,error:error.stack||String(error)});process.kill(process.pid,'SIGTERM');}
function afterHost(){
 if(done||!s||!s.ready||s.tickJobs||s._t731||s.world.day<=lastDay)return;
 try{
  if(s.world.day>to&&activeDay>=0){flush();seen.clear();seenGen=null;currentUnit=null;activeDay=-1;}
  const day=s.world.day,start=secs(),cpu=C.cpu(lastCPU),f=fingerprint(),row={day,...f,cpuSeconds:(cpu.user+cpu.system)/1e6,wallSeconds:start-lastWall,rss:process.memoryUsage().rss,heap:process.memoryUsage().heapUsed};append('fingerprints.jsonl',row);
  const old=expected.get(day);if(old&&old.fp!==row.fp){write('divergence.json',{day,before:old,after:row});throw Error('OFF/ON daily fingerprint divergence at '+day);}
  if(day>=from&&day<=to)append('late-battles.jsonl',{day,bodies:bodies()});
  if(day>0&&day%100===0)archive('day-'+day);
  if(day===870&&f.ctx)archive('context-870');
  if(!context&&day>=from&&day<=to&&f.ctx){archive('context-'+day);context=true;write('context.json',{day,bodies:bodies()});}
  lastDay=day;
  if(day>=target){archive('final-'+day);done=true;write('complete.json',{day,context,actualDays:lastDay,world:s.world._warStats});process.kill(process.pid,'SIGTERM');}
  lastWall=secs();lastCPU=C.cpu();
 }catch(e){fail(e);}
}
const O=globalThis.__t1531Work={active,hold(){if(touch())counts.holdEntries++;},stand(fn,x,y){if(!touch())return fn(x,y);counts.standEntries++;if(currentUnit){const id=currentUnit.pid||currentUnit.agent;if(id!=null){counts.identifiedStand++;const key=currentWar+':'+id+':'+(Object.is(x,-0)?'-0':x)+','+(Object.is(y,-0)?'-0':y),old=seen.get(key)||0;if(old&2)counts.repeatedStandWork++;seen.set(key,old|2);}}depth++;try{return fn(x,y);}finally{depth--;}},probe(x,y,blocked){if(touch()&&depth){counts.predicateCalls++;if(blocked)counts.closed++;}},spiral(){if(depth&&touch())counts.spiralEntries++;},candidate(){if(depth&&touch())counts.candidates++;},target(g,u,x,y){if(!touch())return g.detour.target._t1531Body?g.detour.target(x,y,u):g.detour.target(x,y);counts.targetEntries++;if(seenGen!==s._warRectCells){seenGen=s._warRectCells;seen.clear();}const id=u.pid||u.agent;if(id!=null){counts.identified++;const key=currentWar+':'+id+':'+x+','+y;const old=seen.get(key)||0;if(old&1)counts.repeatedQuestions++;seen.set(key,old|1);}const old=currentUnit;currentUnit=u;try{return g.detour.target._t1531Body?g.detour.target(x,y,u):g.detour.target(x,y);}finally{currentUnit=old;}},war(w,fn,body,now,dtMs,C){const old=currentWar;currentWar=w.id;try{return fn(w,body,now,dtMs,C);}finally{currentWar=old;}}};
const compile=Module.prototype._compile;
function once(src,a,b){if(src.split(a).length!==2)throw Error('T1531 observer injection count '+a);return src.replace(a,b);}
Module.prototype._compile=function(src,file){
 if(file.endsWith('/server/war-live.js')){src=once(src,'function _muDefHold(g, atkCmd, cap) {','function _muDefHold(g, atkCmd, cap) { globalThis.__t1531Work.hold();');src=once(src,'const t = g.detour.target._t1531Body ? g.detour.target(tx, ty, u) : g.detour.target(tx, ty);','const t = globalThis.__t1531Work.active() ? globalThis.__t1531Work.target(g,u,tx,ty) : (g.detour.target._t1531Body ? g.detour.target(tx,ty,u) : g.detour.target(tx,ty));');}
 if(file.endsWith('/server/villages.js')){src=once(src,'function _warStandNear(cx, cy) {','function _t1531StandOriginal(cx, cy) {');src=once(src,'function _warTickOne(w, body, now, dtMs, C) {','function _t1531OneOriginal(w, body, now, dtMs, C) {');src=once(src,'(x, y) => _warBlockedCell(x / SZ, y / SZ)','(globalThis.__t1531Work.active() ? ((x,y)=>{const r=_warBlockedCell(x/SZ,y/SZ);globalThis.__t1531Work.probe(x/SZ,y/SZ,r);return r;}) : ((x,y)=>_warBlockedCell(x/SZ,y/SZ)))');src+='\nglobalThis.__t1531CanonicalStand=()=>({hit:_t1349Stand.hit,miss:_t1349Stand.miss,size:_t1349Stand.m.size});\nfunction _warStandNear(cx,cy){if(!globalThis.__t1531Work.active())return _t1531StandOriginal(cx,cy);return globalThis.__t1531Work.stand(_t1531StandOriginal,cx,cy);}\nfunction _warTickOne(w,body,now,dtMs,C){return globalThis.__t1531Work.war(w,_t1531OneOriginal,body,now,dtMs,C);}\n';}
 if(file.endsWith('/server/zone.js')){src=once(src,'function _standCellNear(x0, y0, blocked) {','function _standCellNear(x0, y0, blocked) {const _t1531Measure=globalThis.__t1531Work.active();if(_t1531Measure)globalThis.__t1531Work.spiral();');src=once(src,'      if (!(fast ? fast.blocked(B, x, y) : B(x, y)))','      if(_t1531Measure)globalThis.__t1531Work.candidate();\n      if (!(fast ? fast.blocked(B, x, y) : B(x, y)))');}
 return compile.call(this,src,file);
};
const load=Module._load;let hooked=false;
Module._load=function(request,parent,isMain){const value=load.apply(this,arguments);let file;try{file=Module._resolveFilename(request,parent);}catch(_){return value;}if(file===path.join(root,'server/villages.js')&&!hooked&&value.init){hooked=true;const init=value.init;value.init=function(...args){const spawn=args[0].spawnNpc;args[0].spawnNpc=function(...xs){const p=spawn.apply(this,xs);if(p)rememberIdentity(p.pid,p);return p;};const r=init.apply(this,args);H=value.__p3Bind({});s=H.state;if(s.ready){H._warSnapObserve((kind,f,detail)=>{if(touch())counts.gates[kind]=(counts.gates[kind]||0)+1;});write('boot.json',{day:s.world.day,pid:process.pid,seed:s.world.seed,realClock:true,flags:{T1517:process.env.T1517_WAR_SNAP,T1531:process.env.T1531_HOLD_FAST,T1445:process.env.T1445_BOOT_BOUND}});}return r;};const tick=value.onGameTick;value.onGameTick=function(...args){const r=tick.apply(this,args);afterHost();return r;};}return value;};
process.on('exit',()=>{flush();if(s)write('exit.json',{day:s.world.day,lastCompleted:lastDay,done,context,memory:process.memoryUsage(),cpu:C.cpu()});});
