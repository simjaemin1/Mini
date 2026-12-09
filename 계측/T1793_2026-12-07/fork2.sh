#!/bin/bash
# T1793 — T1787 fork.sh 꼴 + 관찰기(t1793-obs 세 마을 · t1793-war 전쟁) · 코드 = S5 worktree(/home/user/s5wt · 02a78103b)
#   fork.sh <팔> <tgz> <ck 날> <끝 날+1> <끊는 날(쉼표)> <앞 cuts 목록>
set -eu
ARM=$1 TGZ=$2 CK=$3 DAYS=$4 CUTS=$5 PRE=$6
D=/tmp/t1793/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf $TGZ
ARM=$ARM D=$D CK=$CK DAYS=$DAYS CUTS=$CUTS PRE=$PRE node -e '
const fs=require("fs"),f=process.env.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.D;p.tag=process.env.ARM.toLowerCase();p.days=+process.env.DAYS;p.cuts=process.env.PRE.split(",").map(Number).filter(x=>x<=+process.env.CK).concat(process.env.CUTS?process.env.CUTS.split(",").map(Number):[]);p.ck=+process.env.CK;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=+process.env.CK);
const e=p.env;e.NODE_OPTIONS="--require /home/user/s5wt/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs --require /home/user/bg/scripts/t1793-obs.cjs --require /home/user/bg/scripts/t1793-war.cjs --require /home/user/bg/scripts/t1793-war2.cjs";e.T1738_OBS="/home/user/bcw/scripts/t1696-bronze-observe.cjs";e.T1738_DAILY="1";e.T1793_V="임업2,농촌1,임업1";
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(p.cuts),JSON.stringify(e));'
cd /home/user/s5wt && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1793/$ARM.out 2>&1
