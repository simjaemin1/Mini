#!/usr/bin/env node
// @regress
// @bait 2
// T1608: production _t765Join can append an older pid to a destination roster.
// Real serializeEcon -> boot Stage2 -> _t747Restore, no NPC cap env.
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // reads the zone source; never join an unrelated central
const path=require('path'), Module=require('module');
const H=require('./test-t1587-midday-resume');
const VIL=path.join(__dirname,'../server/villages.js');
let active=null,hits=0;
const original=Module.prototype._compile;
const mutations={
  index:["if (x.vil.npcPids.length >= cap(x.vil))", "if (x.vil.npcPids.length !== x.i || x.vil.npcPids.length >= cap(x.vil))"],
  order:["vil.npcPids.splice(0, vil.npcPids.length, ...B.rows.map((r) => r.$p));", "void 0; /* bait: leave global pid order in local roster */"]
};
Module.prototype._compile=function(s,f){
 if(f===VIL && active){const [a,b]=mutations[active],n=s.split(a).length-1;if(n!==1)throw Error('bait site count '+n);hits+=n;s=s.replace(a,b);}
 return original.call(this,s,f);
};
const J=x=>JSON.stringify(x);
function cycle(source,bait,options={}){
 const treeBefore=J(source.vils.map(v=>v._t325Trees));
 source.H.state._t1340Shut=true;
 let saved=source.vils.map(v=>source.H.serializeEcon(v.econ));
 if(options.noAlias)saved=saved.map(s=>{const e=JSON.parse(s);delete e._t740Side.t325ListAlias;return J(e);});
 source.H.state._t1340Shut=false;
 active=bait;hits=0;
 const M=H.loadV(null,null);active=null;
 const econs=saved.map(s=>M.V.__p3Bind({}).restoreEcon(s,M.econ));
 const target=H.world(M,econs);
 const diceBefore=J(M.econ.rngState());
 H.quiet(()=>M.V.__h1587.boot());
 H.quiet(()=>M.V.__labProbe._t740Probe.restore());
 H.quiet(()=>M.V.__h1587.restore());
 M.V.__h1587.seedBoot();
 return {target,hits,M,noDraw:diceBefore===J(M.econ.rngState()),sourceUnchanged:treeBefore===J(source.vils.map(v=>v._t325Trees))};
}
function fixture(shared=true){
 const M=H.loadV(null,null),T=H.world(M);
 for(const v of T.vils)for(const n of v.econ.npcs)T.H.spawnOneNpc(v);
 // Actual arrival door, not a hand-written out-of-order roster.
 const from=T.vils[0],to=T.vils[1],pid=from.npcPids.shift(),person=from.econ.npcs.shift();
 to.econ.npcs.push(person);T.H.state.bodyExits.set(pid,{pid,t765:1});
 if(!T.H._t765Join(pid,to,person))throw Error('arrival premise failed');
 M.V.__h1587.seedBoot();
 for(const p of T.players.values())p._hd=Number(p.pid.slice(1))+17;
 for(const v of T.vils){const trees=[{cx:10,cy:20,n:3}];v._jobSites={day:400,t325Trees:trees};v._t325Trees={day:400,list:shared?trees:trees.map(t=>({...t}))};}
 for(const v of T.vils)v._t724R={day:399,ids:v.npcPids.slice(0,2)};
 for(const p of T.players.values())p.inventory={barley:Number(p.pid.slice(1))+1};
 T.M=M;return T;
}
function signature(T){return T.vils.map(v=>v.npcPids.map(pid=>[pid,T.players.get(pid)?.inventory]));}
function checks(bait){
 const a=fixture(),before=signature(a),r=cycle(a,bait),b=r.target;
 const pass=[['roster',J(H.pidsOf(a))===J(H.pidsOf(b))],['bodyCargo',J(before)===J(signature(b))]];
 if(!bait){
  const c=cycle(b,null).target;
  pass.push(['twice',J(before)===J(signature(c))]);
  for(const T of [a,b,c])for(const v of T.vils)T.H.syncVillagePop(v,2);
  pass.push(['nextDay',J(signature(a))===J(signature(b))&&J(signature(a))===J(signature(c))]);
  pass.push(['bootPop',b.vils.every(v=>v.pop===v.econ.npcs.length)]);
  pass.push(['mapOrder',J([...a.players.keys()])===J([...b.players.keys()])]);
  const diceSig=T=>[...T.players.values()].map(p=>[p.pid,p._sh,p._hd]);
  pass.push(['savedSeedState',r.noDraw&&J(diceSig(a))===J(diceSig(b))]);
  pass.push(['teamCache',J(a.vils.map(v=>v._t724R))===J(b.vils.map(v=>v._t724R))]);
  pass.push(['treeAlias',r.sourceUnchanged&&b.vils.every(v=>v._jobSites.t325Trees===v._t325Trees.list)&&c.vils.every(v=>v._jobSites.t325Trees===v._t325Trees.list)]);
  const bv=b.vils[0],av=a.vils[0],n=bv._t325Trees.list[0].n;
  bv._jobSites.t325Trees.push({cx:30,cy:40,n:7});const push=bv._t325Trees.list.length===2;
  bv._t325Trees.list.splice(1,1);const splice=bv._jobSites.t325Trees.length===1;
  bv._t325Trees.list[0].n=n+1;const elem=bv._jobSites.t325Trees[0].n===n+1;bv._t325Trees.list[0].n=n;
  pass.push(['treeAliasPropagation',push&&splice&&elem&&av._t325Trees.list[0].n===n&&bv._t325Trees.list!==av._t325Trees.list]);

  // Actual public frame door and its early-return contract: recount also runs
  // when shutdown has frozen the simulation. It never advances the world.
  const day=b.H.state.world.day;
  b.H.state._t1340Done=true;
  for(const v of b.vils){v.pop=-1;v._drySet=new Set(['1,2','2,3']);v._dryN=99;}
  r.M.V.onGameTick(1234);
  pass.push(['frameDerived',b.H.state.world.day===day&&b.vils.every(v=>v.pop===v.econ.npcs.length&&v._dryN===2)]);

 }
 return {pass,hits:r.hits};
}
function aliasLegacyChecks(){
 const unshared=cycle(fixture(false),null).target;
 const legacy=cycle(fixture(),null,{noAlias:true}).target;
 const normal=fixture(),P=normal.M.V.__labProbe._t740Probe,ordinary=P.pack(normal.vils[0]);
 const partial=fixture(false),PV=partial.M.V.__labProbe._t740Probe;partial.vils[0].econ._t740Side={t325ListAlias:true};H.quiet(()=>PV.restore());
 return [['treeDistinct',unshared.vils.every(v=>v._jobSites.t325Trees!==v._t325Trees.list)],['treeOldMissing',legacy.vils.every(v=>v._jobSites.t325Trees!==v._t325Trees.list&&J(v._jobSites.t325Trees)===J(v._t325Trees.list))],['treeExactContextOnly',ordinary.t325ListAlias===undefined&&partial.vils[0]._jobSites.t325Trees!==partial.vils[0]._t325Trees.list]];
}
function siteChecks(){
 const {DatabaseSync}=require('node:sqlite'),{wipeNpcBuildings}=require('../server/village-site-rows');
 const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE buildings(id INTEGER PRIMARY KEY,type TEXT,owner_id TEXT,x REAL,y REAL,data TEXT);CREATE TABLE villages(id INTEGER PRIMARY KEY,econ_state TEXT);CREATE TABLE village_buildings(village_id INTEGER,type TEXT,cx REAL,cy REAL)');
 const add=(id,vid,cx,cy,type='hut_site',owner='npc_simvil_'+vid)=>db.prepare('INSERT INTO buildings VALUES(?,?,?,?,?,?)').run(id,type,owner,(cx-2.5)*32,(cy-3.5)*32,JSON.stringify({stage:2}));
 for(let i=1;i<=7;i++){
  const site=i===3||i===6?{}:{_t740Side:{site:{cx:20,cy:30,stage:2,bo:i===1?42:70+i}}};
  db.prepare('INSERT INTO villages VALUES(?,?)').run(i,J(site));
  if(i!==2)db.prepare('INSERT INTO village_buildings VALUES(?,?,?,?)').run(i,'housesite',20,30);
 }
 add(10,1,20,30);add(42,1,20,30);add(72,2,20,30);add(99,3,20,30);
 add(74,4,21,30);add(75,5,20,30,'hut_site','human');add(103,6,20,30);add(104,6,20,30);add(105,7,20,30);
 add(106,1,20,30,'wall');add(107,1,20,30,'wall','human');
 wipeNpcBuildings(db);
 const ids=db.prepare('SELECT id FROM buildings ORDER BY id').all().map(r=>r.id);
 const L=[['siteRows',J(ids)===J([42,75,99,103,107])]];
 const M=H.loadV(null,null),P=M.V.__labProbe._t740Probe;
 let made=0;
 const deps={broadcast:()=>{},adoptBuildRow:(type,x,y,pred)=>{
  const rows=db.prepare('SELECT * FROM buildings WHERE type=? AND x=? AND y=? ORDER BY id').all(type,x,y);
  const r=rows.find(r=>pred(JSON.parse(r.data),r));return r?{id:'b'+r.id,dbId:r.id,type:r.type,data:JSON.parse(r.data),x:r.x,y:r.y}:null;
 },liveBuildRow:(type,x,y,data)=>{made++;return {id:'b1000',dbId:1000,type,data,x,y};}};
 const vs=[1,2,3].map(i=>({dbId:i,name:'v'+i,econ:{npcs:[],_t740Side:{site:{cx:20,cy:30,stage:2,...(i===1?{bo:42}:{})}}},npcPids:[],_pendSite:i===2?null:{cx:20,cy:30},_site:null}));
 M.V.__p3Bind({db:{updateBuildingData:()=>{}}});
 P.setup({villages:vs,byDbId:new Map(vs.map(v=>[v.dbId,v])),byEcon:new Map(vs.map(v=>[v.econ,v])),clientPayload:[],deps});
 H.quiet(()=>P.restore());
 L.push(['siteAdopt',made===0&&vs[0]._site.bo.dbId===42&&vs[0]._site.bo.id==='b42'&&vs[2]._site.bo.dbId===99]);
 L.push(['siteDeleted',vs[1]._site===null]);
 L.push(['siteRefSaved',P.pack(vs[0]).site.bo===42]);
 db.prepare('INSERT INTO villages VALUES(?,?)').run(8,'{}');db.prepare('INSERT INTO village_buildings VALUES(?,?,?,?)').run(8,'housesite',20,30);
 db.prepare('INSERT INTO buildings VALUES(?,?,?,?,?,?)').run(2010,'hut_site','npc_simvil_8',(20-2.5)*32,(30-3.5)*32,J({stage:2,floor:1}));
 const removed=[],memory=new Map([['b42',vs[0]._site.bo],['b99',vs[2]._site.bo],['b2000',{id:'b2000'}]]),chunks=new Set([42,99,2000]);
 const boot=require('../server/village-site-rows').beginNpcRebuild({db,insertBuilding:()=>{throw Error('unexpected generator call');}},id=>{removed.push(id);memory.delete('b'+id);chunks.delete(id);});
 db.prepare('UPDATE village_buildings SET cx=22 WHERE village_id=1').run();db.prepare('DELETE FROM village_buildings WHERE village_id=3').run();
 db.prepare('INSERT INTO buildings VALUES(?,?,?,?,?,?)').run(2000,'hut_site','npc_simvil_1',(22-2.5)*32,(30-3.5)*32,J({stage:2,floor:0}));
 db.prepare('INSERT INTO buildings VALUES(?,?,?,?,?,?)').run(2020,'wall','npc_simvil_1',10,10,J({side:'N',floor:0}));
 const stat=boot.finish(),exists=id=>!!db.prepare('SELECT id FROM buildings WHERE id=?').get(id);
 L.push(['siteBootMigration',!exists(42)&&!exists(99)&&J(removed)===J([42,99])&&!memory.has('b42')&&!memory.has('b99')&&!chunks.has(42)&&!chunks.has(99)]);
 L.push(['siteNewAndValid',exists(2000)&&exists(2020)&&exists(103)&&exists(75)&&exists(107)&&memory.has('b2000')&&chunks.has(2000)]);
 L.push(['siteFloor',!exists(2010)]);
 db.close();return L;
}

