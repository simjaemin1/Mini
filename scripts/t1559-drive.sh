#!/usr/bin/env bash
# T1559 몰이 — 하네스를 혼자(-j 1) 돌리고 끝 표시를 남긴다(다시 띄우면 끝난 것은 건너뜀).
# 쓰는 법: bash scripts/t1559-drive.sh <단계> — 단계: nine(새 9 × 3) | unseen(못 본 91 × 1)
set -u
cd "$(dirname "$0")/.." || exit 2
W="${T1559_WORK:-/tmp/t1559}"; D=계측/T1559_2026-12-03
mkdir -p "$W/done" "$W/log" "$D"
one() { # <하네스.js> <키> <상한초>
  local h="$1" k="$2" cap="$3"
  [ -f "$W/done/$k" ] && return 0
  local t0 t1 rc; t0=$(date +%s)
  TIMEOUT_SEC="$cap" bash scripts/run-regress.sh -j 1 "$h" > "$W/log/$k.log" 2>&1; rc=$?
  t1=$(date +%s)
  echo "$k rc=$rc sec=$((t1-t0))" > "$W/done/$k"
  echo "$k rc=$rc sec=$((t1-t0))" >> "$D/runs_all.txt"
}
case "${1:-}" in
  nine)
    for r in 1 2 3; do while read -r h; do [ -n "$h" ] && one "$h" "nine_${h%.js}_r$r" 2400; done < "$D/nine.txt"; done ;;
  unseen)
    cat 계측/T1525_2026-11-28/sweep_판정잃은43.txt 계측/T1525_2026-11-28/sweep_안돈48.txt | while read -r h; do [ -n "$h" ] && one "$h" "unseen_${h%.js}" 1800; done ;;
esac
echo ALLDONE > "$W/done/ALL_$1"
