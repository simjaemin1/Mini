#!/usr/bin/env bash
# === 계측/T1538_2026-11-30/make-plan.sh — T1538 판 계획 = T1522 본판의 끔 · 어부 · 나무꾼 세 팔(같은 env · STEP_MIN=4 · 몸 먼저) ===
#   400날 × 시드 1020·7·42 × 팔 세 + 730날(겨울 둘) 시드 1020 × 팔 세 + 대조(관찰기 없이 끔 1020 400날)
B="T1499_VCLOCK_WALK=1 T1499_STEP_MIN=4 T1502_ACT_FIX=1 T1516_BODY_FIRST=1"
declare -A E=([off]="" [fish]="T312_FISH_ACT=1" [wood]="T325_WOOD_ACT=1")
echo "ctl-1020|1020|400|1|$B"
for s in 1020 7 42; do for a in off wood fish; do echo "$a-$s|$s|400|1|$B ${E[$a]}"; done; done
for a in off wood fish; do echo "${a}730-1020|1020|730|1|$B ${E[$a]}"; done
