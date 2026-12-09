#!/usr/bin/env bash
# T1799 — T1779 날 400 체크포인트에서 끔/켬 400 → 500 (날 450 · 500 에 편성 읽기)
ARM=$1; B=/home/user/t1779/base/run; O=/home/user/t1799/$ARM/run
mkdir -p "$O" /home/user/t1799/$ARM/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
ARM=$ARM O=$O node -e '
const fs=require("fs"),f=process.env.O+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.O; p.tag=process.env.ARM; p.ck=400; p.done=false; p.tries=0; p.days=500; p.segs=p.segs.filter(s=>s.to<=400);
if(process.env.ARM==="on") p.env.T1708_ORE_DEMAND="1"; else delete p.env.T1708_ORE_DEMAND;
p.env.T1331_PROBE_OUT="/home/user/t1799/"+process.env.ARM+"/probe.jsonl";
p.env.NODE_OPTIONS=p.env.NODE_OPTIONS+" --require /home/user/t1799/war-hook.cjs";
p.env.T1799_OUT="/home/user/t1799/"+process.env.ARM+"/war.json"; p.env.T1799_AT="401,450,500";
fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log(process.env.ARM,p.ck,p.days,p.segs.length,p.env.T1708_ORE_DEMAND);'
cd /home/user/wt-farm && TMPDIR=/home/user/t1799/$ARM/tmp exec node scripts/t1308-long-run.js --resume "$O"
