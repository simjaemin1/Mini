#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if(require.main===module)require('./lib-port').noCentral();
const assert=require('assert'),path=require('path'),Module=require('module'),cp=require('child_process');
const file=path.resolve(__dirname,'../server/villages.js');
const mutations={sync:['Math.min(_t1608Recount(vil), _t1041W','Math.min(vil.econ.npcs.length, _t1041W'],quality:['pop: e.npcs ? e.npcs.length : null,',"pop: typeof e.pop === 'number' ? e.pop : e.npcs.length,"]};
let hits=0;
if(process.env.T1621_BAIT){const compile=Module.prototype._compile;Module.prototype._compile=function(src,f){if(f===file){const [a,b]=mutations[process.env.T1621_BAIT];assert.strictEqual(src.split(a).length-1,1,'미끼 바꾼 자리 1곳');hits++;src=src.replace(a,b);}return compile.call(this,src,f);};}
const H=require('./test-t1587-midday-resume');
const M=H.loadV(null,'1'),T=H.world(M),v=T.vils[0];
H.quiet(()=>T.H.syncVillagePop(v,Infinity));
const bodies=v.npcPids.length;
v.pop=8;v.econ.npcs.push({...v.econ.npcs[0],id:'t1621-newborn'});
H.quiet(()=>T.H.syncVillagePop(v,0));
assert.strictEqual(v.pop,v.econ.npcs.length,'sync publishes current roster before any onGameTick finally');
assert.strictEqual(v.npcPids.length,bodies,'existing body cap and maxDelta retained');
v.econ.pop=-13;
assert.strictEqual(M.V.villageQualityAt(v.ccx*32+16,v.ccy*32+16,1).pop,v.econ.npcs.length,'quality display ignores historical battle pop');
// Empty current roster: zero survives without a fallback to historical counts.
v.econ.npcs.length=0;H.quiet(()=>T.H.syncVillagePop(v,Infinity));
assert.strictEqual(v.pop,0,'empty roster has population zero');
if(process.env.T1621_BAIT){assert.strictEqual(hits,1);process.exit(0);}
console.log('✓ current roster is shared by sync target and published pop; body cap retained; quality and zero correct');
for(const name of Object.keys(mutations)){
 const r=cp.spawnSync(process.execPath,[__filename],{env:{...process.env,T1621_BAIT:name},encoding:'utf8'});
 assert(r.status===1&&/AssertionError/.test(r.stderr)&&!/TypeError|ReferenceError|SyntaxError/.test(r.stderr),'미끼 '+name+' must fail an assertion');
 console.log('✓ 미끼 '+name+' — 바꾼 자리 1곳; expected assertion red');
}
