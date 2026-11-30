#!/usr/bin/env bash
# === 계측/T1522_2026-11-28/make-plan-main.sh STEP — 본판 계획(7팔 × 시드 1020·7·42 × 400날 · 가상시계 · 세 고침 켬) ===
#   + 기준선 후보 = off 팔(다섯 다 끔 · 걸음 켬) 그대로.
STEP="${1:?step}"; B="T1499_VCLOCK_WALK=1 T1499_STEP_MIN=$STEP T1502_ACT_FIX=1 T1516_BODY_FIRST=1"
declare -A E=([off]="" [farm]="T1243_FARM_ON=1" [fish]="T312_FISH_ACT=1" [wood]="T325_WOOD_ACT=1" [forage]="T347_FORAGE_ACT=1" [hunt]="T1195_HUNT_REAL=1" [all5]="T1243_FARM_ON=1 T312_FISH_ACT=1 T325_WOOD_ACT=1 T347_FORAGE_ACT=1 T1195_HUNT_REAL=1")
for s in 1020 7 42; do for a in all5 farm forage hunt wood fish off; do echo "$a-$s|$s|400|1|$B ${E[$a]}"; done; done
