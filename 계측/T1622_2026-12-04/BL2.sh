#!/bin/sh
# T1622 — 권고 값 기준선이 날 367 에 갈림 → 같은 가지 트리에서 손잡이 끔으로 한 번(갈림이 손잡이 탓인지 가르기) → 그다음 전쟁 600일
cd "$(dirname "$0")" || exit 1
R=/home/claude/durango-mini
node "$R/scripts/server-baseline-check.js" "$R/계측/서버기준선_2026-11-18.json" --vclock --plan 1020:400 > BL_off.out 2>&1
echo "rc=$?" >> BL_off.out
touch BL.done
