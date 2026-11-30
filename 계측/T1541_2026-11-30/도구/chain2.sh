#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 둘째 — 마지막 꼴로 한반도 · 닛폰 짝 다시 · 끈 판 같음 · 사슬 첫째가 끝난 뒤)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
R=scripts/t1541-run.sh
while [ ! -e "$RAW/done/CHAIN.done" ]; do sleep 30; done
bash $R RF_OFF rfence off days=14
bash $R RF_ON rfence on days=14
bash $R F_OFF3 fence off days=22 & bash $R F_ON3 fence on days=22 & wait
bash $R N_OFF2 fence off days=22 T577_ZONE=nippon & bash $R N_ON2 fence on days=22 T577_ZONE=nippon & wait
bash $R SBC_OFF2 sbc off
echo done > "$RAW/done/CHAIN2.done"
