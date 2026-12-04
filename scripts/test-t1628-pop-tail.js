#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if(require.main===module)require('./lib-port').noCentral();
process.on('uncaughtException',e=>{console.error('✗ pop-tail: '+e.stack);process.exit(1);});
const assert=require('assert'),path=require('path'),Module=require('module'),cp=require('child_process');
const file=path.resolve(__dirname,'../server/villages.js');let sites=0;
const mutations={dry:['function _t1608Recount(vil) {','function _t1608Recount(vil) { _t1628RecountCells(vil);'],tail:['for (const vil of state.villages) _t1608Recount(vil); // current econ-tail roster','; // missing current econ-tail roster']};
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,f){if(f===file){if(process.env.T1628_BAIT){const[a,b]=mutations[process.env.T1628_BAIT];assert.strictEqual(src.split(a).length-1,1,'single mutation site');sites++;process.stderr.write('T1628_BAIT_SITE=1\n');src=src.replace(a,b);}src+='\n;module.exports.__t1628={after:_econDayAfter};\n';}return compile.call(this,src,f);};
const H=require('./test-t1587-midday-resume'),M=H.loadV(null,'1'),T=H.world(M),[v,other]=T.vils;
v._drySet=new Set(['1,2','2,3']);v._dryN=99;v.pop=-1;
H.quiet(()=>T.H.syncVillagePop(v,0));
assert.strictEqual(v.pop,v.econ.npcs.length,'sync current roster retained');
assert.strictEqual(v._dryN,99,'sync preserves previous dry-cell observation boundary');
// Real recovery writer runs after the local village population job.
const E2=require('../sim/economy-sim-v2');v.econ.npcs.length=4;v.econ.storage.food=100000;
H.quiet(()=>T.H.syncVillagePop(v,0));
const ids=new Set(v.econ.npcs.map(n=>n.id));
H.quiet(()=>E2.tickRecovery({villages:[v.econ]},100));
assert.strictEqual(v.econ.npcs.length,5,'native recovery added one resident');
assert(v.econ.npcs.some(n=>!ids.has(n.id)),'recovery created a new identity');
assert.strictEqual(v.pop,4,'local pop predates actual recovery');
H.quiet(()=>M.V.__t1628.after());
assert.strictEqual(v.pop,5,'econ tail publishes native recovery before tick finally');
assert.strictEqual(v._dryN,99,'econ tail preserves dry-cell observation boundary');
// The native captive writer moves the same person between two real rosters.
const Core=require('../sim/war-core'),c=Core.warCapture(v,other,10,20,1,1,null,{});
assert(c.take.length>0,'native capture scenario');Core.warCaptiveIntake(other,c.take);
H.quiet(()=>M.V.__t1628.after());const person=c.take[0],homeN=v.pop,hostN=other.pop;
assert(Core._capComplete(other,v,person),'native captive return completed');
assert(v.econ.npcs.includes(person)&&!other.econ.npcs.includes(person)&&!person.captive,'same identity returned home');
assert.strictEqual(v.pop,homeN,'home cached before tail');assert.strictEqual(other.pop,hostN,'host cached before tail');
H.quiet(()=>M.V.__t1628.after());
assert.strictEqual(v.pop,homeN+1,'tail publishes returned captive at home');
assert.strictEqual(other.pop,hostN-1,'tail publishes returned captive leaving host');
// The original per-tick finally still normalizes field cells, including early return.
T.H.state._t1340Done=true;H.quiet(()=>M.V.onGameTick(0));
assert.strictEqual(v._dryN,2,'original tick finally still normalizes dry cells');
v.econ.npcs.length=0;H.quiet(()=>M.V.__t1628.after());assert.strictEqual(v.pop,0,'tail retains current zero');
if(process.env.T1628_BAIT){assert.strictEqual(sites,1);process.exit(0);}
console.log('✓ native recovery/captive return publish current population; dry cells retain original tick boundary; zero retained');
function bait(name,expected){const r=cp.spawnSync(process.execPath,[__filename],{env:{...process.env,T1628_BAIT:name},encoding:'utf8'});return r.status===1&&/AssertionError/.test(r.stderr)&&r.stderr.includes(expected)&&(r.stderr.match(/T1628_BAIT_SITE=1/g)||[]).length===1&&!/TypeError|ReferenceError|SyntaxError/.test(r.stderr);}
assert(bait('dry','sync preserves previous dry-cell observation boundary'),'미끼 dry — 바꾼 자리 1곳, original dry timing assertion red');
assert(bait('tail','econ tail publishes native recovery before tick finally'),'미끼 tail — 바꾼 자리 1곳, actual recovery publication assertion red');
console.log('✓ two single-site baits fail the intended assertions');
