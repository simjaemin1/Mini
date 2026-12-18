#!/bin/bash
# 한 판: one.sh <팔이름> <n> [ENV목록] — 낮 전체 창(T2280 기본) · us-line 은 있는 판을 건너뜀
cd /home/user/Mini; M=$(cat /home/user/us2280/main.txt)
A="$1=$M"; [ -n "$3" ] && A="$A:$3"
node scripts/us-line.js run --dir /home/user/us2280/run --tpl /home/user/us2280/tpl/tpl-t100.db --n $2 --arm "$A" > /home/user/us2280/one-$1$2.log 2>&1
echo "rc=$?"; tail -1 /home/user/us2280/run/us-line.log