function rebuildChecks(){
 const file=path.join(__dirname,'../server/zone-local-db.js');
 const old=process.env.DB_PATH;process.env.DB_PATH=':memory:';delete require.cache[require.resolve(file)];
 let db;try{db=require(file);}finally{if(old==null)delete process.env.DB_PATH;else process.env.DB_PATH=old;}
 const B=(side,floor,x=32,owner='npc_simvil_1',hp=7)=>({type:'wall',owner_id:owner,owner_name:'v',x,y:64,data:J({side,floor,hut:[0,0,4,4],hp})});
 const a=db.insertBuilding(B('N',0)),b=db.insertBuilding(B('E',0)),c=db.insertBuilding(B('N',1)),player=db.insertBuilding(B('N',0,32,'human')),orphan=db.insertBuilding(B('N',0,320));
 const seq=()=>db.db.prepare("SELECT seq FROM sqlite_sequence WHERE name='buildings'").get().seq;
 const publicId=db.insertBuilding({type:'chest',owner_id:'public',owner_name:'public',x:96,y:96,data:J({wood:7,floor:0})});
 const other=db.insertBuilding({type:'chest',owner_id:'human',owner_name:'human',x:96,y:96,data:J({wood:9,floor:0})});
 const before=seq(),{beginNpcRebuild}=require('../server/village-site-rows'),boot=beginNpcRebuild(db);
 const rb=db.insertBuilding(B('E',0)),ra=db.insertBuilding(B('N',0,32,'npc_simvil_1',100)),rc=db.insertBuilding(B('N',1));
 const sameSeq=seq()===before;
 const fresh=db.insertBuilding(B('N',2));
 db.db.prepare("DELETE FROM buildings WHERE type='chest' AND owner_id='public'").run();
 const resetId=db.insertBuilding({type:'chest',owner_id:'public',owner_name:'public',x:96,y:96,data:J({wood:50,floor:0})});
 const stat=boot.finish();
 const live=db.insertBuilding(B('N',0,320));
 const row=db.db.prepare('SELECT data FROM buildings WHERE id=?').get(ra);
 const L=[['rebuildIdentity',rb===b&&ra===a&&rc===c&&sameSeq],['rebuildData',JSON.parse(row.data).hp===100],['rebuildFresh',fresh===before+1&&live===before+2&&live!==orphan],['rebuildPlayer',!!db.db.prepare('SELECT id FROM buildings WHERE id=?').get(player)],['rebuildPublic',resetId===publicId&&JSON.parse(db.db.prepare('SELECT data FROM buildings WHERE id=?').get(resetId).data).wood===50&&!!db.db.prepare('SELECT id FROM buildings WHERE id=?').get(other)],['rebuildCleared',stat.reused===4&&stat.fresh===1&&stat.unused===1]];
 db.db.close();return L;
}

