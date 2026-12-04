'use strict';
// Offline only: join three recorded observations, preserve every non-pop leaf.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),out=__dirname,read=p=>JSON.parse(fs.readFileSync(p)),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sbc=fs.readFileSync(root+'/scripts/server-baseline-check.js','utf8'),side=fs.readFileSync(root+'/scripts/t740-side-hook.js','utf8');
const exact=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const pieces={hash:sbc.split('\n').find(l=>l.startsWith('const H = ')),hash6:side.split('\n').find(l=>l.startsWith('const H6 = ')),sideSnap:exact(side,'function mkCanon(st) {','let VS = null;'),compare:exact(sbc,'function sideCondense(S) {','async function runSet('),coverage:exact(sbc,'function coverage(o, b, DS) {','const covTxt = ')};
const ctx={require,console};vm.createContext(ctx);vm.runInContext(`const crypto=require('crypto');const SIDE=true;${Object.values(pieces).join('\n')};globalThis.F={H,sideSnap,sideCondense,sideCompare,coverage};`,ctx);const F=ctx.F;
const canonical=root+'/계측/서버기준선_2026-11-18.json',baseline=read(canonical),candidate=structuredClone(baseline),summaries=[];
assert.strictEqual(sha(canonical),'ef5b86261fd895981ec23579745d856fb06ebfd4fcaf6174cbb8e6b16a8a1dd3','canonical golden unchanged');
const runs=read(out+'/run-index.json');
for(const {seed,days,dir,popFile} of runs){
 const b=baseline.byseed[String(seed)],run=read(dir+`/sbc-${seed}.json`),fp=read(dir+`/sbc-${seed}.json.sbc.json`),raw=read(dir+`/sbc-${seed}.json.t740.json`),observed=read(popFile);
 assert.strictEqual(fp.days.length,days);assert.strictEqual(raw.days.length,days);assert.strictEqual(observed.length,days);
 for(const seq of [fp.days.map(r=>r[0]),raw.days.map(r=>r.d),observed.map(r=>r.day),run.rows.map(r=>r[0])]){assert.strictEqual(seq.length,days);assert.strictEqual(new Set(seq).size,days);assert.strictEqual(seq[0],1);assert.strictEqual(seq[seq.length-1],days);}
 assert.strictEqual(JSON.stringify(fp.days),JSON.stringify(b.days.slice(0,days)),'every economic fingerprint is canonical');
 assert.deepStrictEqual(raw.names,b.side.names);
 const vectors=new Map(run.rows.map(r=>[r[0],r[1]])),snapshots=new Map(observed.map(r=>[r.day,r]));let cells=0,bodyDifferent=0;const mismatches=[];
 const target=candidate.byseed[String(seed)].side,popIndex=target.keys.indexOf('pop');assert(popIndex>=0);
 for(const r of raw.days){
  const vector=vectors.get(r.d),snapshot=snapshots.get(r.d);assert(vector&&snapshot);assert.strictEqual(vector.length,b.names.length);assert.strictEqual(snapshot.villages.length,vector.length);
  for(let i=0;i<vector.length;i++){
   const v=snapshot.villages[i];assert.strictEqual(v.name,b.names[i]);cells++;
   if(v.pop!==vector[i]||v.roster!==vector[i])mismatches.push({day:r.d,name:v.name,pop:v.pop,economicOutput:vector[i],actualRosterLength:v.roster});
   if(v.bodies!==v.roster)bodyDifferent++;
  }
  const expectedPop=F.sideSnap({villages:b.names.map((name,i)=>({name,pop:vector[i]}))},false).f.pop;
  assert.strictEqual(r.f.pop,expectedPop,'server pop values match independent official economic output vector');
  const row=target.days.find(z=>z[0]===r.d);assert(row);row[2][popIndex]=F.H(expectedPop,8);row[1]=F.H(row[2].join(''),12);
 }
 assert.deepStrictEqual(mismatches,[],'three-way daily village population equality');
 const actual={eight:run.eight,days:fp.days,side:F.sideCondense(raw)},cmp=F.sideCompare(actual.side,target,days),cov=F.coverage(actual,candidate.byseed[String(seed)],days);
 assert(cmp.same&&!cov.short,'strict official side comparison including pop and full coverage');
 if(days===baseline.days){assert.deepStrictEqual(run.eight,b.eight);assert.strictEqual(require(root+'/scripts/lib-run-hash').runHashOf(run),b.runHash);assert.strictEqual(run.dissolved,b.dissolved);assert.strictEqual(run.empty,b.empty);}
 summaries.push({seed,days,villages:b.names.length,threeWayCells:cells,mismatches,bodyCountDifferentCells:bodyDifferent,strictEconomyDays:days,strictSide:JSON.parse(JSON.stringify(cmp)),coverage:JSON.parse(JSON.stringify(cov)),rawFiles:Object.fromEntries([`sbc-${seed}.json`,`sbc-${seed}.json.sbc.json`,`sbc-${seed}.json.t740.json`].map(n=>[n,sha(dir+'/'+n)])),popObservationSHA256:sha(popFile)});
}
const diffs=[];function walk(a,b,p){if(JSON.stringify(a)===JSON.stringify(b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],p.concat(k));}else diffs.push({path:p,old:a,new:b});}walk(baseline,candidate,[]);
for(const d of diffs){const p=d.path,run=runs.find(r=>String(r.seed)===p[1]);assert(run);const popIndex=baseline.byseed[p[1]].side.keys.indexOf('pop');assert(p[0]==='byseed'&&p[2]==='side'&&p[3]==='days'&&+p[4]<run.days&&((p.length===6&&p[5]==='1')||(p.length===7&&p[5]==='2'&&+p[6]===popIndex)),'no non-pop leaf can change: '+p.join('.'));}
const file=out+'/PROPOSED-pop-current.json';fs.writeFileSync(file,JSON.stringify(candidate,null,1)+'\n');
const summary={canonicalSHA256:sha(canonical),candidateSHA256:sha(file),candidateCoverage:runs.map(({seed,days})=>({seed,days})),note:'seed7/42 D61+ retained from old baseline and NOT validated or migrated; PM must preserve this explicit boundary.',onlyPopAndDependentHashChanged:true,otherLeafChanges:0,changedLeaves:diffs.length,runs:summaries,officialFunctionSHA256:Object.fromEntries(Object.entries(pieces).map(([k,v])=>[k,crypto.createHash('sha256').update(v).digest('hex')]))};
fs.writeFileSync(out+'/proposal-summary.json',JSON.stringify(summary,null,2)+'\n');fs.writeFileSync(out+'/proposal-leaf-diff.json',JSON.stringify(diffs)+'\n');console.log(JSON.stringify({changedLeaves:diffs.length,otherLeafChanges:0,runs:summaries.map(({seed,days,threeWayCells,mismatches})=>({seed,days,threeWayCells,mismatches:mismatches.length})),candidateSHA256:summary.candidateSHA256}));
