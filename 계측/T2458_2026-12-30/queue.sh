#!/bin/bash
# 네 판 + 첫 밥 짧은 꼴(같은 규칙 켬 · 네 철)을 차례로
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/t2458/winter.db; export G=어촌1
SAME=1 bash $D/run.sh s-on none 0; SAME=1 bash $D/run.sh w-on $W 319
SAME=0 bash $D/run.sh s-off none 0; SAME=0 bash $D/run.sh w-off $W 319
cd $D/../..; T2152_FISH_SAME_RULE=1 T2360_SHORT=1 node scripts/e2e-first30.js --no-bait --out /home/user/t2458/f30on > /home/user/t2458/first30-on.txt 2>&1; echo "EXIT $?" >> /home/user/t2458/first30-on.txt
touch /home/user/t2458/ALLDONE
