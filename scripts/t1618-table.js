#!/usr/bin/env node
'use strict';
// Raw observer results only; no product calls.
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=process.argv[2]||'계측/T1618_2026-12-04', arms=[];
for(const cap of [50,100,200]){
 const dir=path.join(root,'cap-'+cap),s=JSON.parse(fs.readFileSync(path.join(dir,'summary.json'))),d=JSON.parse(fs.readFileSync(path.join(dir,'detail.json'))),run=JSON.parse(fs.readFileSync(path.join(dir,'run.json'))),r=d.rows;
 assert.equal(run.code,0);assert.equal(s.err.n,0);assert.equal(d.cpu.matches,1);assert.equal(d.cpu.effectiveCap,cap);assert.equal(r.length,s.bodyDays);
 d.cpu.processCpuSec=(d.cpu.finalProcessCpuUsage.user+d.cpu.finalProcessCpuUsage.system)/1e6;d.cpu.huntShare=d.cpu.huntCpuSec/d.cpu.processCpuSec;
 const no=r.filter(x=>x.noSee),why={no_awake:0,perception:0,claimed_cause:0,other:0,other_no_brain:0};for(const x of no)why[x.category]++;
 assert.equal(no.length,s.funnel[2]-s.funnel[3]);assert.equal(Object.values(why).reduce((a,b)=>a+b),no.length);
 const corners={singleHunterBodyDays:r.filter(x=>x.hunters===1).length,noSiteBodyDays:r.filter(x=>!x.site).length,winterBodyDays:r.filter(x=>x.season==='winter').length,firstOutNightSamples:r.filter(x=>x.departNight===true).length,firstOutDaySamples:r.filter(x=>x.departNight===false).length,firstOutUnobserved:r.filter(x=>x.departNight==null).length};
 arms.push({cap,bodyDays:s.bodyDays,funnel:s.funnel,percent:s.funnel.map(x=>+(x/s.bodyDays*100).toFixed(3)),noSee:no.length,why,claimedConcurrentBodyDays:no.filter(x=>x.claimed>0).length,nightConcurrentBodyDays:no.filter(x=>x.night>0).length,corners,cpu:d.cpu,run,errors:s.err,killPutMismatch:s.killVsPutMismatchDays});
}
assert.equal(new Set(arms.map(a=>a.cpu.sourceSha256)).size,1);
fs.writeFileSync(path.join(root,'table.json'),JSON.stringify(arms,null,2)+'\n');
let out='|cap|몸날|나섬|닿음|봄|쫓음|잡음|넣음|못봄㉠|㉡|㉢확정|㉣|CPU초|사냥CPU초|사냥%|평균틱CPUms|\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n';
for(const a of arms){const c=a.cpu;out+='|'+[a.cap,a.bodyDays,...a.funnel.slice(1).map((n,i)=>`${n} (${a.percent[i+1]}%)`),a.why.no_awake,a.why.perception,0,a.why.other+a.why.other_no_brain,c.processCpuSec,c.huntCpuSec,+(c.huntShare*100).toFixed(3),c.meanTickCpuMs].join('|')+'|\n';}
fs.writeFileSync(path.join(root,'table.md'),out);console.log('T1618 arms=3 body-day/funnel/category/cap/assertions PASS');
