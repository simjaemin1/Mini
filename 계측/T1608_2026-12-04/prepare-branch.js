'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const [src,dest,tag,rule,cutArg='45,60',end='66']=process.argv.slice(2);
assert(!fs.existsSync(dest),'branch destination must be new');
const P=JSON.parse(fs.readFileSync(path.join(src,'progress.json')));assert(P.done,'source must be completed');
const source=path.join(src,'checkpoint-45');assert(fs.existsSync(source),'sealed D45 checkpoint required');
fs.mkdirSync(path.join(dest,'obs'),{recursive:true});fs.mkdirSync(path.join(dest,'tmp'));fs.cpSync(source,path.join(dest,'ck'),{recursive:true});
const hashes={};for(const f of fs.readdirSync(source)){if(!fs.statSync(path.join(source,f)).isFile())continue;const a=fs.readFileSync(path.join(source,f)),b=fs.readFileSync(path.join(dest,'ck',f));assert(a.equals(b));hashes[f]=crypto.createHash('sha256').update(a).digest('hex');}
fs.writeFileSync(path.join(dest,'branch-source.json'),JSON.stringify({source,hashes,copiedByteExact:true},null,2));
P.tag=tag;P.dir=dest;P.days=+end;P.ck=45;P.done=false;P.cuts=cutArg.split(',').map(Number);P.segs=P.segs.filter(s=>s.to<=45);delete P.ended;
for(const k of Object.keys(P.env||{}))if(typeof P.env[k]==='string')P.env[k]=P.env[k].split(src).join(dest);
let phaseOffset=0;
if(rule.startsWith('phase:45:')){
 const audit=fs.readFileSync(path.join(src,'audit.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 const stop=audit.find(r=>r.stage==='pre-shutdown'&&r.day===45&&!r.resumed);
 const probe=fs.readFileSync(path.join(src,'probe.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 const first=probe.find(r=>r.G===1&&r.res===0&&r.day===45&&r.df===0);
 assert(stop&&first,'source absolute phase witnesses required');
 phaseOffset=stop.frames+1-first.f;
 fs.writeFileSync(path.join(dest,'phase-offset.json'),JSON.stringify({stopFrames:stop.frames,dayFirstFrame:first.f,nextFrame:stop.frames+1,phaseOffset}));
}
const hook=path.resolve(__dirname,rule.startsWith('phase:')?'midcut-phase-hook.js':'midcut-resume-hook.js');
const hookPattern=/\S*\/(?:war\/midcut-hook|midcut-(?:phase|resume)-hook)\.js/g;
const beforeHooks=P.env.NODE_OPTIONS.match(hookPattern)||[];assert.strictEqual(beforeHooks.length,1,'exactly one original cut hook');
P.env.NODE_OPTIONS=P.env.NODE_OPTIONS.replace(hookPattern,hook);
const afterHooks=P.env.NODE_OPTIONS.match(hookPattern)||[];assert.deepStrictEqual(afterHooks,[hook],'exactly the requested cut hook and no other cut hook');
fs.writeFileSync(path.join(dest,'hook-preflight.json'),JSON.stringify({beforeHooks,afterHooks,rule}));
Object.assign(P.env,{T1548_TAG:tag,T1548_OBS:path.join(dest,'obs'),T1548_DUMP:P.env.T1548_DUMP||'45,46,60,66',T1548_DUMP_FIRST:'1',T1572_CUT:rule==='-'?'':rule,T1572_LOG:path.join(dest,'midcut.jsonl'),T1608_AUDIT:path.join(dest,'audit.jsonl'),T1587_LOG:path.join(dest,'probe.jsonl'),T1608_PHASE_OFFSET:String(phaseOffset),T1608_KEEP_CHECKPOINT:'0',T1608_CUT_RESUMED:'1',T1608_CUT_MARK:path.join(dest,'cut-once.json'),TMPDIR:path.join(dest,'tmp')});
fs.writeFileSync(path.join(dest,'progress.json'),JSON.stringify(P,null,1));
const old=fs.readFileSync(path.join(src,'obs/day-1020.jsonl'),'utf8').split('\n').filter(l=>{try{return JSON.parse(l).day<=45;}catch(e){return false;}});fs.writeFileSync(path.join(dest,'obs/day-1020.jsonl'),old.join('\n')+'\n');
console.log(JSON.stringify({tag,days:P.days,from:45,rule,cuts:P.cuts,sourceCopied:true}));
