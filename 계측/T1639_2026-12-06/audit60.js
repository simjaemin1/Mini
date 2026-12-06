'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),F=require('./official-side');
const root='/workspace/scratch/t1639',read=f=>JSON.parse(fs.readFileSync(f)),arms={};
for(const arm of ['warm','cold']){
 const dir=path.join(root,'postfix60-'+arm),p=read(dir+'/progress.json');assert(p.done);const raw=read(dir+'/'+arm+'-1020.json.t740.json'),counts=read(dir+'/'+arm+'-1020.json.counts.json'),run=read(dir+'/'+arm+'-1020.json');
 let fp=[];for(const seg of p.segs){const s=read(dir+'/seg-'+seg.from+'.json.sbc.json');fp.push(...s.days.filter(r=>!fp.some(q=>q[0]===r[0])));}
 assert.strictEqual(counts.actualChildCap,'unset');assert.strictEqual(fp.length,60);assert.strictEqual(raw.days.length,60);assert.strictEqual(counts.days.length,60);
 const errors=[],vectors=new Map(run.rows.map(r=>[r[0],r[1]]));let cells=0;
 for(const row of counts.days){const vector=vectors.get(row.d);assert(vector&&vector.length===row.villages.length);for(let i=0;i<row.villages.length;i++){const v=row.villages[i];cells++;if(v.pop!==v.econ||v.pop!==v.roster||v.pop!==vector[i]||v.dryN!==v.drySet||v.dryN!==v.physicalDry||v.onlySet.length||v.onlyPhysical.length)errors.push({day:row.d,...v,officialPopulation:vector[i]});}}
 arms[arm]={raw,counts,run,fp,errors,cells,side:F.sideCondense(raw)};
}
const a=arms.warm,b=arms.cold,fields=[];
for(let d=0;d<60;d++){assert.strictEqual(a.raw.days[d].d,d+1);assert.strictEqual(b.raw.days[d].d,d+1);const x=a.raw.days[d].f,y=b.raw.days[d].f;for(const k of new Set([...Object.keys(x),...Object.keys(y)])){if(x[k]!==y[k]){let n=0;for(let i=0;i<a.raw.names.length;i++)if((x[k]||'').slice(i*6,i*6+6)!==(y[k]||'').slice(i*6,i*6+6))n++;fields.push({day:d+1,field:k,differentVillages:n});}}}
const econ=[];for(let i=0;i<60;i++)if(JSON.stringify(a.fp[i])!==JSON.stringify(b.fp[i]))econ.push(i+1);
const result={days:60,actualChildCap:'unset (Infinity)',cellsPerArm:a.cells,countErrors:{warm:a.errors,cold:b.errors},allRawSideDifferences:fields,economicDifferentDays:econ,postRestartRawSideDifferences:fields.filter(x=>x.day>32),postRestartEconomicDifferentDays:econ.filter(x=>x>32),endRunHashSame:require('../../scripts/lib-run-hash').runHashOf(a.run)===require('../../scripts/lib-run-hash').runHashOf(b.run)};
fs.writeFileSync(path.join(__dirname,'60-summary.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
process.exitCode=a.errors.length||b.errors.length||fields.some(x=>x.day>32)||econ.some(x=>x>32)?1:0;
