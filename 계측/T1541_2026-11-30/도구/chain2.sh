#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 둘째 — 끈 판 같음(마지막 꼴) · 사슬 첫째가 끝난 뒤)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
while [ ! -e "$RAW/done/CHAIN.done" ]; do sleep 30; done
bash scripts/t1541-run.sh SBC_OFF2 sbc off
echo done > "$RAW/done/CHAIN2.done"
