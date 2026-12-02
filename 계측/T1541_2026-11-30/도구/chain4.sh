#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬(마지막 꼴 — 떠나는 다리 · 셈 전 모름 뒤) · 둘씩 · 같은 판 꼴의 끔 · 켬은 같은 짝 · 실시계는 홀로)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
R=scripts/t1541-run.sh
bash $R DIAG_ON3 fence on days=22 diag=1 T1541_DIAG_DAYS=2-8 & bash $R P_OFFE_42 pop off seed=42 VILLAGE_ROUTE_WARM_GAP_MS=280 & wait
bash $R F_OFF3 fence off days=22 & bash $R F_ON3 fence on days=22 & wait
bash $R N_OFF2 fence off days=22 T577_ZONE=nippon & bash $R N_ON2 fence on days=22 T577_ZONE=nippon & wait
bash $R P_OFF_1020 pop off seed=1020 & bash $R P_ON_1020 pop on seed=1020 & wait
bash $R P_OFF_7 pop off seed=7 & bash $R P_ON_7 pop on seed=7 & wait
bash $R P_OFF_42 pop off seed=42 & bash $R P_ON_42 pop on seed=42 & wait
bash $R SBC_OFF2 sbc off
bash $R RF_OFF rfence off days=14
bash $R RF_ON rfence on days=14
echo done > "$RAW/done/CHAIN4.done"
