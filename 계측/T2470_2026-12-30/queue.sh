#!/bin/bash
# 첫 밥 네 철(짧은 꼴) → 정본 판이 끝나기를 기다림 → 손님 판 셋을 하나씩
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/w/autumn.db; L=/home/user/t2470; mkdir -p $L; export G=어촌1
[ -s $L/first30.txt ] || (cd $D/../..; env -u T2464_FISH_MIX -u T609_BIG_WINDOW T2360_SHORT=1 node scripts/e2e-first30.js --no-bait --out $L/f30 > $L/first30.txt 2>&1; echo "EXIT $?" >> $L/first30.txt)
while pgrep -f server-baseline-check.js > /dev/null; do sleep 10; done
MIX=1 bash $D/run.sh s-on none 0; MIX=1 bash $D/run.sh a-on $W 240; MIX=0 bash $D/run.sh a-off $W 240
touch $L/ALLDONE
