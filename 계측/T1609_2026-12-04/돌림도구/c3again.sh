#!/bin/bash
# T1609 코너 ③ 크롬 다시(켬 둘 · 끔 하나) — 1차에 크롬 켬만 촌장 인사 · 의뢰가 62초 안에 안 섰다(끔 21초 · 웹킷 두 팔 0초)
cd /tmp/wt-t1553; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
R=/tmp/wt-t1553/계측/T1609_2026-12-04/결과
for t in on-r7 on-r8 on-r9 on-r10 on-r11 off-r4; do arm=${t%-*}
  s=$(date +%s); node 계측/T1609_2026-12-04/t1609-corner.js --corner 3 --engine chrome --arm $arm --out $R/c3-chrome-$t.json > /tmp/t1609-res/c3-chrome-$t.log 2>&1
  echo "$t rc=$? $(( $(date +%s)-s ))s" >> /tmp/t1609-res/c3again.txt
done
touch /tmp/t1609-res/c3again.done
