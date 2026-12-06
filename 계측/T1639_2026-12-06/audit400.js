'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto'),F=require('./official-side'),root=path.resolve(__dirname,'../..'),out=__dirname;
const read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const log=fs.readFileSync(out+'/400.log','utf8'),m=log.match(/판 (\/tmp\/sbc-[A-Za-z0-9]+) ===/);assert(m,'actual sole-run directory');
const dir=m[1],canonical=root+'/계측/서버기준선_2026-11-18.json',base=read(canonical),b=base.byseed['1020'],run=read(dir+'/sbc-1020.json'),fp=read(dir+'/sbc-1020.json.sbc.json'),raw=read(dir+'/sbc-1020.json.t740.json'),counts=read(dir+'/sbc-1020.json.counts.json'),side=F.sideCondense(raw);
assert.strictEqual(sha(canonical),'ef5b86261fd895981ec23579745d856fb06ebfd4fcaf6174cbb8e6b16a8a1dd3');assert.strictEqual(counts.actualChildCap,'1');
const completeness={};for(const [k,seq]of Object.entries({economicFP:fp.days.map(r=>r[0]),economicOutput:run.rows.map(r=>r[0]),side:raw.days.map(r=>r.d),physicalCounts:counts.days.map(r=>r.d)})){completeness[k]={rows:seq.length,unique:new Set(seq).size,first:seq[0],last:seq.at(-1)};assert.strictEqual(JSON.stringify(seq),JSON.stringify(Array.from({length:400},(_,i)=>i+1)),k+' complete exact days');}
assert.strictEqual(JSON.stringify(side.keys),JSON.stringify(b.side.keys));assert.strictEqual(JSON.stringify(raw.names),JSON.stringify(b.names));
const vectors=new Map(run.rows.map(r=>[r[0],r[1]])),countErrors=[],economicDifferentDays=[],fieldDiffs=[];let cells=0;
for(let d=0;d<400;d++){
 const o=counts.days[d],vector=vectors.get(o.d),r=raw.days[d];assert.strictEqual(vector.length,o.villages.length);
 if(JSON.stringify(fp.days[d])!==JSON.stringify(b.days[d]))economicDifferentDays.push(o.d);
 for(let i=0;i<o.villages.length;i++){const v=o.villages[i];assert.strictEqual(v.name,b.names[i]);cells++;
  const popRaw=r.f.pop.slice(i*6,i*6+6),dryRaw=r.f._dryN.slice(i*6,i*6+6);
  if(v.pop!==vector[i]||v.pop!==v.econ||v.pop!==v.roster||v.dryN!==v.drySet||v.dryN!==v.physicalDry||v.onlySet.length||v.onlyPhysical.length||popRaw!==F.H6(JSON.stringify(v.pop))||dryRaw!==F.H6(JSON.stringify(v.physicalDry)))countErrors.push({day:o.d,...v,officialPopulation:vector[i],popRaw,dryRaw});
 }
 for(let j=0;j<side.keys.length;j++)if(side.days[d][2][j]!==b.side.days[d][2][j])fieldDiffs.push({day:o.d,field:side.keys[j]});
}
const otherFields=fieldDiffs.filter(r=>r.field!=='pop'&&r.field!=='_dryN'),done=read(out+'/400.done'),end={eightSame:JSON.stringify(run.eight)===JSON.stringify(b.eight),runHashSame:require('../../scripts/lib-run-hash').runHashOf(run)===b.runHash};
const result={actualDirectory:dir,completeness,cells,actualChildCap:counts.actualChildCap,countErrors,economicDifferentDays,end,sideDifferentDaysByField:Object.fromEntries([...new Set(fieldDiffs.map(x=>x.field))].map(k=>[k,fieldDiffs.filter(r=>r.field===k).length])),otherFields,sourceUnchanged:done.sourcesUnchanged,remainingChildren:done.childrenAfterCleanup,actualRc:done.rc,elapsedSec:done.elapsedSec,canonicalSHA256:sha(canonical),candidateWritten:false};
fs.writeFileSync(out+'/400-all-field-differences.json',JSON.stringify(fieldDiffs,null,2)+'\n');
const pass=!countErrors.length&&!economicDifferentDays.length&&!otherFields.length&&end.eightSame&&end.runHashSame&&done.rc===0&&done.sourcesUnchanged&&!done.childrenAfterCleanup.length;
if(pass){
 const candidate=structuredClone(base);candidate.byseed['1020'].side=JSON.parse(JSON.stringify(side));const changes=[];
 function diff(a,z,p){if(JSON.stringify(a)===JSON.stringify(z))return;if(a&&z&&typeof a==='object'&&typeof z==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(z)]))diff(a[k],z[k],p+(Array.isArray(a)?`[${k}]`:(p?'.':'')+k));}else changes.push({path:p,old:a,new:z});}
 diff(base,candidate,'');const pi=side.keys.indexOf('pop'),di=side.keys.indexOf('_dryN'),allowed=new RegExp(`^byseed\\.1020\\.side\\.days\\[\\d+\\]\\[(?:1|2\\]\\[(?:${pi}|${di}))\\]$`);assert(changes.every(c=>allowed.test(c.path)),'only pop/dry and dependent hashes may change');
 const target=out+'/PROPOSED-pop-dry-current.json';fs.writeFileSync(target,JSON.stringify(candidate,null,1)+'\n');fs.writeFileSync(out+'/candidate-diff.json',JSON.stringify(changes,null,2)+'\n');Object.assign(result,{candidateWritten:true,candidateSHA256:sha(target),candidateChangedLeaves:changes.length,otherSeedsUnchanged:[7,42]});
}
fs.writeFileSync(out+'/400-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));process.exitCode=pass?0:1;
