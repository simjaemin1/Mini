'use strict';
// Read-only completed-run diagnosis; never changes a candidate or the product.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),out=__dirname,dir='/tmp/sbc-qUJsL5',prior='/tmp/sbc-mXctiF',read=p=>JSON.parse(fs.readFileSync(p)),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sbc=fs.readFileSync(root+'/scripts/server-baseline-check.js','utf8'),side=fs.readFileSync(root+'/scripts/t740-side-hook.js','utf8');
const exact=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const pieces=[sbc.split('\n').find(l=>l.startsWith('const H = ')),side.split('\n').find(l=>l.startsWith('const H6 = ')),exact(side,'function mkCanon(st) {','let VS = null;'),exact(sbc,'function sideCondense(S) {','async function runSet(')];
const ctx={require,console};vm.createContext(ctx);vm.runInContext(`const crypto=require('crypto');${pieces.join('\n')};globalThis.F={H,sideSnap,sideCondense,H6};`,ctx);const F=ctx.F;
const canonical=root+'/계측/서버기준선_2026-11-18.json',base=read(canonical).byseed['1020'],proposal=read(root+'/계측/T1621_2026-12-04/PROPOSED-pop-current.json').byseed['1020'];
const run=read(dir+'/sbc-1020.json'),fp=read(dir+'/sbc-1020.json.sbc.json'),raw=read(dir+'/sbc-1020.json.t740.json'),oldRaw=read(prior+'/sbc-1020.json.t740.json'),pop=read(out+'/400-pop.json');
const completeness={};for(const [label,seq] of Object.entries({economyFP:fp.days.map(r=>r[0]),side:raw.days.map(r=>r.d),popObservation:pop.map(r=>r.day),economicOutput:run.rows.map(r=>r[0])})){completeness[label]={rows:seq.length,uniqueDays:new Set(seq).size,first:seq[0],last:seq.at(-1)};assert.deepStrictEqual(completeness[label],{rows:400,uniqueDays:400,first:1,last:400});}
assert.strictEqual(JSON.stringify(fp.days),JSON.stringify(base.days));assert.deepStrictEqual(raw.names,base.names);assert.strictEqual(JSON.stringify(F.sideCondense(oldRaw)),JSON.stringify(base.side));
const vectors=new Map(run.rows.map(r=>[r[0],r[1]])),observations=new Map(pop.map(r=>[r.day,r])),cells=[],threeWay=[],bodyDifferent=[],rawDiff=[],diffs=[],oldMap=new Map(oldRaw.days.map(r=>[r.d,r]));
const nums=new Map();for(let n=0;n<=20000;n++)nums.set(F.H6(JSON.stringify(n)),n);
for(const r of raw.days){const v=vectors.get(r.d),o=observations.get(r.d);assert.strictEqual(v.length,base.names.length);assert.strictEqual(o.villages.length,v.length);
 for(let i=0;i<v.length;i++){const p=o.villages[i];assert.strictEqual(p.name,base.names[i]);cells.push([r.d,p.name]);if(p.pop!==v[i]||p.roster!==v[i])threeWay.push({day:r.d,name:p.name,pop:p.pop,economicOutput:v[i],actualRosterLength:p.roster});if(p.bodies!==p.roster)bodyDifferent.push([r.d,p.name]);}
 const priorDay=oldMap.get(r.d);
 for(const k of new Set([...Object.keys(r.f),...Object.keys(priorDay.f)])){
  if(k==='pop'||r.f[k]===priorDay.f[k])continue;
  const a=r.f[k]||'',b=priorDay.f[k]||'';let villages=0;
  for(let i=0;i<base.names.length;i++){const actual=a.slice(i*6,i*6+6),expected=b.slice(i*6,i*6+6);if(actual!==expected){villages++;rawDiff.push({day:r.d,field:k,name:base.names[i],expectedHash6:expected,actualHash6:actual,expectedValue:nums.get(expected)??null,actualValue:nums.get(actual)??null});}}
  diffs.push({day:r.d,field:k,differentVillages:villages});
 }
 const expected=F.sideSnap({villages:base.names.map((name,i)=>({name,pop:v[i]}))},false).f.pop;if(r.f.pop!==expected){} // Population differences are reported by the independent three-way table, never masked.
}
const current=F.sideCondense(raw),actualByDay=new Map(current.days.map(r=>[r[0],r])),popIndex=current.keys.indexOf('pop'),proposedPop=proposal.side.keys.indexOf('pop');let popCandidateDiff=0;
for(const r of proposal.side.days){if(r[2][proposedPop]!==actualByDay.get(r[0])[2][popIndex])popCandidateDiff++;}
const summary={status:'STOP_REQUIRED_NON_POP_DIFFERENCE',seed:1020,days:400,wallSec:1862.093,actualExitCode:Number(fs.readFileSync(out+'/400.exit','utf8')),canonicalSHA256:sha(canonical),candidateSHA256:sha(root+'/계측/T1621_2026-12-04/PROPOSED-pop-current.json'),completeness,economicFingerprintsSameDays:400,endEightSame:JSON.stringify(run.eight)===JSON.stringify(base.eight),endRunHashSame:require(root+'/scripts/lib-run-hash').runHashOf(run)===base.runHash,threeWayCells:cells.length,threeWayMismatches:threeWay.length,threeWay,bodyDifferentCells:bodyDifferent.length,popCandidateDifferentDays:popCandidateDiff,nonPopDifferentDayFieldCells:diffs.length,nonPopDifferentDays:new Set(diffs.map(d=>d.day)).size,nonPopDifferentVillageCells:rawDiff.length,nonPopDifferentVillages:new Set(rawDiff.map(d=>d.name)).size,nonPopFields:[...new Set(diffs.map(d=>d.field))],nonPopExceptDryNDifferences:diffs.filter(d=>d.field!=='_dryN').length,first:rawDiff[0],last:rawDiff.at(-1),followupRuns:{seed7:0,seed42:0,slicer:0},nextStepNotImplemented:'STOP: dry still differs after separating sync recount. Determine canonical pre-T1608 dry write semantics before any further product change or run.',files:Object.fromEntries([dir+'/sbc-1020.json',dir+'/sbc-1020.json.sbc.json',dir+'/sbc-1020.json.t740.json',out+'/400-pop.json'].map(p=>[p,sha(p)]))};
fs.writeFileSync(out+'/400-summary.json',JSON.stringify(summary,null,2)+'\n');fs.writeFileSync(out+'/400-nonpop-days.json',JSON.stringify(diffs,null,2)+'\n');fs.writeFileSync(out+'/400-nonpop-villages.json',JSON.stringify(rawDiff,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
