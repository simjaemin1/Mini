#!/bin/bash
# 벽 0 판 날 72 CPU 프로파일 120초: prof.sh <이름> <0|1>
N=$1; F=$2; cd /home/user/t1983/tools
NO="NODE_OPTIONS=--require /home/user/t1962/tools/t1951-obs.cjs --require /home/user/t1981/tools/t1970-bind.cjs --require /home/user/wt/scripts/t650-print.js --require /home/user/t1908/tools/t1879-obs.cjs"
(DAYS=73 bash arm.sh $N T1951_KILL=72:21600 T1989_WALL_STAY=$F "$NO" > ../$N.sh.log 2>&1) &
for i in $(seq 1 400); do sleep 2; grep -q '"d":71,"why":"day"' ../$N.obs.jsonl 2>/dev/null && break; done
sleep 20
P=$(pgrep -f "server/zone.js" | head -1); echo "zone pid $P"; ps -o pid,args -p $P | cut -c1-150
cd /home/user/wt && node /home/user/t2006tools/cpuprof.js $P 120 /home/user/t2006tools/$N.cpuprofile > /home/user/t2006tools/$N.sum.txt 2>&1
wait; rm -rf /home/user/t1983/$N; echo end
