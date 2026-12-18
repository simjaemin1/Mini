#!/bin/bash
# T2280 판 줄 — 차례로 하나씩(곁 판 0) · 끝난 판(json 있음)은 건너뜀 · 상자가 다시 떠도 다시 부르면 이어 감
# off 다섯 · 밖 추위 끔 둘 번갈아 → 쪼갬 셈 판 둘(기본 · 밖 추위 끔 · 옛 낮 창 · 셈만)
cd /home/user/Mini; M=$(cat /home/user/us2280/main.txt); Q=/home/user/us2280/queue.log
run() { echo "$(date -u +%T) 시작 $1$2" >> $Q; bash 계측/T2280_2026-12-18/one.sh "$@" >> $Q 2>&1; }
run off 1; run off 2; run cold 1 T2128_NPC_OUT_COLD=0; run off 3; run off 4; run cold 2 T2128_NPC_OUT_COLD=0; run off 5
mkdir -p /home/user/us2280/split
if [ ! -f /home/user/us2280/split/split1.json ]; then echo "$(date -u +%T) 시작 split1" >> $Q
  T646_PRELOAD=$PWD/scripts/t2280-split-hook.cjs T2280_SPLIT_OUT=/home/user/us2280/split/split1-hook.json T646_DIR=/home/user/us2280/split T646_TPL=/home/user/us2280/tpl/tpl-t100.db T646_DAY_OLD=1 \
    node scripts/t646-anatomy.js run inf split1 --seg --ref $M > /home/user/us2280/split/run-split1.log 2>&1; echo "split rc=$?" >> $Q; fi
if [ ! -f /home/user/us2280/split/split2.json ]; then echo "$(date -u +%T) 시작 split2(밖 추위 끔)" >> $Q
  T2128_NPC_OUT_COLD=0 T646_PRELOAD=$PWD/scripts/t2280-split-hook.cjs T2280_SPLIT_OUT=/home/user/us2280/split/split2-hook.json T646_DIR=/home/user/us2280/split T646_TPL=/home/user/us2280/tpl/tpl-t100.db T646_DAY_OLD=1 \
    node scripts/t646-anatomy.js run inf split2 --seg --ref $M > /home/user/us2280/split/run-split2.log 2>&1; echo "split2 rc=$?" >> $Q; fi
echo "$(date -u +%T) 줄 끝" >> $Q; touch /home/user/us2280/queue.done