function shelterPhaseChecks(){
 const fs=require('fs'),vm=require('vm'),z=fs.readFileSync(path.join(__dirname,'../server/zone.js'),'utf8');
 const a=z.indexOf('const SHELTER_BACKFILL_MS ='),b=z.indexOf('if (!T969_SHELTER_DAY) setTimeout',a);if(a<0||b<0)throw Error('production shelter fragment');
 function boot(saved){let binding=null,currentDay=0,calls=0,shelter=false;const vil={econ:{}};
  const S={t742Bind:(name,get,set)=>{if(name!=='zone.t1608Shelter')throw Error('wrong key');binding={get,set};if(saved!==undefined)set(saved);},clientVillages:()=>[{id:1}],villageByDbId:()=>vil,hasShelter:()=>shelter,ensureShelter:()=>{calls++;if(currentDay<61)return {ok:false};shelter=true;return {ok:true};}};
  const C={ZONE_ID:'h1587',SimVillages:S,Onboarding:{arrivalOf:()=>({cx:1,cy:2})},WORLD:{dayLengthMs:250},process:{env:{VILLAGE_DAY_MS:'250'}},console:{log:()=>{},warn:()=>{}},module:{exports:{}}};
  vm.runInNewContext(z.slice(a,b)+`;module.exports={run:_t969ShelterDay,phase:()=>({next:_t969Sh.next,tries:_shBackfillTries})};`,C);
  return {phase:C.module.exports.phase,run:d=>{currentDay=d;C.module.exports.run(d);},get:()=>binding.get(),set:v=>binding.set(v),calls:()=>calls};
 }
 const warm=boot();warm.run(60);const saved=warm.get(),mut=warm.get();mut.next=999;
 const cold=boot(saved);warm.run(61);cold.run(61);
 const same=J(warm.phase())===J(cold.phase())&&cold.calls()===0&&saved.next===300&&saved.tries===1;
 warm.run(300);cold.run(300);const after=J(warm.phase())===J(cold.phase())&&cold.phase().next===-1;
 const invalid=[null,{}, {next:200,tries:-1},{next:Infinity,tries:1},{next:300,tries:1.5},{next:-2,tries:1}];
 const guard=boot({next:300,tries:1});for(const v of invalid)guard.set(v);const atomic=J(guard.phase())===J({next:300,tries:1});
 const initial=boot();const missing=J(initial.phase())===J({next:null,tries:0});initial.set({next:null,tries:0});initial.run(60);
 return [['shelterPhase',same&&after&&warm.phase().tries===2],['shelterGetter',saved.next===300&&warm.phase().next===-1],['shelterInvalidAtomic',atomic],['shelterOldMissing',missing&&initial.phase().next===300&&initial.phase().tries===1]];
}

