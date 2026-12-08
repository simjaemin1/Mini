#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const assert=require('assert'),path=require('path'),Module=require('module'),cp=require('child_process');
process.on('uncaughtException',e=>{console.error('✗ clear-once: '+e.stack);process.exit(1);});
const vfile=path.resolve(__dirname,'../server/villages.js'),dfile=path.resolve(__dirname,'../server/zone-local-db.js');
let sites=0;
const baits={
 retire:[vfile,'if (T1704_CLEAR_ONCE) _t1704RetireCell(vil, cx, cy, actor);','if (false) _t1704RetireCell(vil, cx, cy, actor);'],
 insert:[dfile,'if (old) return old.id;','if (false) return old.id;']
};
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,file){
 const b=baits[process.env.T1704_BAIT];
 if(b&&file===b[0]){assert.strictEqual(src.split(b[1]).length-1,1,'바꾼 자리 1곳');sites++;process.stderr.write('T1704_BAIT_SITE=1\n');src=src.replace(b[1],b[2]);}
 if(file===vfile)src+='\nmodule.exports.__t1704={plant:_lifeLiveFarmTile,restore:typeof _t1704RestoreClear==="function"?_t1704RestoreClear:null};\n';
 return compile.call(this,src,file);
};
function testCase(){
 const on=process.env.T1704_CLEAR_ONCE==='1',H=require('./test-t1587-midday-resume'),M=H.loadV(null,null),T=H.world(M),v=T.vils[0];
 const touched=[];T.deps.t1322Touch=npc=>{assert(npc._lifeTask,'wake precedes task mutation');touched.push(npc.pid);};
 const rows=[],target=(pid,cx=2127)=>({pid,x:5,y:7,targetX:cx*32+16,targetY:2102*32+16,_workT:12,_lifeTask:{k:'clear',cx,cy:2102,px:cx*32+16,py:2102*32+16,prog:5}});
 const a=target('a'),b=target('b'),other=target('other',2128);T.players.set('a',a);T.players.set('b',b);T.players.set('other',other);
 Object.assign(v,{npcPids:['a','b','other'],_farmSet:new Set(),_drySet:new Set(),_potSet:new Set(['2127,2102']),_claim:new Set(['2127,2102','2128,2102']),_clearCrew:3,_farmN:0,_dryN:0});
 T.H.state.db={insertVillageBuilding:r=>(rows.push({...r}),rows.length),getVillageFarmCell:(id,x,y)=>rows.find(r=>r.cx===x&&r.cy===y),eachVillageCell:(id,kind,fn)=>{for(const r of rows)fn(r.cx,r.cy,r.type);}};
 H.quiet(()=>M.V.__t1704.plant(v,2127,2102,'dryfield'));
 assert.strictEqual(a._lifeTask===null,on,'ledger completion retires the walking body before arrival');
 assert.strictEqual(b._lifeTask===null,on,'all other bodies at that cell retire');
 assert.strictEqual(touched.length,on?2:0,'cancelled bodies wake deferred movement before writes');
 assert(other._lifeTask,'unrelated cell keeps its task');
 assert.strictEqual(v._clearCrew,on?1:3,'release exactly the cancelled crews');
 assert.strictEqual(v._claim.has('2127,2102'),!on);
 if(on){assert.strictEqual(a.targetX,a.x);assert.strictEqual(a.targetY,a.y);assert.strictEqual(a._workT,null);}
 H.quiet(()=>M.V.__t1704.plant(v,2127,2102,'farmland'));
 assert.strictEqual(rows.length,on?1:2,'late completion writes only one farm row');
 assert.strictEqual(v._mCl,on?1:2,'one cell receives one completion counter');
 if(on){
  const task=other._lifeTask;H.quiet(()=>M.V.__t1704.plant(v,2128,2102,'dryfield',other));
  assert.strictEqual(other._lifeTask,task,'completing actor retains native cleanup ownership');assert.strictEqual(v._clearCrew,1);
  const stale=target('stale');stale.targetX=900;stale.targetY=901;v.npcPids.push('stale');T.players.set('stale',stale);v._clearCrew++;
  const farm=v._farmSet,dry=v._drySet;v._drySet.add('999,999');v._farmN=9;
  H.quiet(()=>M.V.__t1704.restore(v));
  assert.strictEqual(stale._lifeTask,null,'legacy restored stale task is retired');assert.strictEqual(stale.targetX,900,'unrelated movement target remains');
  assert.strictEqual(v._farmSet,farm);assert.strictEqual(v._drySet,dry);assert(!dry.has('999,999'),'legacy set agrees with read projection');assert.strictEqual(v._farmN,0,'legacy inflated paddy count follows distinct rows');
 }
 // Real SQLite: preserve old duplicates physically; project only farm rows on read.
 process.env.DB_PATH=':memory:';process.env.ZONE_ID='t1704';
 const D=H.quiet(()=>require(dfile)),ins=(vid,type,x,y)=>D.insertVillageBuilding({village_id:vid,type,cx:x,cy:y});
 const vid=Number(D.insertVillage({zone:'t1704',name:'one',cx:0,cy:0,population:1}));
 const row=ins(vid,'dryfield',10,20),same=ins(vid,'dryfield',10,20);
 assert.strictEqual(row===same,on,'database insertion is idempotent for farm coordinates');
 const rawIns=D.db.prepare('INSERT INTO village_buildings (village_id,type,cx,cy,floors,data,created_at) VALUES (?,?,?,?,0,NULL,0)');
 rawIns.run(vid,'farmland',10,20);rawIns.run(vid,'dryfield',10,20);rawIns.run(vid,'yard',10,20);rawIns.run(vid,'yard',10,20);
 const vid2=Number(D.insertVillage({zone:'t1704',name:'two',cx:0,cy:0,population:1}));ins(vid2,'farmland',10,20);
 const raw=()=>D.db.prepare('SELECT * FROM village_buildings ORDER BY id').all(),before=JSON.stringify(raw());
 const farms=[];D.eachVillageCell(vid,'farm',(...r)=>farms.push(r));
 assert.strictEqual(farms.length,on?1:4,'legacy duplicate rows read as one coordinate');assert.strictEqual(farms[0][2],'dryfield','earliest row owns mixed legacy cell type');
 const all=D.getVillageBuildings(vid),rect=D.getVillageFarmInCellRect(0,30,0,30),otherRows=[];D.eachVillageCell(vid,'other',(...r)=>otherRows.push(r));
 assert.strictEqual(all.length,on?3:6);assert.strictEqual(rect.length,on?4:7,'other village and non-farm rows survive projection');assert.strictEqual(otherRows.length,on?3:6);
 assert.strictEqual(JSON.stringify(raw()),before,'reading never deletes or rewrites legacy rows');
 D.db.close();if(process.env.T1704_BAIT)assert.strictEqual(sites,1);
 console.log('CASE_RESULT='+JSON.stringify({rows,crew:v._clearCrew,fields:[...v._farmSet],dry:[...v._drySet],raw:JSON.parse(before)}));
}
if(process.env.T1704_CASE){testCase();}else{
 function run(flag,bait){const env={...process.env,T1704_CASE:'1'};if(flag==null)delete env.T1704_CLEAR_ONCE;else env.T1704_CLEAR_ONCE=flag;if(bait)env.T1704_BAIT=bait;else delete env.T1704_BAIT;return cp.spawnSync(process.execPath,[__filename],{env,encoding:'utf8'});}
 const on=run('1');assert.strictEqual(on.status,0,on.stderr);console.log('✓ native ledger/body completion, crew ownership, legacy restore and SQLite projection');
 const off=run('0'),unset=run(null);assert.strictEqual(off.status,0,off.stderr);assert.strictEqual(unset.status,0,unset.stderr);
 // created_at is a wall timestamp; ignore it when comparing two independent fixture DBs.
 const result=r=>JSON.parse(r.stdout.split('CASE_RESULT=')[1]);const clean=r=>{const x=result(r);x.raw.forEach(row=>delete row.created_at);return x;};
 assert.deepStrictEqual(clean(off),clean(unset));console.log('✓ default OFF equals explicit OFF and retains duplicate behavior');
 function red(name,expected){const r=run('1',name);return r.status===1&&/AssertionError/.test(r.stderr)&&r.stderr.includes(expected)&&(r.stderr.match(/T1704_BAIT_SITE=1/g)||[]).length===1&&!/TypeError|ReferenceError|SyntaxError/.test(r.stderr);}
 assert(red('retire','ledger completion retires'),'미끼 retire — 바꾼 자리 1곳, intended assertion red');
 assert(red('insert','database insertion is idempotent'),'미끼 insert — 바꾼 자리 1곳, intended assertion red');
 console.log('✓ both single-site baits fail the intended assertions');
}
