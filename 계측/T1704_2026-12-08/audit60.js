'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),F=require('./official-side');
const read=f=>JSON.parse(fs.readFileSync(f)),root='/workspace/scratch/t1704/audit-input',arms={};
for(const [arm,dir,tag]of [['before','before60','before'],['off','off60','off'],['warm','on60-warm','warm'],['cold','on60-cold','cold']]){
 const at=path.join(root,dir),p=read(at+'/progress.json');assert(p.done);const raw=read(at+'/'+tag+'-1020.json.t740.json'),counts=read(at+'/'+tag+'-1020.json.clear.json'),run=read(at+'/'+tag+'-1020.json');let fp=[];
 const segments=p.segs.map(seg=>read(at+'/seg-'+seg.from+'.json.clear.json'));
 for(const seg of p.segs){const s=read(at+'/seg-'+seg.from+'.json.sbc.json');fp.push(...s.days.filter(r=>!fp.some(q=>q[0]===r[0])));}
 const expected=Array.from({length:60},(_,i)=>i+1);for(const [label,seq]of [['economic',fp.map(r=>r[0])],['side',raw.days.map(r=>r.d)],['counts',counts.days.map(r=>r.d)]])assert.deepStrictEqual(seq,expected,arm+' '+label+' full coverage');
 const errors=[],vectors=new Map(run.rows.map(r=>[r[0],r[1]]));let cells=0;
 for(const seg of segments){assert.strictEqual(seg.actualChildCap,'unset');assert.strictEqual(seg.dayMs,250);}
 for(const row of counts.days){const vector=vectors.get(row.d);assert(vector&&vector.length===row.villages.length);for(let i=0;i<row.villages.length;i++){const v=row.villages[i];cells++;if(v.pop!==v.econ||v.pop!==v.roster||v.pop!==vector[i]||v.dryN!==v.drySet||v.dryN!==v.physicalDry||raw.days[row.d-1].f.pop.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.pop))||raw.days[row.d-1].f._dryN.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.physicalDry)))errors.push({day:row.d,...v,officialPopulation:vector[i]});}}
 const totals={};for(const s of segments)for(const[k,n]of Object.entries(s.totals))totals[k]=(totals[k]||0)+n;
 arms[arm]={raw,counts,run,fp,errors,cells,totals,events:segments.flatMap(s=>s.events),cancellations:segments.flatMap(s=>s.cancellations||[]),side:F.sideCondense(raw)};
}
function compare(a,b){
 const fields=[];assert.deepStrictEqual(a.raw.names,b.raw.names);
 for(let d=0;d<60;d++){const x=a.raw.days[d].f,y=b.raw.days[d].f;for(const k of new Set([...Object.keys(x),...Object.keys(y)]))if(x[k]!==y[k]){let n=0;for(let i=0;i<a.raw.names.length;i++)if((x[k]||'').slice(i*6,i*6+6)!==(y[k]||'').slice(i*6,i*6+6))n++;fields.push({day:d+1,field:k,differentVillages:n});}}
 const economicDays=[];for(let d=0;d<60;d++)if(JSON.stringify(a.fp[d])!==JSON.stringify(b.fp[d]))economicDays.push(d+1);
 return{allRawSideDifferences:fields,economicDifferentDays:economicDays,endRunHashSame:require('../../scripts/lib-run-hash').runHashOf(a.run)===require('../../scripts/lib-run-hash').runHashOf(b.run),eightSame:JSON.stringify(a.run.eight)===JSON.stringify(b.run.eight)};
}
const off=compare(arms.before,arms.off),resume=compare(arms.warm,arms.cold),changed=compare(arms.off,arms.warm);
const counts=Object.fromEntries(Object.entries(arms).map(([k,v])=>[k,{cells:v.cells,countErrors:v.errors,totals:v.totals,duplicateCoordinatesAtEnd:v.counts.days.at(-1).duplicateCoordinates.length,maxMoreThanTwo:Math.max(...v.counts.days.map(d=>d.moreThanTwo)),maxDuplicateCoordinates:Math.max(...v.counts.days.map(d=>d.duplicateCoordinates.length)),cancelled:v.cancellations.length,finalEight:v.run.eight}]));
const result={actualChildCap:'unset (Infinity)',dayMs:250,offVersusOriginal:off,onRestartD32:resume,onVersusOff:changed,arms:counts};
fs.writeFileSync(__dirname+'/60-summary.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({counts:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,{cells:v.cells,errors:v.countErrors.length,duplicateCalls:v.totals.duplicateCompletionCalls,duplicateCoordinates:v.duplicateCoordinatesAtEnd,cancelled:v.cancelled}])),off:{fields:off.allRawSideDifferences.length,econ:off.economicDifferentDays.length,end:off.endRunHashSame},resume:{fields:resume.allRawSideDifferences.length,econ:resume.economicDifferentDays.length,end:resume.endRunHashSame},onChanged:{fields:changed.allRawSideDifferences.length,econ:changed.economicDifferentDays.length}}));
assert(Object.values(counts).every(v=>v.cells===3060&&!v.countErrors.length),'all population and distinct dry cells agree');
for(const [label,c]of [['OFF old bytes',off],['ON restart equality',resume]]){assert.strictEqual(c.allRawSideDifferences.length,0,label);assert.strictEqual(c.economicDifferentDays.length,0,label);assert(c.endRunHashSame&&c.eightSame,label);}
for(const name of ['warm','cold']){assert.strictEqual(counts[name].totals.duplicateCompletionCalls,0);assert.strictEqual(counts[name].maxDuplicateCoordinates,0);}
