#!/bin/bash
# T1892 — 뜬 세계(T1787 FR 날 1,130)를 이 가지 코드로 60날 잇는다(T1860 fork.sh 꼴) · fork92.sh <팔> <0|1>
set -eu
ARM=$1 ON=$2; R=/home/user/t1892/fr; D=$R/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
ARM=$ARM D=$D R=$R ON=$ON node -e '
const fs=require("fs"),E=process.env,f=E.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=E.D;p.tag=E.ARM;p.days=1191;p.cuts=[250,500,730,852,926,963,1000,1045,1090,1130,1190];p.ck=1130;p.tries=0;p.done=false;delete p.ended;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;delete e.T1738_OBS;delete e.T1738_DAILY;
e.NODE_OPTIONS="--require /home/user/Mini/scripts/server-baseline-check.js --require /home/user/t1892/obs92.cjs";
e.OBS92_ROOT="/home/user/Mini";e.OBS92_OUT=E.R+"/"+E.ARM+".json";e.OBS92_PID="1";e.T1815_FORGE_FIRE_ONCE=E.ON;
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(E.ARM,JSON.stringify(e));'
cd /home/user/Mini && SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > $R/$ARM.out 2>&1
echo "RC=$?" >> $R/$ARM.out
