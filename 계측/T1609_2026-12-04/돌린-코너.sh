#!/bin/bash
# T1609 (2) 코너 ①~⑤ 2차(이어 돌리기 — valid.py 를 지나는 2차 결과는 건너뛴다 · dups 를 welcome 앞 buildings_spawn 까지 세도록 고친 뒤 · 처음 판은 /tmp 'old' 에 두었다) — 엔진 × 팔 · 한 판씩(끔 = T1529_WELCOME_BOX=0 · 켬 = env 없음).
#   ⑥ 은 bg6.sh(`node t1609-c6.js --arm A --reps 3`) 한 번(첫 판 그대로 — dups 와 무관).
cd /tmp/wt-t1553
R=/tmp/wt-t1553/계측/T1609_2026-12-04/결과; SH=/tmp/wt-t1553/계측/T1609_2026-12-04/스크린샷; mkdir -p $R $SH
run() { n=$1; shift; o=""; p=""; for a in "$@"; do [ "$p" = "--out" ] && o=$a; p=$a; done; if [ -n "$o" ] && python3 /tmp/t1609-res/valid.py "$o"; then echo "$n 있음 — 건너뜀(이어 돌리기)" >> /tmp/t1609-res/times-corner2.txt; return; fi; s=$(date +%s); /tmp/t1609-res/bg.sh $n "$@"; echo "$n $(( $(date +%s)-s ))s" >> /tmp/t1609-res/times-corner2.txt; }
for eng in webkit chrome; do
  for c in 1 2 3 4 5; do for arm in off on; do
    run r$c-$eng-$arm --corner $c --engine $eng --arm $arm --shots $SH --out $R/c$c-$eng-$arm.json
  done; done
  if [ $eng = webkit ]; then for arm in off on; do run r4-$eng-$arm-oth --corner 4 --engine $eng --arm $arm --owner other --out $R/c4-$eng-$arm-oth.json; done; fi
done
echo ALLDONE >> /tmp/t1609-res/times-corner2.txt
