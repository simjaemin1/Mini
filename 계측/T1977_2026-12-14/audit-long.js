'use strict';
const fs=require('fs'),assert=require('assert'),read=f=>JSON.parse(fs.readFileSync(f));
const out=__dirname,base='/workspace/scratch/t1977/audit-input',result={days:120,unmeasuredDay200:true,year:'해 1만 잼',arms:{}};
for(const [kind,flag] of [['off','0'],['on','1']]){
 const label=kind+'120',dir=base+'/'+label,p=read(dir+'/progress.json'),s=read(out+'/'+label+'.started'),done=read(out+'/'+label+'.done'),a=read(dir+'/seg-0.json.clear.json');
 assert(p.done&&p.days===120&&p.every===120&&p.segs.length===1&&!p.cuts);
 assert(done.rc===0&&done.sourcesUnchanged&&!done.childrenAfterCleanup.length);
 assert(a.actualChildCap==='unset'&&a.dayMs===250&&a.flag===flag);
 assert.deepStrictEqual(a.days.map(d=>d.d),Array.from({length:120},(_,i)=>i+1));
 const snapshots={};for(const day of [60,120]){const d=a.days.find(d=>d.d===day);assert(d.metrics);snapshots[day]=d.metrics;}
 result.arms[kind]={head:s.head,actualChildFlag:a.flag,actualCap:a.actualChildCap,dayMs:a.dayMs,continuousSegments:p.segs.length,elapsedSec:done.elapsedSec,sourcesUnchanged:true,snapshots};
}
result.ratios={};for(const d of [60,120]){const a=result.arms.off.snapshots[d],b=result.arms.on.snapshots[d];result.ratios[d]={populationOnOverOff:b.population/a.population,populationOverFivePercent:Math.abs(b.population/a.population-1)>.05};}
result.timingNote='Observer hrtime timing fields are virtual (T745), excluded. Only external supervisor elapsedSec is wall time. clearBodyMinutes is native game person-minutes, including travel/work on clear tasks.';
fs.writeFileSync(out+'/long-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
