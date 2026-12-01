#!/bin/bash
# core 하네스 전부(ci-class --core) — 차례로 · 하나씩 · 결과 한 줄씩
cd /root/t1532w/cnew
OUT=/root/t1532runs/h/core2; mkdir -p $OUT; : > $OUT/done.txt
T0=$(date +%s); HASH=$(git rev-parse --short HEAD)
for t in $(node scripts/ci-class.js --core); do
  t1=$(date +%s); timeout 900 node scripts/$t > $OUT/$t.log 2>&1; rc=$?
  echo "$t rc=$rc $(( $(date +%s)-t1 ))s" >> $OUT/done.txt
done
echo "ALL $(( $(date +%s)-T0 ))s fail=$(grep -vc ' rc=0 ' $OUT/done.txt) tree=$HASH" >> $OUT/done.txt
