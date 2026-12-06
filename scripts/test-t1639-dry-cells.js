#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if(require.main===module)require('./lib-port').noCentral();
const assert=require('assert'),path=require('path'),Module=require('module'),cp=require('child_process');
process.on('uncaughtException',e=>{console.error('✗ dry-cells: '+e.stack);process.exit(1);});
const file=path.resolve(__dirname,'../server/villages.js');let sites=0;
const mutations={native:["if (type === 'farmland') vil._farmN++; else _t1628RecountCells(vil);","if (type === 'farmland') vil._farmN++; else vil._dryN++;"],count:['function _t1639DryCount(drySet) { return drySet.size; }','function _t1639DryCount(drySet) { return drySet.size + 1; }']};
const compile=Module.prototype._compile;
Module.prototype._compile=function(src,f){if(f===file){if(process.env.T1639_BAIT){const[a,b]=mutations[process.env.T1639_BAIT];assert.strictEqual(src.split(a).length-1,1,'바꾼 자리 1곳');sites++;process.stderr.write('T1639_BAIT_SITE=1\n');src=src.replace(a,b);}src+='\nmodule.exports.__t1639Plant=_lifeLiveFarmTile;\n';}return compile.call(this,src,f);};
const H=require('./test-t1587-midday-resume'),M=H.loadV(null,'1'),T=H.world(M),P=M.V.__labProbe;
const layout={farmland:[],dryfield:[{cx:2127,cy:2102},{cx:2127,cy:2102}],nongZone:[],territory:[],houses:[]};
const seeded=P._clearProbe.attach({dbId:1,name:'duplicate-rows',ccx:2127,ccy:2102,econ:T.vils[0].econ,layout});
assert.strictEqual(seeded._dryN,1,'seeded duplicate rows represent one physical dry cell');
const v=T.vils[0],rows=[{cx:2127,cy:2102,type:'dryfield'}];
Object.assign(v,{_farmSet:new Set(['2127,2102']),_drySet:new Set(['2127,2102']),_potSet:new Set(),_dryN:1,_farmN:0});
T.H.state.db={insertVillageBuilding:r=>(rows.push({...r}),rows.length)};
H.quiet(()=>M.V.__t1639Plant(v,2127,2102,'dryfield'));
assert.strictEqual(v._dryN,1,'late body completion counts the existing dry cell once before tick finally');
assert.strictEqual(v._drySet.size,1);assert.strictEqual(rows.length,2,'persistent-row behavior is separately observable');
H.quiet(()=>M.V.__t1639Plant(v,2128,2102,'dryfield'));
assert.strictEqual(v._dryN,2,'a genuinely new cell increases the count');
assert.strictEqual(v._dryN,new Set(rows.map(r=>r.cx+','+r.cy)).size,'counter equals physical coordinate inventory');
if(process.env.T1639_BAIT){assert.strictEqual(sites,1);process.exit(0);}
console.log('✓ duplicate persisted cells and late native completion count distinct coordinates immediately');
function bait(name,expected){
 const r=cp.spawnSync(process.execPath,[__filename],{env:{...process.env,T1639_BAIT:name},encoding:'utf8'});
 return r.status===1&&/AssertionError/.test(r.stderr)&&r.stderr.includes(expected)&&(r.stderr.match(/T1639_BAIT_SITE=1/g)||[]).length===1&&!/TypeError|ReferenceError|SyntaxError/.test(r.stderr);
}
assert(bait('native','late body completion counts'),'미끼 native — 바꾼 자리 1곳, intended assertion red');
assert(bait('count','seeded duplicate rows'),'미끼 count — 바꾼 자리 1곳, intended assertion red');
console.log('✓ both single-site baits fail the intended assertions');
