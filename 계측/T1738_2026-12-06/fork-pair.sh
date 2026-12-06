#!/bin/bash
# T1738 ④ 날 730 체크포인트(/tmp/t1738/W/ck) → 두 폴더(OFF · ON)로 떠서 청동 가지 worktree(/home/user/bcw = origin/batch/bronze-chain-why-1206) 코드로 잇는다.
#   판 날 1,095 · 끊는 날 852 · 974(마디 셋 · 한 시간 밑) · progress.json env 에 손잡이 · 관찰기 · 날 기록을 넣는다(--resume 은 이 env 만 쓴다).
set -eu
SRC=/tmp/t1738/W
for ARM in OFF ON; do
  D=/tmp/t1738/$ARM; rm -rf $D; mkdir -p $D; cp -r $SRC/ck $D/ck
  for f in $SRC/seg-*.json.t1696.json; do cp $f $D/; done
  ARM=$ARM D=$D node -e '
const fs=require("fs");const p=JSON.parse(fs.readFileSync("/tmp/t1738/W/progress.json"));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=1095;p.cuts=[250,500,730,852,974];p.ck=730;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=730);
const e=p.env;e.NODE_OPTIONS="--require /home/user/bg/scripts/t1738-obs-wrap.cjs";e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";
if(process.env.ARM==="ON")e.T1708_ORE_DEMAND="1";else delete e.T1708_ORE_DEMAND;
fs.writeFileSync(process.env.D+"/progress.json",JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(e));'
done
cd /home/user/bcw
node scripts/t1308-long-run.js --resume /tmp/t1738/OFF > /tmp/t1738/OFF.out 2>&1 &
node scripts/t1308-long-run.js --resume /tmp/t1738/ON > /tmp/t1738/ON.out 2>&1 &
wait
