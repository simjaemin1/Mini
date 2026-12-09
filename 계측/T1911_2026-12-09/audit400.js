'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto'),F=require('./official-side'),root=path.resolve(__dirname,'../..');
const read=f=>JSON.parse(fs.readFileSync(f)),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const log=fs.readFileSync(__dirname+'/sbc400.log','utf8'),m=log.match(/판 (\/tmp\/sbc-[A-Za-z0-9]+)/);assert(m,'actual run directory');
const selection=process.argv[2]||'card';assert(['card','current'].includes(selection));const suffix=selection==='current'?'-current':'';
const relative=selection==='card'?'계측/서버기준선_2026-12-08_land1117.json':'계측/서버기준선_2026-12-09_famine.json';
const dir=m[1],at=dir+'/sbc-1020',canonical=root+'/'+relative,b=read(canonical).byseed['1020'];
const run=read(at+'.json'),fp=read(at+'.json.sbc.json'),raw=read(at+'.json.t740.json'),counts=read(at+'.json.counts.json'),side=F.sideCondense(raw),done=read(__dirname+'/sbc400.done');
assert.strictEqual(sha(canonical),read(__dirname+'/canonical-input-sha.json')[relative]);
for(const[k,seq]of Object.entries({run:run.rows.map(r=>r[0]),fp:fp.days.map(r=>r[0]),raw:raw.days.map(r=>r.d),counts:counts.days.map(r=>r.d)}))assert.deepStrictEqual(seq,Array.from({length:400},(_,i)=>i+1),k+' all400days');
assert(done.sourcesUnchanged&&!done.childrenAfterCleanup.length);assert([0,1].includes(done.rc));assert.strictEqual(counts.actualChildCap,'1');assert.strictEqual(counts.actualDayMs,250);assert.strictEqual(counts.actualChildFlag,'0');assert.deepStrictEqual(raw.names,b.names);assert.deepStrictEqual(fp.names,b.names);
const rows=new Map(run.rows.map(r=>[r[0],r[1]])),countErrors=[];let cells=0;
for(const d of counts.days){for(let i=0;i<d.villages.length;i++){const v=d.villages[i];cells++;if(v.name!==b.names[i]||v.pop!==v.econ||v.pop!==v.roster||v.pop!==rows.get(d.d)[i]||v.dryN!==v.drySet||v.dryN!==v.physicalDry||v.onlySet.length||v.onlyPhysical.length)countErrors.push({day:d.d,...v});}}
assert.strictEqual(cells,20400);
const changed=[];const add=(kind,p,a,z)=>changed.push({kind,path:p,old:a,new:z});
for(let d=0;d<400;d++){
 for(const k of new Set([...b.side.keys,...side.keys])){const x=b.side.keys.indexOf(k),y=side.keys.indexOf(k),a=x<0?undefined:b.side.days[d][2][x],z=y<0?undefined:side.days[d][2][y];if(a!==z)add(k==='pop'?'pop':k==='_dryN'?'dry':'side-other',`side.days[${d}].${k}`,a,z);}
 if(b.side.days[d][1]!==side.days[d][1])add('side-aggregate',`side.days[${d}].aggregate`,b.side.days[d][1],side.days[d][1]);
 function diff(a,z,p){if(JSON.stringify(a)===JSON.stringify(z))return;if(a&&z&&typeof a==='object'&&typeof z==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(z)]))diff(a[k],z[k],p+(Array.isArray(a)?'['+k+']':'.'+k));}else add('economic',p,a,z);}
 diff(b.days[d],fp.days[d],`days[${d}]`);
}
const eight=[];function eDiff(a,z,p){if(JSON.stringify(a)===JSON.stringify(z))return;if(a&&z&&typeof a==='object'&&typeof z==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(z)]))eDiff(a[k],z[k],p+'.'+k);}else{eight.push({path:p,old:a,new:z});add('end-eight',p,a,z);}}eDiff(b.eight,run.eight,'eight');
const runHash=require('../../scripts/lib-run-hash').runHashOf(run);if(runHash!==b.runHash)add('runHash','runHash',b.runHash,runHash);
const byKind={};for(const x of changed)byKind[x.kind]=(byKind[x.kind]||0)+1;
const otherKinds=['side-other','economic','end-eight','runHash'];const other=otherKinds.reduce((n,k)=>n+(byKind[k]||0),0),economicDays=[];for(let i=0;i<400;i++)if(JSON.stringify(b.days[i])!==JSON.stringify(fp.days[i]))economicDays.push(i+1);
const result={canonical,canonicalSHA256:sha(canonical),originalUnchanged:true,actualDirectory:dir,actualChildCap:'1',actualDayMs:250,days:400,cells,countErrors,comparisonRc:done.rc,elapsedSec:done.elapsedSec,sourcesUnchanged:done.sourcesUnchanged,byKind,changedPopLeaves:byKind.pop||0,changedDryLeaves:byKind.dry||0,changedOtherLeaves:other,sideAggregateLeaves:byKind['side-aggregate']||0,sideKeysSame:JSON.stringify(b.side.keys)===JSON.stringify(side.keys),sideAddedKeys:side.keys.filter(k=>!b.side.keys.includes(k)),sideRemovedKeys:b.side.keys.filter(k=>!side.keys.includes(k)),economicDifferentDays:economicDays,endEightDifferences:eight,runHashSame:runHash===b.runHash,stopRequired:other>0||countErrors.length>0};
fs.writeFileSync(__dirname+'/400'+suffix+'-changed-leaves.json',JSON.stringify(changed,null,2)+'\n');fs.writeFileSync(__dirname+'/400'+suffix+'-summary.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({cells,countErrors:countErrors.length,pop:result.changedPopLeaves,dry:result.changedDryLeaves,other:result.changedOtherLeaves,byKind,stopRequired:result.stopRequired}));
