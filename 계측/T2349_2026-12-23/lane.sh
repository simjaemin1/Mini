#!/bin/bash
# lane.sh <a|b> — T2349 할 일 2: CI 밖 덤불 · 열매 하네스를 길 둘로 한 판씩. 길마다 제 나무(/home/user/w<길>) · 제 그물 이름공간 · 제 LIB_PORT_DIR. 줄 = queue.txt(하네스 이름)
L=$1; S=/home/user/sweep; cd /home/user/w$L; mkdir -p $S/claim
while :; do
  [ -e $S/stop ] && break
  f=$(flock $S/lock bash -c 'while read -r f; do [ -e '$S'/claim/$f ] || { echo '$L' > '$S'/claim/$f; echo $f; break; }; done < '$S'/queue.txt')
  [ -n "$f" ] || break
  n=${f%.js}; t0=$(date +%s)
  unshare -n bash -c "python3 /home/user/lanes/loup.py; export TMPDIR=/home/user/tmp$L LIB_PORT_DIR=/tmp/lp-$L TIMEOUT_SEC=1800 DRAIN_SEC=1; bash scripts/run-regress.sh $f" > $S/$n.log 2>&1; rc=$?
  printf "%s\t%s\t%s\t%s\n" "$n" "$rc" "$(( $(date +%s)-t0 ))" "$(cut -d' ' -f1 /proc/loadavg)" >> $S/results.tsv
done
touch $S/done-$L
