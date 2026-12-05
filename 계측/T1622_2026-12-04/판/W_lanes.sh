#!/bin/sh
# T1622 — 12-05 05:20: W_off_1020 이 날 589 에 조용히 죽음(커널 OOM 로 봄 — 스폰 NPC 4,711 · FATAL 줄 없음) → 상자에 swap 4 GB(/home/claude/swapfile) 를 붙이고 W5.json(1020 끔 다시 → 7 권고 → 7 끔 → 42 권고 → 42 끔)을 하나씩.
#   상자가 재시작되면 swap 이 사라진다 — 다시 띄우기 전에 `swapon /home/claude/swapfile`.
cd "$(dirname "$0")" || exit 1
node chain.js W5.json 1 > W5.chain.out 2>&1
touch W.done
