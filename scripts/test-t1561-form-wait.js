#!/usr/bin/env node
// @regress unit
// @bait 2
'use strict';
const assert=require('assert'),cp=require('child_process'),path=require('path'),fs=require('fs');
function check(name,fn){fn();console.log('✓ '+name);}
function run(flag,scene='',bait='',ref='') {const env={...process.env,T1517_WAR_SNAP:'0',T1561_SCENE:scene,T1561_BAIT:bait,T1561_SOURCE_REF:ref};if(flag===undefined)delete env.T1561_FORM_WAIT;else env.T1561_FORM_WAIT=flag;const r=cp.spawnSync(process.execPath,[path.join(__dirname,'t1561-form-child.cjs')],{env,encoding:'utf8',timeout:30000,maxBuffer:3e6});assert.strictEqual(r.status,0,r.stderr);return JSON.parse(r.stdout);}
function converged(r){assert(r.answer.formed>=0&&r.answer.release>=r.answer.formed&&r.answer.contact>=0&&r.answer.end>=0,'native form-wait must converge, release, fight and terminate');assert.strictEqual(r.answer.beforeBodies,r.answer.afterBodies,'no disappearing body');assert(r.answer.trace.every(t=>Math.hypot(t.post[0]-t.pre[0],t.post[1]-t.pre[1])<1e-10),'no second walk without sight while forming');}
const off=run('0'),on=run('1');assert.strictEqual(off.answer.formed,-1);assert(off.answer.gap>0.35);assert.strictEqual(off.answer.end,-1);converged(on);
for(const flag of [undefined,'banana'])assert.strictEqual(run(flag).bytes,on.bytes,'default/nonliteral ON full output bytes');   // ★[T2223] 켬 기본 — 미설정 · '0' 아닌 값 = 켬assert.strictEqual(run('0','','','origin/main').bytes,off.bytes,'main and new OFF full output bytes');
const clearOff=run('0','clear'),clearOn=run('1','clear');assert(clearOn.answer.firstShot>=0);assert.strictEqual(clearOn.bytes,clearOff.bytes,'clear sight preserves native shooting and saved bytes');assert(run('1','mixed').answer.firstShot>=0,'visible alternative preserves actual firing');
check('미끼 · 바꾼 자리: endless form-wait product copy assert-red',()=>assert.throws(()=>converged(run('1','','endless')),e=>e instanceof assert.AssertionError&&/native form-wait/.test(e.message),'endless wait product mutant')); 
check('미끼 · 바꾼 자리: default-ON product copy assert-red',()=>assert.throws(()=>assert.strictEqual(run(undefined,'','off').bytes,on.bytes,'default ON bytes'),e=>e instanceof assert.AssertionError&&/default ON bytes/.test(e.message),'default flipped back to OFF product mutant')); 
if(process.env.T1561_TEST_OUT)fs.writeFileSync(process.env.T1561_TEST_OUT,JSON.stringify({off:{...off,bytes:undefined},on:{...on,bytes:undefined},clearSame:true,mixedFires:true,offMainSame:true,baits:2},null,2)+'\n');
console.log('T1561 form-wait 4/4 PASS');
