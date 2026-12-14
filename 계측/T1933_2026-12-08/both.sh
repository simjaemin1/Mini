#!/bin/bash
# 팔 + 프로파일: bash both.sh <이름> [KEY=VAL …]
NAME=$1; R=/home/user/t1933
bash $R/tools/arm.sh "$@" &
A=$!
for i in $(seq 1 60); do sleep 5; grep -q "econ 날 70 · 1" $R/$NAME/progress.txt 2>/dev/null && break; done
P=$(pgrep -f "server/zone.js" | head -1)
cd $R && node tools/prof.js $P prof-$NAME 14 60 > prof-$NAME.log 2>&1 &
wait $A; sleep 2; pkill -f "tools/prof.js $P" ; echo DONE >> $R/$NAME.runner.log
