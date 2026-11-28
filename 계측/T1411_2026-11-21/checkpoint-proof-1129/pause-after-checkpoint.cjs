'use strict';
// Diagnostic parent only. Use a CLI preload, never NODE_OPTIONS inherited by a zone.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const args=process.argv;
const arg=k=>{const i=args.indexOf(k);return i<0?null:args[i+1];};
const directory=fs.realpathSync(path.resolve(arg('--resume')||'/'));
const allowed=fs.realpathSync('/tmp/t1411/checkpoint-proof')+path.sep;
assert(directory.startsWith(allowed),'diagnostic directory required; canonical worlds forbidden');
const goal=Number(arg('--t1411-proof-stop'));
assert(Number.isInteger(goal)&&goal>0,'explicit diagnostic checkpoint required');
const marker=JSON.parse(fs.readFileSync(path.join(directory,'proof-case.json'),'utf8'));
assert(marker.kind==='checkpoint-frequency-proof'&&marker.stopCheckpoint===goal);
assert(['ON','OFF'].includes(marker.arm));
assert(path.resolve(marker.directory)===directory);
assert(path.resolve(args[1])===path.join(path.resolve(marker.sourceRoot),'scripts/t1308-long-run.js'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert(sha(args[1])===marker.runnerSha256,'runner source changed');
if(!marker.fixtureOnly){
 assert(process.versions.node==='22.23.0'&&process.versions.modules==='127');
 assert(path.resolve(marker.sourceRoot)==='/tmp/t1411/fast');
 const manifest=JSON.parse(fs.readFileSync('/tmp/t1411/candidate-manifest.json','utf8'));
 assert(marker.runnerSha256===manifest.featureSource['scripts/t1308-long-run.js']);
}
const progressFile=path.join(directory,'progress.json');
function progress(){
 const p=JSON.parse(fs.readFileSync(progressFile,'utf8'));
 assert(p.days===730&&p.every===2&&p.seed===1020&&!p.done&&!p.cuts&&!p.crashAt,'keep the original non-final 730-day path');
 assert(p.tag===marker.arm);
 assert(path.resolve(p.dir)===directory&&p.ck<=goal);
 assert(p.env.VILLAGE_NPC_CAP==='Infinity'&&p.env.VILLAGE_DAY_MS==='1440000');
 assert(p.env.T745_VCLOCK==='1'&&p.env.T1244_BODY_MS==='10000');
 assert(marker.arm==='ON'?p.env.T1411_TERR_FAST==='1':!p.env.T1411_TERR_FAST||p.env.T1411_TERR_FAST==='0');
 return p;
}
progress();
const rename=fs.renameSync.bind(fs);
fs.renameSync=function(from,to){
 const result=rename(from,to);
 if(path.resolve(String(to))!==progressFile)return result;
 const p=progress();
 if(p.ck<goal)return result;
 const last=p.segs[p.segs.length-1];
 assert(last&&last.to===goal&&last.code===0,'successful normal segment required');
 const ck=path.join(directory,'ck');
 assert(fs.readFileSync(path.join(ck,'day'),'utf8').trim()===String(goal));
 for(const f of ['w.db','state.json',`stop-${goal}.json`,`phase-${goal}.json`,`keep-${goal}.json`])assert(fs.statSync(path.join(ck,f)).size>0,f);
 const output=path.join(directory,'diagnostic-pause.json');
 if(!fs.existsSync(output)){
  const record={kind:'diagnostic-parent-paused-after-normal-checkpoint',checkpoint:goal,
   fullTargetDays:p.days,fullTargetCompleted:false,equivalenceProven:false,
   nativeSegmentExit:last.code,canonicalStudyChanged:false,fixtureOnly:!!marker.fixtureOnly};
  fs.writeFileSync(output+'.tmp',JSON.stringify(record,null,1)+'\n');rename(output+'.tmp',output);
 }
 // The original runner saved P.ck after awaiting the native child's exit and commitCk.
 // Pause before its next while iteration can spawn another child; do not signal a zone.
 process.exit(0);
};
