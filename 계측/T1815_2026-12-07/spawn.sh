#!/usr/bin/env bash
# T1815 — 피커 훅 판: nocap = T1804 ㉠ 날 100 체크포인트 → 200 · off = T1779 base 날 400 체크포인트 → 450 (가상 시계 · 같은 env + 훅)
ARM=$1
if [ "$ARM" = nocap ]; then B=/home/user/t1804/nocap/run; DAYS=200; CK=100; else B=/home/user/t1779/base/run; DAYS=450; CK=400; fi
O=/home/user/t1815/$ARM/run; mkdir -p "$O" /home/user/t1815/$ARM/tmp; cp -a "$B/ck" "$O/"; cp "$B/progress.json" "$O/progress.json"
ARM=$ARM O=$O DAYS=$DAYS CK=$CK node -e '
const fs=require("fs"),f=process.env.O+"/progress.json",p=JSON.parse(fs.readFileSync(f)),A=process.env.ARM;
p.dir=process.env.O; p.tag=A; p.ck=+process.env.CK; p.done=false; p.tries=0; p.days=+process.env.DAYS; p.segs=p.segs.filter(s=>s.to<=p.ck); delete p.ended;
let no=p.env.NODE_OPTIONS.replace(/ --require \S*war-hook2?\.cjs/g,"").replace("--max-old-space-size=6144","--max-old-space-size=6144 --require /home/user/t1815/pick-hook.cjs");
p.env.T1815_OUT="/home/user/t1815/"+A+"/pick.json";
if(A==="nocap"){ no+=" --require /home/user/t1804/war-hook2.cjs"; p.env.T1804_OUT="/home/user/t1815/nocap/war.json"; p.env.T1804_AT="150,200"; }
else { delete p.env.T1708_ORE_DEMAND; no+=" --require /home/user/t1799/war-hook.cjs"; p.env.T1799_OUT="/home/user/t1815/off/war.json"; p.env.T1799_AT="450"; p.env.T1331_PROBE_OUT="/home/user/t1815/off/probe.jsonl"; }
p.env.NODE_OPTIONS=no; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log(A,p.ck,p.days,p.segs.length,p.cuts,no);'
cd /home/user/wt-farm && TMPDIR=/home/user/t1815/$ARM/tmp exec node scripts/t1308-long-run.js --resume "$O"
