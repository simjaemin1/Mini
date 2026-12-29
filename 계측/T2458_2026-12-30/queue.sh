#!/bin/bash
# 네 판(하나씩) + 첫 밥 짧은 꼴(네 철) — 켬 판은 다 "어느 물에서나"(SAME=all)
D=$(cd "$(dirname "$0")" && pwd); W=/home/user/t2458/winter.db; export G=어촌1
SAME=all bash $D/run.sh s-all none 0; SAME=all bash $D/run.sh w-all $W 319
(cd $D/../..; NODE_OPTIONS="${NODE_OPTIONS:-} -r $D/everywhere.js" T2152_FISH_SAME_RULE=1 T2360_SHORT=1 node scripts/e2e-first30.js --no-bait --out /home/user/t2458/f30all > /home/user/t2458/first30-all.txt 2>&1; echo "EXIT $?" >> /home/user/t2458/first30-all.txt)
SAME=0 bash $D/run.sh s-off none 0; SAME=0 bash $D/run.sh w-off $W 319
touch /home/user/t2458/ALLDONE
