'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),{DatabaseSync}=require('node:sqlite'),cfg=require('../../server/zone-config');
const [src,runs]=process.argv.slice(2),s=JSON.parse(fs.readFileSync(path.join(src,'stop-45.json'))),db=new DatabaseSync(path.join(src,'w.db'),{readOnly:true}),z=cfg.ZONES.hanbando;
const east=db.prepare('SELECT id,cx FROM villages ORDER BY id').all().map(v=>({id:v.id,lambda:cfg.lonOf((z.worldOffsetX||0)+v.cx*32+16)})).sort((a,b)=>b.lambda-a.lambda)[0];db.close();const result=[];
for(const [tag,wanted] of [['midday',4],['lastframe',6]]){
 const D=path.join(runs,tag),P=JSON.parse(fs.readFileSync(path.join(D,'progress.json'))),opts=P.env.NODE_OPTIONS,pattern=/\S*\/(?:war\/midcut-hook|midcut-(?:phase|resume)-hook)\.js/g,m=opts.match(pattern)||[];
 assert.equal(m.length,1,'exactly one cut hook');assert.equal(m[0],path.resolve(__dirname,'midcut-phase-hook.js'));
 const rows=fs.readFileSync(path.join(D,'midcut.jsonl'),'utf8').trim().split('\n').map(JSON.parse),cuts=rows.filter(r=>r.CUT);assert.equal(cuts.length,1);assert(!rows.some(r=>r.NOCUT));const c=cuts[0].CUT;
 assert.equal(c.day,45);assert.equal(c.dayFrame,wanted);assert.equal(c.rule,`phase:45:${wanted}`);
 const anchor=s.epoch+(c.lgd-east.lambda)*s.dayMs,next=anchor+s.dayMs,fraction=(c.V-anchor)/s.dayMs,remaining=next-c.V,frameMs=33.333333;
 if(tag==='midday')assert(fraction>=0.5&&fraction<0.75,'actual solar midday range, cannot accept last idle');
 else assert(remaining>0&&remaining<frameMs,'actual last idle before next canonical local deadline');
 const offset=JSON.parse(fs.readFileSync(path.join(D,'phase-offset.json')));assert.equal(offset.phaseOffset,offset.stopFrames+1-offset.dayFirstFrame);assert.equal(c.dayFrame,c.frame-1+offset.phaseOffset);
 result.push({tag,kind:'CUT',hook:m[0],sourceOffset:offset,actual:c,dayMs:s.dayMs,epoch:s.epoch,east,anchor,next,fraction,remaining,frameMs,lastIdle:remaining>0&&remaining<frameMs});
}
console.log(JSON.stringify(result,null,2));
