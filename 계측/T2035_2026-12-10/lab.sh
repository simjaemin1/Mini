#!/bin/bash
# 랩 800날 ⓒ(저울 + ⓚ₂) · 굶어 죽음 = S16 T1928 세는 법(T1894 관찰기 마을-날 줄의 fd 합)
cd /tmp/t1974/flip
for s in "$@"; do
  s0=$(date +%s)
  env T1894_OBS=/tmp/t2035/lab/c-$s-v.jsonl T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1 \
    node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $s > /tmp/t2035/lab/c-$s.log 2>&1
  echo "EXIT $? $(( $(date +%s)-s0 ))s" >> /tmp/t2035/lab/c-$s.log
done
echo LABDONE >> /tmp/t2035/lab/done
