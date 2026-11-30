#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 · 차례대로 · 둘씩 · 실시계 판은 홀로)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
R=scripts/t1541-run.sh
waitdone() { for t in "$@"; do while [ ! -e "$RAW/done/$t.done" ]; do sleep 20; done; done; }
pair() { bash $R $1 & bash $R $2 & wait; }
waitdone DIAG_OFF SBC_OFF
bash $R F_OFF fence off days=22 & bash $R F_ON fence on days=22 & wait
bash $R N_OFF fence off days=22 T577_ZONE=nippon & bash $R N_ON fence on days=22 T577_ZONE=nippon & wait
bash scripts/t1503-run.sh RIG_OFF rig off T1503_MODE=boot T1503_NOALIGN=1 VILLAGE_DAY_MS=60000 T1503_SECS=1200 T1503_AFTER=1150 T1503_BOTS=8 T1541_RIG=1
bash scripts/t1503-run.sh RIG_ON rig off T1503_MODE=boot T1503_NOALIGN=1 VILLAGE_DAY_MS=60000 T1503_SECS=1200 T1503_AFTER=1150 T1503_BOTS=8 T1541_RIG=1 T1541_ROUTE_AGE=1
bash $R DIAG_ON fence on days=22 diag=1 T1541_DIAG_DAYS=2-12 & bash $R P_OFF_1020 pop off seed=1020 & wait
bash $R P_ON_1020 pop on seed=1020 & bash $R P_OFFE_1020 pop off seed=1020 VILLAGE_ROUTE_WARM_GAP_MS=280 & wait
bash $R P_OFF_7 pop off seed=7 & bash $R P_ON_7 pop on seed=7 & wait
bash $R P_OFF_42 pop off seed=42 & bash $R P_ON_42 pop on seed=42 & wait
bash $R P_OFFE_7 pop off seed=7 VILLAGE_ROUTE_WARM_GAP_MS=280 & bash $R P_OFFE_42 pop off seed=42 VILLAGE_ROUTE_WARM_GAP_MS=280 & wait
echo chain-done > "$RAW/done/CHAIN.done"
