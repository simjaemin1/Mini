#!/bin/bash
# lane2.sh <a|b> — 브라우저는 run-regress · 그 밖은 ci-class --measure(표에 올릴 초 · 초록을 같은 판에서 얻는다)
L=$1; S=/home/user/sweep; cd /home/user/w$L; mkdir -p $S/claim
while [ ! -e $S/done-$L ]; do sleep 2; done
while :; do
  [ -e $S/stop2 ] && break
  f=$(flock $S/lock bash -c 'while read -r f; do [ -e '$S'/claim/$f ] || { echo '$L' > '$S'/claim/$f; echo $f; break; }; done < '$S'/queue.txt')
  [ -n "$f" ] || break
  n=${f%.js}; t0=$(date +%s); rm -rf /home/user/tmp$L/*; rm -f $S/$n.m.log
  if grep -qP "^$f\t라" /tmp/t/off.txt; then
    unshare -n bash -c "python3 /tmp/loup.py >/dev/null; export TMPDIR=/home/user/tmp$L LIB_PORT_DIR=/tmp/lp-$L TIMEOUT_SEC=1800 DRAIN_SEC=1; bash scripts/run-regress.sh $f" > $S/$n.log 2>&1; rc=$?; r=run
  else
    unshare -n bash -c "python3 /tmp/loup.py >/dev/null; export TMPDIR=/home/user/tmp$L LIB_PORT_DIR=/tmp/lp-$L SWEEP_LOG=$S/$n.m.log; node scripts/ci-class.js --measure --server --cap 1800 --only $f" > $S/$n.log 2>&1
    r=$(tail -1 $S/$n.log); rc=$(grep -q '빨' $S/$n.log && echo 1 || echo 0)
  fi
  printf "%s\t%s\t%s\t%s\t%s\n" "$n" "$rc" "$(( $(date +%s)-t0 ))" "$(cut -d' ' -f1 /proc/loadavg)" "$r" >> $S/results.tsv
done
touch $S/done2-$L