let pass=0,fail=0;const ok=(x,m)=>{x?pass++:fail++;console.log(`${x?'✓':'✗'} ${m}`);};
console.log('=== T1587/T1608 nocap: local roster order, pid, body and cargo ===');
try{for(const [k,v]of checks(null).pass)ok(v,k);}catch(e){ok(false,String(e.stack));}
try{for(const [k,v]of aliasLegacyChecks())ok(v,k);}catch(e){ok(false,String(e.stack));}
try{for(const [k,v]of siteChecks())ok(v,k);}catch(e){ok(false,String(e.stack));}
try{for(const [k,v]of rebuildChecks())ok(v,k);}catch(e){ok(false,String(e.stack));}
function baitResult(bait){
 try{const r=checks(bait),red=r.pass.filter(x=>!x[1]).map(x=>x[0]);return {ok:r.hits===1&&J(red)===J(['roster','bodyCargo']),detail:`${bait}: ${red}`};}
 catch(e){return {ok:false,detail:`${bait}: runtime failure ${e.message}`};}
}
try{for(const [k,v]of shelterPhaseChecks())ok(v,k);}catch(e){ok(false,String(e.stack));}
const baitIndex=baitResult('index');
ok(baitIndex.ok,`미끼 index — 바꾼 자리 1곳; 명부/짐만 빨강 (${baitIndex.detail})`);
const baitOrder=baitResult('order');
ok(baitOrder.ok,`미끼 order — 바꾼 자리 1곳; 명부/짐만 빨강 (${baitOrder.detail})`);
console.log(`=== ${pass}/${pass+fail} ===`);process.exitCode=fail?1:0;
