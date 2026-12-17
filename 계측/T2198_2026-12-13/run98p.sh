#!/bin/bash
# run83.sh <이름> <추가 env JSON> — T2198 문 로그 꼴 판(live-d100b 날 100 → 130 · 마디 115 · 관찰기 obs65 + obs83 · 값 무변)
w=$1; X=$2; R=/dev/shm/t2198; mkdir -p $R; D=$R/$w; cd /tmp/t1974/flip
if [ ! -f $D/progress.json ]; then mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
  node -e '
const fs=require("fs"),D=process.argv[1],p=D+"/progress.json",o=JSON.parse(fs.readFileSync(p));
o.dir=D;o.done=false;o.days=104;o.cuts=[];o.tries=0;
o.env=Object.assign({T577_BODY:"1",LIVE_OUT:D+".live.jsonl",NODE_OPTIONS:"--require /tmp/t2198/pre4.cjs --require /tmp/t2165/obs65.cjs --require /tmp/t2183/obs83.cjs --require /tmp/t2198/obs98.cjs"},JSON.parse(process.argv[2]||"{}"));fs.writeFileSync(p,JSON.stringify(o,null,1));' $D "$X"
fi
setsid node scripts/t1308-long-run.js --resume $D >> $R/$w.runner.log 2>&1 &
echo "띄움 pid $! $(TZ=Asia/Seoul date +%H:%M)" >> $R/$w.runner.log
