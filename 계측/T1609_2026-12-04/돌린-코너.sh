#!/bin/bash
# T1609 (2) 코너 ①~⑥ — 엔진 × 팔 · 한 판씩(끔 = T1529_WELCOME_BOX=0 · 켬 = env 없음). 판마다 B1 표시 파일이 없어질 때까지 기다린다(bg.sh).
cd /tmp/wt-t1553
R=/tmp/wt-t1553/계측/T1609_2026-12-04/결과; SH=/tmp/wt-t1553/계측/T1609_2026-12-04/스크린샷; mkdir -p $R $SH
run() { n=$1; shift; s=$(date +%s); /tmp/t1609-res/bg.sh $n "$@"; echo "$n $(( $(date +%s)-s ))s" >> /tmp/t1609-res/times-corner.txt; }
for eng in webkit chrome; do
  for c in 1 2 3 4 5; do for arm in off on; do
    run c$c-$eng-$arm --corner $c --engine $eng --arm $arm --shots $SH --out $R/c$c-$eng-$arm.json
  done; done
  if [ $eng = webkit ]; then
    for arm in off on; do run c4-$eng-$arm-oth --corner 4 --engine $eng --arm $arm --owner other --out $R/c4-$eng-$arm-oth.json; done
    for arm in off on; do s=$(date +%s); /tmp/t1609-res/bg6.sh c6-$arm --arm $arm --reps 3 --out $R/c6-$arm.json; echo "c6-$arm $(( $(date +%s)-s ))s" >> /tmp/t1609-res/times-corner.txt; done
  fi
done
echo ALLDONE >> /tmp/t1609-res/times-corner.txt
