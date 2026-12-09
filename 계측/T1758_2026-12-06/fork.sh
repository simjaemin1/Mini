#!/bin/bash
# T1758 — 날 730 체크포인트(T1738 · /mnt/project-files/worlds/T1738/sbc-1020-d730-ck.tgz 와 같은 것 · /tmp/t1738/W/ck)를 새 폴더로 떠서 <코드 트리>로 잇는다.
#   쓰는 법: fork.sh <팔 이름> <코드 트리> <판 날> <끊는 날(쉼표 · 없으면 -)> [KEY=VAL ...]   — KEY=VAL 은 progress.json env 에(손잡이는 모듈 상수 → 마디 아이 프로세스에서 선다)
#   늘 넣는 것: 관찰기(S2 t1696 · T1738 날 줄 T1738_DAILY) · SBC_HOOK(경제 날 지문 — progress env 밖이라 부를 때 준다)
set -eu
ARM=$1 TREE=$2 DAYS=$3 CUTS=$4; shift 4
D=/tmp/t1758/$ARM; rm -rf $D; mkdir -p $D; cp -r /tmp/t1738/W/ck $D/ck
TREE=$TREE ARM=$ARM D=$D DAYS=$DAYS CUTS=$CUTS EXTRA="$*" node -e '
const fs=require("fs");const p=JSON.parse(fs.readFileSync("/tmp/t1738/W/progress.json"));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=+process.env.DAYS;p.cuts=[250,500,730].concat(process.env.CUTS==="-"?[]:process.env.CUTS.split(",").map(Number));p.ck=730;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=730);
const e=p.env;e.NODE_OPTIONS="--require "+process.env.TREE+"/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs";e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";
for(const kv of (process.env.EXTRA||"").split(" ").filter(Boolean)){const i=kv.indexOf("=");e[kv.slice(0,i)]=kv.slice(i+1);}
fs.writeFileSync(process.env.D+"/progress.json",JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(e));'
cd $TREE && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1758/$ARM.out 2>&1
