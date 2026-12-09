'use strict';
const fs=require('fs'),assert=require('assert'),F=require('./official-side'),path=require('path');
const read=f=>JSON.parse(fs.readFileSync(f)),base='/workspace/scratch/t1911/audit-input',arms={};
for(const[label,tag]of[['main60','main'],['merged60','merged']]){
 const dir=base+'/'+label,p=read(dir+'/progress.json');assert(p.done);const run=read(dir+'/'+tag+'-1020.json'),raw=read(dir+'/'+tag+'-1020.json.t740.json'),fp=read(dir+'/seg-0.json.sbc.json'),obs=read(dir+'/seg-0.json.clear.json'),done=read(__dirname+'/'+label+'.done');
 assert.strictEqual(done.rc,0);assert(done.sourcesUnchanged&&!done.childrenAfterCleanup.length);assert.strictEqual(obs.actualChildCap,'unset');assert.strictEqual(obs.flag,'0');assert.strictEqual(obs.dayMs,250);
 for(const seq of[raw.days.map(d=>d.d),fp.days.map(d=>d[0]),obs.days.map(d=>d.d)])assert.deepStrictEqual(seq,Array.from({length:60},(_,i)=>i+1));
 arms[label]={run,raw,fp,obs,done};
}
const a=arms.main60,b=arms.merged60;assert.deepStrictEqual(a.raw.names,b.raw.names);
const side=[],economic=[];for(let d=0;d<60;d++){
 for(const k of new Set([...Object.keys(a.raw.days[d].f),...Object.keys(b.raw.days[d].f)]))if(a.raw.days[d].f[k]!==b.raw.days[d].f[k]){let cells=0;for(let i=0;i<a.raw.names.length;i++)if((a.raw.days[d].f[k]||'').slice(i*6,i*6+6)!==(b.raw.days[d].f[k]||'').slice(i*6,i*6+6))cells++;side.push({day:d+1,field:k,villages:cells});}
 if(JSON.stringify(a.fp.days[d])!==JSON.stringify(b.fp.days[d]))economic.push(d+1);
}
const other=side.filter(x=>!['pop','_dryN'].includes(x.field)),same=JSON.stringify;
const result={controlRef:'cbf1359e0',mergeRef:'26d1103584b8faa65985eba110b256df316985e5',mergedMainRef:'6f8562151',actualChildCap:'unset',dayMs:250,days:60,economicSameDays:60-economic.length,economicDifferentDays:economic,sideChangedDayFields:side,sideOutsidePopDry:other,sidePopChangedDays:side.filter(x=>x.field==='pop').length,sideDryChangedDays:side.filter(x=>x.field==='_dryN').length,eightSame:same(a.run.eight)===same(b.run.eight),eight:{main:a.run.eight,merged:b.run.eight},runHashSame:require('../../scripts/lib-run-hash').runHashOf(a.run)===require('../../scripts/lib-run-hash').runHashOf(b.run),sourceFrozenBoth:true};
fs.writeFileSync(__dirname+'/60-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({economicSameDays:result.economicSameDays,popDays:result.sidePopChangedDays,dryDays:result.sideDryChangedDays,otherSideDayFields:other.length,eightSame:result.eightSame,runHashSame:result.runHashSame}));
