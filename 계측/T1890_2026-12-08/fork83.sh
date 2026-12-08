#!/bin/bash
# T1883 — 지금 가지(bg) 코드로 · T1840 fork40.sh 꼴 · T1793 fork.sh 꼴 + 손잡이 env 덧붙임 · 관찰기 t1797-obs(세 마을 + 떠난 이 나이 + T1641 몫 + 세계 떠남 날 줄)
#   fork.sh <팔> <tgz> <ck 날> <끝 날+1> <끊는 날> <앞 cuts> <덧붙일 env "K=V K=V"> [덧붙일 --require 파일]
set -eu
ARM=$1 TGZ=$2 CK=$3 DAYS=$4 CUTS=$5 PRE=$6 XENV=${7:-} XREQ=${8:-}
D=/tmp/t1797/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf $TGZ
ARM=$ARM D=$D CK=$CK DAYS=$DAYS CUTS=$CUTS PRE=$PRE XENV="$XENV" XREQ="$XREQ" node -e '
const fs=require("fs"),f=process.env.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=+process.env.DAYS;p.cuts=process.env.PRE.split(",").map(Number).filter(x=>x<=+process.env.CK).concat(process.env.CUTS?process.env.CUTS.split(",").map(Number):[]);p.ck=+process.env.CK;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=+process.env.CK);
const e=p.env;e.NODE_OPTIONS="--require /home/user/bg/scripts/t1840-war-hook.cjs --require /home/user/bg/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs --require /home/user/bg/scripts/t1797-obs.cjs"+(process.env.XREQ?" --require "+process.env.XREQ:"");e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";e.T1793_V="임업2,농촌1,임업1";
for(const kv of (process.env.XENV||"").split(" ").filter(Boolean)){const i=kv.indexOf("=");e[kv.slice(0,i)]=kv.slice(i+1);}
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(p.cuts),Object.entries(e).filter(([k])=>/T1405|T1641|NODE_OPT/.test(k)).map(x=>x.join("=")).join(" "));'
cd /home/user/bg && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1797/$ARM.out 2>&1
