#!/bin/bash
# runs.sh <나무> <태그> <판 수> — 진단 사본을 차례로
cd "$1"; T=$2; N=$3
for k in $(seq 1 $N); do
  f=/home/user/r07/$T-$k.log; [ -f $f.done ] && continue
  s=$(date +%s); node scripts/_diag07.js > $f 2>&1; echo "rc=$? sec=$(( $(date +%s)-s ))" >> $f; touch $f.done
  rm -f /tmp/e2e-onb-*.db*
done
touch /home/user/r07/$T.alldone
