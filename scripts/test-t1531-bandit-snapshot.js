#!/usr/bin/env node
// @regress unit
// @bait 1
'use strict';
const assert = require('assert'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),v8=require('v8');
process.env.T1517_WAR_SNAP = '1';
process.env.T1078_BANDIT_ALL = '1';
const F = require('./lib-war-snap-fixture'), Graph = require('../server/war-snapshot');
const B = require('../server/bandits'), V = require('../server/villages');
function check(name, fn) { fn(); console.log('✓ '+name); }
try { assert.strictEqual(typeof B.t1544Checkpoint, 'function', 'exact bandit owner snapshot API'); } catch(e) { console.error('✗ exact bandit owner snapshot API'); throw e; }
const dbFile = require.resolve('../server/zone-local-db'), prior = require.cache[dbFile];
const db = { getBanditState: () => ({ data: JSON.stringify({ seq: 17, denSeq: 4, dens: [{id:1,cx:300,cy:300}], gangs: [15,16].map(id => ({id,camp:{cx:id*10,cy:300},n:4,born:603,t1079:1})), stats:{} }), day:400 }), upsertBanditState(){} };
require.cache[dbFile] = { id: dbFile, filename: dbFile, loaded:true, exports:db };
let spawned = 0, camps = new Map();
const makeCamps = () => new Map([15,16].map(id => [id,{ gid:id, adopted:false, _s:'saved', fire:{id:'f'+id,data:{_camp1079:1}}, pile:{id:'p'+id,data:{_camp1079:1,_bandit:id,food:150,weapon:2}} }]));
const hostFor = f => ({...oldHost(),zoneId:'war-snap-fixture',world:f.world,villages:f.villages,seed:42,ta:{forestMult:()=>2,isBlocked:()=>false,isRock:()=>false},players:f.deps.players,npcs:f.deps.npcs,
  spawnNpc:o=>{spawned++;const p=f.deps.spawnNpc(o);p.name=o.name;return p;},broadcast:()=>{},getRoute:()=>null,
  cellsW:1024,cellsH:1024,warBuilding:b=>{for(const P of camps.values())for(const k of ['pile','fire'])if(P[k]&&P[k].id===b.id)return P[k];return null;},t1079Find:(camp,id)=>camps.get(id),t1079Flush:()=>{},bodySh:()=>123});
