#!/usr/bin/env node
// @regress unit
// @bait 2
'use strict';
const assert=require('assert'),fs=require('fs'),vm=require('vm');
const fastPath=require('path').join(__dirname,'../server/war-hold-fast.js');
try { assert(fs.existsSync(fastPath),'T1531 exact hold product API'); } catch(e) { console.error('✗ T1531 exact hold product API'); throw e; }
const Fast=require(fastPath);
function check(name,fn) { fn(); console.log('✓ '+name); }
const source=fs.readFileSync(require.resolve('../server/zone'),'utf8'),i=source.indexOf('function _standCellNear('),j=source.indexOf('\n}\n',i)+2;
assert(i>0&&j>i);const stand=vm.runInNewContext('('+source.slice(i,j)+')',{ZONE:{zoneWidth:32768,zoneHeight:32768},Math});
const state={deps:{},_warRectCells:new Set(),_warTerrMemo:new Map(),_warTreeMemo:new Map(),_warNoCollide:false};
const fast=Fast.create(state,32);
function compare(blocked,x,y) {
  const a=stand(x,y,blocked),b=stand(x,y,blocked,fast.index());
  assert.strictEqual(JSON.stringify(b),JSON.stringify(a),'canonical spiral exact float result');return a;
}
let mode='mountain',wall=0,calls=0;
const blocked=(x,y)=>{calls++;const ix=Math.floor(x/32),iy=Math.floor(y/32);return mode==='none'?false:mode==='all'?true:mode==='mountain'?ix>=95&&ix<=105&&iy>=95&&iy<=105:ix===wall;};
for(const kind of ['none','mountain','all']) {
 mode=kind;state._warRectCells=new Set();
 for(const [x,y]of [[3200,3200],[3200.00000001,3199.99999999],[64,64],[32703.9,32703.9],[3199.5,3201.1]])compare(blocked,x,y);
}
mode='mountain';state._warRectCells=new Set();let solves=0;const slow=(x,y)=>{solves++;const p=stand(x*32,y*32,blocked,fast.index());return p?{x:p.x/32,y:p.y/32}:{x,y};},body={};
const first=fast.target(body,100,100,slow);first.x=-999;
const second=fast.target(body,100,100,slow);assert(second.x!==-999,'return values never expose cached object');assert.strictEqual(solves,1,'same body/question/world solves once');
fast.target({},100,100,slow);assert.strictEqual(solves,2,'body identity is part of the question');
fast.target(body,100.000000001,100,slow);assert.strictEqual(solves,3,'no coordinate quantization');
mode='none';state._warRectCells=new Set();assert.deepStrictEqual(fast.target(body,100,100,slow),{x:100,y:100},'wall/bridge/world generation invalidates old answer');
const k=solves;state._warTerrMemo=new Map();fast.target(body,100,100,slow);assert.strictEqual(solves,k+1,'terrain predicate generation invalidates');
state._warTreeMemo=new Map();fast.target(body,100,100,slow);assert.strictEqual(solves,k+2,'tree predicate generation invalidates');
mode='all';state._warRectCells=new Set();assert.strictEqual(compare(blocked,3200,3200),null,'surrounded peak has zero standing cells');
const savedCalls=calls;stand(3200,3200,blocked,fast.index());assert(calls-savedCalls<3,'closed cell index skips the known impossible cells');
// Player-controlled and NPC units share the same exact target contract.
mode='wall';wall=100;state._warRectCells=new Set();for(const u of [{playerId:'human'},{isNpc:true}]){const a=fast.target(u,100,100,slow),b=slow(100,100);assert.deepStrictEqual(a,b);}
console.log('✓ T1531 canonical ring/IEEE coordinates, no standing cell, body/goal/world generations, player/NPC equality');
function mutant(from,to) {
  const code=fs.readFileSync(require.resolve('../server/war-hold-fast'),'utf8');assert.strictEqual(code.split(from).length,2,'exactly one product mutation');
  const m={exports:{}};vm.runInNewContext(code.replace(from,to),{module:m,exports:m.exports});return m.exports;
}
// A surrounded peak returns the unchanged target, so expose a displaced target
// before removing the wall to make stale-answer reuse observable.
function worldTest(M) {
  const s={deps:{},_warRectCells:new Set(),_warTerrMemo:new Map(),_warTreeMemo:new Map()},f=M.create(s,32),u={};let shut=true;
  const B=(x,y)=>shut&&Math.floor(x/32)===100,slow=(x,y)=>{const p=stand(x*32,y*32,B,f.index());return p?{x:p.x/32,y:p.y/32}:{x,y};};
  f.target(u,100,100,slow);shut=false;s._warRectCells=new Set();
  assert.strictEqual(JSON.stringify(f.target(u,100,100,slow)),JSON.stringify(slow(100,100)),'stale-world memo equality');
}
worldTest(Fast);
// 미끼 · 바꾼 자리: the actual product copy ignores the saved epoch.
check('미끼 · 바꾼 자리: stale-world product copy is assert-red',()=>assert.throws(()=>worldTest(mutant('old.gen===gen.token','true')),e=>e.code==='ERR_ASSERTION'&&e.message.includes('stale-world memo equality')));
// 미끼 · 바꾼 자리: the actual product copy shifts its solved answer one cell.
const wrong=mutant('return answer;','return {x:answer.x+1,y:answer.y};');
check('미끼 · 바꾼 자리: different-fast-answer product copy is assert-red',()=>assert.throws(()=>worldTest(wrong),e=>e.code==='ERR_ASSERTION'&&e.message.includes('stale-world memo equality')));
console.log('T1531 hold fast 3/3 PASS '+JSON.stringify(fast.stats));
