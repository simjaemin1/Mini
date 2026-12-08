#!/bin/bash
# T1860 — 뜬 세계(T1787 FR 날 1,130 체크포인트)를 이 가지(main 합친 끝)로 잇는다. T1787 fork.sh 꼴.
#   쓰기: fork.sh <팔> <판 날(끝 날+1)> <끊는 날(쉼표 · 끝 날)> [env ...]   — 손잡이는 progress.json env 그대로 + 덧 env
set -eu
ARM=$1 DAYS=$2 CUTS=$3; shift 3
R=/tmp/t1860; D=$R/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
H=/home/user/wt/계측
EXTRA="$*" ARM=$ARM D=$D DAYS=$DAYS CUTS=$CUTS R=$R H=$H node -e '
const fs=require("fs"),E=process.env,f=E.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=E.D;p.tag=E.ARM.toLowerCase();p.days=+E.DAYS;p.cuts=[250,500,730,852,926,963,1000,1045,1090,1130].concat(E.CUTS.split(",").map(Number));p.ck=1130;p.tries=0;p.done=false;delete p.ended;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;delete e.T1738_OBS;delete e.T1738_DAILY;
e.NODE_OPTIONS=["--require "+E.H+"/T1849_2026-12-07/t1849-pick-hook.cjs","--require /home/user/wt/scripts/server-baseline-check.js","--require "+E.H+"/T1851_2026-12-07/t1851-obs.cjs","--require "+E.H+"/T1860_2026-12-07/t1860-people.cjs","--require "+E.H+"/T1857_2026-12-07/t1857-fake.cjs"].join(" ");
e.T1847_OUT=E.R+"/"+E.ARM+".jsonl";e.T1849_OUT=E.R+"/"+E.ARM+".pick.jsonl";e.T1855_OUT=E.R+"/"+E.ARM+".people.jsonl";e.T1857_LOG=E.R+"/"+E.ARM+".fake.jsonl";
for(const kv of (E.EXTRA||"").split(" ").filter(Boolean)){const i=kv.indexOf("=");e[kv.slice(0,i)]=kv.slice(i+1);}
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(E.ARM,JSON.stringify(p.cuts),JSON.stringify(e));'
rm -f $R/$ARM.jsonl $R/$ARM.pick.jsonl $R/$ARM.people.jsonl $R/$ARM.fake.jsonl
cd /home/user/wt && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > $R/$ARM.out 2>&1
echo "RC=$?" >> $R/$ARM.out
