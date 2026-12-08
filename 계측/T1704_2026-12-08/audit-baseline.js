'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto'),F=require('./official-side'),root=path.resolve(__dirname,'../..'),out=__dirname;
const seed=String(process.argv[2]);assert(['7','42'].includes(seed));const label='baseline'+seed;
const read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m=fs.readFileSync(out+'/'+label+'.log','utf8').match(/판 (\/tmp\/sbc-[A-Za-z0-9]+) ===/);assert(m);
const dir=m[1],canonical=root+'/계측/서버기준선_2026-11-18.json',base=read(canonical),b=base.byseed[seed],prefix=dir+'/sbc-'+seed;
const run=read(prefix+'.json'),fp=read(prefix+'.json.sbc.json'),raw=read(prefix+'.json.t740.json'),counts=read(prefix+'.json.counts.json'),side=F.sideCondense(raw),errors=[],econDiff=[],fieldDiff=[];
assert.strictEqual(sha(canonical),'ef5b86261fd895981ec23579745d856fb06ebfd4fcaf6174cbb8e6b16a8a1dd3');assert.strictEqual(counts.actualChildCap,'1');
for(const [k,seq]of Object.entries({economy:fp.days.map(r=>r[0]),output:run.rows.map(r=>r[0]),side:raw.days.map(r=>r.d),counts:counts.days.map(r=>r.d)}))assert.strictEqual(JSON.stringify(seq),JSON.stringify(Array.from({length:400},(_,i)=>i+1)),k+' full coverage');
assert.strictEqual(JSON.stringify(side.keys),JSON.stringify(b.side.keys));assert.strictEqual(JSON.stringify(raw.names),JSON.stringify(b.names));const vectors=new Map(run.rows.map(r=>[r[0],r[1]]));let cells=0;
for(let d=0;d<400;d++){
 if(JSON.stringify(fp.days[d])!==JSON.stringify(b.days[d]))econDiff.push(d+1);
 for(let i=0;i<counts.days[d].villages.length;i++){const v=counts.days[d].villages[i];cells++;assert.strictEqual(v.name,b.names[i]);if(v.pop!==v.econ||v.pop!==v.roster||v.pop!==vectors.get(d+1)[i]||v.dryN!==v.drySet||v.dryN!==v.physicalDry||v.onlySet.length||v.onlyPhysical.length||raw.days[d].f.pop.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.pop))||raw.days[d].f._dryN.slice(i*6,i*6+6)!==F.H6(JSON.stringify(v.physicalDry)))errors.push({day:d+1,...v,officialPopulation:vectors.get(d+1)[i]});}
 for(let j=0;j<side.keys.length;j++)if(side.days[d][2][j]!==b.side.days[d][2][j])fieldDiff.push({day:d+1,field:side.keys[j]});
}
const other=fieldDiff.filter(r=>!['pop','_dryN'].includes(r.field)),done=read(out+'/'+label+'.done'),end={eightSame:JSON.stringify(run.eight)===JSON.stringify(b.eight),runHashSame:require('../../scripts/lib-run-hash').runHashOf(run)===b.runHash};
const result={seed:+seed,actualDirectory:dir,cells,countErrors:errors,economicDifferentDays:econDiff,otherFields:other,changedDayFields:fieldDiff,end,actualRc:done.rc,elapsedSec:done.elapsedSec,sourcesUnchanged:done.sourcesUnchanged,childrenAfter:done.childrenAfterCleanup,canonicalSHA256:sha(canonical),candidateWritten:false};
const pass=cells===20400&&!errors.length&&!econDiff.length&&!other.length&&end.eightSame&&end.runHashSame&&done.rc===0&&done.sourcesUnchanged&&!done.childrenAfterCleanup.length;
if(pass){
 const target=out+'/PROPOSED-all-three.json',candidate=read(fs.existsSync(target)?target:root+'/계측/T1639_2026-12-06/PROPOSED-pop-dry-current.json');candidate.byseed[seed].side=JSON.parse(JSON.stringify(side));const changes=[];
 function diff(a,z,p){if(JSON.stringify(a)===JSON.stringify(z))return;if(a&&z&&typeof a==='object'&&typeof z==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(z)]))diff(a[k],z[k],p+(Array.isArray(a)?`[${k}]`:(p?'.':'')+k));}else changes.push({path:p,old:a,new:z});}
 diff(b,candidate.byseed[seed],'');const allowed=new Set();for(let d=0;d<400;d++){allowed.add(`side.days[${d}][1]`);for(const k of ['pop','_dryN'])allowed.add(`side.days[${d}][2][${side.keys.indexOf(k)}]`);}assert(changes.every(c=>allowed.has(c.path)));
 fs.writeFileSync(target,JSON.stringify(candidate,null,1)+'\n');fs.writeFileSync(out+'/'+label+'-candidate-diff.json',JSON.stringify(changes,null,2)+'\n');Object.assign(result,{candidateWritten:true,candidateChangedLeaves:changes.length,candidateSHA256:sha(target)});
}
fs.writeFileSync(out+'/'+label+'-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed,cells,countErrors:errors.length,economicDifferentDays:econDiff.length,otherFields:other.length,end,candidateWritten:result.candidateWritten,changedLeaves:result.candidateChangedLeaves}));process.exitCode=pass?0:1;
