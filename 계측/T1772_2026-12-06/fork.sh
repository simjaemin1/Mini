#!/bin/bash
# T1772 — 날 852 체크포인트 tgz 를 풀어 S5 가지 worktree(/home/user/s5wt · 02a78103b)로 852 → 1,000 잇는다(마디 852-926-1,000 · 끝 마디 1,000 → 1,001 은 체크포인트를 남기려는 하루).
#   쓰는 법: fork.sh <팔> <tgz>   — 손잡이는 tgz 안 progress.json env 그대로(끔 = 손잡이 없음 · FR = ⓕ+ⓡ 여덟) · 관찰기 · 날 줄 · 경제 지문만 다시 건다.
set -eu
ARM=$1 TGZ=$2
D=/tmp/t1772/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf $TGZ
ARM=$ARM D=$D node -e '
const fs=require("fs"),f=process.env.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=1001;p.cuts=[250,500,730,852,926,1000];p.ck=852;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=852);
const e=p.env;e.NODE_OPTIONS="--require /home/user/s5wt/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs";e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";delete e.T1708_ORE_DEMAND;
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(e));'
cd /home/user/s5wt && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1772/$ARM.out 2>&1
