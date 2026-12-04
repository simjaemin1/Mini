'use strict';
// Completion gate: rc=0/diff=0 cannot substitute for the actual requested cut.
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const [dir,rule]=process.argv.slice(2),file=path.join(dir,'midcut.jsonl'),raw=fs.readFileSync(file,'utf8');
const rows=raw.trim().split('\n').map(JSON.parse),cuts=rows.filter(r=>r.CUT).map(r=>r.CUT);
assert(!rows.some(r=>r.NOCUT),'NOCUT/fallback is not the requested corner');
assert.strictEqual(cuts.length,1,'exactly one actual CUT required');
const c=cuts[0];assert.strictEqual(c.rule,rule);assert(Number.isFinite(c.V)&&Number.isInteger(c.day)&&Number.isInteger(c.frame));
if(rule==='fight')assert(c.bodies>0&&c.fights>0&&c.units>0,'live battle context and units required');
else if(rule==='bandit')assert(c.t1608Bandits>0&&c.t1608BanditPids.length===c.t1608Bandits,'actual embodied bandits required');
else if(rule==='caravan')assert(c.t1608Moving.some(p=>['outbound','inbound'].includes(p.phase)&&(p.dx!==0||p.dy!==0)&&p.prog>0&&p.prog<p.len),'actual mid-route movement required');
else if(rule.startsWith('phase:')){const[,day,frame]=rule.split(':').map(Number);assert.strictEqual(c.day,day);assert.strictEqual(c.dayFrame,frame);}
else throw Error('unknown requested cut '+rule);
const proof={kind:'CUT',rule,rawFile:file,rawSha256:crypto.createHash('sha256').update(raw).digest('hex'),actual:c};
fs.writeFileSync(path.join(dir,'cut-assert.json'),JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
