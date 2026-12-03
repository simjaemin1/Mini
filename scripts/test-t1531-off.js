#!/usr/bin/env node
// @regress unit
// @bait 1
'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),cp=require('child_process'),os=require('os');
const root=process.env.T1531_ROOT||path.join(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'t1531-off-'));
const worker=path.join(__dirname,'t1531-hold-off-child.cjs');
function check(name,fn) { fn(); console.log('✓ '+name); }
function run(flag,bait,ref) {const env={...process.env,T1531_ROOT:root};if(flag===undefined)delete env.T1531_HOLD_FAST;else env.T1531_HOLD_FAST=flag;if(bait)env.T1531_OFF_BAIT='1';if(ref)env.T1531_SOURCE_REF=ref;const file=path.join(dir,String(fs.readdirSync(dir).length)+'.json'),r=cp.spawnSync(process.execPath,[worker,file],{env,encoding:'utf8',timeout:30000});return{...r,file};}
try {
 let first;
 for(const flag of [undefined,'0','true']) {const r=run(flag);assert.strictEqual(r.status,0,r.stderr);const bytes=fs.readFileSync(r.file);if(first)assert(first.equals(bytes),'default/nonliteral OFF bytes');else first=bytes;}
 if(process.env.T1531_OFF_BASELINE) {const r=run('0',false,process.env.T1531_OFF_BASELINE);assert.strictEqual(r.status,0,r.stderr);assert(first.equals(fs.readFileSync(r.file)),'main and new OFF saved bytes');}
 console.log('✓ T1531 default/literal-zero/nonliteral OFF target and full saved bytes equal '+first.length+'B');
 // 미끼 · 바꾼 자리: 실제 제품 사본의 OFF 지킴 답 한 칸 이동.
 check('미끼 · 바꾼 자리: OFF one-cell product copy is assert-red',()=>{const bad=run('0',true);assert.strictEqual(bad.status,1);assert(/ERR_ASSERTION/.test(bad.stderr)&&/OFF canonical standing target/.test(bad.stderr),'OFF product copy must assert-red, not crash');});
 console.log('T1531 OFF 2/2 PASS');
} catch(e) { console.error('✗ T1531 OFF canonical target and saved bytes'); throw e; } finally {fs.rmSync(dir,{recursive:true,force:true});}
