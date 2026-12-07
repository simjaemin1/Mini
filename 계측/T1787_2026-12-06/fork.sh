#!/bin/bash
# T1787 — 체크포인트 tgz 를 풀어 S5 가지 worktree(/home/user/s5wt · 02a78103b)로 잇는다(T1772 fork.sh 꼴 · 판 날 · 끊는 날을 인자로).
#   쓰는 법: fork.sh <팔> <tgz> <ck 날> <판 날> <끊는 날(쉼표)>   — 손잡이는 tgz 안 progress.json env 그대로 · 관찰기 · 날 줄 · 경제 지문만 다시 건다.
set -eu
ARM=$1 TGZ=$2 CK=$3 DAYS=$4 CUTS=$5
D=/tmp/t1787/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf $TGZ
ARM=$ARM D=$D CK=$CK DAYS=$DAYS CUTS=$CUTS node -e '
const fs=require("fs"),f=process.env.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=+process.env.DAYS;p.cuts=[250,500,730,852,926,963,1000].filter(x=>x<=+process.env.CK).concat(process.env.CUTS?process.env.CUTS.split(",").map(Number):[]);p.ck=+process.env.CK;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=+process.env.CK);
const e=p.env;e.NODE_OPTIONS="--require /home/user/s5wt/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs";e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(p.cuts),JSON.stringify(e));'
cd /home/user/s5wt && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1787/$ARM.out 2>&1
