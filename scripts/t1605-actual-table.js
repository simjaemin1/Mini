#!/usr/bin/env node
'use strict';
// T1605 관측 자료 집계(제품/세계 호출 없음).
const fs = require('fs'), path = require('path');
for (const dir of process.argv.slice(2)) {
  const rows = JSON.parse(fs.readFileSync(path.join(dir,'actual.json')));
  const S = JSON.parse(fs.readFileSync(path.join(dir,'summary.json')));
  const nd = rows.filter(r=>r.notDispatched), labels={}, scale={}, allScale={};
  const sum = (to,from) => {for (const [k,v] of Object.entries(from)) to[k]=(to[k]||0)+v;};
  for (const r of nd) {sum(labels,r.labels);sum(scale,r.scale);}
  for (const r of rows) sum(allScale,r.scale);
  const run=JSON.parse(fs.readFileSync(path.join(dir,'run.json')));
  console.log(JSON.stringify({dir,bodyDays:S.bodyDays,funnel:S.funnel,reasons:S.reasons,notDispatched:nd.length,expectedNotDispatched:S.reasons.not_dispatched||0,noLifeCall:nd.filter(r=>!r.calls).length,labels,scale,allScale,maxDisplacement:Math.max(0,...nd.map(r=>r.maxD||0)),probeVirtualSec:S.wallSec,runnerWallSec:Number(run.sec),err:S.err}));
  if(nd.length !== (S.reasons.not_dispatched||0)) process.exitCode=1;
}
