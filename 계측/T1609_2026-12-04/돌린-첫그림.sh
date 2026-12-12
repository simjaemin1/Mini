#!/bin/bash
# T1609 (1) 공정한 첫 그림 — 반복 × 엔진 × 팔 (끔 = T1529_WELCOME_BOX=0 · 켬 = env 없음). 판마다 B1 표시 파일이 없어질 때까지 기다린다.
cd /tmp/wt-t1553
export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000 WD_PORT=4455
R=계측/T1609_2026-12-04/결과; T=계측/T1609_2026-12-04
for rep in 1 2 3; do for eng in webkit chrome; do for arm in off on; do
  while [ -e /tmp/t1609-B1.running ]; do sleep 60; done
  s=$(date +%s)
  node $T/t1609-first.js --engine $eng --arm $arm --out $R/first-$eng-$arm-$rep.json > /tmp/t1609-res/first-$eng-$arm-$rep.log 2>&1
  echo "first $eng $arm $rep $(( $(date +%s)-s ))s" >> /tmp/t1609-res/times-first.txt
done; done; done
echo ALLDONE >> /tmp/t1609-res/times-first.txt
