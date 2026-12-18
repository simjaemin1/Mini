#!/bin/bash
# 한 판: one.sh <팔이름> <n> [ENV목록]
cd /home/user/Mini; M=$(cat /home/user/us2270/main.txt)
A="$1=$M"; [ -n "$3" ] && A="$A:$3"
node scripts/us-line.js run --dir /home/user/us2270/run --tpl /home/user/us2270/tpl/tpl-t100.db --n $2 --arm "$A" > /home/user/us2270/one-$1$2.log 2>&1
echo "rc=$?"; tail -1 /home/user/us2270/run/us-line.log
