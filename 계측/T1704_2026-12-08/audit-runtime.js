'use strict';
const fs=require('fs'),assert=require('assert'),p=__dirname,root='/workspace/scratch/t1704/audit-input/',read=f=>JSON.parse(fs.readFileSync(f));
const expected={'before60':'unset','off60':'0','on60-warm':'1','on60-cold':'1'},results={};
for(const [name,flag]of Object.entries(expected)){
 const at=root+name+'/',prog=read(at+'progress.json'),start=read(p+'/'+name+'.started'),done=read(p+'/'+name+'.done');assert(prog.done);assert.strictEqual(done.rc,0);assert(done.elapsedSec<1800&&done.sourcesUnchanged&&!done.childrenAfterCleanup.length);
 const segments=[];for(const seg of prog.segs){const c=read(at+'seg-'+seg.from+'.json.clear.json');assert.strictEqual(c.flag,flag);assert.strictEqual(c.actualChildCap,'unset');assert.strictEqual(c.dayMs,250);segments.push({from:seg.from,to:seg.to,actualChildFlag:c.flag,actualChildCap:c.actualChildCap,dayMs:c.dayMs});}
 results[name]={command:start.command,node:start.node,elapsedSec:done.elapsedSec,actualChildren:segments};
}
assert.deepStrictEqual(results['on60-cold'].actualChildren.map(s=>s.from),[0,32]);
assert.deepStrictEqual(results['on60-warm'].actualChildren.map(s=>s.from),[0]);
fs.writeFileSync(p+'/runtime-summary.json',JSON.stringify(results,null,2)+'\n');console.log('actual child flags unset/0/1/1; cap unlimited/day250; exact restart D32; all boards rc0 <30m and frozen');
