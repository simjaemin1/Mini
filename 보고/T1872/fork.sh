#!/bin/bash
# fork.sh <팔> <끝 날> <끊는 날 쉼표> [env k=v ...] — T1787 FR-d1130 을 풀어 main 코드로 --resume
ARM=$1 END=$2 CUTS=$3; shift 3
D=/tmp/t1872/$ARM; rm -rf $D; mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1787/FR-d1130-ck.tgz
ARM=$ARM D=$D END=$END CUTS=$CUTS EXTRA="$*" node -e '
const fs=require("fs"),f=process.env.D+"/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir=process.env.D;p.tag=process.env.ARM;p.days=+process.env.END+1;p.cuts=[250,500,730,852,926,963,1000,1045,1090,1130].concat(process.env.CUTS.split(",").map(Number));p.ck=1130;p.tries=0;p.done=false;p.segs=p.segs.filter(s=>s.to<=1130);
const e=p.env;delete e.T1738_OBS;delete e.T1738_DAILY;e.NODE_OPTIONS="--require /tmp/t1872/obs72.cjs --require /home/user/Mini/scripts/server-baseline-check.js";e.OBS72_ROOT="/home/user/Mini";e.OBS72_OUT=process.env.D+"/obs.json";
for(const kv of (process.env.EXTRA||"").split(" ").filter(Boolean)){const [k,v]=kv.split("=");e[k]=v;}
fs.writeFileSync(f,JSON.stringify(p,null,1));console.log(process.env.ARM,JSON.stringify(e));'
cd /home/user/Mini && s=$(date +%s); SBC_HOOK=1 node scripts/t1308-long-run.js --resume $D > /tmp/t1872/$ARM.out 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /tmp/t1872/$ARM.done
rm -rf $D/ck $D/w.db*
