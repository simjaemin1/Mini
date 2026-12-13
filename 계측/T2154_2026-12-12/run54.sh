#!/bin/bash
# run54.sh loc — T2154 켬 판(켬 나무 /tmp/t1974/flip · 가상 시계 · T577_BODY) · 끊기면 같은 명령으로 ck 에서 이어 감 · 한 번 상한 115분
w=$1; R=/home/user/t2154; mkdir -p $R; D=$R/$w; cd /tmp/t1974/flip
if [ ! -f $D/progress.json ]; then
  if [ $w = loc ]; then mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
    node -e '
const fs=require("fs"),D=process.argv[1],p=D+"/progress.json",o=JSON.parse(fs.readFileSync(p));
o.dir=D;o.done=false;o.days=130;o.cuts=[115];o.tries=0;
o.env={T577_BODY:"1",T2154_SIDE_SITES:"1",LIVE_OUT:D+".live.jsonl",NODE_OPTIONS:"--require /tmp/t2154/obs54.cjs"};fs.writeFileSync(p,JSON.stringify(o,null,1));' $D
    setsid node scripts/t1308-long-run.js --resume $D >> $R/$w.runner.log 2>&1 &
  else
    env T577_BODY=1 LIVE_OUT=$D.live.jsonl NODE_OPTIONS="--require /tmp/t2154/obs54.cjs" setsid node scripts/t1308-long-run.js 120 1020 --dir $D --tag new --cuts 40,80 >> $R/$w.runner.log 2>&1 &
  fi
else
  node -e 'const fs=require("fs"),p=process.argv[1]+"/progress.json",o=JSON.parse(fs.readFileSync(p));o.tries=0;o.env=o.env||{};o.env.LIVE_OUT=process.argv[1]+".live.jsonl";fs.writeFileSync(p,JSON.stringify(o,null,1));' $D
  setsid node scripts/t1308-long-run.js --resume $D >> $R/$w.runner.log 2>&1 &
fi
echo "띄움 pid $! $(TZ=Asia/Seoul date +%H:%M)" >> $R/$w.runner.log
