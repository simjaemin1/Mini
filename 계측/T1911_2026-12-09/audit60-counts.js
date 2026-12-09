'use strict';
const fs=require('fs'),assert=require('assert'),F=require('./official-side'),base='/workspace/scratch/t1911/audit-input',read=f=>JSON.parse(fs.readFileSync(f)),result={};
for(const[label,tag]of[['main60','main'],['merged60','merged']]){
 const at=base+'/'+label,obs=read(at+'/'+tag+'-1020.json.clear.json'),raw=read(at+'/'+tag+'-1020.json.t740.json'),run=read(at+'/'+tag+'-1020.json'),rows=new Map(run.rows.map(r=>[r[0],r[1]]));let cells=0,absentPop=0;const pop=[],dry=[],hash=[];
 for(const d of obs.days)for(let i=0;i<d.villages.length;i++){const v=d.villages[i];cells++;if(!('pop' in v))absentPop++;else if(v.pop!==v.econ||v.pop!==v.roster||v.pop!==rows.get(d.d)[i])pop.push({day:d.d,name:v.name,pop:v.pop,econ:v.econ,vector:rows.get(d.d)[i]});if(v.dryN!==v.drySet||v.dryN!==v.physicalDry)dry.push({day:d.d,name:v.name,dryN:v.dryN,set:v.drySet,physical:v.physicalDry});if((raw.days[d.d-1].f.pop!==undefined&&raw.days[d.d-1].f.pop.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.pop)))||raw.days[d.d-1].f._dryN.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.dryN)))hash.push({day:d.d,name:v.name});}
 assert.strictEqual(cells,3060);assert.strictEqual(hash.length,0);result[label]={cells,populationFieldAbsentCells:absentPop,populationCacheErrors:pop.length,dryCacheErrors:dry.length,hashErrors:hash.length,popExamples:pop.slice(0,8),dryExamples:dry.slice(0,8)};
}
assert.strictEqual(result.merged60.populationCacheErrors,0);assert.strictEqual(result.merged60.dryCacheErrors,0);
fs.writeFileSync(__dirname+'/60-count-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
