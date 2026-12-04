#!/usr/bin/env bash
# === 계측/T1610_2026-12-04/cost.sh — 번짐 틱 비용 몫(할 일 3) · 20날 짧은 판 · 팔 off · a · b · c (T1596 · 재생 한 번 · 일괄 깎기) · env: ROOT · OUT
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; mkdir -p "$OUT/cost" "$OUT/costtmp" "$OUT/route-cache"
B="T1499_VCLOCK_WALK=1 T1502_ACT_FIX=1 T1528_BODY_FIRST=1 T312_FISH_ACT=1"
run() { local tag="$1"; shift; local T="$OUT/costtmp/$tag"; rm -rf "$T"; mkdir -p "$T"; local t0; t0=$(date +%s)
  ( cd "$ROOT" && env $B "$@" TMPDIR="$T" T1610_COST="$OUT/cost" T1610_ARM="$tag" \
      NODE_OPTIONS="--max-old-space-size=4096 --require $ROOT/scripts/lib-t1610-cost.js" \
      timeout 7200 node scripts/server-baseline-check.js --make "$OUT/cost/$tag.json" --days "${DAYS:-20}" --seeds 1020 --par 1 --vclock --route-cache "$OUT/route-cache" > "$OUT/cost/$tag.out" 2>&1 )
  echo "$tag $? $(( $(date +%s) - t0 ))" >> "$OUT/cost/done.txt"; rm -rf "$T"; }
run off X=0
run a T1596_FISH_DAY=1
run b T1596_FISH_DAY=1 T1610_FISH_ONCE=1
run c T1596_FISH_DAY=1 T1610_FISH_ONCE=1 T1610_FISH_BATCH=1
echo done >> "$OUT/cost/done.txt"
