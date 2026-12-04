'use strict';
const fs=require('fs'),path=require('path'),{DatabaseSync}=require('node:sqlite'),cfg=require('../../server/zone-config');
const src=process.argv[2],runs=process.argv[3],s=JSON.parse(fs.readFileSync(path.join(src,'stop-45.json'))),db=new DatabaseSync(path.join(src,'w.db'),{readOnly:true});
const z=cfg.ZONES.hanbando,east=db.prepare('SELECT id,cx FROM villages ORDER BY id').all().map(v=>({id:v.id,lambda:cfg.lonOf((z.worldOffsetX||0)+v.cx*32+16)})).sort((a,b)=>b.lambda-a.lambda)[0];
const cuts=[];
for(const tag of ['midday','lastframe']){const rows=fs.readFileSync(path.join(runs,tag,'midcut.jsonl'),'utf8').trim().split('\n').map(JSON.parse);const c=rows.find(r=>r.CUT).CUT;
 const anchor=s.epoch+(c.lgd-east.lambda)*s.dayMs,next=anchor+s.dayMs,frameMs=33.333333;
 cuts.push({tag,worldDay:c.day,absoluteDayFrame:c.dayFrame,cutV:c.V,dayMs:s.dayMs,epoch:s.epoch,east,dayAnchor:anchor,nextOpen:next,elapsedMs:c.V-anchor,fraction:(c.V-anchor)/s.dayMs,nextOpenInMs:next-c.V,frameMs,nextFrameAt:c.V+frameMs,lastIdleFrame:c.V<next&&c.V+frameMs>=next,cutGuard:'CUT is emitted only after S.tickJobs and S._t731 are both false; otherwise busy-skip returns before the CUT writer'});
}
db.close();console.log(JSON.stringify(cuts,null,2));