const oldHost = V.banditHost;
function sem(s) {
  const refs=new Map();let r=Graph.unpack(s,{types:['fight','context','path','detour'],resolve:k=>{if(!refs.has(k))refs.set(k,{external:k});return refs.get(k)},pid:k=>k,time:t=>t});
  const seen=new Map();const norm=o=>{if(o===undefined)return['undefined'];if(typeof o==='number'&&!Number.isFinite(o))return[String(o)];if(!o||typeof o!=='object')return o;if(seen.has(o))return['ref',seen.get(o)];seen.set(o,seen.size);if(o instanceof Map)return['map',[...o].map(([k,v])=>[norm(k),norm(v)])];if(o instanceof Set)return['set',[...o].map(norm)];if(o instanceof ArrayBuffer)return['buffer',Buffer.from(o).toString('base64')];if(ArrayBuffer.isView(o))return[o.constructor.name,o.byteOffset,o.length,norm(o.buffer)];if(Array.isArray(o))return o.map(norm);return Object.fromEntries(Object.keys(o).sort().filter(k=>!(o===r&&k==='at')).map(k=>[k,norm(o[k])]));};return norm(r);
}
try {
  if(process.argv[2]==='--cold') {
    const input=JSON.parse(fs.readFileSync(process.argv[3])),b=F.create(42,{saved:input});camps=makeCamps();V.banditHost=()=>hostFor(b);
    b.deps.moveSpeed=1;b.deps.players.clear();b.deps.npcs.clear();for(const v of b.villages)v.npcPids=[];
    b.at(()=>require('../server/war-snapshot-host').prepareBodies(input.snapshot,b.H.state));b.at(()=>b.H._warSnapRestore(input.snapshot));
    const n=spawned;B.init();assert(B.t1544Finish()&&B.t1544Ready());assert.strictEqual(spawned,n,'cold owner rebind spawns zero');
    assert.deepStrictEqual(sem(b.at(()=>b.H._warSnapPack())),v8.deserialize(fs.readFileSync(process.argv[3]+'.expected')),'fresh process movement graph exact');
    const R=B.t1544Checkpoint().state,walkers=[...b.H.state.bodyExits.values()];
    const proof={road:R.ROAD.length,roadBodies:R.ROAD.reduce((n,r)=>n+r.pids.length,0),walk:R.WALK.length,walkBodies:R.WALK.filter(r=>r.pid).length,sups:R.SUPS.length,supBodies:R.SUPS.reduce((n,r)=>n+r.pids.length,0),progress:walkers.filter(r=>r.prog>0).length,polylines:walkers.filter(r=>Array.isArray(r.pts)&&r.cum instanceof Float64Array).length,callbacks:{loot:typeof b.world.onBanditLoot,meet:typeof b.world.banditMeet},ownerReady:B.t1544Ready()};
    assert(proof.road&&proof.roadBodies&&proof.walkBodies&&proof.supBodies&&proof.progress&&proof.polylines);
    assert.strictEqual(proof.callbacks.loot,'function');assert.strictEqual(proof.callbacks.meet,'function');
    const before=walkers.reduce((n,r)=>n+r.prog,0);b.setNow(b.now()+1000/30);b.at(()=>b.H.tickBodyExits(b.now()));assert([...b.H.state.bodyExits.values()].reduce((n,r)=>n+r.prog,0)>before,'cold native walk continues from saved progress');
    if(process.env.T1531_MOTION_OUT)fs.writeFileSync(process.env.T1531_MOTION_OUT,JSON.stringify(proof,null,2)+'\n');console.log('PASS native cold ROAD/WALK/SUPS '+JSON.stringify(proof));process.exit(0);
  }
  const a=F.create(42);camps=makeCamps();V.banditHost=()=>hostFor(a);B.init();
  assert.strictEqual(spawned,8,'native bandit boot fixture exposed eight real bodies');
  for(const g of B.gangs())g.n=5; // Saved count exceeds current embodied count, as in historical 666.
  a.deps.moveSpeed=1;
  const moved=B.walkToVillage(a.villages[1],[a.villages[1].econ.npcs[0]],a.world.day,'unhappy',null,a.villages[0]);assert.strictEqual(moved,1);
  const road=B._t1391Probe.form(a.villages[0],3,a.world.day,'T1531 native movement fixture');assert(road,'native departing gang');
  for(const v of a.villages){v.econ._banditRisk=0.8;v.econ.counts={warrior:v.econ.npcs.length};}
  B._t1039Probe.daily(a.world.day);
  const moving=B.t1544Checkpoint().state;
  assert(moving.ROAD.length&&moving.ROAD[0].pids.length,'nonempty native ROAD with embodied people');
  assert(moving.WALK.length&&moving.WALK[0].pid,'nonempty native WALK with embodied person');
  assert(moving.SUPS&&moving.SUPS.length&&moving.SUPS[0].pids.length,'nonempty native SUPS with embodied people');
  a.mobilize();a.day();for(let n=0;n<100;n++){a.tick();a.at(()=>a.H.tickBodyExits(a.now()));}
  assert([...a.H.state.bodyExits.values()].some(r=>r.prog>0),'real native walking progress before checkpoint');

  const snapshot=a.at(()=>a.H._warSnapPack()), expected=sem(snapshot);
  assert.strictEqual(snapshot.complete,true);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'t1531-bandit-cold-'));
  try {const file=path.join(temp,'checkpoint.json');fs.writeFileSync(file,JSON.stringify({day:a.world.day,now:a.now(),econs:a.villages.map(v=>a.H.serializeEcon(v.econ)),snapshot}));fs.writeFileSync(file+'.expected',v8.serialize(expected));const r=cp.spawnSync(process.execPath,[__filename,'--cold',file],{env:process.env,encoding:'utf8',timeout:30000});assert.strictEqual(r.status,0,r.stderr);assert(r.stdout.includes('PASS native cold ROAD/WALK/SUPS'),'actual child cold boundary exposed');console.log(r.stdout.trim().split('\n').at(-1));}finally{fs.rmSync(temp,{recursive:true,force:true});}
  const source=B.t1544Checkpoint();assert.strictEqual([...source.map.values()].flat().length,8);
  const before=[...a.deps.players.keys()], count=before.length;
  const aIds=before.filter(id=>a.deps.players.get(id).simJob==='bandit');
  const b=F.create(42,{saved:{day:a.world.day,now:a.now(),econs:a.villages.map(v=>a.H.serializeEcon(v.econ))}});camps=makeCamps();V.banditHost=()=>hostFor(b);
  b.world.day=a.world.day;b.deps.moveSpeed=1;
  b.deps.players.clear();b.deps.npcs.clear();for(const v of b.villages)v.npcPids=[];
  b.at(()=>require('../server/war-snapshot-host').prepareBodies(snapshot,b.H.state));
  const out=b.at(()=>b.H._warSnapRestore(snapshot));
  assert.strictEqual(out.players,count);
  assert.deepStrictEqual([...b.deps.players.keys()],before,'full original PID and player order');
  assert.deepStrictEqual([...b.deps.npcs],[...a.deps.npcs],'full NPC order');
  const n=spawned;B.init();assert.strictEqual(spawned,n,'stamped boot waits without legacy remuster');
  assert.strictEqual(B.t1544Finish(),true);assert.strictEqual(spawned,n,'canonical rebind draws/spawns zero');
  assert.deepStrictEqual(sem(b.at(()=>b.H._warSnapPack())),expected,'entire extended graph equality, no field exclusions besides clock origin');
  assert.deepStrictEqual(B.t1039().bodies.flatMap(x=>x[1]),aIds);
  const g=B.gangs()[0],P=camps.get(g.id),priorFood=P.pile.data.food;g.food+=3;assert.strictEqual(P.pile.data.food,priorFood+3,'food accessor binds canonical pile');g.arms.weapon=7;assert.strictEqual(P.pile.data.weapon,7,'arms proxy binds canonical pile');
  B._t1039Probe.syncBodies(false);assert.strictEqual(spawned,n,'normal next body sync preserves eight, rather than filling saved count ten');
  b.war.WARS.length=0;b.H.state.warBodies.clear();
  assert.strictEqual(b.H._warSnapNeedsAtomic(),true,'bandit owner keeps the atomic checkpoint after war termination');
  const afterWar=b.at(()=>b.H._warSnapPack());assert(afterWar,'bandit bodies keep their stamp without active wars');
  assert.strictEqual(B.t1544NeedsCheckpoint(),true);
  const c=F.create(42,{saved:{day:b.world.day,now:b.now(),econs:b.villages.map(v=>b.H.serializeEcon(v.econ))}});c.deps.moveSpeed=1;camps=makeCamps();V.banditHost=()=>hostFor(c);
  c.deps.players.clear();c.deps.npcs.clear();for(const v of c.villages)v.npcPids=[];c.at(()=>require('../server/war-snapshot-host').prepareBodies(afterWar,c.H.state));
  c.at(()=>c.H._warSnapRestore(afterWar));const endSpawns=spawned;B.init();assert.strictEqual(B.t1544Finish(),true);assert.strictEqual(spawned,endSpawns);
  assert.deepStrictEqual(sem(c.at(()=>c.H._warSnapPack())),sem(afterWar),'war termination then save/restart retains the complete owner graph');
  const departing=B.gangs()[0];departing.n=0;c.at(()=>B._t1039Probe.daily(c.world.day));
  assert(B.t1544Checkpoint().state.t1079P.size>B.t1544Checkpoint().links.length,'native gang termination leaves a retained camp');
  const zero=c.at(()=>c.H._warSnapPack()),bn=zero.graph.nodes[zero.graph.nodes[zero.graph.root.r].v.find(([k])=>k==='t1544')[1].r];bn.v.find(([k])=>k==='dice')[1]=0;zero.sha256=require('crypto').createHash('sha256').update(JSON.stringify(zero.graph)).digest('hex');
  const d=F.create(42,{saved:{day:c.world.day,now:c.now(),econs:c.villages.map(v=>c.H.serializeEcon(v.econ))}});d.deps.moveSpeed=1;camps=makeCamps();V.banditHost=()=>hostFor(d);d.deps.players.clear();d.deps.npcs.clear();for(const v of d.villages)v.npcPids=[];
  d.at(()=>require('../server/war-snapshot-host').prepareBodies(zero,d.H.state));d.at(()=>d.H._warSnapRestore(zero));B.init();assert(B.t1544Finish());assert.strictEqual(B.t1544Checkpoint().dice,0,'zero RNG state restored without a draw or seed normalization');
  assert.deepStrictEqual(sem(d.at(()=>d.H._warSnapPack())),sem(zero),'disbanded camp and exact zero RNG checkpoint');
  for(const P of B.t1544Checkpoint().state.t1079P.values())assert.strictEqual(P.pile,[...camps.values()].find(C=>C.pile.id===P.pile.id).pile,'inactive camp still binds canonical world building');
  console.log('✓ T1531 eight bandit bodies, registry, whole graph, canonical pile/proxy, stamped boot and next sync');
  // 미끼 · 바꾼 자리: a writer omits one otherwise-valid non-village body.
  const bad=structuredClone(snapshot), nodes=bad.graph.nodes, root=nodes[bad.graph.root.r];
  const tr=root.v.find(([k])=>k==='t1544')[1], tn=nodes[tr.r], rr=tn.v.find(([k])=>k==='bodies')[1], records=nodes[rr.r];
  const ix=records.v.findIndex(([,ref])=>nodes[ref.r].v[0][1].startsWith('t1544:'));
  assert(ix>=0);records.v.splice(ix,1);records.l--;records.v.forEach((pair,i)=>pair[0]=String(i));bad.sha256=require('crypto').createHash('sha256').update(JSON.stringify(bad.graph)).digest('hex');
  check('미끼 · 바꾼 자리: omitted bandit body rejected by identity manifest',()=>assert.throws(()=>b.at(()=>b.H._warSnapRestore(bad)),/body identity manifest/,'missing bandit record bait must assert-red'));
  console.log('T1531 bandit snapshot 2/2 PASS');
} finally { V.banditHost=oldHost;if(prior)require.cache[dbFile]=prior;else delete require.cache[dbFile]; }
